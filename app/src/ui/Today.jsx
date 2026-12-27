// What the shared home has for today, in the living room: the question, whose answers stay sealed until you have
// answered, and the lamps, one a day each.
import { useState } from 'react';
import { useStore, nameOf, isShe, familyNow } from '../state/store.js';
import { useHome, lightLamp } from '../state/sync.js';
import Face from './Face.jsx';
import Icon from './Icon.jsx';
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

// Who has joined, and whose lamp is lit today. Nothing until there is somebody else to light one.
export function useLamps() {
  const state = useStore(), { home, today } = useHome(), me = state.viewer;
  if (!home || home.gone || !today || home.as !== me) return null;
  const joined = familyNow(state).people.map(p => p.id).filter(id => home.in?.includes(id));
  if (joined.length < 2) return null;
  const lit = joined.filter(id => today.lit.includes(id) || (id === me && state.lamp === today.day));
  return { day: today.day, me, joined, lit, all: lit.length === joined.length };
}

function Lamps() {
  const lamps = useLamps();
  if (!lamps) return null;
  const { me, joined, lit, all } = lamps;
  return (
    <div className="lamps">
      <ul aria-label="Lamps today">
        {joined.map(id => (
          <li key={id} className={lit.includes(id) ? 'lit' : ''}>
            <Face id={id} size={40} />
            <Icon name="diya" size={28} />
            <span className="sr-only">{id === me ? 'Your' : `${nameOf(id)}’s`} lamp is {lit.includes(id) ? 'lit' : 'not lit yet'}</span>
          </li>
        ))}
      </ul>
      {!lit.includes(me) ? <button type="button" className="btn" onClick={lightLamp}>Light your lamp</button>
        : <p className="waiting-why">{all ? 'Every lamp is lit.' : `${lit.length} of ${joined.length} lit today.`}</p>}
    </div>
  );
}

// Folded away for as long as this page is open, so that the room can be seen. On a phone it starts folded: whoever
// has just come home stands behind it.
let folded = null;
const startsOpen = () => (folded === null ? matchMedia('(min-width: 760px)').matches : !folded);

export default function Today({ app }) {
  const today = useToday(), [open, setOpen] = useState(startsOpen);
  if (!today) return null;
  const { question, mine, others, answers } = today, heard = answers.filter(a => a !== mine);
  return (
    <section className="waiting today" aria-labelledby="today-title">
      <div className="today-head">
        <h3 id="today-title">Today’s question</h3>
        <button type="button" className="btn fold" aria-expanded={open} onClick={() => { folded = open; setOpen(!open); }}>{open ? 'Hide' : 'Show'}</button>
      </div>
      {!open && !mine && <p className="waiting-why">{sealed(others)}</p>}
      {open && <>
      {!mine && <p className="waiting-words">{question}</p>}
      <p className="waiting-why">{!mine ? sealed(others) : heard.length ? `${listed(heard.map(a => a.from))} answered too.` : 'Yours is in. Nobody else has answered yet.'}</p>
      <button type="button" className={`btn${mine ? '' : ' primary'}`} onClick={() => app.open('today')}>{!mine ? 'Answer' : 'See the answers'}</button>
      <Lamps />
      </>}
    </section>
  );
}
