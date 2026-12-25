import home from '../data/home.json';
import { callWindow } from '../core/callwindow.js';
import { membersOf } from '../state/store.js';
import Face from '../ui/Face.jsx';

// Everyone but you, the ones you can ring now first.
export default function Everyone({ state, app }) {
  const rows = membersOf(state).filter(m => m.id !== state.viewer).map(m => ({ m, now: callWindow(m, home.clocks) }));
  const rank = x => (x.now.asleep ? 2 : home.people[x.m.id].status === 'chai' ? 0 : 1);
  rows.sort((a, b) => rank(a) - rank(b));
  return (
    <div className="people">
      {rows.map(({ m, now }) => (
        <button type="button" key={m.id} className="btn person-row" onClick={() => app.open('person', { person: m.id })}>
          <Face id={m.id} /><span><b>{m.name}</b><br /><small>{home.people[m.id].doing}. {now.short}.</small></span>
        </button>
      ))}
    </div>
  );
}
