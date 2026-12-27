// The question of the day, in the living room of a shared home. What the others said is not on this phone until you
// have answered.
import { useStore, nameOf, isShe } from '../state/store.js';
import { useHome } from '../state/sync.js';
import { questionFor } from '../core/daily.js';
import './waiting.css';

export const listed = ids => { const names = ids.map(nameOf); return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]; };
export function sealed(others) {
  if (!others.length) return 'Nobody has answered yet.';
  const she = isShe(others[0]), them = others.length > 1 || she === undefined ? 'them' : she ? 'hers' : 'his';
  return `${listed(others)} ${others.length > 1 ? 'have' : 'has'} answered. Answer to hear ${them}.`;
}

// What this phone may show: nothing unless it is in a shared home and looking as the person it belongs to.
export function useToday() {
  const state = useStore(), { home, today } = useHome(), me = state.viewer;
  if (!home || home.gone || !today || home.as !== me) return null;
  const { day } = today, answers = state.daily.filter(a => a.day === day);
  const mine = answers.find(a => a.from === me);
  return { day, question: questionFor(day), answers, mine, others: today.answered.filter(id => id !== me) };
}

export default function Today({ app }) {
  const today = useToday();
  if (!today) return null;
  const { question, mine, others, answers } = today, heard = answers.filter(a => a !== mine);
  return (
    <section className="waiting today" aria-labelledby="today-title">
      <h3 id="today-title">Today’s question</h3>
      <p className="waiting-words">{question}</p>
      <p className="waiting-why">{!mine ? sealed(others) : heard.length ? `${listed(heard.map(a => a.from))} answered too.` : 'Yours is in. Nobody else has answered yet.'}</p>
      <button type="button" className={`btn${mine ? '' : ' primary'}`} onClick={() => app.open('today')}>{!mine ? 'Answer' : 'See the answers'}</button>
    </section>
  );
}
