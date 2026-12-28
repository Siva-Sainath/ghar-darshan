import { whereabouts } from '../core/now.js';
import { membersOf, familyNow } from '../state/store.js';
import Face from '../ui/Face.jsx';

// Everyone but you, the ones you can ring now first.
export default function Everyone({ state, app }) {
  const family = familyNow(state);
  const at = whereabouts(family, membersOf(state), state.viewer);
  const rows = membersOf(state).filter(m => m.id !== state.viewer).map(m => ({ m, now: at[m.id] }));
  const rank = x => (x.now.asleep || x.now.upLate ? 2 : x.now.room === 'chai' ? 0 : 1);
  rows.sort((a, b) => rank(a) - rank(b));
  const person = ({ m, now }) => (
    <button type="button" key={m.id} className="btn person-row" onClick={() => app.open('person', { person: m.id })}>
      <Face id={m.id} /><span><b>{m.name}</b><br /><small>{now.doing}. {now.short}.</small></span>
    </button>
  );
  return (
    <div className="people">
      {rows.filter(x => rank(x) < 2).map(person)}
      {family.id === 'raichand' && <button type="button" className="btn primary" onClick={() => app.open('poo')}>Someone is ringing</button>}
      <button type="button" className="btn" onClick={() => app.open('easy', { add: true })}>Add someone to the family</button>
      {rows.filter(x => rank(x) === 2).map(person)}
    </div>
  );
}
