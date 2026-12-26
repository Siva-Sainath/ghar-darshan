import { useEffect, useState } from 'react';
import { compose, choicesFor, sundayTimes, QUESTIONS } from '../core/together.js';
import { clockWords } from '../core/callwindow.js';
import { touches } from '../core/audience.js';
import { familyNow, membersOf, nameOf, send, addNote, lightDiya } from '../state/store.js';
import { isShared } from '../state/sync.js';
import Recorder from '../ui/Recorder.jsx';
import TalkRow from '../ui/TalkRow.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import Why from './Why.jsx';

// One thing to tell or do, ready to send. Private ones go to one person and never near the TV.
export default function Compose({ state, card, app }) {
  const c = compose(card.type, card.id);
  const family = familyNow(state);
  const people = choicesFor(c.to, membersOf(state), state.viewer);
  // The person asked for, or else whoever you are closest to.
  const close = membersOf(state).find(p => p.id === state.viewer)?.prefs.close ?? [];
  const [to, setTo] = useState([card.person, ...close, people[0]?.id].find(id => people.some(p => p.id === id)));
  const [text, setText] = useState(c.line ?? '');
  const [clip, setClip] = useState(null);
  const [done, setDone] = useState('');
  const [nudge, setNudge] = useState(false);
  useEffect(() => { if (c.diya) lightDiya(state.viewer); }, []);
  // Someone who stops halfway is told, once, that it is welcome.
  useEffect(() => {
    setNudge(false);
    if (done || (text === c.line && !clip)) return;
    const t = setTimeout(() => setNudge(true), 6000);
    return () => clearTimeout(t);
  }, [text, clip, done]);

  if (c.diya) return <><p>Your lamp is lit. Anyone who comes into this home on this device will find it.</p><Why why={c.why} /></>;

  const mine = family.clocks.find(k => k.city === membersOf(state).find(p => p.id === state.viewer)?.city);
  const theirs = family.clocks.find(k => k.city === people.find(p => p.id === to)?.city);
  const times = c.sundays && mine && theirs ? sundayTimes(mine.offset, theirs.offset, clockWords) : [];

  // Not a form: the talk row inside it is one already.
  async function submit() {
    const words = text.trim();
    if (!words && !clip) return;
    // A ready line changed into something private is asked about, like anything typed.
    if (c.to === 'all' && words !== (c.line ?? '').trim() && touches(words)) return app.open('say', { words, how: 'Typed', clip: clip?.clip, seconds: clip?.seconds });
    if (c.to === 'all') {
      const out = await send(words, clip ? { voice: clip.seconds, clip: clip.clip } : {});
      setDone(out.result.kind === 'refused' ? out.result.why : out.result.kind === 'chat' || out.result.kind === undefined ? `It’s in family updates${isShared() ? '' : ' on this device'}.` : `It’s in family updates${isShared() ? '' : ' on this device'}, and can be on their TV.`);
    } else {
      addNote({ to, text: words, clip: clip?.clip, seconds: clip?.seconds, room: c.room, private: c.private, about: `${card.type}:${card.id}` });
      setDone(`Kept for ${nameOf(to)}${isShared() ? '' : ' on this device'}. Only ${nameOf(to)} will see it, never the TV.`);
    }
  }

  if (done) return <><p className="announce" role="status">{done}</p><Why why={c.why} /></>;
  return (
    <div className="composer">
      {c.about && <p>{c.about}</p>}
      {c.recipes && <button type="button" className="btn" onClick={() => app.open('cook')}>Show me the steps</button>}
      {c.to === 'all' ? <p className="note">To everyone.</p> : (
        <div className="choices" role="group" aria-label="Who is it for">
          {people.map(p => <button type="button" key={p.id} className="btn chip small" aria-pressed={p.id === to} onClick={() => setTo(p.id)}><Face id={p.id} size={32} />{p.name}</button>)}
        </div>
      )}
      {c.private && <p className="note">Only {nameOf(to)} will see this.</p>}
      {c.questions && <label className="field"><span>A question</span><select value={QUESTIONS.includes(text) ? text : ''} onChange={e => setText(e.target.value)}>{!QUESTIONS.includes(text) && <option value="">My own</option>}{QUESTIONS.map(q => <option key={q}>{q}</option>)}</select></label>}
      {c.sundays && (times.length ? (
        <div className="choices">{times.slice(0, 6).map(t => <button type="button" key={t.here} className="btn small" aria-pressed={text.includes(`${t.here} my time`)} onClick={() => setText(`${c.line} ${t.here} my time, ${t.there} yours.`)}>{t.here} here, {t.there} there</button>)}</div>
      ) : <p className="note">There is no hour that is daytime for both of you.</p>)}
      <label className="sr-only" htmlFor="words">Your words</label>
      <textarea id="words" rows="3" value={text} onChange={e => setText(e.target.value)} />
      <TalkRow speakOnly label="Say your own words" onWords={setText} />
      <div className="choices">
        <Recorder onDone={setClip} label={clip ? 'Record again' : 'Voice note'} />
        <button type="button" className="btn primary" onClick={submit}><Icon name="send" size={24} />{c.button}</button>
      </div>
      {clip && <p className="note">Your voice note is ready to go.</p>}
      {nudge && <p className="note" role="status">Send it. People like being contacted more than we expect.</p>}
    </div>
  );
}
