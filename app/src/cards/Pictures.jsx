import { useEffect, useRef, useState } from 'react';
import { ownFor, familyNow, membersOf, nameOf, sharePicture, answerPicture, removePicture, heardPicture, seePictures, voice } from '../state/store.js';
import { isShared } from '../state/sync.js';
import { picturesFor } from '../core/share.js';
import { shrink, photoSrc, shareFile } from '../ui/photo.js';
import { postcard } from '../ui/postcard.js';
import { needsOwn } from '../voice/own.js';
import { tongueNow } from '../state/telling.js';
import { TONGUES } from '../core/tongues.js';
import TalkRow from '../ui/TalkRow.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';

const SAY = { love: ['Love it', 'loves this'], laugh: ['Ha ha', 'laughed'], proud: ['So proud', 'is proud'], more: ['Tell me more', 'wants to hear more'] };
const when = p => p.when ?? new Date(p.at).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

// The same message in your language, in their voice, for those who said yes to that.
function Translated({ p, to }) {
  const [made, setMade] = useState(null);
  if (made?.clip) return <div className="translated"><p lang={to}>“{made.text}”</p><audio controls autoPlay src={made.clip} onPlay={() => heardPicture(p.id)} aria-label={`${nameOf(p.from)}, in ${TONGUES[to].name}`} /><small>{nameOf(p.from)}’s own voice, put into {TONGUES[to].name} by Sarvam.</small></div>;
  return <button type="button" className="btn small" disabled={made === 'wait'} onClick={async () => { setMade('wait'); setMade(await ownFor(p, to) ?? 'no'); }}>{made === 'wait' ? 'One moment' : made === 'no' ? 'Not just now. Try again' : `Hear ${nameOf(p.from)} in ${TONGUES[to].name}`}</button>;
}

// One picture: who sent it, what they said, and what you can say back.
export function Shot({ p, state, app }) {
  const family = familyNow(state), mine = p.from === state.viewer, kin = !mine && family.relation(state.viewer, p.from), said = p.said ?? [];
  const [note, setNote] = useState('');
  async function out() {
    const how = await shareFile(await postcard({ photo: photoSrc(p.photo), words: p.words, by: nameOf(p.from), family: family.name }), p.words);
    setNote(how === 'saved' ? 'Saved to your downloads. You can send it from there.' : '');
  }
  const answers = kinds => kinds.map(k => <button type="button" key={k} className="btn small" aria-pressed={said.some(x => x.from === state.viewer && x.kind === k)} onClick={() => { answerPicture(p.id, k); voice.cue(k === 'more' ? 'ping' : k); }}>{SAY[k][0]}</button>);
  return (
    <figure className="shot">
      {p.photo && <img src={photoSrc(p.photo)} alt={p.words || `A picture from ${nameOf(p.from)}`} loading="lazy" />}
      {p.clip && <audio controls src={p.clip} onPlay={() => heardPicture(p.id)} aria-label={`${nameOf(p.from)}’s voice`} />}
      {p.clip && !mine && needsOwn(p, tongueNow(state)) && <Translated p={p} to={tongueNow(state)} />}
      <figcaption>
        <Face id={p.from} size={40} />
        <p><b>{mine ? 'You' : nameOf(p.from)}</b>{kin && <small>, {kin.line}</small>}<br />{p.words}<br /><small>{when(p)}{p.to !== 'all' && `. Only ${mine ? nameOf(p.to) : 'you'} can see this`}{p.sample && '. Sample photo'}</small></p>
      </figcaption>
      {mine && p.heardBy?.length > 0 && <p className="said">{p.heardBy.map(nameOf).join(' and ')} listened to you.</p>}
      {said.length > 0 && <p className="said">{said.map(x => <span key={x.from}><Face id={x.from} size={24} />{x.from === state.viewer ? 'You' : nameOf(x.from)}: {SAY[x.kind]?.[0] ?? x.kind}</span>)}</p>}
      {!mine && <div className="choices">{answers(['love', 'laugh'])}{app && <button type="button" className="btn small" onClick={() => app.open('person', { person: p.from })}>Call {nameOf(p.from)}</button>}</div>}
      <details className="shot-more">
        <summary className="btn small" aria-label={`More for the picture from ${mine ? 'you' : nameOf(p.from)}`}>More</summary>
        <div className="choices">
          {!mine && answers(['proud', 'more'])}
          {p.photo && <button type="button" className="btn small" onClick={out}>Send it on</button>}
          {mine && <button type="button" className="btn small" onClick={() => removePicture(p.id)}>Take it down</button>}
        </div>
      </details>
      {note && <p className="note" role="status">{note}</p>}
    </figure>
  );
}

export default function Pictures({ state, app }) {
  const list = picturesFor(state.pictures, state.viewer);
  useEffect(() => { seePictures(list.map(p => p.id)); }, [list.length]);
  return (
    <>
      <button type="button" className="btn primary big" onClick={() => app.open('picture')}><Icon name="photo" size={24} />Share a picture</button>
      {list.length ? list.map(p => <Shot key={p.id} p={p} state={state} app={app} />) : <p>The wall is empty. Even a photo of your lunch is a good start.</p>}
    </>
  );
}

// Take or choose, one line, send.
export function NewPicture({ state, app, card }) {
  const people = membersOf(state).filter(p => p.id !== state.viewer);
  const [photo, setPhoto] = useState(null);
  const [words, setWords] = useState('');
  const [to, setTo] = useState(card.to ?? 'all');
  const [note, setNote] = useState('');
  const [done, setDone] = useState(null);
  const file = useRef(null);
  async function choose(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    setNote('');
    try { setPhoto(await shrink(f)); } catch { setNote('That one didn’t open. Try another picture.'); }
  }
  async function send() {
    const out = sharePicture({ to, photo, words, about: card.about });
    if (!out.ok) return setNote(out.why === 'needs-yes' ? `That’s big news about ${out.about.map(nameOf).join(' and ')}. Send it to them first. They decide who hears it.` : out.why);
    voice.cue('ping');
    setDone({ ...out, to });
  }
  if (done) return (
    <>
      <p className="announce" role="status">{done.to === 'all' ? 'It’s on the wall in the living room.' : `Only ${nameOf(done.to)} will see it.`}{done.hide?.length > 0 && ` ${done.hide.map(nameOf).join(' and ')} won’t see it, because it’s about them.`}{done.kept === false && ' This browser is full, so it stays only until you close the page.'}</p>
      <Shot p={done.picture} state={state} />
      <button type="button" className="btn" onClick={() => { setDone(null); setPhoto(null); setWords(''); }}>Share another</button>
    </>
  );
  return (
    <div className="composer">
      {photo ? <img className="picked" src={photo} alt="The picture you chose" /> : null}
      <div className="choices">
        <label className={`btn file${photo ? '' : ' primary big'}`}><Icon name="photo" size={24} />{photo ? 'Another picture' : 'Choose a picture'}<input ref={file} type="file" accept="image/*" onChange={choose} /></label>
        {!photo && <label className="btn file">Take one now<input type="file" accept="image/*" capture="environment" onChange={choose} /></label>}
      </div>
      {photo && (
        <>
          <textarea aria-label="One line about it" placeholder={card.about === 'moti' ? 'What did he do now?' : 'One line about it'} rows="2" maxLength={200} value={words} onChange={e => setWords(e.target.value)} />
          <TalkRow speakOnly label="Say it instead" onWords={setWords} />
          <div className="choices" role="group" aria-label="Who is it for">
            <button type="button" className="btn chip small" aria-pressed={to === 'all'} onClick={() => setTo('all')}>Everyone</button>
            {people.map(p => <button type="button" key={p.id} className="btn chip small" aria-pressed={to === p.id} onClick={() => setTo(p.id)}><Face id={p.id} size={32} />{p.name}</button>)}
          </div>
          <button type="button" className="btn primary big" onClick={send}><Icon name="send" size={24} />Send {to === 'all' ? 'to everyone' : `to ${nameOf(to)}`}</button>
        </>
      )}
      {note && <p className="announce" role="alert">{note}</p>}
      <p className="note">{isShared() ? 'This home is shared. It reaches the other phones.' : 'Kept on this device for now. It doesn’t reach other phones yet.'}</p>
    </div>
  );
}
