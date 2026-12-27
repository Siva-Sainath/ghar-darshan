import { useEffect, useState } from 'react';
import { useStore } from '../state/store.js';
import { useHome, dismiss } from '../state/sync.js';
import { HomeShare } from '../cards/Invite.jsx';
import Card from './Card.jsx';

// What the sender of something is told when it could not travel, and when the shared home has ended.
export default function HomeNote() {
  const { notice, waiting } = useHome();
  const state = useStore();
  const [anew, setAnew] = useState(false);
  useEffect(() => {
    if (!notice || notice.gone) return;
    const t = setTimeout(dismiss, 12_000);
    return () => clearTimeout(t);
  }, [notice]);
  if (anew) return <div className="home-sheet"><Card title="Bring your family in" onHome={() => setAnew(false)}><HomeShare state={state} group /></Card></div>;
  // It is only said, so it lets every tap through.
  if (!notice) return waiting ? <div className="home-note waiting-net" role="status"><p>No network. What you said is waiting, and will go by itself.</p></div> : null;
  return (
    <div className="home-note" role="status">
      <p>{notice.text}</p>
      {notice.gone && <button type="button" className="btn primary" onClick={() => { dismiss(); setAnew(true); }}>Start a new one</button>}
      <button type="button" className="btn" onClick={dismiss}>Close</button>
    </div>
  );
}
