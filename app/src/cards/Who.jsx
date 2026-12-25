import { membersOf, watchAs } from '../state/store.js';
import Face from '../ui/Face.jsx';

export default function Who({ state, app }) {
  return (
    <div className="people">
      {membersOf(state).map(m => (
        <button type="button" key={m.id} className="btn person-row" aria-pressed={m.id === state.viewer} onClick={() => { watchAs(m.id); app.say(`You are now ${m.name}.`); app.home(); }}>
          <Face id={m.id} /><span>{m.id === state.viewer ? `You are ${m.name}` : `See it as ${m.name}`}</span>
        </button>
      ))}
    </div>
  );
}
