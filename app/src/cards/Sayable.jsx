// What can be said to the home, as buttons: tap one and it happens, or say it in any Indian language.
import { membersOf } from '../state/store.js';

// The same orders in other languages. These few are understood on the phone itself, and answered in that language.
const OWN = [['hi', 'Hindi', 'खबर सुनाओ'], ['te', 'Telugu', 'వార్తలు చెప్పు'], ['ta', 'Tamil', 'செய்திகள்'], ['hi', 'Hindi', 'फोटो दिखाओ']];

const groups = (a, b) => [
  ['News and family', ['what’s the news', 'show the family pictures', 'read me the paper', `call ${a}`, 'who is free', 'family updates']],
  ['The house', ['go to the kitchen', 'what’s in the almirah', 'memory rooms', 'make it a village house', 'change my clothes to blue', 'bigger words']],
  ['Fun and together', [`play a prank on ${b}`, 'give me a hint', `send ${a} a gift`, 'video hello', 'radio', 'connect my assistant']],
];

export default function Sayable({ state, app }) {
  const others = membersOf(state).filter(m => m.id !== state.viewer);
  const a = (others.find(m => m.id === 'dadi') ?? others[0])?.name ?? 'Dadi', b = (others.find(m => m.id === 'rohan') ?? others[1] ?? others[0])?.name ?? a;
  return (
    <>
      {groups(a, b).map(([title, lines]) => (
        <section key={title}>
          <h3>{title}</h3>
          <div className="choices">{lines.map(words => <button type="button" key={words} className="btn" onClick={() => { app.home(); app.hear(words); }}>“{words}”</button>)}</div>
        </section>
      ))}
      <section>
        <h3>In your own language</h3>
        <div className="choices">{OWN.map(([tongue, language, words]) => <button type="button" key={words} className="btn" lang={tongue} aria-label={`${words}, in ${language}`} onClick={() => { app.home(); app.sayAs(words, tongue); }}>“{words}”</button>)}</div>
      </section>
      <p className="note">To tell the family something, just say what happened. Any Indian language works.</p>
    </>
  );
}
