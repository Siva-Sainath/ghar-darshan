import { AVATARS, portrait } from '../art/people.js';
import { COLOURS, lookId } from './looks.js';
import { get, set, familyNow, useStore } from '../state/store.js';

// Who you look like: your own sprite or another, and the colour of your clothes. The room changes as you tap.
export default function Avatars() {
  const state = useStore(), own = familyNow(state).sprites[state.viewer], look = state.look[state.viewer] ?? '';
  const as = AVATARS.find(a => look.split('~')[0] === a) ?? null, tint = look.split('~').find(x => COLOURS[x]) ?? null;
  const wear = (a, c) => set({ look: { ...get().look, [get().viewer]: [a, c].filter(Boolean).join('~') || null } });
  return (
    <>
      <div className="avatars" role="group" aria-label="Your look">{[null, ...AVATARS].map(a => { const id = lookId(a ?? own, tint); return <button type="button" key={a ?? 'own'} className="avatar" aria-pressed={as === a} aria-label={a ? `Look ${AVATARS.indexOf(a) + 2}` : 'My usual look'} onClick={() => wear(a, tint)}><img src={portrait(id).toDataURL()} alt="" /></button>; })}</div>
      <div className="avatars" role="group" aria-label="Colour of clothes"><button type="button" className="avatar" aria-pressed={!tint} onClick={() => wear(as, null)} aria-label="Usual colours">–</button>{Object.entries(COLOURS).map(([c, v]) => <button type="button" key={c} className="avatar" aria-pressed={tint === c} aria-label={c} style={{ background: v.main }} onClick={() => wear(as, c)} />)}</div>
    </>
  );
}
