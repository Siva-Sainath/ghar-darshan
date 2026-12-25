import { set } from '../state/store.js';
import { WAYS } from '../ui/ways.js';
import Icon from '../ui/Icon.jsx';

const SIZES = ['Normal words', 'Bigger words', 'Biggest words'];

export default function Easy({ state }) {
  const way = state.way[state.viewer] ?? 'watch';
  return (
    <>
      <h3>Words</h3>
      <div className="choices">{SIZES.map((label, i) => <button type="button" key={label} className="btn" aria-pressed={state.big === i} onClick={() => set({ big: i })}>{label}</button>)}</div>
      <h3>Screen</h3>
      <div className="choices">
        <button type="button" className="btn" aria-pressed={state.contrast} onClick={() => set({ contrast: !state.contrast })}>Stronger colours</button>
        <button type="button" className="btn" aria-pressed={state.still} onClick={() => set({ still: !state.still })}>Stay still</button>
      </div>
      <h3>How do you like your news?</h3>
      <div className="choices">{Object.entries(WAYS).map(([id, w]) => <button type="button" key={id} className="btn" aria-pressed={way === id} onClick={() => set({ way: { ...state.way, [state.viewer]: id } })}><Icon name={w.icon} size={24} />{w.label}</button>)}</div>
    </>
  );
}
