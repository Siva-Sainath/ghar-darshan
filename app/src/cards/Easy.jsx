import { set } from '../state/store.js';

const SIZES = ['Normal words', 'Bigger words', 'Biggest words'];

export default function Easy({ state }) {
  return (
    <>
      <h3>Words</h3>
      <div className="choices">{SIZES.map((label, i) => <button type="button" key={label} className="btn" aria-pressed={state.big === i} onClick={() => set({ big: i })}>{label}</button>)}</div>
      <h3>Screen</h3>
      <div className="choices">
        <button type="button" className="btn" aria-pressed={state.contrast} onClick={() => set({ contrast: !state.contrast })}>Stronger colours</button>
        <button type="button" className="btn" aria-pressed={state.still} onClick={() => set({ still: !state.still })}>Stay still</button>
      </div>
      <p>Or just tell me. Say “it’s too fast”, or “I can’t see this”.</p>
    </>
  );
}
