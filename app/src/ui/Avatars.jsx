import { useState } from 'react';
import { looksFor, sexOf, portrait } from '../art/people.js';
import { COLOURS, lookId } from './looks.js';
import { get, set, familyNow, useStore } from '../state/store.js';

// Who you look like: your own sprite or another, and the colour of your clothes. Women's looks are offered to a
// woman and men's to a man, with the others one tap away. The room changes as you tap.
export default function Avatars() {
  const state = useStore(), own = familyNow(state).sprites[state.viewer], look = state.look[state.viewer] ?? '';
  const as = look.split('~').find(x => x && !COLOURS[x]) ?? null, tint = look.split('~').find(x => COLOURS[x]) ?? null;
  const [picked, setPicked] = useState(null), sex = picked ?? sexOf(as ?? own), list = looksFor(sex), usual = sexOf(own) === sex ? [null] : [];
  const wear = (a, c) => set({ look: { ...get().look, [get().viewer]: [a, c].filter(Boolean).join('~') || null } });
  return (
    <>
      <div className="choices" role="group" aria-label="Looks for">{[['f', 'Woman'], ['m', 'Man']].map(([v, t]) => <button type="button" key={v} className="btn chip small" aria-pressed={sex === v} onClick={() => setPicked(v)}>{t}</button>)}</div>
      <div className="avatars" role="group" aria-label="Your look">{[...usual, ...list].map((a, i) => { const id = lookId(a ?? own, tint); return <button type="button" key={a ?? 'own'} className="avatar" aria-pressed={as === a} aria-label={a ? `Look ${i + 2 - usual.length}` : 'My usual look'} onClick={() => wear(a, tint)}><img src={portrait(id).toDataURL()} alt="" /></button>; })}</div>
      <div className="avatars" role="group" aria-label="Colour of clothes"><button type="button" className="avatar" aria-pressed={!tint} onClick={() => wear(as, null)} aria-label="Usual colours">–</button>{Object.entries(COLOURS).map(([c, v]) => <button type="button" key={c} className="avatar" aria-pressed={tint === c} aria-label={c} style={{ background: v.main }} onClick={() => wear(as, c)} />)}</div>
    </>
  );
}
