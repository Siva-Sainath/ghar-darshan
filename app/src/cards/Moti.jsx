import { useEffect, useRef, useState } from 'react';
import { familyNow, nameOf, forMoti, addMotiLine, answerPicture, heardPicture, seePictures, voice } from '../state/store.js';
import { picturesFor } from '../core/share.js';
import { photoSrc, shareFile } from '../ui/photo.js';
import { postcard } from '../ui/postcard.js';
import TalkRow from '../ui/TalkRow.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import './cards.css';

const SAY = { love: 'Love it', laugh: 'Ha ha', more: 'Tell me more' };
const DOES = [
  ['fed', 'Feed him', 'Sultan ate it all and looked for more.', 'fed him'],
  ['ball', 'Throw the ball', 'He ran, he fetched, he did not give it back.', 'threw the ball'],
  ['treat', 'Leave a treat', 'A treat is waiting for him.', 'left a treat'],
];
const when = at => new Date(at).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

// The house dog and the cat on the wall: everyone's pictures of him, how he is today, and a few things to do with him.
export default function Moti({ state, app, card = {} }) {
  const album = picturesFor(state.pictures, state.viewer, 'moti').filter(p => p.photo);
  const [chosen, setChosen] = useState(null);
  const [words, setWords] = useState('');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState('');
  const [done, setDone] = useState('');
  const big = album.find(p => p.id === chosen) ?? album[0];
  const top = useRef(null), cat = useRef(null);
  useEffect(() => { if (card.cat) cat.current?.scrollIntoView({ block: 'start' }); }, [card.cat]);
  useEffect(() => { seePictures(album.map(p => p.id)); }, [album.length]);
  const who = id => (id === state.viewer ? 'You' : nameOf(id));
  const lines = state.moti.filter(x => x.what === 'said').slice(-3).reverse();

  function tell(text = words) {
    const out = addMotiLine(text);
    if (!out.ok) return setNote(out.why === 'needs-yes' ? 'That sounds like big family news. Share it with them first.' : out.why);
    setWords(''); setNote(''); voice.cue('ping');
  }
  async function sendOn() {
    const how = await shareFile(await postcard({ photo: photoSrc(big.photo), words: big.words || 'Sultan', by: nameOf(big.from), family: familyNow(state).name }), big.words);
    setSent(how === 'saved' ? 'Saved to your downloads. You can send it from there.' : '');
  }

  return (
    <article className="album scrapbook" ref={top}>
      {big ? (
        <>
          <figure className="print">
            <img src={photoSrc(big.photo)} alt={big.words || `Sultan, from ${nameOf(big.from)}`} />
            <figcaption><Face id={big.from} size={40} /><span>{big.words && <span className="title">{big.words}</span>}<span className="by">{who(big.from)}, {big.when ?? when(big.at)}</span></span></figcaption>
          </figure>
          {big.clip && <audio controls src={big.clip} onPlay={() => heardPicture(big.id)} aria-label={`${nameOf(big.from)}’s voice`} />}
          {big.said?.length > 0 && <p className="by">{big.said.map(x => `${who(x.from)}: ${SAY[x.kind] ?? x.kind}`).join(' · ')}</p>}
          <div className="choices">
            {big.from !== state.viewer && Object.entries(SAY).map(([k, label]) => <button type="button" key={k} className="btn small" aria-pressed={big.said?.some(x => x.from === state.viewer && x.kind === k) ?? false} onClick={() => { answerPicture(big.id, k); voice.cue(k === 'more' ? 'ping' : k); }}>{label}</button>)}
            <button type="button" className="btn small" onClick={sendOn}><Icon name="send" size={24} />Send it on</button>
          </div>
          {sent && <p className="by" role="status">{sent}</p>}
          {album.length > 1 && (
            <div className="snaps" role="group" aria-label="More pictures of Sultan">
              {album.map(p => <button type="button" key={p.id} className="snap" aria-pressed={p.id === big.id} aria-label={`Make bigger: ${p.words || 'a picture'}, from ${nameOf(p.from)}`} onClick={() => { setChosen(p.id); setSent(''); top.current?.scrollIntoView({ block: 'start' }); }}><img src={photoSrc(p.photo)} alt="" /></button>)}
            </div>
          )}
        </>
      ) : (
        <div className="print"><div className="no-photo"><Icon name="photo" size={48} /><span>No pictures of Sultan yet. Yours can be the first.</span></div></div>
      )}
      <button type="button" className="btn primary big" onClick={() => app.open('picture', { about: 'moti' })}><Icon name="photo" size={24} />Add a picture of Sultan</button>

      <section>
        <h3>How is he today?</h3>
        {lines.map(x => (
          <div key={x.id} className="slip"><Face id={x.from} size={40} /><div><p>{x.words}</p><p className="by">{who(x.from)}, {when(x.at)}</p></div></div>
        ))}
        <textarea className="lined" aria-label="How is Sultan today" placeholder="Sultan ate my slipper." rows="2" maxLength={140} value={words} onChange={e => setWords(e.target.value)} />
        <div className="say-row">
          <TalkRow speakOnly label="Say how he is" onWords={setWords} />
          <button type="button" className="btn" disabled={!words.trim()} onClick={() => tell()}>Tell the family</button>
        </div>
        {note && <p className="slip found" role="alert">{note}</p>}
      </section>

      <section>
        <h3>Spend a moment with him</h3>
        <ul className="doings">
          {DOES.map(([what, label, reply, did]) => {
            const last = state.moti.filter(x => x.what === what).at(-1);
            return (
              <li key={what}>
                <button type="button" className="btn small" onClick={() => { forMoti({ what }); setDone(reply); voice.cue('ping'); }}>{label}</button>
                <span className="by">{last ? `${who(last.from)} ${did}, ${when(last.at)}` : 'Nobody yet'}</span>
              </li>
            );
          })}
        </ul>
        {done && <p className="slip found" role="status">{done}</p>}
      </section>
      <section ref={cat} className="mishti">
        <h3>Mishti, on the wall</h3>
        <figure className="print">
          <img src={photoSrc('mishti.jpg')} alt="Mishti, the family’s tabby cat, looking up" />
          <figcaption><span><span className="title">She comes down only for milk.</span><span className="by">Sample photo</span></span></figcaption>
        </figure>
        <p className="by">She and Sultan pretend not to see each other.</p>
      </section>
    </article>
  );
}
