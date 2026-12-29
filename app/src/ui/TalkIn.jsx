import { useEffect, useRef, useState } from 'react';
import welcome from '../data/welcome.json';
import { FAMILIES } from '../core/families.js';
import { whoAmI } from '../core/welcome.js';
import { yesOrNo } from '../core/invite.js';
import { peopleIn } from '../core/feed.js';
import { listen } from '../voice/listen.js';
import { familyNow, get, set, applyNeeds, watchAs, chooseFamily, voice, useStore } from '../state/store.js';
import Face from './Face.jsx';
import Icon from './Icon.jsx';

const T = welcome.talk;
// Said by Sarvam as they are needed, so they need no recording.
const KEPT = { ask: { text: 'Lovely news. I’ve kept it. Who is telling it? Say your name or tap it.' }, send: { text: 'Thank you. Now choose who should hear it.' } };
// Tara does the asking and the listening. Every question can also be answered with one big button.
export default function TalkIn({ onDone, onTap, boxRef, known }) {
  const state = useStore(), family = familyNow(state), me = family.people.find(p => p.id === state.viewer);
  const [step, setStep] = useState(known || family.id === 'own' ? 'you' : 'name');
  const [says, setSays] = useState('');
  const [hearing, setHearing] = useState(false);
  const [heard, setHeard] = useState('');
  const run = useRef(null), mic = useRef(null), tries = useRef(0), big = useRef(true);
  const quiet = () => { run.current?.abort(); mic.current?.cancel(); mic.current = null; setHearing(false); run.current = new AbortController(); return run.current.signal; };

  const text = { kept: KEPT.ask.text, name: T.name.text, you: `So you are ${me.name}. Is that right?`, big: T.big.text, miss: T.miss.text };
  async function ask(lines, answer) {
    const signal = quiet();
    setHeard('');
    for (const line of lines) { setSays(line.text); await voice.say({ role: 'tara', ...line }, signal); if (signal.aborted) return; }
    if (!answer) return;
    setHearing(true);
    mic.current = listen({
      onInterim: () => {}, onLevel: () => {},
      onWords: words => { setHearing(false); setHeard(words); if (!signal.aborted) answer(words); },
      // After two quiet tries she stops asking and leaves the buttons.
      onFail: why => { setHearing(false); if (!signal.aborted && why === 'silent' && tries.current++ < 1) ask([T.again], answer); },
    });
  }
  const again = answer => ask([T.again], answer);
  // News said before a name is kept, not asked for again: the name comes next, then the news goes to Tell the family.
  const kept = useRef('');
  const isNews = words => words.trim().split(/\s+/).length >= 4;
  const named = id => { watchAs(id); if (kept.current) return toFamily(); setStep('you'); };
  const onName = words => {
    const who = whoAmI(words, get().family);
    if (who) { if (who.family !== get().family) chooseFamily(who.family); return named(who.person); }
    if (isNews(words) && !kept.current) { kept.current = words.trim(); return setStep('kept'); }
    return tries.current++ < 2 ? again(onName) : null;
  };
  async function toFamily() {
    setStep('end');
    const signal = quiet();
    setSays(KEPT.send.text);
    await voice.say({ role: 'tara', ...KEPT.send }, signal);
    if (!signal.aborted) onDone({ room: 'living', then: 'say', params: { words: kept.current, how: 'Heard' } });
  }
  const onYou = words => { const y = yesOrNo(words); y === 'yes' ? setStep('big') : y === 'no' ? setStep('name') : again(onYou); };
  const onBig = words => { const y = yesOrNo(words); y ? (setBig(y === 'yes'), setStep('miss')) : again(onBig); };
  const onMiss = words => finish(peopleIn(words, get().family === state.family ? family.people : familyNow().people, get().viewer)[0] ?? null);
  const setBig = yes => { big.current = yes; applyNeeds({ words: yes ? 'xl' : 'normal', strong: yes, slow: true, waits: true, captions: true, easy: true }); };
  async function finish(person) {
    if (person) set(s => ({ prefs: { ...s.prefs, [s.viewer]: { ...s.prefs[s.viewer], close: [person] } } }));
    if (!get().needs[get().viewer]?.easy) setBig(true);
    setStep('end');
    const signal = quiet();
    setSays(T.end.text);
    await voice.say({ role: 'tara', ...T.end }, signal);
    if (!signal.aborted) onDone({ room: 'living', hard: ['see'], then: 'tv' });
  }
  useEffect(() => {
    tries.current = 0;
    if (step === 'name') ask([T.hello, T.name], onName);
    if (step === 'kept') ask([KEPT.ask], onName);
    if (step === 'you') ask([...(known || family.id === 'own' ? [T.hello] : []), { text: text.you }], onYou);
    if (step === 'big') ask([T.big], onBig);
    if (step === 'miss') ask([T.miss], onMiss);
  }, [step]);
  useEffect(() => () => { run.current?.abort(); mic.current?.cancel(); }, []);

  const others = family.people.filter(p => p.id !== state.viewer);
  return (
    <section className="talkin" aria-labelledby="talkin-says">
      <div className="board" ref={boxRef}>
        <h2 id="talkin-says" aria-live="polite">{says || text[step]}</h2>
        <p className={`ear${hearing ? ' on' : ''}`}><Icon name="mic" size={48} />{hearing ? 'I’m listening. Just speak.' : heard ? `You said: “${heard}”` : ' '}</p>
        {step === 'kept' && <p className="note">You said: “{kept.current}”</p>}
        {/* Whoever comes in is this family's main person until they say otherwise: one tap, no typing. */}
        {(step === 'name' || step === 'kept') && <button type="button" className="btn primary big next" onClick={() => named(state.viewer)}>I’m {me.name}</button>}
        {(step === 'name' || step === 'kept') && <div className="choices">{family.people.filter(p => p.id !== state.viewer).map(p => <button type="button" key={p.id} className="btn chip" onClick={() => named(p.id)}><Face id={p.id} size={64} />{p.name}</button>)}</div>}
        {step === 'you' && <><Face id={me.id} size={128} /><Pair yes="Yes, that’s me" no="No" onYes={() => setStep('big')} onNo={() => setStep('name')} /></>}
        {step === 'big' && <Pair yes="Yes, make them big" no="They’re fine" onYes={() => { setBig(true); setStep('miss'); }} onNo={() => { setBig(false); setStep('miss'); }} />}
        {step === 'miss' && <div className="choices">{others.map(p => <button type="button" key={p.id} className="btn chip" onClick={() => finish(p.id)}><Face id={p.id} size={64} />{p.name}</button>)}</div>}
        <div className="choices"><button type="button" className="btn small" onClick={() => { quiet(); onTap(); }}>I’d rather tap</button>{step === 'name' && family.id !== 'own' && FAMILIES.length > 1 && <span className="note">Say your name, or just start telling your news.</span>}</div>
      </div>
    </section>
  );
}
const Pair = ({ yes, no, onYes, onNo }) => <div className="pair"><button type="button" className="btn primary big" onClick={onYes}>{yes}</button><button type="button" className="btn big" onClick={onNo}>{no}</button></div>;
