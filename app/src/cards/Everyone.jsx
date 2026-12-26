import { callWindow } from '../core/callwindow.js';
import { membersOf, familyNow } from '../state/store.js';
import Face from '../ui/Face.jsx';

// Everyone but you, the ones you can ring now first.
export default function Everyone({ state, app }) {
  const family = familyNow(state);
  const rows = membersOf(state).filter(m => m.id !== state.viewer).map(m => ({ m, now: callWindow(m, family.clocks) }));
  const rank = x => (x.now.asleep ? 2 : family.rooms[x.m.id] === 'chai' ? 0 : 1);
  rows.sort((a, b) => rank(a) - rank(b));
  return (
    <div className="people">
      {family.id === 'raichand' && <button type="button" className="btn primary" onClick={() => app.open('poo')}>Let Poo make a call</button>}
      {rows.map(({ m, now }) => (
        <button type="button" key={m.id} className="btn person-row" onClick={() => app.open('person', { person: m.id })}>
          <Face id={m.id} /><span><b>{m.name}</b><br /><small>{family.doing[m.id]}. {now.short}.</small></span>
        </button>
      ))}
    </div>
  );
}
