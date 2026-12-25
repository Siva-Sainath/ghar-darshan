import { useEffect, useRef, useState } from 'react';
import welcome from '../data/welcome.json';
import { listenTo } from '../core/needs.js';
import { FAMILIES } from '../core/families.js';
import { whoAmI, hardIn, colourIn, roomFor, HARD, COLOUR_NAMES } from '../core/welcome.js';
import { HOMES } from '../iso/homes.js';
import { person } from '../art/people.js';
import { lookId } from './looks.js';
import { get, set, applyNeeds, voice, chooseFamily, watchAs, familyNow, useStore } from '../state/store.js';
import FamilyPicture from './FamilyPicture.jsx';
import OwnFamily from './OwnFamily.jsx';
import TalkRow from './TalkRow.jsx';
import Face from './Face.jsx';

export const lineFor = reply => welcome.replies[reply] ?? welcome.kind[reply] ?? welcome[reply];
export const speak = (line, signal) => voice.say({ text: line.text, audio: line.audio, role: 'tara' }, signal);

// You, as you will stand in the home, big enough to see.
function Mirror({ sprite, colour }) {
  const ref = useRef(null);
  useEffect(() => {
    const art = person(lookId(sprite, colour)), c = ref.current;
    c.width = art.width; c.height = art.height;
    c.getContext('2d').drawImage(art, 0, 0);
  }, [sprite, colour]);
  return <canvas ref={ref} className="mirror" role="img" aria-label={colour ? `You, in ${colour}` : 'You'} />;
}

// Four short steps. Each has an answer already chosen, so tapping through takes a few seconds.
export default function Welcome({ onDone, boxRef }) {
  const state = useStore();
  const family = familyNow(state);
  const [step, setStep] = useState('who');
  const [own, setOwn] = useState(false);
  const [note, setNote] = useState('');
  const [reply, setReply] = useState(null);
  const talk = useRef(null), timer = useRef(0);
  const hush = () => { talk.current?.abort(); talk.current = new AbortController(); return talk.current.signal; };
  const say = async (...lines) => { const signal = hush(); for (const line of lines) if (!signal.aborted) await speak(line, signal); };

  useEffect(() => {
    if (step === 'who') say(welcome.who);
    if (step === 'home') say(welcome.home);
    if (step === 'look') say(welcome.look);
    if (step === 'hard') say(welcome.ask, welcome.private);
    setNote('');
  }, [step]);
  useEffect(() => () => { talk.current?.abort(); clearTimeout(timer.current); }, []);

  function pickFamily(id, entry) {
    chooseFamily(id, entry);
    setOwn(false);
  }
  function who(words) {
    const found = whoAmI(words, get().family);
    if (!found) return setNote('I didn’t find that name. Tap a family, then yourself.');
    if (found.family !== get().family) chooseFamily(found.family);
    watchAs(found.person);
    setStep('home');
  }
  const sprite = family.sprites[state.viewer];
  const colour = state.look[state.viewer] ?? null;
  const wear = c => set({ look: { ...get().look, [get().viewer]: c } });
  function look(words) {
    const c = colourIn(words);
    if (c) { wear(c); setNote(''); } else setNote('Try blue, maroon, green or mustard.');
  }
  // What is hard stays on this device. Nothing about it is ever put on the TV or shown to the family.
  function hard(words, chosen) {
    const list = chosen ?? hardIn(words);
    if (!list.length) {
      const out = listenTo(words);
      return out.reply === 'fine' ? finish(null, []) : (setNote(welcome.unclear.text), say(welcome.unclear));
    }
    const heard = list.includes('see') ? listenTo(words) : null;
    // Tapping "Hard to see or hear" does not say which, so both are made easy.
    const settings = list.includes('see') ? (heard.needs.length ? heard.settings : { words: 'xl', strong: true, captions: true, waits: true, slow: true }) : {};
    applyNeeds({ ...settings, hard: list });
    const line = list[0] === 'see' && heard.needs.length ? lineFor(heard.reply) : lineFor(list[0]);
    finish(line, list, settings);
  }
  function finish(line, list, settings = {}) {
    const shown = line ?? welcome.fine;
    setReply(shown);
    say(shown);
    const signal = talk.current.signal;
    // Long enough to read the line, then in we go.
    timer.current = setTimeout(() => done(list, settings, signal), 2600);
  }
  function done(list, settings) {
    clearTimeout(timer.current);
    const speaking = talk.current;
    talk.current = null;
    onDone({ room: roomFor(list), hard: list, voiceOnly: Boolean(settings.voiceOnly && settings.listen), speaking });
  }

  const me = family.people.find(p => p.id === state.viewer);
  return (
    <section className={`welcome-wrap step-${step}`} aria-labelledby="welcome-ask">
      <div className="board welcome" ref={boxRef}>
        <h2 id="welcome-ask" aria-live="polite">{reply ? reply.text : own ? 'Tell me about your family.' : step === 'hard' ? welcome.ask.text : welcome[step].text}</h2>

        {!reply && step === 'who' && (own ? <OwnFamily onDone={entry => { pickFamily('own', entry); setStep('look'); }} onBack={() => setOwn(false)} /> : (
          <>
            <TalkRow label="Your name" onStart={hush} onWords={who} />
            {note && <p className="note" role="status">{note}</p>}
            <div className="families">
              <button type="button" className="btn family own-family" onClick={() => setOwn(true)}><b>Make your own</b><span>Your names, your home.</span></button>
              {FAMILIES.map(f => (
                <button type="button" key={f.id} className="btn family" aria-pressed={state.family === f.id} onClick={() => pickFamily(f.id)}>
                  <FamilyPicture id={f.id} still={state.still} />
                  <b>{f.name}</b><span>{f.line}</span><small>If you love {f.wink}</small>
                </button>
              ))}
            </div>
            <h3>You are</h3>
            <div className="choices">
              {family.people.map(p => <button type="button" key={p.id} className="btn chip" aria-pressed={p.id === state.viewer} onClick={() => watchAs(p.id)}><Face id={p.id} size={40} />{p.name}</button>)}
            </div>
            <button type="button" className="btn primary big next" onClick={() => setStep('home')}>I’m {me.name}</button>
          </>
        ))}

        {!reply && step === 'home' && (
          <>
            <div className="choices">{Object.entries(HOMES).map(([id, h]) => <button type="button" key={id} className="btn" aria-pressed={(state.style ?? family.home) === id} onClick={() => set({ style: id })}>{h.label}</button>)}</div>
            <button type="button" className="btn primary big next" onClick={() => setStep('look')}>This one</button>
          </>
        )}

        {!reply && step === 'look' && (
          <>
            <Mirror sprite={sprite} colour={colour} />
            <div className="choices">
              <button type="button" className="btn" aria-pressed={!colour} onClick={() => wear(null)}>As I am</button>
              {COLOUR_NAMES.map(c => <button type="button" key={c} className="btn" aria-pressed={colour === c} onClick={() => wear(c)}>{c[0].toUpperCase() + c.slice(1)}</button>)}
            </div>
            <TalkRow label={'Or say “the blue one”'} onStart={hush} onWords={look} />
            {note && <p className="note" role="status">{note}</p>}
            <button type="button" className="btn primary big next" onClick={() => setStep('hard')}>Looks good</button>
          </>
        )}

        {!reply && step === 'hard' && (
          <>
            <p className="note">{welcome.private.text}</p>
            <div className="choices">{Object.entries(HARD).map(([id, h]) => <button type="button" key={id} className="btn" onClick={() => hard(h.say, [id])}>{h.say}</button>)}</div>
            <TalkRow label="Or say it your way" onStart={hush} onWords={words => hard(words)} />
            {note && <p className="note" role="status">{note}</p>}
            <button type="button" className="btn fine" onClick={() => finish(null, [])}>Nothing, I’m fine</button>
          </>
        )}

        {reply && <button type="button" className="btn primary big next" onClick={() => done(get().needs[get().viewer]?.hard ?? [], get().needs[get().viewer] ?? {})}>Come in</button>}
        {!reply && !own && step !== 'hard' && <button type="button" className="btn fine" onClick={() => setStep('hard')}>Skip to the last question</button>}
      </div>
    </section>
  );
}
