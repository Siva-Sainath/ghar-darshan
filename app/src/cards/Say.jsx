import { useEffect, useRef, useState } from 'react';
import { ownFor, sharePicture, addNote, remoteWriter, hearClip, nameOf, membersOf, familyNow, consentOf, storiesOf, sayYes, borrowSeat, director, voice, settle } from '../state/store.js';
import { useHome, askReady } from '../state/sync.js';
import { toldFor } from '../state/telling.js';
import { mayAir, concerned } from '../core/bulletin.js';
import { checkPicture } from '../core/share.js';
import { touches, suggest, named, outgoing, readyLines, tonguesFor } from '../core/audience.js';
import Recorder from '../ui/Recorder.jsx';
import { shrink } from '../ui/photo.js';
import Icon from '../ui/Icon.jsx';
import Face from '../ui/Face.jsx';
import How from './How.jsx';
import { TONGUES, tongueIn } from '../core/tongues.js';
import './cards.css';

const list = n => (n.length < 2 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`);
const names = ids => list(ids.map(nameOf));

// What you kept to yourself. It has its own place on this phone, apart from everything the family shares.
const keptKey = (state) => `ghar-kept-v1:${familyNow(state).key}:${state.viewer}`;
const readKept = key => { try { return JSON.parse(localStorage.getItem(key)) ?? []; } catch { return []; } };
const writeKept = (key, items) => { try { localStorage.setItem(key, JSON.stringify(items.slice(0, 10))); return true; } catch { return false; } };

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

// The steps a line goes through. One lights up only when it has really happened.
function Steps({ steps }) {
  return (
    <ol className="steps" aria-label="What has happened to it">
      {steps.map(([label, done]) => <li key={label} className={done ? 'done' : ''}><span aria-hidden="true">{done ? '✓' : '·'}</span>{label}<span className="sr-only">{done ? ', done' : ', not done'}</span></li>)}
    </ol>
  );
}

// For a line to everyone: heard, written, checked, and then really put into the languages this family listens in.
function News({ state, id, how, worded }) {
  const result = state.read[id], story = storiesOf(state).find(x => x.id === `m-${id}`), members = membersOf(state);
  const hearers = story ? members.filter(m => mayAir(story, [m.id], members, consentOf(state))) : [];
  const [told, setTold] = useState(null);
  const ready = hearers.length > 0;
  useEffect(() => {
    if (!ready) return;
    let live = true;
    (async () => {
      const done = [];
      for (const tongue of tonguesFor(state.prefs)) {
        const who = hearers.find(m => state.prefs[m.id]?.tongue === tongue) ?? hearers[0];
        const out = await toldFor(story, { ...state, viewer: who.id, prefs: { ...state.prefs, [who.id]: { ...state.prefs[who.id], tongue } } });
        if (out.tongue === tongue) done.push(TONGUES[tongue].name);
      }
      if (live) setTold(done);
    })();
    return () => { live = false; };
  }, [ready, story?.id]);
  // With no reader, the words were only quoted and checked here.
  const quoted = Boolean(story && !story.means && story.source);
  return (
    <>
      <Steps steps={[
        [how, true],
        [quoted ? 'Quoted' : 'Written', Boolean(story)],
        // With no words there was nothing to check.
        ['Checked', Boolean(worded && result && result.kind !== 'unread')],
        [toldIn(told?.length ? told : tonguesFor(state.prefs).map(t => TONGUES[t].name)), Boolean(told?.length)],
      ]} />
      {quoted && <p className="note" role="status">The reader could not be reached. This phone checked your words and will say them as they are.</p>}
      {ready && !told && <p className="note" role="status">Putting it into other languages.</p>}
      {told?.length > 0 && <p className="note">Ready in {list(told)}.</p>}
      {told?.length === 0 && <p className="note" role="status">It could not be put into other languages just now. It will be heard in English.</p>}
    </>
  );
}

const toldIn = names => (names.length === 1 ? `Told in ${names[0]}` : `Told in ${names.length} languages`);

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
    borrowSeat(other.id);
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
      {busy && <p role="status">One moment. This app is saying it in your voice.</p>}
      {made === 'no' && <p role="status">That didn’t come out right just now. Your family will hear your real recording.</p>}
      {made?.clip && <><p lang={to}>“{made.text}”</p><audio controls autoPlay src={made.clip} aria-label={`You, in ${TONGUES[to].name}`} /></>}
    </div></section>
  );
}

const WHY = { health: 'This is about health.', money: 'This is about money.', marriage: 'This is about marriage.', 'a quarrel': 'This sounds like a quarrel.', 'a private number': 'This has a private number or code in it.', 'something private': 'This sounds private.' };

// Say it, choose who hears it, and see what was done with it.
export default function Say({ state, app, card }) {
  const [step, setStep] = useState('ready');
  // The line in hand: its words, how they came, and the recording if there is one.
  const [draft, setDraft] = useState(null);
  const [typed, setTyped] = useState('');
  // The reader's answer: undefined while it is being asked, null when there is none.
  const [reader, setReader] = useState(null);
  const [mode, setMode] = useState(null), [person, setPerson] = useState(null);
  const [out, setOut] = useState(null);
  // A picture can go with your voice, so the TV has something to show while you talk.
  const [photo, setPhoto] = useState(null), [note, setNote] = useState('');
  // Off until the person speaking says yes to it.
  const [own, setOwn] = useState(false);
  const [kept, setKept] = useState(() => readKept(keptKey(state)));
  const asking = useRef(0), top = useRef(null);
  // Something that was waiting for a yes, while it is being sent from here.
  const waiting = useRef(null);
  const { ready } = useHome();
  useEffect(() => { askReady(); }, []);
  const members = membersOf(state), me = members.find(m => m.id === state.viewer), others = members.filter(m => m.id !== state.viewer);
  // Each new step starts at its top.
  useEffect(() => { top.current?.closest('.card-body')?.scrollTo(0, 0); }, [step]);

  async function choose(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { setPhoto(await shrink(f)); setNote(''); } catch { setNote('That one didn’t open. Try another picture.'); }
  }
  // Opened with something already in hand, as at the end of a call: go straight to who should hear it.
  // Each opening is a new card, so the same words asked again are asked again.
  useEffect(() => {
    const words = card?.words?.trim() ?? '';
    waiting.current = card?.held ?? null;
    if (!words && !card?.clip && !card?.photo) return;
    asking.current++;
    setPhoto(card.photo ?? null); setTyped(''); setOut(null); setOwn(false);
    // A recording with no words is written down first, as one made here is.
    if (!words && card.clip) heard({ clip: card.clip, seconds: card.seconds });
    else decide({ words, how: card.how ?? 'Heard', clip: card.clip, seconds: card.seconds, pick: card.pick });
  }, [card]);
  // The words are here. Nothing goes to the family until a choice is made.
  function decide(line) {
    const words = line.words.trim(), turn = ++asking.current;
    setDraft({ ...line, words }); setMode(line.pick ?? null); setNote(''); setStep('who');
    setPerson(card?.from && card.from !== state.viewer && !named(words, null, members, state.viewer).includes(card.from) ? card.from : null);
    // Words this phone already knows are private are not sent anywhere to be read.
    if (!words || touches(words)) return setReader(null);
    setReader(undefined);
    remoteWriter({ text: words, asked: card?.ask }, me).then(a => turn === asking.current && setReader(a));
  }
  async function heard({ clip, seconds }) {
    setStep('writing');
    const turn = ++asking.current;
    const { words, by } = await hearClip(clip);
    if (turn === asking.current) decide({ words, how: 'Heard', clip, seconds, wrote: by });
  }
  function write(e) {
    e.preventDefault();
    const words = typed.trim();
    if (!words && !photo && !draft?.clip) return setNote('Say it, type it or add a picture first.');
    // A recording stays with its own words. Changed words are a new line.
    const same = draft?.clip && (!draft.words || draft.words === words);
    decide({ words, how: same && draft.words ? 'Heard' : 'Typed', ...(same && { clip: draft.clip, seconds: draft.seconds, wrote: draft.wrote }) });
  }
  function again() {
    asking.current++;
    waiting.current = null;
    setStep('ready'); setDraft(null); setTyped(''); setOut(null); setPhoto(null); setNote('');
  }

  const about = draft ? named(draft.words, reader, members, state.viewer) : [];
  const hint = draft && reader !== undefined ? suggest({ words: draft.words, reader }) : null;
  const picked = mode ?? hint?.to ?? null;

  function send() {
    const way = outgoing({ ...draft, mode: picked, person, photo: photo ?? undefined, own, asked: card?.ask });
    if (!way) return;
    let sent = { ok: true };
    if (way.path === 'keep') {
      const items = [{ id: Date.now().toString(36), at: Date.now(), ...way.thing }, ...kept];
      sent.kept = writeKept(keptKey(state), items);
      setKept(items.slice(0, 10));
    } else if (way.path === 'note') {
      const check = checkPicture({ from: state.viewer, to: way.thing.to, words: way.thing.text, people: members });
      sent = check.ok ? { ok: true, kept: addNote(way.thing) } : check;
    } else sent = sharePicture({ ...way.thing });
    if (!sent.ok) return setNote(sent.about ? `That’s big news about ${names(sent.about)}. They should be the one to tell it. You can still send it to one person.` : sent.why);
    if (waiting.current) { settle(waiting.current); waiting.current = null; }
    voice.cue('ping');
    setOut({ mode: picked, to: way.thing.to, words: way.thing.words ?? way.thing.text, id: sent.picture?.id, hide: sent.hide, kept: sent.kept, how: draft.how, clip: draft.clip });
    setStep('done'); setNote('');
  }
  function forget(id) {
    const items = kept.filter(x => x.id !== id);
    writeKept(keptKey(state), items);
    setKept(items);
  }

  // What you said last to everyone, and who has listened to it since.
  const mine = state.pictures.filter(p => p.from === state.viewer && p.clip && p.to === 'all').sort((a, b) => b.at - a.at);
  const mineNow = step === 'done' ? mine.find(p => p.id === out.id) : mine[0];
  const picture = photo && <img className="picked" src={photo} alt="The picture that goes with your words" />;
  const alert = note && <p className="announce" role="alert">{note}</p>;

  if (step === 'writing') return <div className="say" ref={top}><Steps steps={[['Heard', false], ['Written', false], ['Checked', false], [toldIn(tonguesFor(state.prefs).map(t => TONGUES[t].name)), false]]} /><p className="huge-text" role="status">One moment. I’m writing it down.</p></div>;

  if (step === 'who') return (
    <div className="say" ref={top}>
      {draft.words ? <p className="huge-text">“{draft.words}”</p>
        : <p className="huge-text" role="status">{draft.clip ? 'Your words could not be written down. Your voice is safe here.' : 'A picture, with no words.'}</p>}
      {picture}
      {draft.clip && <audio controls src={draft.clip} aria-label="Hear what you said" />}
      <section>
        <h3 id="who-hears">Who should hear this?</h3>
        {!hint && <p className="note" role="status">One moment. This app is reading it.</p>}
        {hint?.to === 'one' && <p className="slip found" role="status">{WHY[hint.why]} One person may be better.</p>}
        <div className="hears" role="group" aria-labelledby="who-hears">
          {[['all', 'Everyone', 'It can go on TV'], ['one', 'One person', 'Private, never on TV'], ['keep', 'Keep it with me', 'Stays on this phone']].map(([id, label, means]) => <button type="button" key={id} className="btn" aria-pressed={picked === id} onClick={() => { setMode(id); setNote(''); }}><b>{label}</b><small>{means}</small></button>)}
        </div>
        {picked === 'one' && (
          <>
            <div className="choices" role="group" aria-label="Which person">
              {others.map(p => <button type="button" key={p.id} className="btn chip small" aria-pressed={person === p.id} onClick={() => setPerson(p.id)}><Face id={p.id} size={32} />{p.name}</button>)}
            </div>
            {about.length > 0 && <p className="note">This names {names(about)}. Pick {about.length > 1 ? 'one of them' : nameOf(about[0])} only if it is a message for them.</p>}
          </>
        )}
      </section>
      {alert}
      <div className="say-main"><button type="button" className="btn primary big" disabled={!picked || (picked === 'one' && !person)} onClick={send}>
        {picked === 'all' ? 'Send to everyone' : picked === 'keep' ? 'Keep it on this phone' : picked === 'one' ? (person ? `Send to ${nameOf(person)}` : 'Pick a person') : 'Choose who hears it'}
      </button></div>
      <div className="say-row">
        <button type="button" className="quiet-link" onClick={() => { setTyped(draft.words); setStep('ready'); }}>{draft.words ? 'Change the words' : 'Type what you said'}</button>
        <button type="button" className="quiet-link" onClick={again}>Start again</button>
      </div>
    </div>
  );

  if (step === 'done') return (
    <div className="say" ref={top}>
      <p className="huge-text" role="status"><b>{out.mode === 'all' ? out.clip ? 'Thank you. Your family can hear you now.' : 'Thank you. Your family has it now.' : out.mode === 'one' ? `Left for ${nameOf(out.to)}. Only ${nameOf(out.to)} gets it.` : 'Kept. It is only on this phone.'}</b></p>
      {out.words && <p className="huge-text">“{out.words}”</p>}
      {out.mode === 'all' && out.id && <News key={`news-${out.id}`} state={state} id={out.id} how={out.how} worded={Boolean(out.words)} />}
      {out.mode === 'one' && <><Steps steps={[[out.how, true], ['Checked', Boolean(out.words)], [`Left for ${nameOf(out.to)}`, true]]} /><p className="note">It is not on TV and nobody else is told. {nameOf(out.to)} finds it under “Left for you”.</p></>}
      {out.mode === 'keep' && <><Steps steps={[[out.how, true], ['Kept on this phone', out.kept !== false]]} /><p className="note">Your family does not get it. Nothing goes on TV.</p></>}
      {out.hide?.length > 0 && <p className="note">{names(out.hide)} won’t see it, because it’s about them.</p>}
      {out.mode === 'all' && out.id && <OnTv state={state} app={app} id={out.id} />}
      {mineNow?.own && mineNow.words && <InMyVoice key={mineNow.id} p={mineNow} />}
      {out.mode === 'all' && mineNow && <><Listened p={mineNow} /><audio controls src={mineNow.clip} aria-label="Hear what you said" /></>}
      {out.kept === false && <p>This browser is full. It stays only until you close the page.</p>}
      <div className="say-main"><button type="button" className="btn primary big" onClick={again}>Say one more thing</button></div>
    </div>
  );

  return (
    <div className="say" ref={top}>
      {card?.ask ? <><p className="by">{card.from ? `${nameOf(card.from)} wants to know` : 'A question for you'}</p><p className="huge-text"><b>{card.ask}</b></p></> : <p className="huge-text">Tell us anything. What you ate, or what you remembered today.</p>}
      {picture}
      <div className="say-main"><Recorder main label="Start talking" onDone={heard} /></div>
      <p className="by">Talk for up to 30 seconds. The recording goes to Sarvam to be written down, and to be said in other languages if you tick that below. After that it goes only to who you choose.</p>
      <section>
        <h3>No mic? Tap a line</h3>
        <div className="ready-lines">{readyLines(familyNow(state).id, state.viewer).map(line => <button type="button" key={line} className="btn" onClick={() => decide({ words: line, how: 'Picked' })}>{line}</button>)}</div>
      </section>
      <form className="type-it" onSubmit={write}>
        <textarea aria-label="Or type it" placeholder="Or type it" rows="2" maxLength={400} value={typed} onChange={e => { setTyped(e.target.value); setNote(''); }} />
        <button type="submit" className="btn">Next</button>
      </form>
      <label className="btn file"><Icon name="photo" size={24} />{photo ? 'Another picture' : 'Add a picture'}<input type="file" accept="image/*" onChange={choose} /></label>
      <label className="check"><input type="checkbox" checked={own} onChange={e => setOwn(e.target.checked)} /><span>Say it in my voice to those who speak another language<small>Sarvam makes it from this recording. It’s used for this message only.</small></span></label>
      {alert}
      {ready && <button type="button" className="quiet-link" onClick={() => app.open('anywhere')}>Send news from anywhere</button>}
      {kept.length > 0 && (
        <section>
          <h3>Only on this phone</h3>
          {kept.map(k => (
            <div className="slip mine" key={k.id}><div>
              {k.words && <p>“{k.words}”</p>}
              {k.photo && <img className="picked" src={k.photo} alt="A picture you kept" />}
              {k.clip && <audio controls src={k.clip} aria-label="Hear what you kept" />}
              <button type="button" className="btn small" onClick={() => forget(k.id)}>Delete</button>
            </div></div>
          ))}
        </section>
      )}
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
