import { nameOf, settle, storiesOf, useStore } from '../state/store.js';
import { useHome, seatFor, showMine } from '../state/sync.js';
import { waitingTitle, waitingFor, WAITED } from '../core/anywhere.js';
import './waiting.css';

// News of yours that waits for your yes. Only you see it, one at a time, and it is never read out by itself.
export default function Waiting({ state, app }) {
  const mine = waitingFor(state.held, state.viewer), one = mine[0];
  if (!one) return null;
  // Sending goes through the same screen as anything you say, so every check still applies.
  const send = pick => app.open('say', { words: one.text, how: 'Sent in', held: one.id, pick });
  return (
    <section className="waiting" aria-labelledby="waiting-title">
      <h3 id="waiting-title">{waitingTitle(one.via)}</h3>
      <p className="waiting-words">“{one.text}”</p>
      <p className="waiting-why">{WAITED[one.why]} Nobody else has seen it.{mine.length > 1 ? ` ${mine.length - 1} more after this.` : ''}</p>
      <div className="waiting-choices">
        <button type="button" className="btn primary" onClick={() => send('one')}>Send to one person</button>
        <button type="button" className="btn" onClick={() => send('all')}>Send to everyone</button>
        <button type="button" className="btn" onClick={() => settle(one.id)}>Don’t send</button>
      </div>
    </section>
  );
}

// Your own news came in from your phone while the set was off.
export function MineCame({ onSee }) {
  const state = useStore();
  const { mine } = useHome();
  const story = mine && storiesOf(state).find(s => s.id === mine);
  const seat = story && story.by === state.viewer ? seatFor(story) : null;
  if (!seat) return null;
  return (
    <section className="waiting came" role="status">
      <p><b>Your news is on the family TV.</b></p>
      <button type="button" className="btn primary" onClick={() => { onSee(); showMine(story); }}>See it as {nameOf(seat.id)}</button>
    </section>
  );
}
