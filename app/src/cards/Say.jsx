import { useState } from 'react';
import { ownFor, sharePicture, hearClip, nameOf, membersOf, consentOf, storiesOf, sayYes, watchAs, director, voice } from '../state/store.js';
import { mayAir, concerned } from '../core/bulletin.js';
import Recorder from '../ui/Recorder.jsx';
import { shrink } from '../ui/photo.js';
import Icon from '../ui/Icon.jsx';
import Face from '../ui/Face.jsx';
import How from './How.jsx';
import { TONGUES, tongueIn } from '../core/tongues.js';
import './cards.css';

const names = ids => { const n = ids.map(nameOf); return n.length < 2 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`; };

// Who has listened to you. This is how you know you were heard.
function Listened({ p }) {
  const heard = p.heardBy ?? [];
  if (!heard.length) return <p className="slip">Nobody has listened yet. Their names will show here.</p>;
  return (
    <div className="slip listened" role="status">
      <span className="their-faces">{heard.map(id => <Face key={id} id={id} size={56} />)}</span>
      <p><b>{names(heard)} listened to you.</b></p>
    </div>
  );
}

// What became of it, in plain words.
function OnTv({ state, app, id }) {
  const result = state.read[id];
  if (!result) return <p className="slip" role="status">One moment. Tara is reading it.</p>;
  const story = storiesOf(state).find(x => x.id === `m-${id}`), members = membersOf(state);
  const said = state.pictures.find(p => p.id === id);
  const slip = (words, more) => <div className="slip" role="status"><div><p><b>{words}</b></p>{more}<How result={result} spoken={Boolean(said?.clip)} words={said?.words} wrote={said?.wrote} /></div></div>;
  if (result.kind === 'unread') return slip('Tara hasn’t been able to read this yet. It stays off TV until she does.');
  if (result.kind === 'refused') return slip(result.why);
  if (result.why === 'no-words') return slip('Tara couldn’t write down your words. So this stays off TV.');
  if (result.kind === 'unsure' && story) return slip(`Tara isn’t sure who “${story.unsure.join('” and “')}” is. So this stays off TV.`);
  if (!story) return slip('This stays in the family. It isn’t on TV.');
  if (story.sensitive && !concerned(story).every(p => state.yes[story.id]?.includes(p))) {
    const them = concerned(story);
    if (!them.includes(state.viewer)) return slip(`This is big news about ${names(them)}. ${names(them)} ${them.length > 1 ? 'decide' : 'decides'} if it goes on TV.`);
    return slip('This is your big news. It goes on TV only if you say yes.', <button type="button" className="btn primary" onClick={() => sayYes(story.id, state.viewer)}>Yes, tell them</button>);
  }
  const other = members.find(m => m.id !== state.viewer && mayAir(story, [m.id], members, consentOf(state)));
  if (!other) return slip('This stays in the family. It isn’t on TV.');
  // You never see news about yourself, so you watch it from someone else's seat.
  function see() {
    voice.unlock();
    watchAs(other.id);
    app.open('tv');
    director.play(story, { justIn: true });
    app.say(`You are now ${other.name}.`);
  }
  return slip('This is on tonight’s TV', <><p>{story.headline}</p><p>{story.anchor}</p><button type="button" className="btn primary" onClick={see}>See it on TV</button></>);
}

// Your own message, in another language, still in your voice. You hear it here first.
function InMyVoice({ p }) {
  const [to, setTo] = useState(''), [made, setMade] = useState(null), [busy, setBusy] = useState(false);
  const from = tongueIn(p.words);
  async function hear(id) {
    setTo(id); setMade(null); setBusy(true);
    setMade(await ownFor(p, id) ?? 'no'); setBusy(false);
  }
  return (
    <section className="slip mine"><div>
      <p><b>Hear yourself in another language</b></p>
      <label className="field"><span className="sr-only">Language</span>
        <select value={to} onChange={e => hear(e.target.value)}><option value="" disabled>Pick a language</option>{Object.entries(TONGUES).filter(([id]) => id !== from).map(([id, t]) => <option key={id} value={id}>{t.name}</option>)}</select></label>
      {busy && <p role="status">One moment. Sarvam is saying it in your voice.</p>}
      {made === 'no' && <p role="status">That didn’t come out right just now. Your family will hear your real recording.</p>}
      {made?.clip && <><p lang={to}>“{made.text}”</p><audio controls autoPlay src={made.clip} aria-label={`You, in ${TONGUES[to].name}`} /></>}
    </div></section>
  );
}

// Your own voice, to everyone. Sarvam writes down the words too, for anyone who can't listen just now.
export default function Say({ state, app, card }) {
  const [step, setStep] = useState('ready');
  const [out, setOut] = useState(null);
  // A picture can go with your voice, so the TV has something to show while you talk.
  const [photo, setPhoto] = useState(null), [note, setNote] = useState('');
  // Off until the person speaking says yes to it.
  const [own, setOwn] = useState(false);
  async function choose(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { setPhoto(await shrink(f)); setNote(''); } catch { setNote('That one didn’t open. Try another picture.'); }
  }
  async function heard({ clip, seconds }) {
    setStep('writing');
    const { words, by } = await hearClip(clip);
    const sent = sharePicture({ photo: photo ?? undefined, words, clip, seconds, own, asked: card?.ask, wrote: by });
    if (sent.ok) setPhoto(null);
    setOut(sent.ok ? { words, id: sent.picture.id, kept: sent.kept } : { why: sent.about ? `That’s big news about ${names(sent.about)}. They should be the one to tell it.` : sent.why });
    setStep('done');
  }
  // What you said last, and who has listened to it since.
  const mine = state.pictures.filter(p => p.from === state.viewer && p.clip && p.to === 'all').sort((a, b) => b.at - a.at);
  const mineNow = step === 'done' ? mine.find(p => p.id === out.id) : mine[0];
  if (step === 'writing') return <p className="huge-text" role="status">One moment. I’m writing it down.</p>;
  if (step === 'done') return (
    <div className="say">
      <p className="huge-text" role="status"><b>{out.why ?? 'Thank you. Your family can hear you now.'}</b></p>
      {out.words && <p className="huge-text">“{out.words}”</p>}
      {out.id && <OnTv state={state} app={app} id={out.id} />}
      {mineNow?.own && mineNow.words && <InMyVoice key={mineNow.id} p={mineNow} />}
      {mineNow && <><Listened p={mineNow} /><audio controls src={mineNow.clip} aria-label="Hear what you said" /></>}
      {out.kept === false && <p>This browser is full. It stays only until you close the page.</p>}
      <div className="say-main"><button type="button" className="btn primary big" onClick={() => setStep('ready')}>{out.why ? 'Say something else' : 'Say one more thing'}</button></div>
    </div>
  );
  return (
    <div className="say">
      {card?.ask ? <><p className="by">{card.from ? `${nameOf(card.from)} wants to know` : 'A question for you'}</p><p className="huge-text"><b>{card.ask}</b></p></> : <p className="huge-text">Tell us anything. What you ate, or what you remembered today.</p>}
      {photo && <img className="picked" src={photo} alt="The picture that goes with your words" />}
      <div className="say-main"><Recorder main label="Start talking" onDone={heard} /></div>
      <label className="btn file"><Icon name="photo" size={24} />{photo ? 'Another picture' : 'Add a picture'}<input type="file" accept="image/*" onChange={choose} /></label>
      <label className="check"><input type="checkbox" checked={own} onChange={e => setOwn(e.target.checked)} /><span>Say it in my voice to those who speak another language<small>Sarvam makes it from this recording. It’s used for this message only.</small></span></label>
      {note && <p className="note" role="alert">{note}</p>}
      <p className="by">Talk for up to 30 seconds. The recording goes to Sarvam to be written down, and to be said in other languages if you ticked that. We keep it only on this device.</p>
      {mineNow && (
        <section>
          <h3>Last time you said</h3>
          {mineNow.words && <p className="huge-text">“{mineNow.words}”</p>}
          <audio controls src={mineNow.clip} aria-label="Hear what you said last time" />
          <Listened p={mineNow} />
        </section>
      )}
    </div>
  );
}
