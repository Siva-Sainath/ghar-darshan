// The page a scanned code opens: one box, one mic, Send. It holds an assistant's key, which can only send and
// read as one person and can be cancelled. The house, the canvas and the big fonts are not loaded here.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anek-latin';
import '@fontsource/shrikhand/latin-400.css';
import './send.css';
import Recorder from '../ui/Recorder.jsx';
import { STOPPED, BROKEN, answerWords, failureWords } from '../core/sending.js';

const EXAMPLE = 'I reached home and ate Maa’s dal.';
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

function SendPage({ sent }) {
  const { key, name } = sent ?? {};
  const [text, setText] = useState(sent?.text ?? '');
  const [busy, setBusy] = useState(''), [note, setNote] = useState('');
  const [result, setResult] = useState(null);
  const [stopped, setStopped] = useState(!key);
  // The same words sent again after a failure are one message.
  const id = useRef(sent?.id ?? newId());
  const box = useRef(null), heading = useRef(null);
  const news = options => fetch('/api/news', { ...options, headers: { authorization: `Bearer ${key}`, ...options?.headers }, signal: AbortSignal.timeout(50_000) });
  // A stopped code is said at once, before anything is typed.
  useEffect(() => { if (key) news().then(res => res.status === 401 && setStopped(true), () => {}); }, []);
  useEffect(() => { heading.current?.focus(); }, [result, stopped]);

  function change(words) { setText(words); setNote(''); id.current = newId(); keep(words); }
  // Words not sent yet survive a reload, in this tab only, and go with the code they were typed under.
  function keep(words) { try { sessionStorage.setItem('ghar-send', JSON.stringify({ key, name, ...(words && { text: words, id: id.current }) })); } catch { /* private mode */ } }
  async function send(e) {
    e.preventDefault();
    if (!text.trim()) return setNote('Type or say something first.');
    setBusy('Sending.'); setNote('');
    try {
      const res = await news({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: text.trim(), id: id.current, via: 'other' }) });
      const out = await res.json().catch(() => ({}));
      if (res.status === 401) setStopped(true);
      else if (out.status) { setResult({ ...answerWords(out), words: text.trim() }); keep(''); }
      else setNote(failureWords(res.status));
    } catch { setNote(failureWords(0)); }
    setBusy('');
  }
  // The voice is written down first, so it can be read before it goes.
  async function heard({ clip }) {
    setBusy('Writing it down.'); setNote('');
    try {
      const said = await (await fetch(clip)).blob();
      const res = await fetch('/api/hear', { method: 'POST', headers: { 'content-type': said.type, 'x-names': encodeURIComponent(JSON.stringify(name ? [name] : [])) }, body: said, signal: AbortSignal.timeout(20_000) });
      const words = res.ok ? (await res.json()).text?.trim() : '';
      if (words) { change([text.trim(), words].filter(Boolean).join(' ').slice(0, 600)); setNote('Read it, then press Send.'); box.current?.focus(); }
      else setNote('I couldn’t write that down. Please type it.');
    } catch { setNote('I couldn’t write that down. Please type it.'); }
    setBusy('');
  }
  function again() { setResult(null); change(''); setTimeout(() => box.current?.focus()); }

  return (
    <main className="send">
      <p className="brand">Ghar Darshan</p>
      {stopped ? (
        <section className="sheet">
          <h1 tabIndex={-1} ref={heading}>{(key ? STOPPED : BROKEN).title}</h1>
          <p>{(key ? STOPPED : BROKEN).why}</p>
        </section>
      ) : result ? (
        <section className={`sheet result ${result.tone}`}>
          <h1 tabIndex={-1} ref={heading}>{result.title}</h1>
          <blockquote>“{result.words}”</blockquote>
          <p>{result.why}</p>
          <button type="button" className="go" onClick={again}>{result.tone === 'no' ? 'Try other words' : 'Send another'}</button>
        </section>
      ) : (
        <form className="sheet" onSubmit={send}>
          <h1>{name ? `You are ${name}` : 'Send to your family'}</h1>
          <label htmlFor="news">What’s your news?</label>
          <textarea id="news" ref={box} rows={4} maxLength={600} value={text} onChange={e => change(e.target.value)} placeholder={EXAMPLE} enterKeyHint="send" />
          <div className="mic"><Recorder onDone={heard} label="Say it instead" /></div>
          {(busy || note) && <p className="note" role="status">{busy || note}</p>}
          <button type="submit" className="go" disabled={Boolean(busy)}>Send</button>
          <p className="small">It goes in your name. Private or big news waits for your yes.</p>
        </form>
      )}
    </main>
  );
}

export default function start(sent) {
  document.title = 'Send your news · Ghar Darshan';
  createRoot(document.getElementById('root')).render(<SendPage sent={sent} />);
}
