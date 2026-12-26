import { useEffect, useRef, useState } from 'react';
import { familyNow } from '../state/store.js';
import { useHome, askReady, openHome, askAgent } from '../state/sync.js';
import { ASSISTANTS, EXAMPLE, PLACEHOLDER, curlFor, covered } from '../core/anywhere.js';
import { Code, SHARING, local } from './Invite.jsx';
import './anywhere.css';

// Copies, and when the browser will not, shows it to be copied by hand.
function Copy({ text, label, done, primary }) {
  const [state, setState] = useState(null);
  useEffect(() => setState(null), [text]);
  async function copy() {
    try { await navigator.clipboard.writeText(text); setState('done'); } catch { setState('hand'); }
  }
  return (
    <>
      <button type="button" className={`btn${primary ? ' primary' : ''}`} onClick={copy}>{label}</button>
      {state === 'done' && <p className="note" role="status">{done}</p>}
      {state === 'hand' && <label className="by-hand"><span className="note">Your browser would not copy. Select all of this and copy it.</span><input readOnly value={text} onFocus={e => e.target.select()} /></label>}
    </>
  );
}

// Cancels the key: the address, and any phone that scanned the code.
function Stop({ label, onStop }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="quiet-link" onClick={() => setSure(true)}>{label}</button>;
  return (
    <div className="announce" role="alertdialog" aria-label={label}>
      <p>The old address, and any phone that scanned the code, will stop working. Do it?</p>
      <div className="choices">
        <button type="button" className="btn primary" autoFocus onClick={() => { setSure(false); onStop(); }}>Yes, stop it</button>
        <button type="button" className="btn" onClick={() => setSure(false)}>No, keep it</button>
      </div>
    </div>
  );
}

function Phone({ agent, name, onStop }) {
  const link = `${location.origin}/#send=${agent.key}&n=${encodeURIComponent(name)}`;
  return (
    <div className="anywhere-phone">
      <p><b>Point your phone’s camera here.</b><br />It opens one small page that sends as {name}.</p>
      <Code link={link} label={`A code that opens a page to send news as ${name}`} />
      {local && <p className="note">For now it opens only on this computer, until the home goes online.</p>}
      <Copy text={link} label="Copy the link" done="Copied. Send it only to your own phone." />
      <p className="note">Anyone who has this code can send news as {name}. Treat it like a house key.</p>
      <Stop label="Stop this code" onStop={onStop} />
    </div>
  );
}

function Assistant({ agent, onStop }) {
  return (
    <div className="anywhere-assistant">
      <section className="address">
        <h3>1. Copy your address</h3>
        <code>{covered(agent.url)}</code>
        <Copy primary text={agent.url} label="Copy the address" done="Copied. Paste it only into your own assistant." />
        <p className="fineprint">This is an MCP server address.</p>
      </section>
      <section>
        <h3>2. Add it to your app</h3>
        <p className="note">We have not tried any of these apps ourselves. The steps come from the pages linked under each.</p>
        {ASSISTANTS.map(app => (
          <details key={app.id} name="assistant">
            <summary><b>{app.name}</b><small>{app.where}</small></summary>
            <p className="status">{app.status}</p>
            <ol>{app.steps.map(step => <li key={step}>{step}</li>)}</ol>
            <a href={app.link.href} target="_blank" rel="noreferrer">{app.link.label}</a>
          </details>
        ))}
        <details name="assistant">
          <summary><b>Anything else</b><small>Shortcuts and scripts</small></summary>
          <p className="status">A plain web address. Send your key in the header, never in the address.</p>
          <p>Address: <code>{location.origin}/api/news</code><br />Header: <code>Authorization: Bearer {PLACEHOLDER}</code></p>
          <pre tabIndex={0} aria-label="An example to run">{curlFor(location.origin)}</pre>
          <Copy text={agent.key} label="Copy the key" done={`Copied. Put it where it says ${PLACEHOLDER}.`} />
          <a href="/openapi.json" target="_blank" rel="noreferrer">The full description</a>
        </details>
      </section>
      <section>
        <h3>3. Then say</h3>
        <p className="say-this-line">“{EXAMPLE}”</p>
        <p>It can send news as you, and read the news you can see. Private or big news waits for your yes. Treat this address like a house key.</p>
        <Stop label="Stop this address" onStop={onStop} />
      </section>
    </div>
  );
}

// Two ways in from outside the app. The key is asked for only when a way is opened, and kept only while it is.
export default function Anywhere({ state }) {
  const { home, ready } = useHome();
  const [way, setWay] = useState(null), [agent, setAgent] = useState(null);
  const [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const top = useRef(null);
  useEffect(() => { askReady(); }, []);
  const open = home && !home.gone ? home : null;
  const family = familyNow(state);
  const me = family.people.find(p => p.id === (open?.as ?? state.seat ?? state.viewer));
  useEffect(() => { top.current?.closest('.card-body')?.scrollTo(0, 0); }, [way]);

  async function key(renew) {
    setBusy(true); setNote('');
    const out = await askAgent(renew);
    setBusy(false);
    if (!out) return setNote('That didn’t work just now. Please try again.');
    setAgent(out);
    if (renew) setNote('Done. The old one no longer works. This is the new one.');
  }
  async function choose(id) {
    setNote('');
    if (!open) {
      setBusy(true);
      const out = await openHome();
      setBusy(false);
      if (!out.ok) return setNote(out.why);
    }
    setWay(id);
    if (!agent) key();
  }

  if (ready === null) return <p>One moment.</p>;
  if (!ready) return <p>This needs a shared home, and this site has none.</p>;
  if (!way) return (
    <div className="anywhere" ref={top}>
      <p className="huge-text">Send one line from outside, and it comes on your family’s TV.</p>
      {!open && <p className="note">Choosing one opens a shared home. {SHARING}</p>}
      <button type="button" className="btn row" disabled={busy} onClick={() => choose('phone')}><b>From this phone’s camera</b><small>Scan a code, then type or say a line.</small></button>
      <button type="button" className="btn row" disabled={busy} onClick={() => choose('assistant')}><b>From your own assistant</b><small>Claude, Grok, ChatGPT and others.</small></button>
      {busy && <p role="status">One moment.</p>}
      {note && <p className="announce" role="alert">{note}</p>}
    </div>
  );
  return (
    <div className="anywhere" ref={top}>
      <div className="anywhere-ways" role="group" aria-label="Which way">
        <button type="button" className="btn small" aria-pressed={way === 'phone'} onClick={() => choose('phone')}>Phone camera</button>
        <button type="button" className="btn small" aria-pressed={way === 'assistant'} onClick={() => choose('assistant')}>Your assistant</button>
      </div>
      {note && <p className="announce" role="status">{note}</p>}
      {agent ? way === 'phone' ? <Phone agent={agent} name={me.name} onStop={() => key(true)} /> : <Assistant agent={agent} onStop={() => key(true)} />
        : busy ? <p role="status">One moment.</p> : <button type="button" className="btn" onClick={() => key()}>Try again</button>}
    </div>
  );
}
