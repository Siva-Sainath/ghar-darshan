import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createEngine } from './world/engine.js';
import { PEOPLE_SPOTS, roomAt } from './world/map.js';
import { route } from './core/intent.js';
import { bulletinFor } from './core/bulletin.js';
import { listen } from './voice/listen.js';
import { useStore, get, set, membersOf, audienceOf, consentOf, storiesOf, director, voice } from './state/store.js';
import home from './data/home.json';
import TopBar from './ui/TopBar.jsx';
import Dock from './ui/Dock.jsx';
import Card from './ui/Card.jsx';
import Arrival from './ui/Arrival.jsx';
import { WAYS } from './ui/ways.js';
import { CARDS } from './cards/index.js';

const ROOM_OF = { tv: 'living', radio: 'living', see: 'living', paper: 'living', year: 'living', chat: 'living', gift: 'living', cook: 'kitchen', study: 'study', court: 'court' };
const SPOT_OF_THING = { tv: 'tv', radio: 'radio', paper: 'paper', phone: 'chat', diya: 'court', carrom: 'court' };
const ROOM_WORDS = { kitchen: 'in the kitchen', living: 'in the living room', study: 'in the study', court: 'in the courtyard' };
const stillWanted = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const state = useStore();
  const members = membersOf(state);
  const me = members.find(m => m.id === state.viewer);
  const way = state.way[state.viewer] ?? 'watch';
  const [entered, setEntered] = useState(false);
  const [card, setCard] = useState(null);
  const [feedback, setFeedback] = useState({ text: '' });
  const [voiceState, setVoiceState] = useState('idle');
  const [heard, setHeard] = useState('');
  const host = useRef(null), engine = useRef(null), topRef = useRef(null), dockRef = useRef(null), inputRef = useRef(null);
  const stopListening = useRef(null), timer = useRef(0);
  const [cardEl, setCardEl] = useState(null);

  const say = (text, action) => setFeedback({ text, action });

  function open(name, params = {}) {
    const e = engine.current;
    if (!name) return goHome();
    setCard({ name, ...params });
    const room = ROOM_OF[name];
    if (room) { e.goTo(room); e.frame(room); }
  }
  function goHome() {
    director.stop();
    setCard(null);
    engine.current.frame('home');
    engine.current.goTo('home');
    say('You are Home. Say what you need.');
  }

  function act(words) {
    const r = route(words, membersOf(get()), get().viewer);
    if (r.miss) { setVoiceState('error'); return say(r.say); }
    clearTimeout(timer.current);
    setVoiceState('thinking');
    engine.current.setMood('thinking');
    say(r.say);
    timer.current = setTimeout(() => {
      engine.current.setMood(null);
      setVoiceState('success');
      if (r.card === 'bigger') return set({ big: Math.min(2, get().big + 1) });
      if (r.card === 'quiet') return set({ quiet: true });
      open(r.card, r);
    }, 500);
  }

  function mic() {
    if (voiceState === 'listening') { stopListening.current?.(); engine.current.setMood(null); return setVoiceState('idle'); }
    voice.unlock();
    director.stop();
    setHeard('');
    setVoiceState('listening');
    engine.current.setMood('listening');
    stopListening.current = listen({
      onInterim: setHeard,
      onWords: words => { engine.current.setMood(null); act(words); },
      onFail: () => { engine.current.setMood(null); setVoiceState('error'); say('The microphone did not work here. Type it instead.'); inputRef.current?.focus(); },
      onLevel: v => engine.current?.setLoudness(v),
    });
  }

  function enter() {
    voice.unlock();
    setEntered(true);
    set({ way: { ...state.way, [state.viewer]: way } });
    engine.current.goTo('home');
    const count = bulletinFor(audienceOf(get()), storiesOf(get()), membersOf(get()), consentOf(get())).items.length;
    const w = WAYS[way];
    say(count ? `${count} stories came in while you were away. ${w.offer}?` : 'Nothing new while you were away.', { label: w.offer, run: () => open(w.card) });
  }

  useLayoutEffect(() => {
    const e = createEngine(host.current, {
      reduced: stillWanted(),
      onTap: tap => handlers.current.tap(tap),
    });
    engine.current = e;
    e.setStatus(Object.fromEntries(Object.entries(home.people).map(([id, p]) => [id, p.status])));
    e.setViewer(get().viewer);
    e.waitAtGate();
    return () => { clearTimeout(timer.current); stopListening.current?.(); e.destroy(); };
  }, []);

  const handlers = useRef({});
  handlers.current.tap = tap => {
    if (!entered) return;
    if (tap.person) return tap.person === state.viewer ? open('who') : open('person', { person: tap.person });
    if (tap.thing) return open(SPOT_OF_THING[tap.thing]);
    if (tap.room === 'kitchen') return open('cook');
    if (tap.room === 'study') return open('study');
    if (tap.room === 'court') return open('court');
    if (tap.tile) engine.current.goTo({ ...tap.tile, dir: 'down' });
  };

  useEffect(() => { engine.current.setViewer(state.viewer); }, [state.viewer]);
  useEffect(() => { engine.current.setDiyas(state.diyas); }, [state.diyas]);
  useEffect(() => { engine.current.setDecor(state.decor); }, [state.decor]);
  useEffect(() => {
    document.documentElement.dataset.big = state.big;
    document.documentElement.toggleAttribute('data-contrast', state.contrast);
    document.documentElement.toggleAttribute('data-still', state.still);
    engine.current.setStill(state.still);
  }, [state.big, state.contrast, state.still]);

  // The house moves over so the person stays in view beside, or above, whatever is open.
  useLayoutEffect(() => {
    const measure = () => {
      const top = topRef.current?.offsetHeight ?? 0, dock = dockRef.current?.offsetHeight ?? 0;
      // offsetWidth and offsetLeft ignore the little slide a card makes as it arrives.
      const r = cardEl?.isConnected ? { width: cardEl.offsetWidth, left: cardEl.getBoundingClientRect().left, top: cardEl.getBoundingClientRect().top } : null;
      const side = r && r.width < window.innerWidth - 40;
      engine.current.setViewInset({ top, bottom: r && !side ? window.innerHeight - r.top : dock, right: side ? window.innerWidth - r.left : 0 });
    };
    measure();
    const watch = new ResizeObserver(measure);
    for (const el of [topRef.current, dockRef.current, cardEl]) if (el) watch.observe(el);
    window.addEventListener('resize', measure);
    return () => { watch.disconnect(); window.removeEventListener('resize', measure); };
  }, [cardEl, entered]);

  const shown = card && CARDS[card.name];
  const app = { open, home: goHome, say, engine: engine.current, card };

  return (
    <>
      <main ref={host} className="house" />
      <ul className="sr-only" aria-label="Who is where">
        {members.map(m => <li key={m.id}>{m.id === state.viewer ? `${m.name} (you)` : m.name}: {home.people[m.id].doing}, {ROOM_WORDS[roomAt(PEOPLE_SPOTS[m.id].x, PEOPLE_SPOTS[m.id].y)] ?? 'at home'}.</li>)}
      </ul>
      {!entered ? (
        <Arrival boardRef={setCardEl} name={me.name} way={way} onWay={id => set({ way: { ...state.way, [state.viewer]: id } })} onEnter={enter} />
      ) : (
        <>
          <TopBar barRef={topRef} name={me.name} muted={state.muted} onSound={() => set({ muted: !state.muted })} onOpen={open} />
          {shown && (
            <Card key={card.name} title={shown.title} line={shown.line} wide={shown.wide} onHome={goHome} cardRef={setCardEl}>
              {shown.Body && <shown.Body state={state} app={app} card={card} />}
            </Card>
          )}
          <Dock dockRef={dockRef} inputRef={inputRef} card={card?.name ?? null} feedback={feedback} voiceState={voiceState} heard={heard}
            onSend={words => { voice.unlock(); engine.current.gust(); act(words); }} onMic={mic} onOpen={name => { open(name); say(name ? `Going to ${CARDS[name].title}.` : 'You are Home.'); }} />
        </>
      )}
    </>
  );
}
