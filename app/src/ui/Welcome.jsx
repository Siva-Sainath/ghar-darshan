import { useEffect, useRef, useState } from 'react';
import welcome from '../data/welcome.json';
import { listenTo } from '../core/needs.js';
import { FAMILIES } from '../core/families.js';
import { whoAmI, hardIn, colourIn, roomFor, HARD } from '../core/welcome.js';
import HomePicker from './HomePicker.jsx';
import Avatars from './Avatars.jsx';
import { get, set, applyNeeds, voice, chooseFamily, watchAs, familyNow, useStore } from '../state/store.js';
import { askReady, useHome } from '../state/sync.js';
import FamilyPicture from './FamilyPicture.jsx';
import OwnFamily from './OwnFamily.jsx';
import TalkRow from './TalkRow.jsx';
import Face from './Face.jsx';

export const lineFor = reply => welcome.replies[reply] ?? welcome.kind[reply] ?? welcome[reply];
export const speak = (line, signal) => voice.say({ text: line.text, audio: line.audio, role: 'tara' }, signal);

// Four short steps. Each has an answer already chosen, so tapping through takes a few seconds.
export default function Welcome({ onDone, boxRef }) {
  const state = useStore();
  const family = familyNow(state);
  const [step, setStep] = useState('who');
  const [own, setOwn] = useState(false);
  // Nobody is listed until a family has been picked.
  const [picked, setPicked] = useState(false);
  const [note, setNote] = useState('');
  const [reply, setReply] = useState(null);
  // A family just typed in can be brought in straight away, where the server has a shared home.
  const [made, setMade] = useState(false);
  const { ready } = useHome();
  const bring = made && Boolean(ready) && state.family === 'own';
  useEffect(() => { askReady(); }, []);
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
    setPicked(true);
    setMade(Boolean(entry));
  }
  function who(words) {
    const found = whoAmI(words, get().family);
    if (!found) return setNote('I didn’t find that name. Tap your family.');
    if (found.family !== get().family) chooseFamily(found.family);
    watchAs(found.person);
    setStep('home');
  }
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
    // Long enough to read the line, then in we go.
    // With the family still to be brought in, it waits to be told which.
    if (!bring) timer.current = setTimeout(() => done(list, settings), 2600);
  }
  function done(list, settings, then) {
    clearTimeout(timer.current);
    const speaking = talk.current;
    talk.current = null;
    onDone({ room: roomFor(list), hard: list, voiceOnly: Boolean(settings.voiceOnly && settings.listen), speaking, then });
  }

  const come = then => done(get().needs[get().viewer]?.hard ?? [], get().needs[get().viewer] ?? {}, then);

  const me = family.people.find(p => p.id === state.viewer);
  return (
    <section className={`welcome-wrap step-${step}`} aria-labelledby="welcome-ask">
      <div className="board welcome" ref={boxRef}>
        <h2 id="welcome-ask" aria-live="polite">{reply ? reply.text : own ? 'Tell me about your family or friends.' : step === 'who' && !picked ? 'Which family shall we visit?' : step === 'hard' ? welcome.ask.text : welcome[step].text}</h2>

        {!reply && step === 'who' && (own ? <OwnFamily onDone={entry => { pickFamily('own', entry); setStep('look'); }} onBack={() => setOwn(false)} /> : (
          <>
            {picked && <TalkRow speakOnly label="Your name" onStart={hush} onWords={who} />}
            {note && <p className="note" role="status">{note}</p>}
            {picked ? (
              <>
                <h3>{family.name}. Which one is you?</h3>
                <div className="choices">
                  {family.people.map(p => <button type="button" key={p.id} className="btn chip" aria-pressed={p.id === state.viewer} onClick={() => watchAs(p.id)}><Face id={p.id} size={40} />{p.name}</button>)}
                </div>
                <button type="button" className="btn primary big next" onClick={() => setStep('home')}>I’m {me.name}</button>
                <button type="button" className="btn fine" onClick={() => setPicked(false)}>Other families</button>
              </>
            ) : (
              <div className="families">
                {FAMILIES.map(f => (
                  <button type="button" key={f.id} className="btn family" onClick={() => pickFamily(f.id)}>
                    <FamilyPicture id={f.id} still={state.still} />
                    <b>{f.name}</b><span>{f.line}</span>{f.wink && <small>If you love {f.wink}</small>}
                  </button>
                ))}
                <button type="button" className="btn family" onClick={() => setOwn(true)}><FamilyPicture still={state.still} /><b>Your own family or friends</b><span>Type your names and pick a house. Friends can make a hangout of their own.</span></button>
              </div>
            )}
          </>
        ))}

        {!reply && step === 'home' && (
          <>
            <HomePicker value={state.style ?? family.home} onPick={id => set({ style: id })} />
            <button type="button" className="btn primary big next" onClick={() => setStep('look')}>This one</button>
          </>
        )}

        {!reply && step === 'look' && (
          <>
            <div className="choices">
              <Avatars />
            </div>
            <TalkRow speakOnly label="A colour" onStart={hush} onWords={look} />
            {note && <p className="note" role="status">{note}</p>}
            <button type="button" className="btn primary big next" onClick={() => setStep('hard')}>Looks good</button>
          </>
        )}

        {!reply && step === 'hard' && (
          <>
            <p className="note">{welcome.private.text}</p>
            <div className="choices">{Object.entries(HARD).map(([id, h]) => <button type="button" key={id} className="btn" onClick={() => hard(h.say, [id])}>{h.say}</button>)}</div>
            {note && <p className="note" role="status">{note}</p>}
            <div className="hard-end">
              <TalkRow speakOnly label="Say it your way" onStart={hush} onWords={words => hard(words)} />
              <button type="button" className="btn fine" onClick={() => finish(null, [])}>Nothing, I’m fine</button>
            </div>
          </>
        )}

        {reply && !bring && <button type="button" className="btn primary big next" onClick={() => come()}>Come in</button>}
        {reply && bring && (
          <>
            <p className="note">One link brings the whole family in.</p>
            <div className="choices">
              <button type="button" className="btn primary big" onClick={() => come('invite')}>Bring them in</button>
              <button type="button" className="btn" onClick={() => come()}>Later</button>
            </div>
          </>
        )}
        {!reply && !own && step !== 'hard' && <button type="button" className="skip" onClick={() => { hush(); done([], {}); }}>Skip, go straight in</button>}
      </div>
    </section>
  );
}
