// Your turn in the big show. It asks what happened over the picture and takes it from there: say it, type it, add a
// photo or send it from your phone, then "Who should hear this?". The show waits, nothing typed is lost, and there is
// always a way on.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { director, voice, hearClip, membersOf, familyNow, consentOf, storiesOf, sayYes, removePicture, nameOf, canAir, needsOf } from '../state/store.js';
import { useHome, showMine } from '../state/sync.js';
import { sendLine, readDraft, saveDraft } from '../state/saying.js';
import { readyLines, became } from '../core/audience.js';
import { TURN_MS } from '../core/director.js';
import { useShow } from './OnAir.jsx';
import WhoHears, { useReader } from './WhoHears.jsx';
import Recorder from './Recorder.jsx';
import Anywhere from '../cards/Anywhere.jsx';
import Icon from './Icon.jsx';
import { shrink } from './photo.js';

const SECONDS = TURN_MS / 1000;
// Three to tap, for anyone without a microphone.
const lines = (family, viewer) => [...new Set([...readyLines(family, viewer), ...readyLines(), 'I watered the tulsi and told it all my news.'])].slice(0, 3);

// The seconds left, as a ring that runs down and a number.
function Ring() {
  const [left, setLeft] = useState(SECONDS);
  useEffect(() => { const t = setInterval(() => setLeft(n => Math.max(1, n - 1)), 1000); return () => clearInterval(t); }, []);
  return (
    <span className="ring" aria-hidden="true">
      <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" /><circle className="run" cx="20" cy="20" r="17" pathLength="100" style={{ animationDuration: `${SECONDS}s` }} /></svg>
      <b>{left}</b>
    </span>
  );
}

// `handed` is what was said to the home's own microphone during your turn.
export default function YourTurn({ state, app, handed }) {
  const show = useShow(), { ready } = useHome();
  const members = membersOf(state), me = members.find(m => m.id === state.viewer);
  const [view, setView] = useState('choose');
  const [draft, setDraft] = useState(readDraft);
  const [typed, setTyped] = useState(draft?.words ?? '');
  const [reader, read] = useReader(me);
  const [mode, setMode] = useState(null), [person, setPerson] = useState(null);
  const [note, setNote] = useState(''), [sentId, setSentId] = useState(null);
  const box = useRef(null), asked = useRef(0);
  useEffect(() => () => { asked.current++; }, []);
  // Each view is read from its top by a screen reader, and the keyboard starts inside it.
  useEffect(() => { if (!box.current.contains(document.activeElement)) box.current.focus(); box.current.scrollTop = 0; }, [view]);
  // When it goes, the keyboard is left on Next and not nowhere.
  useLayoutEffect(() => {
    const panel = box.current;
    return () => { if (panel.contains(document.activeElement)) document.querySelector('.tvwords .choices .btn')?.focus(); };
  }, []);
  // Tara stops talking while you do.
  useEffect(() => { if (view !== 'record') return; voice.hold(); return voice.release; }, [view]);

  function go(next) {
    director.hold();
    asked.current++;
    setNote('');
    setView(next);
  }
  const later = () => director.goOn();
  function decide(line) {
    const words = line.words.trim(), next = { words, how: line.how, clip: line.clip, seconds: line.seconds, wrote: line.wrote, photo: draft?.photo };
    go('who');
    setDraft(next); setTyped(words); setMode(null); setPerson(null);
    saveDraft(next);
    read(words);
  }
  useEffect(() => {
    if (!handed) return;
    if (handed.words) decide({ words: handed.words, how: handed.how ?? 'Typed' });
    app.taken();
  }, [handed?.stamp]);
  async function heard({ clip, seconds }) {
    const spoken = { words: '', how: 'Heard', clip, seconds, photo: draft?.photo };
    setDraft(spoken); saveDraft(spoken);
    go('writing');
    const turn = asked.current;
    const { words, by } = await hearClip(clip);
    if (turn === asked.current) decide({ ...spoken, words, wrote: by });
  }
  // A photo from the camera or the gallery goes with whatever is said or typed, or on its own.
  async function choose(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const photo = await shrink(f), words = typed.trim();
      const next = draft ? { ...typedLine(words || draft.words), photo } : { words, how: 'Typed', photo };
      setDraft(next); saveDraft(next); setNote('');
    } catch { setNote('That one didn’t open. Try another picture.'); }
  }
  // A recording stays with its own words. Changed words are a new line.
  const typedLine = words => (draft?.clip && (!draft.words || draft.words === words) ? { ...draft, words, how: draft.words ? 'Heard' : 'Typed' } : { words, how: 'Typed', photo: draft?.photo });
  function change(e) {
    const words = e.target.value;
    setTyped(words); setNote('');
    saveDraft(words.trim() ? typedLine(words.trim()) : draft?.clip ? draft : draft?.photo ? { words: '', how: 'Typed', photo: draft.photo } : null);
  }
  function write(e) {
    e.preventDefault();
    if (!typed.trim() && !draft?.clip && !draft?.photo) return setNote('Type it first, or tap a line below.');
    decide(typedLine(typed.trim()));
  }
  function send(picked) {
    const sent = sendLine({ draft, mode: picked, person, photo: draft.photo });
    if (!sent.ok) return sent.why && setNote(sent.why);
    voice.cue('ping');
    saveDraft(null);
    if (picked === 'all') { setSentId(sent.picture.id); return setView('sending'); }
    app.say(picked === 'one' ? `Thank you. Only ${nameOf(person)} gets it.` : 'Thank you. It is kept on this phone only.');
    later();
  }
  // The same line again, with different words. The first go is taken back.
  function rewrite() {
    removePicture(sentId);
    setSentId(null);
    saveDraft(draft);
    setView('type');
  }

  // Sent to everyone: once it has been read it breaks in, or says why it stays off.
  const result = sentId && state.read[sentId];
  const out = result ? became({ result, story: storiesOf(state).find(x => x.id === `m-${sentId}`), viewer: state.viewer, members, consent: consentOf(state) }) : null;
  useEffect(() => { if (out?.story) showMine(out.story); }, [out?.story?.id]);

  // Escape steps back, then means Later. It is caught first, or it would close the whole set.
  useEffect(() => {
    const escape = e => {
      if (e.key !== 'Escape' || !box.current.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      if (view === 'choose' || view === 'sending') later(); else go('choose');
    };
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, [view]);
  // Somebody finding their way by keyboard is not rushed.
  const keys = e => { if (e.key === 'Tab') director.hold(); };

  const counting = show.turn === 'open' && !show.speaker && !needsOf(state).waits;
  const carryOn = (label = 'Later') => <button type="button" className="quiet-link" onClick={later}>{label}</button>;
  const back = <button type="button" className="quiet-link" onClick={() => go('choose')}>Other ways</button>;
  const tap = (
    <section>
      <h3>No mic? Tap a line</h3>
      <div className="ready-lines">{lines(familyNow(state).id, state.viewer).map(line => <button type="button" key={line} className="btn" onClick={() => decide({ words: line, how: 'Picked' })}>{line}</button>)}</div>
    </section>
  );
  const words = draft?.words ? <p className="huge-text">“{draft.words}”</p>
    : draft?.clip && <p className="huge-text">{view === 'choose' ? 'Your recording is still here.' : 'Your words could not be written down. Your voice is safe here.'}</p>;
  const picture = draft?.photo && <img className="picked" src={draft.photo} alt="The picture that goes with your news" />;
  const alone = draft?.photo && !draft.words && !draft.clip;
  // A recording that was left before it was written down is written down now.
  const finish = () => (draft.clip && !draft.words ? heard(draft) : decide(draft));

  return (
    <div className="yourturn" ref={box} tabIndex={-1} role="dialog" aria-labelledby="your-turn" onKeyDown={keys}>
      <div className="turn-head">
        <h2 id="your-turn">What happened today?</h2>
        {counting && <Ring />}
      </div>
      {counting && <p className="sr-only">The show carries on by itself in a few seconds, unless you choose.</p>}
      {show.waiting.some(s => canAir(state, s)) && <p className="slip found" role="status">News from home has come in. It plays after your turn.</p>}
      <div className="say">
        {view === 'choose' && (
          <>
            {note && <p className="announce" role="alert">{note}</p>}
            {draft && <><p role="status">{alone ? 'Your photo is ready. Say or type what it is, or send it as it is.' : 'You were telling this.'}</p>{picture}{words}<div className="say-main"><button type="button" className="btn primary big" onClick={finish}>{alone ? 'Send just the photo' : 'Finish it'}</button></div></>}
            <div className="turn-ways">
              <button type="button" className={`btn big${draft ? '' : ' primary'}`} onClick={() => go('record')}><Icon name="mic" size={24} />Say it</button>
              <button type="button" className="btn big" onClick={() => go('type')}><Icon name="send" size={24} />Type it</button>
              <label className="btn big file"><Icon name="photo" size={24} />{draft?.photo ? 'Change photo' : 'Add a photo'}<input type="file" accept="image/*" onClick={() => director.hold()} onChange={choose} /></label>
              {ready && <button type="button" className="btn" onClick={() => go('phone')}><Icon name="phone" size={24} />Send from my phone</button>}
              <button type="button" className="btn" onClick={later}>Later</button>
            </div>
            {tap}
          </>
        )}
        {view === 'record' && (
          <>
            <p className="huge-text" role="status">Talk now. Tap Stop when you are done.</p>
            <div className="say-main"><Recorder main auto label="Start talking" onDone={heard} onFail={() => { setView('type'); setNote('The microphone did not work here. You can type it, or tap a line.'); }} /></div>
            <p className="by">The recording goes to Sarvam to be written down. After that it goes only to who you choose.</p>
            {back}
          </>
        )}
        {view === 'writing' && <><p className="huge-text" role="status">One moment. I’m writing it down.</p>{carryOn()}</>}
        {view === 'type' && (
          <>
            {note && <p className="announce" role="alert">{note}</p>}
            {picture}
            <form className="type-it" onSubmit={write}>
              <textarea aria-label="Type what happened" placeholder="Type it here" rows="3" maxLength={400} autoFocus value={typed} onChange={change} />
              <button type="submit" className="btn primary">Next</button>
            </form>
            {tap}
            <div className="say-row">{back}{carryOn()}</div>
          </>
        )}
        {view === 'who' && (
          <>
            {picture}
            {words}
            {draft.clip && <audio controls src={draft.clip} aria-label="Hear what you said" />}
            <WhoHears words={draft.words} reader={reader} viewer={state.viewer} members={members} mode={mode} person={person}
              onMode={id => { setMode(id); setNote(''); }} onPerson={setPerson} note={note} onSend={send} />
            <div className="say-row">
              <button type="button" className="quiet-link" onClick={() => go('type')}>{draft.words ? 'Change the words' : draft.clip ? 'Type what you said' : 'Add some words'}</button>
              {carryOn()}
            </div>
          </>
        )}
        {view === 'phone' && (
          <>
            <Anywhere state={state} app={app} />
            <p className="note">What you send from your phone comes on this TV.</p>
            <div className="say-row">{back}{carryOn('Carry on with the show')}</div>
          </>
        )}
        {view === 'sending' && (
          <>
            {picture}
            {words}
            <p className="huge-text" role="status">{!out ? 'Tara is reading it.' : out.why ?? 'Here it comes.'}</p>
            {out?.ask && <div className="say-main"><button type="button" className="btn primary big" onClick={() => sayYes(out.ask.id, state.viewer)}>Yes, tell them</button></div>}
            {!out && <p className="note">It is saved. You can carry on without waiting.</p>}
            <div className="say-row">
              {out?.why && !out.ask && <button type="button" className="quiet-link" onClick={rewrite}>Change the words</button>}
              {carryOn('Carry on with the show')}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
