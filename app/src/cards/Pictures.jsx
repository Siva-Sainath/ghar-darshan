import { useEffect, useRef, useState } from 'react';
import { familyNow, membersOf, nameOf, sharePicture, answerPicture, removePicture, heardPicture, seePictures, post, voice } from '../state/store.js';
import { picturesFor } from '../core/share.js';
import { isNews } from '../core/feed.js';
import { shrink, photoSrc, shareFile } from '../ui/photo.js';
import { postcard } from '../ui/postcard.js';
import TalkRow from '../ui/TalkRow.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';

const SAY = { love: ['Love it', 'loves this'], laugh: ['Ha ha', 'laughed'], proud: ['So proud', 'is proud'], more: ['Tell me more', 'wants to hear more'] };
const when = p => p.when ?? new Date(p.at).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

// One picture: who sent it, what they said, and what you can say back.
export function Shot({ p, state, app }) {
  const family = familyNow(state), mine = p.from === state.viewer, kin = !mine && family.relation(state.viewer, p.from), said = p.said ?? [];
  const [note, setNote] = useState('');
  async function out() {
    const how = await shareFile(await postcard({ photo: photoSrc(p.photo), words: p.words, by: nameOf(p.from), family: family.name }), p.words);
    setNote(how === 'saved' ? 'Saved to your downloads. You can send it from there.' : '');
  }
  return (
    <figure className="shot">
      {p.photo && <img src={photoSrc(p.photo)} alt={p.words || `A picture from ${nameOf(p.from)}`} loading="lazy" />}
      {p.clip && <audio controls src={p.clip} onPlay={() => heardPicture(p.id)} aria-label={`${nameOf(p.from)}’s voice`} />}
      <figcaption>
        <Face id={p.from} size={40} />
        <p><b>{mine ? 'You' : nameOf(p.from)}</b>{kin && <small>, {kin.line}</small>}<br />{p.words}<br /><small>{when(p)}{p.to !== 'all' && `. Only ${mine ? nameOf(p.to) : 'you'} can see this`}{p.sample && '. Sample photo'}</small></p>
      </figcaption>
      {mine && p.heardBy?.length > 0 && <p className="said">{p.heardBy.map(nameOf).join(' and ')} listened to you.</p>}
      {said.length > 0 && <p className="said">{said.map(x => <span key={x.from}><Face id={x.from} size={24} />{x.from === state.viewer ? 'You' : nameOf(x.from)}: {SAY[x.kind]?.[0] ?? x.kind}</span>)}</p>}
      <div className="choices">
        {!mine && Object.entries(SAY).map(([k, [label]]) => <button type="button" key={k} className="btn small" aria-pressed={said.some(x => x.from === state.viewer && x.kind === k)} onClick={() => { answerPicture(p.id, k); voice.cue(k === 'more' ? 'ping' : k); }}>{label}</button>)}
        {!mine && app && <button type="button" className="btn small" onClick={() => app.open('person', { person: p.from })}>Call {nameOf(p.from)}</button>}
        {p.photo && <button type="button" className="btn small" onClick={out}>Send it on</button>}
        {mine && <button type="button" className="btn small" onClick={() => removePicture(p.id)}>Take it down</button>}
      </div>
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
      <button type="button" className="btn" onClick={() => app.open('say')}><Icon name="mic" size={24} />Say something instead</button>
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
    // One with news in its words can be on everyone's TV as well.
    if (to === 'all' && isNews(words)) post({ by: state.viewer, text: words.trim(), photos: [photo] });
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
      <p className="note">Kept on this device for now. It doesn’t reach other phones yet.</p>
    </div>
  );
}
