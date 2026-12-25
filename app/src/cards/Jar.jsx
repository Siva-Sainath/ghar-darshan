import { useState } from 'react';
import { jarsFor, canLift } from '../core/cooking.js';
import { familyNow, membersOf, nameOf, leaveRecipe } from '../state/store.js';
import Face from '../ui/Face.jsx';
import Leave from './Leave.jsx';

const whom = (to, viewer) => (to === 'all' ? 'everyone' : to === viewer ? 'you' : nameOf(to));

// A jar on the shelf: what is in it, and only for whom it was left.
export default function Jar({ state, app, card }) {
  const family = familyNow(state);
  const jar = jarsFor(family.id).find(j => j.id === card.id);
  const [lifted, setLifted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const left = state.recipes.filter(r => r.jar === jar.id).reverse();
  const inside = [...(jar.words ? [{ id: jar.id, from: jar.by, to: jar.to, text: jar.words, recipe: jar.recipe, prank: jar.prank }] : []), ...left];
  const mine = inside.filter(x => canLift(x, state.viewer));
  const others = inside.filter(x => !canLift(x, state.viewer));
  return (
    <>
      {!inside.length && <p>Nothing is in this jar yet.</p>}
      {others.map(x => <p key={x.id} className="note">{nameOf(x.from)} left something for {nameOf(x.to)}. Only {nameOf(x.to)} can open it.</p>)}
      {mine.length > 0 && !lifted && <button type="button" className="btn primary big" onClick={() => setLifted(true)}>Lift the lid</button>}
      {lifted && mine.map(x => (
        <div key={x.id} className="person-row">
          <Face id={x.from} size={48} />
          <div>
            <p className="meta"><b>{nameOf(x.from)}</b>, for {whom(x.to, state.viewer)}</p>
            {x.text && <p>{x.text}</p>}
            {x.clip && <audio controls src={x.clip} />}
            {x.prank && <p className="note">A joke from the kitchen.</p>}
            {x.recipe && <button type="button" className="btn small" onClick={() => app.open('cook', { topic: x.recipe })}>Cook this</button>}
          </div>
        </div>
      ))}
      {leaving
        ? <Leave people={membersOf(state).filter(p => p.id !== state.viewer)} everyone label="Your recipe or a few words" button="Put it in the jar" onLeave={x => { leaveRecipe({ jar: jar.id, ...x }); setLifted(true); setLeaving(false); }} />
        : <button type="button" className="btn" onClick={() => setLeaving(true)}>Leave a recipe</button>}
    </>
  );
}
