import { useEffect, useReducer, useRef, useState } from 'react';
import { voice, borrowSeat, sharePicture, addNote, tonight, membersOf, familyNow, nameOf } from '../state/store.js';
import { step, told, RINGING } from '../core/poocall.js';
import { CALLS, callOf } from '../core/calls.js';
import RECORDED from '../data/callaudio.json';
import { suggest, outgoing } from '../core/audience.js';
import { checkPicture } from '../core/share.js';
import { listen } from '../voice/listen.js';
import { liveSettings, liveCall } from '../voice/call.js';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import './cards.css';

// Someone from the made-up Raichands rings. You talk, and what you say becomes family news, if you choose.
export default function PooCall({ state, app, card }) {
  const [who, setWho] = useState(card?.from ?? null);
  const call = who && callOf(who);
  if (familyNow(state).id !== 'raichand') return <p className="huge-text">These calls only ring at the Raichands’.</p>;
  if (call) return <Call key={call.id} call={call} state={state} app={app} back={() => setWho(null)} />;
  return (
    <div className="say">
      <p className="by">Made-up calls. Each voice is Sarvam’s, and each caller is an AI helper.</p>
      <div className="people">
        {CALLS.map(c => (
          <button type="button" key={c.id} className="btn person-row" onClick={() => { voice.unlock(); setWho(c.id); }}>
            <Face id={c.from} /><span><b>{nameOf(c.from)} is ringing {nameOf(c.to)}</b><br /><small>{c.why}</small></span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Call({ call, state, app, back }) {
  const [s, send] = useReducer(step, { ...RINGING, lines: call.lines });
  const [typed, setTyped] = useState(''), [note, setNote] = useState(''), [theirs, setTheirs] = useState(''), [news, setNews] = useState('');
  const hang = useRef(null), live = useRef(undefined), quiet = useRef(new AbortController());
  const mine = state.viewer === call.to, name = nameOf(call.from);
  const say = text => voice.say({ text, role: call.from, audio: RECORDED[text] }, quiet.current.signal);

  useEffect(() => {
    quiet.current = new AbortController();
    // The live agent is Poo's own.
    if (call.id === 'poo') liveSettings().then(config => { live.current = config; });
    return () => { quiet.current.abort(); hang.current?.(); };
  }, []);

  // Her line is spoken, then she listens. In a live call the agent does its own talking.
  useEffect(() => {
    if (!s.line) return;
    let here = true;
    say(s.line).then(async () => {
      if (!here) return;
      send({ type: 'said' });
      if (s.at === 'done' && news) await voice.say({ text: `And here’s one for you. ${news}`, role: call.from }, quiet.current.signal);
    });
    return () => { here = false; };
  }, [s.line, s.at === 'done']);

  useEffect(() => {
    if (s.at !== 'listening' && s.at !== 'listening2') return;
    setNote('');
    const stop = listen({
      onInterim: setNote, onLevel: () => {},
      onWords: (meaning, heard) => send({ type: 'heard', text: heard?.said ?? meaning, meaning }),
      // With no microphone or no server, she waits for typed words.
      onFail: why => (why === 'silent' ? send({ type: 'silent' }) : setNote('I can’t hear you here. Type it instead.')),
    });
    hang.current = () => stop.cancel();
    return () => stop.cancel();
  }, [s.at]);

  useEffect(() => {
    if (s.at !== 'thinking') return;
    fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ said: told(s), from: call.id }), signal: AbortSignal.timeout(10_000) })
      .then(res => (res.ok ? res.json() : {})).catch(() => ({}))
      .then(out => send({ type: 'followup', question: out.question }));
  }, [s.at]);

  async function answer() {
    voice.unlock();
    if (!mine) borrowSeat(call.to);
    const config = live.current;
    if (!config) return send({ type: 'answer' });
    send({ type: 'answer', live: true });
    try {
      hang.current = await liveCall(config, { onTurn: text => send({ type: 'turn', text }), onLine: setTheirs, onEnd: () => send({ type: 'over' }) });
    } catch {
      // No live line just now: the same call, a step at a time.
      live.current = null;
      send({ type: 'fallback' });
    }
  }

  function hangUp() {
    quiet.current.abort();
    hang.current?.();
    send({ type: 'hangup' });
  }

  // Into the same place the Say screen keeps what was not sent.
  function keep(thing) {
    const key = `ghar-kept-v1:${familyNow(state).key}:${state.viewer}`;
    try {
      const items = JSON.parse(localStorage.getItem(key)) ?? [];
      localStorage.setItem(key, JSON.stringify([{ id: Date.now().toString(36), at: Date.now(), ...thing }, ...items].slice(0, 10)));
    } catch { /* private mode: it is simply not sent */ }
  }

  function type(e) {
    e.preventDefault();
    if (!typed.trim()) return;
    send({ type: 'heard', text: typed.trim() });
    setTyped('');
  }

  // The same three roads as on the Say screen. It is sent here, while Dadi still has the seat.
  function choose(mode, person) {
    const way = outgoing({ mode, person, words: told(s) });
    let sent = { ok: true };
    if (way.path === 'note') {
      const check = checkPicture({ from: state.viewer, to: person, words: way.thing.text, people: membersOf(state) });
      sent = check.ok ? (addNote(way.thing), check) : check;
    } else if (way.path === 'picture') sent = sharePicture(way.thing);
    else keep(way.thing);
    if (!sent.ok) return setNote(sent.about ? `That’s big news about ${sent.about.map(nameOf).join(' and ')}. They should be the one to tell it. You can still send it to one person.` : sent.why);
    setNote(mode === 'keep' ? 'Kept. It is only on this phone.' : mode === 'one' ? `Left for ${nameOf(person)}. Only ${nameOf(person)} gets it.` : '');
    // One piece of news back. `tonight` never holds news about Dadi.
    // Only Dadi gets one back: what is on for the others may give the show away.
    const item = call.to === 'dadi' && tonight(state).map(x => x.story).find(x => x.by !== 'dadi');
    setNews(item?.anchor ?? '');
    send({ type: 'choose', to: person ?? mode });
  }

  const hearing = s.at === 'listening' || s.at === 'listening2';
  const others = membersOf(state).filter(m => m.id !== call.to);
  const hint = suggest({ words: told(s) });
  return (
    <div className="say">
      <Face id={call.from} size={120} />
      {s.at === 'ringing' && <>
        <p className="huge-text" role="status"><b>{name} is ringing {nameOf(call.to)}…</b></p>
        <p className="by">{name} here is an AI helper with a Sarvam voice. The family is made up.</p>
        <div className="say-main"><button type="button" className="btn primary big" onClick={answer}><Icon name="phone" size={24} />{mine ? 'Answer' : `Answer as ${nameOf(call.to)}`}</button></div>
      </>}
      {s.at === 'stopped' && <p className="huge-text" role="status">Call ended. Nothing was sent.</p>}
      {s.at === 'live' && <p className="huge-text" role="status">{theirs || 'You’re on the line. Say hello.'}</p>}
      {s.line && <p className="huge-text" role="status">“{s.line}”</p>}
      {s.at === 'thinking' && <p role="status">One moment.</p>}
      {hearing && <>
        <p className="by" role="status">{note || 'Listening. Talk now.'}</p>
        <form className="tell" onSubmit={type}><input aria-label="Or type your answer" placeholder="I made mango pickle today" maxLength={300} value={typed} onChange={e => setTyped(e.target.value)} /><button type="submit" className="btn">Send</button></form>
      </>}
      {s.words.length > 0 && <p className="slip">You said: “{told(s)}”</p>}
      {s.at === 'choosing' && <>
        {hint.to === 'one' && <p className="slip found" role="status">This sounds private. One person may be better.</p>}
        <div className="choices">
          <button type="button" className={`btn${hint.to === 'all' ? ' primary' : ''}`} onClick={() => choose('all')}>Everyone</button>
          {others.map(m => <button type="button" key={m.id} className="btn small" onClick={() => choose('one', m.id)}>Only {m.name}</button>)}
          <button type="button" className="btn small" onClick={() => choose('keep')}>Keep it with me</button>
        </div>
      </>}
      {s.at !== 'listening' && s.at !== 'listening2' && note && <p className="note" role="alert">{note}</p>}
      {s.at === 'done' && <>
        {news && <p className="slip">{news}</p>}
        <button type="button" className="btn primary big" onClick={() => app.open('person', { person: call.from })}>Call {name} back</button>
        <button type="button" className="btn" onClick={back}>Who else is ringing?</button>
      </>}
      {s.at !== 'done' && s.at !== 'stopped' && <button type="button" className="btn hangup" onClick={hangUp}>Hang up</button>}
    </div>
  );
}
