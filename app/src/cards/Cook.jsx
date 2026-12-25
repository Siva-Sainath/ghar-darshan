import { useEffect, useState } from 'react';
import { recipesFor, unsafe, CANT } from '../core/cooking.js';
import { familyNow, nameOf, voice } from '../state/store.js';
import TalkRow from '../ui/TalkRow.jsx';

const read = text => { voice.unlock(); voice.say({ text, role: 'tara' }, new AbortController().signal); };
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// One big step at a time. The steps work with no internet; only questions need it.
export default function Cook({ state, app, card }) {
  const family = familyNow(state);
  const recipes = recipesFor(family.id);
  const [id, setId] = useState(recipes.some(r => r.id === card.topic) ? card.topic : null);
  const [n, setN] = useState(0);
  const [left, setLeft] = useState(null);
  const [asked, setAsked] = useState(null);
  const recipe = recipes.find(r => r.id === id);

  useEffect(() => { if (recipes.some(r => r.id === card.topic)) { setId(card.topic); setN(0); } }, [card.topic]);
  useEffect(() => {
    if (left === null) return;
    if (left === 0) { voice.cue('ping'); return; }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  // "Next", "again" and "back" said aloud work like the buttons.
  useEffect(() => {
    if (!recipe || !card.command) return;
    if (card.command === 'next') setN(i => Math.min(i + 1, recipe.lines.length - 1));
    if (card.command === 'back') setN(i => Math.max(i - 1, 0));
    if (card.command === 'again') read(recipe.lines[n]);
  }, [card.stamp]);

  const helper = recipe?.by && recipe.by !== state.viewer ? recipe.by : family.cooks.any.find(p => p !== state.viewer);
  async function ask(question) {
    if (unsafe(question)) return setAsked({ question, answer: CANT });
    setAsked({ question, answer: 'One moment.' });
    try {
      const res = await fetch('/api/cook', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: question.slice(0, 200), title: recipe.title, lines: recipe.lines }), signal: AbortSignal.timeout(14_000) });
      if (!res.ok) throw new Error('cook');
      setAsked({ question, answer: (await res.json()).answer, computer: true });
    } catch { setAsked({ question, answer: `I can’t answer just now. The steps still work.${helper ? ` You could ask ${nameOf(helper)}.` : ''}` }); }
  }

  if (!recipe) return (
    <>
      <p>What are we cooking?</p>
      <div className="people">
        {recipes.map(r => <button type="button" key={r.id} className="btn big" onClick={() => { setId(r.id); setN(0); }}>{r.title}{r.by ? `, ${nameOf(r.by)}’s way` : ''}</button>)}
      </div>
    </>
  );
  return (
    <>
      <p className="meta"><b>{recipe.title}</b>{recipe.by ? `, ${nameOf(recipe.by)}’s way` : ', from our sample book'}. Step {n + 1} of {recipe.lines.length}.</p>
      <p className="step" role="status">{recipe.lines[n]}</p>
      <div className="choices">
        <button type="button" className="btn" disabled={!n} onClick={() => setN(n - 1)}>Back</button>
        <button type="button" className="btn" onClick={() => read(recipe.lines[n])}>Again</button>
        {n < recipe.lines.length - 1 ? <button type="button" className="btn primary" onClick={() => setN(n + 1)}>Next</button>
          : <button type="button" className="btn primary" onClick={() => app.open('compose', { type: 'tell', id: 'cooked' })}>Tell them I cooked it</button>}
      </div>
      <div className="choices" role="group" aria-label="Timer">
        {left ? <button type="button" className="btn small" onClick={() => setLeft(null)}>Stop timer, {clock(left)}</button>
          : [1, 5, 10].map(m => <button type="button" key={m} className="btn small" onClick={() => setLeft(m * 60)}>{m} min timer</button>)}
      </div>
      {left === 0 && <p className="announce" role="status">Time’s up.</p>}
      <p className="note">Stuck? Ask, like “it is too salty”.</p>
      <TalkRow label="Ask about this dish" onWords={ask} />
      {asked && <p className="announce" role="status">{asked.answer}{asked.computer && <span className="note"> From a computer, not from the family.</span>}</p>}
    </>
  );
}
