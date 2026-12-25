import { useState } from 'react';
import Recorder from '../ui/Recorder.jsx';
import TalkRow from '../ui/TalkRow.jsx';
import Face from '../ui/Face.jsx';

// Say it or type it, then leave it. `people` is who it can go to; leave it out when there is nobody to choose.
export default function Leave({ people, everyone, label, button, onLeave }) {
  const [to, setTo] = useState(everyone ? 'all' : people?.[0]?.id);
  const [text, setText] = useState('');
  const [clip, setClip] = useState(null);
  const submit = () => {
    if (!text.trim() && !clip) return;
    onLeave({ to, text: text.trim(), clip: clip?.clip, seconds: clip?.seconds });
    setText(''); setClip(null);
  };
  return (
    <div className="composer">
      {people && (
        <div className="choices" role="group" aria-label="Who is it for">
          {everyone && <button type="button" className="btn chip small" aria-pressed={to === 'all'} onClick={() => setTo('all')}>Everyone</button>}
          {people.map(p => <button type="button" key={p.id} className="btn chip small" aria-pressed={p.id === to} onClick={() => setTo(p.id)}><Face id={p.id} size={32} />{p.name}</button>)}
        </div>
      )}
      <textarea aria-label={label} placeholder={label} rows="2" value={text} onChange={e => setText(e.target.value)} />
      <TalkRow speakOnly label={label} onWords={setText} />
      <div className="choices">
        <Recorder onDone={setClip} label={clip ? 'Record again' : 'Voice note'} />
        <button type="button" className="btn primary" onClick={submit}>{button}</button>
      </div>
      {clip && <p className="note">Your voice note is ready.</p>}
    </div>
  );
}
