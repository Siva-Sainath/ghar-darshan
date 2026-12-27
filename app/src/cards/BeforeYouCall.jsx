import { useState } from 'react';
import { addNote, isShe, voice, familyNow } from '../state/store.js';
import { TONGUES } from '../core/tongues.js';
import { questionFor, speaksAt } from '../core/questions.js';
import { phraseIn } from '../voice/phrase.js';

const TRY = ['Did you eat?', 'I miss your cooking.', 'I will call you on Sunday.'];

// Two things that make a call easier to start: something good to ask, and one line in their own language.
export function AskThem({ m, relation }) {
  const [skip, setSkip] = useState(0), [sent, setSent] = useState('');
  const ask = questionFor({ short: relation?.short, person: m.id, day: Math.floor(Date.now() / 86400_000), skip });
  return (
    <section className="before">
      <h3>Something to ask {m.name}</h3>
      <p className="huge-text">{ask}</p>
      <div className="choices">
        <button type="button" className="btn small" onClick={() => { setSkip(skip + 1); setSent(''); }}>Another one</button>
        <button type="button" className="btn small" disabled={sent === ask} onClick={() => { addNote({ to: m.id, text: ask, room: 'chai', private: true, ask: true }); setSent(ask); }}>{sent === ask ? `Left for ${m.name}` : `Leave it for ${m.name} to answer`}</button>
      </div>
    </section>
  );
}

export function TheirLine({ state, m }) {
  const family = familyNow(state);
  const [to, setTo] = useState(speaksAt(family.id, m.prefs)), [text, setText] = useState(''), [line, setLine] = useState(null);
  async function put(words, tongue = to) {
    if (!words.trim()) return;
    voice.unlock();
    setText(words); setLine('wait');
    const out = await phraseIn(words.trim(), tongue, { she: isShe(state.viewer) });
    setLine(out ?? 'no');
    if (out) hear(out, tongue);
  }
  const hear = (out, tongue = to) => voice.say({ text: out.text, role: 'tara', tongue, pace: 'slow' }, new AbortController().signal);
  return (
      <section className="before">
        <h3>Say one line in their language</h3>
        <form className="tell" onSubmit={e => { e.preventDefault(); put(text); }}>
          <input aria-label="Your line, in English" placeholder="Did you eat?" maxLength={120} value={text} onChange={e => { setText(e.target.value); setLine(null); }} />
          <button type="submit" className="btn" disabled={line === 'wait'}>{line === 'wait' ? 'One moment' : 'Show me'}</button>
        </form>
        <div className="choices">
          <label className="field inline"><span className="sr-only">Their language</span>
            <select value={to} onChange={e => { setTo(e.target.value); if (text) put(text, e.target.value); }}>{Object.entries(TONGUES).filter(([id]) => id !== 'en').map(([id, t]) => <option key={id} value={id}>{t.name}</option>)}</select></label>
          {!text && TRY.map(t => <button type="button" key={t} className="btn small" onClick={() => put(t)}>{t}</button>)}
        </div>
        {line === 'no' && <p role="status">I couldn’t find the words just now. They’ll be happy with English too.</p>}
        {line?.text && (
          <div className="slip say-this" role="status"><div>
            <p className="huge-text"><b>{line.roman || line.text}</b></p>
            {line.roman && <p lang={to}>{line.text}</p>}
            <button type="button" className="btn small" onClick={() => hear(line)}>Hear it slowly</button>
          </div></div>
        )}
      </section>
  );
}
