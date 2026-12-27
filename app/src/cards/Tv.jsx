import { useEffect, useRef, useState } from 'react';
import { useShow, whoIs } from '../ui/OnAir.jsx';
import { director, voice, set, react, tonight, nameOf, familyNow, startEvening } from '../state/store.js';
import { mayLeave, toSend } from '../ui/broadcast.js';
import { makeShowVideo, storyPicture, videoKind } from '../ui/exportShow.js';
import { shareFile } from '../ui/photo.js';
import { PRESENTERS } from '../voice/presenters.js';
import { kindsFor } from '../core/family.js';
import reactions from '../data/reactions.json';
import Icon from '../ui/Icon.jsx';
import Sticker from '../ui/Sticker.jsx';
import Why from './Why.jsx';

// "Anjali, Rohan and Dadi"
const listed = names => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);
const SENT = { shared: 'Sent on its way.', saved: 'This device can’t send files from here. It’s saved in your downloads.', stopped: 'Not sent. It’s still here when you want it.' };

// Sending the news out of the house: a video of the evening, or one story as a picture.
// It says who is in it first, and big or quiet news never leaves.
function Send({ state, story }) {
  const [step, setStep] = useState(null);
  const [left, setLeft] = useState([]);
  const [note, setNote] = useState('');
  const making = useRef(null), done = useRef(null);
  const items = tonight(state), all = toSend(items), picked = toSend(items, left);
  const who = [...new Set(picked.flatMap(s => s.people).filter(id => id !== 'desk'))].map(nameOf);
  useEffect(() => () => making.current?.abort(), []);
  useEffect(() => {
    const url = step?.url;
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [step?.url]);

  // What was just made is brought up to the eye, wherever the list had been scrolled to.
  useEffect(() => { if (step?.file) done.current?.scrollIntoView({ block: 'start' }); }, [step?.file]);

  async function make() {
    director.stop();
    const stop = new AbortController();
    making.current = stop;
    setNote('');
    setStep({ name: 'making', done: 0 });
    try {
      const file = await makeShowVideo({ items: picked, family: familyNow().name, silent: state.silent, signal: stop.signal, onProgress: done => { if (!stop.signal.aborted) setStep({ name: 'making', done }); } });
      setStep({ name: 'ready', file, url: URL.createObjectURL(file) });
    } catch (e) {
      setStep(null);
      if (e.name !== 'AbortError') setNote('This device couldn’t make the video. You can still send one story as a picture.');
    }
  }
  async function send(file) { setNote(SENT[await shareFile(file, 'News from home')]); }
  async function picture() {
    setNote('Making the picture.');
    try { const file = await storyPicture(story, story.by === 'desk' ? '' : `From ${nameOf(story.by)}`); setStep({ name: 'picture', file, url: URL.createObjectURL(file) }); setNote(''); }
    catch { setNote('The picture didn’t come out. Please try once more.'); }
  }
  const cancel = () => { making.current?.abort(); setStep(null); };

  return (
    <div className="send">
      <h3>Send it to someone</h3>
      {!step && (
        <>
          {all.length > 0 && videoKind() && <button type="button" className="btn primary" onClick={() => { setLeft([]); setNote(''); setStep({ name: 'choose' }); }}>Send tonight’s news</button>}
          {!all.length && <p className="note">Nothing from tonight can be sent out. It stays in the family.</p>}
          {story && (mayLeave(story) ? <button type="button" className="btn" onClick={picture}>Send this story as a picture</button> : <p className="note">This one stays in the family.</p>)}
        </>
      )}
      {step?.name === 'choose' && (
        <>
          <p role="status">{picked.length ? `${picked.length === 1 ? '1 story' : `${picked.length} stories`}, about ${listed(who)}. Leave one out?` : 'You’ve left them all out.'}</p>
          <ul className="send-list">
            {all.map(s => {
              const out = left.includes(s.id);
              return <li key={s.id}><button type="button" className="btn row" aria-pressed={out} onClick={() => setLeft(out ? left.filter(x => x !== s.id) : [...left, s.id])}><b>{s.headline}</b><small>{out ? 'Left out. Tap to put it back.' : 'Tap to leave it out.'}</small></button></li>;
            })}
          </ul>
          <button type="button" className="btn primary" disabled={!picked.length} onClick={make}>Make the video</button>
          <button type="button" className="btn" onClick={cancel}>Not now</button>
        </>
      )}
      {step?.name === 'making' && (
        <>
          <p role="status">{step.done < .1 ? 'Getting the pictures and voices.' : 'Making your video. Please keep this page open.'}</p>
          <progress value={step.done} max="1" aria-label="How much of the video is made" />
          <button type="button" className="btn" onClick={cancel}>Stop making it</button>
        </>
      )}
      {(step?.name === 'ready' || step?.name === 'picture') && (
        <>
          <p role="status" ref={done}>{step.name === 'ready' ? 'Your video is ready.' : 'Your picture is ready.'}</p>
          {step.name === 'ready' ? <video className="send-look" src={step.url} controls muted playsInline /> : <img className="send-look" src={step.url} alt={`The news picture: ${story?.headline ?? ''}`} />}
          {/* Sharing needs a fresh tap. */}
          <button type="button" className="btn primary big" onClick={() => send(step.file)}>Share it</button>
          <button type="button" className="btn" onClick={() => { setStep(null); setNote(''); }}>Done</button>
        </>
      )}
      {note && <p className="note" role="status">{note}</p>}
    </div>
  );
}

export default function Tv({ state, app, card }) {
  const show = useShow();
  const [said, setSaid] = useState('');
  useEffect(() => { setSaid(''); }, [show.story?.id]);
  // Back from a card opened over the news, the ending is still up: the evening does not begin again.
  useEffect(() => { if (director.get().at === 'off' && !card.resumed) startEvening({ cold: card.cold }); }, []);

  const items = tonight(state);
  const { story, tape } = show;
  const onAir = ['story', 'replay'].includes(show.at) && story;
  const about = onAir && !tape ? story.people.find(id => id !== state.viewer && id !== 'desk') : null;

  function answer(kind) {
    react(story.id, kind);
    voice.cue(kind);
    app.mark(kind);
    setSaid(`${reactions.kinds[kind]}. Saved for ${nameOf(story.by === 'desk' ? story.people[0] : story.by)}.`);
  }
  // Said out loud: "laugh at that", "scold him".
  useEffect(() => {
    if (card.kind && onAir && !tape && kindsFor(story, reactions).includes(card.kind)) answer(card.kind);
  }, [card.kind, card.stamp]);

  return (
    <>
      <button type="button" className="btn primary more" onClick={app.closeMore}>Back to the TV</button>
      {about && <button type="button" className="btn" onClick={() => app.open('person', { person: about })}><Icon name="phone" size={24} />Call {nameOf(about)}</button>}

      {onAir && !tape && (
        <>
          <h3>Answer this</h3>
          <div className="choices">{kindsFor(story, reactions).map(k => <button type="button" key={k} className="btn small" onClick={() => answer(k)}><Sticker kind={k} size={28} />{reactions.kinds[k]}</button>)}</div>
          {said && <p className="note" role="status">{said}</p>}
        </>
      )}

      {familyNow(state).key === 'raichand' && <button type="button" className="btn" onClick={() => { app.closeMore(); app.open('tv', { big: true }); }}><Icon name="play" size={24} />Watch the big show</button>}

      <div className="extra">
      <h3>On tonight</h3>
      {items.length ? (
        <ol className="tonight">
          {items.map(({ story: s, why }) => (
            <li key={s.id}><button type="button" className="btn row" aria-current={story?.id === s.id ? 'true' : undefined} onClick={() => director.play(s)}><b>{s.headline}</b><small>{why}</small></button></li>
          ))}
        </ol>
      ) : <p>Nothing new yet. A quiet evening is a good time to call.</p>}

      <h3>Who do you want to hear?</h3>
      <p className="note">Tara always reads the news.</p>
      <div className="choices">
        {Object.entries(PRESENTERS).filter(([id]) => id !== 'tara').map(([id, p]) => {
          const on = !state.silent.includes(id);
          return <button type="button" key={id} className="btn small" aria-pressed={on} onClick={() => set({ silent: on ? [...state.silent, id] : state.silent.filter(x => x !== id) })}>{p.name}: {on ? 'on' : 'off'}</button>;
        })}
      </div>

      </div>

      <Send state={state} story={onAir && !tape ? story : null} />
      <button type="button" className="btn" onClick={() => app.open('radio')}><Icon name="radio" size={24} />Turn on the radio</button>
      <Why why={card.why} />
      <a className="note" href="/photos/CREDITS.txt" target="_blank" rel="noreferrer">Photo credits</a>
    </>
  );
}
