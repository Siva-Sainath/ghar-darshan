import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createEngine } from './world/engine.js';
import { PEOPLE_SPOTS, roomAt } from './world/map.js';
import { decide, shortcut } from './core/decide.js';
import { askAction } from './voice/ask.js';
import { mayAir } from './core/bulletin.js';
import data from './data/raichand.json';
import reactions from './data/reactions.json';
import { listen } from './voice/listen.js';
import { useStore, get, set, membersOf, audienceOf, consentOf, storiesOf, messagesOf, storyFor, tonight, receive, nameOf, applyNeeds, needsOf, director, voice } from './state/store.js';
import home from './data/home.json';
import TopBar from './ui/TopBar.jsx';
import Dock from './ui/Dock.jsx';
import Card from './ui/Card.jsx';
import LivingRoom from './ui/LivingRoom.jsx';
import Icon from './ui/Icon.jsx';
import Arrival from './ui/Arrival.jsx';
import Welcome, { lineFor, speak } from './ui/Welcome.jsx';
import { listenTo } from './core/needs.js';
import { WAYS } from './ui/ways.js';
import { CARDS } from './cards/index.js';

const ROOM_OF = { tv: 'living', radio: 'living', see: 'living', chat: 'living' };
const SPOT_OF_THING = { tv: 'tv', radio: 'radio', phone: 'chat' };
// Who knows which dish, and who to ask about what, from the family's own details.
const listed = key => Object.entries(home.people).reduce((all, [id, p]) => { for (const x of p[key]) (all[x] ??= []).push(id); return all; }, {});
const COOKS = listed('cook'), ADVISERS = listed('advice');
const HEARING = {
  silent: 'I didn’t hear anything. Tap Speak and try again.',
  server: 'I couldn’t catch that just now. Could you type it?',
  mic: 'I couldn’t hear the mic here. Could you type it?',
};
const ROOM_WORDS = { kitchen: 'in the kitchen', living: 'in the living room', study: 'in the study', court: 'in the courtyard' };
// Cards that are used inside the living room.
const IN_ROOM = ['tv', 'chat', 'radio'];
const tidy = words => words.replace(/[.!?]+$/, '');
const stillWanted = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const state = useStore();
  const members = membersOf(state);
  const me = members.find(m => m.id === state.viewer);
  const [stage, setStage] = useState('door');
  const entered = stage === 'in';
  const needs = needsOf(state);
  const talk = useRef(null);
  const [card, setCard] = useState(null);
  const [feedback, setFeedback] = useState({ text: '' });
  const [voiceState, setVoiceState] = useState('idle');
  const [heard, setHeard] = useState('');
  const host = useRef(null), engine = useRef(null), topRef = useRef(null), dockRef = useRef(null), inputRef = useRef(null);
  const stopListening = useRef(null), timer = useRef(0);
  const [cardEl, setCardEl] = useState(null);
  const [free, setFree] = useState(null);
  const [inside, setInside] = useState(false);
  const [mark, setMark] = useState(null);
  // On a phone the TV's extra buttons stay folded away until asked for.
  const [more, setMore] = useState(false);
  useEffect(() => { setMore(false); }, [card?.name]);
  const room = useRef(null);
  const wantsRoom = entered && IN_ROOM.includes(card?.name);
  // Walk in: the camera pushes toward the doorway first, then the room opens round you.
  useEffect(() => {
    if (!wantsRoom) return setInside(false);
    const t = setTimeout(() => setInside(true), stillWanted() || get().still ? 0 : 700);
    return () => clearTimeout(t);
  }, [wantsRoom]);
  useEffect(() => { if (!mark) return; const t = setTimeout(() => setMark(null), 2500); return () => clearTimeout(t); }, [mark]);
  useEffect(() => { engine.current.setPaused(inside); }, [inside]);
  // Inside a room there is one way out, at the top: "All rooms".
  useEffect(() => { document.documentElement.toggleAttribute('data-inside', wantsRoom); }, [wantsRoom]);

  const say = (text, action) => setFeedback({ text, action });

  function open(name, params = {}) {
    const e = engine.current;
    if (!name) return goHome();
    // A screen that isn't built is never opened.
    if (name !== 'react' && !CARDS[name]) return;
    if (name !== 'tv') director.stop();
    // The offer has been taken up.
    setFeedback(f => (f.action ? { text: '' } : f));
    // "Laugh at that" answers whatever is on the TV.
    if (name === 'react') return setCard(c => ({ ...(c?.name === 'tv' ? c : { name: 'tv' }), kind: params.kind, stamp: Date.now() }));
    setCard({ name, ...params, kind: undefined });
    const room = ROOM_OF[name];
    if (room) { e.goTo(room); e.frame(room); }
  }
  function goHome() {
    director.stop();
    setCard(null);
    engine.current.frame('home');
    engine.current.goTo('home');
    say('We’re home. What would you like?');
  }

  // Words from the mic or the text box: Sarvam Prism picks the action, core/decide.js says what it means here.
  const asked = useRef(0);
  async function act(words) {
    const n = ++asked.current;
    // Short orders for whatever is open need no help.
    const command = words.toLowerCase().match(/^(next|again|slower|pause|stop)[.!]?$/)?.[1];
    if (command && ['tv', 'radio', 'see'].includes(card?.name)) {
      if (card.name === 'tv') command === 'next' ? director.skip() : command === 'again' ? director.start() : director.stop();
      setCard(c => ({ ...c, command, stamp: Date.now() }));
      setVoiceState('success');
      engine.current.setMood(null);
      return say(`Heard: “${tidy(words)}”.`);
    }
    setVoiceState('thinking');
    engine.current.setMood('thinking');
    say(`Heard: “${tidy(words)}”. One moment.`);
    const answer = shortcut(words) ? null : await askAction(words);
    if (n !== asked.current) return;
    const onAir = card?.name === 'tv' && ['story', 'replay'].includes(director.get().at);
    carryOut(decide({ words, answer, members: membersOf(get()), viewer: get().viewer, cooks: COOKS, advisers: ADVISERS, onAir }), words);
  }
  function carryOut(out, words) {
    engine.current.setMood(null);
    setVoiceState(out.miss ? 'error' : 'success');
    if (out.do === 'comfort') return adjust(words);
    if (out.do === 'home') return goHome();
    if (out.do === 'hush') set({ quiet: true });
    if (out.do === 'react') open('react', { kind: out.kind });
    let reply = out.say, offered = out.offer && { label: out.offer.label, run: () => carryOut(out.offer.plan, words) };
    if (out.open) {
      open(out.open, out.params);
      // "Any news of Rohan?" goes straight to his story, or says there is none and offers a call.
      const about = out.params?.about;
      if (about) {
        const item = tonight(get()).find(x => x.story.by === about || x.story.people.includes(about));
        if (item) director.play(item.story);
        else { reply = `Nothing new about ${nameOf(about)} tonight.`; offered = { label: `Call ${nameOf(about)}`, run: () => open('person', { person: about }) }; }
      }
    }
    say(`Heard: “${tidy(words)}”. ${reply}`, offered);
  }

  function mic() {
    // A second tap ends the recording and sends it.
    if (voiceState === 'listening') { stopListening.current?.(); return; }
    voice.unlock();
    director.stop();
    setHeard('');
    setVoiceState('listening');
    engine.current.setMood('listening');
    stopListening.current = listen({
      onInterim: setHeard,
      onWords: words => act(words),
      onFail: why => { engine.current.setMood(null); setVoiceState('error'); say(HEARING[why] ?? HEARING.mic); inputRef.current?.focus(); },
      onLevel: v => engine.current?.setLoudness(v),
    });
  }

  function offer() {
    const count = tonight(get()).length, w = WAYS[get().way[get().viewer] ?? 'watch'];
    say(count ? `${count} stories came in while you were away. ${w.offer}?` : 'It’s quiet today. A nice time to call someone.', { label: w.offer, run: () => { talk.current?.abort(); open(w.card); } });
  }
  // Said at any time: "it's too fast", "I can't see this". The change shows at once, and Tara answers.
  async function adjust(words) {
    const out = listenTo(words, needsOf(get()));
    applyNeeds(out.settings);
    const line = lineFor(out.reply), story = director.get().story;
    director.stop();
    if (card?.name === 'radio') setCard(c => ({ ...c, command: 'pause', stamp: Date.now() }));
    setVoiceState('success');
    engine.current.setMood(null);
    say(line.text);
    talk.current?.abort(); talk.current = new AbortController();
    const signal = talk.current.signal;
    await speak(line, signal);
    if (signal.aborted) return;
    if (card?.name === 'tv' && story) director.play(story);
    if (card?.name === 'radio') setCard(c => ({ ...c, command: 'again', stamp: Date.now() }));
  }

  function enter() {
    voice.unlock();
    engine.current.goTo('home');
    if (get().greeted.includes(get().viewer)) { setStage('in'); offer(); } else setStage('welcome');
  }
  function welcomed(settings, speaking) {
    talk.current = speaking ?? null;
    set({ greeted: [...get().greeted, get().viewer] });
    setStage('in');
    // Someone who cannot see has the radio start by itself.
    if (settings?.voiceOnly && settings.listen) return open('radio');
    offer();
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
    return () => { clearTimeout(timer.current); stopListening.current?.cancel(); e.destroy(); };
  }, []);

  const handlers = useRef({});
  handlers.current.tap = tap => {
    if (!entered) return;
    if (tap.person) return tap.person === state.viewer ? open('who') : open('person', { person: tap.person });
    if (SPOT_OF_THING[tap.thing]) return open(SPOT_OF_THING[tap.thing]);
    if (tap.tile) engine.current.goTo({ ...tap.tile, dir: 'down' });
  };

  useEffect(() => { engine.current.setViewer(state.viewer); }, [state.viewer]);
  // "Who is who": name tags say how each person is related to you.
  useEffect(() => { engine.current.setRelations(needs.whoIsWho ? home.relation[state.viewer] ?? {} : {}); }, [needs.whoIsWho, state.viewer]);
  useEffect(() => { document.documentElement.toggleAttribute('data-one', Boolean(needs.oneThing)); document.documentElement.toggleAttribute('data-talk', Boolean(needs.voiceOnly)); }, [needs.oneThing, needs.voiceOnly]);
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
      const r = cardEl?.isConnected && cardEl.offsetWidth ? { width: cardEl.offsetWidth, left: cardEl.getBoundingClientRect().left, top: cardEl.getBoundingClientRect().top } : null;
      const side = r && r.width < window.innerWidth - 40;
      const bottom = r && !side ? window.innerHeight - r.top : dock, right = side ? window.innerWidth - r.left : 0;
      engine.current.setViewInset({ top, bottom, right });
      // Cards stop just above the bar, however tall the line over it has grown.
      document.documentElement.style.setProperty('--dock', `${dock}px`);
      setFree({ x: 0, y: top, w: window.innerWidth - right, h: window.innerHeight - top - bottom });
    };
    measure();
    const watch = new ResizeObserver(measure);
    for (const el of [topRef.current, dockRef.current, cardEl]) if (el) watch.observe(el);
    window.addEventListener('resize', measure);
    return () => { watch.disconnect(); window.removeEventListener('resize', measure); };
  }, [cardEl, stage, inside, feedback.text, more]);

  // The bubble that lifts out of the chat and lands in the TV.
  function fly(el) {
    const e = engine.current;
    if (stillWanted() || get().still) return e.setNews(true);
    const from = el.getBoundingClientRect(), to = room.current?.tvPoint() ?? e.tvPoint();
    const ghost = el.cloneNode(true);
    ghost.className = 'bubble flying';
    Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px` });
    document.body.append(ghost);
    const dx = to.x - (from.left + from.width / 2), dy = to.y - (from.top + from.height / 2);
    ghost.animate([{ transform: 'none' }, { transform: `translate(${dx * .5}px, ${dy * .5 - 80}px) scale(.6)`, offset: .5 }, { transform: `translate(${dx}px, ${dy}px) scale(.08)`, opacity: .7 }],
      { duration: 1200, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.finally(() => { ghost.remove(); e.setNews(true); voice.cue('ping'); });
  }

  // Lines from the rest of the family arrive by themselves, slowly.
  const pending = () => data.incoming.filter(line => !get().sent.some(m => m.id === line.id));
  function deliver(id) {
    const line = pending().find(x => x.id === id) ?? (id ? null : pending()[0]);
    if (!line) return;
    engine.current.ringPhone();
    receive(line);
  }
  const opened = useRef(false);
  function chatOpened() {
    if (opened.current) return;
    opened.current = true;
    setTimeout(() => deliver('in-ok'), 1500);
    setTimeout(() => deliver('in-dhaniya'), 3500);
  }
  useEffect(() => {
    if (!entered) return;
    let t = 0;
    const next = wait => { t = setTimeout(() => { if (!director.get().speaker) deliver(); next(40000); }, wait); };
    next(20000);
    return () => clearTimeout(t);
  }, [entered]);

  // With nothing open, a new story is mentioned once. Same rule as the TV.
  const announced = useRef(new Set());
  useEffect(() => {
    if (!entered) return;
    for (const id of state.arrived) {
      if (announced.current.has(id)) continue;
      announced.current.add(id);
      const story = storiesOf(state).find(x => x.id === id);
      if (!story || card || state.quiet || !mayAir(story, audienceOf(state), membersOf(state), consentOf(state))) continue;
      engine.current.setNews(true);
      say(`On the TV: ${story.headline}`, { label: 'Watch', run: () => open('tv') });
    }
  }, [state.arrived, entered]);

  // Someone has answered something you sent: they walk over and say it.
  useEffect(() => {
    if (!entered || card?.name === 'chat') return;
    const mine = messagesOf(state).filter(m => m.by === state.viewer && state.results[m.id]).map(m => storyFor(state, m)).filter(Boolean);
    const reply = reactions.seeded.find(r => r.by !== state.viewer && !state.heard.includes(r.on) && mine.some(x => x.id === r.on));
    if (!reply || card) return;
    say(`${reply.by === 'yash' && state.viewer === 'rahul' ? 'Dad' : nameOf(reply.by)} has something to say.`, {
      label: 'Hear it',
      run: () => {
        set({ heard: [...get().heard, reply.on] });
        voice.unlock();
        engine.current.visit(reply.by, reply.kind);
        voice.say({ text: reply.text, role: reply.by, audio: reply.audio }, new AbortController().signal);
        say(`${nameOf(reply.by)}: “${reply.text}”`);
      },
    });
  }, [state.viewer, card, entered]);

  // The house shows what the TV is doing, and who is answering.
  useEffect(() => director.subscribe(() => {
    const now = director.get(), e = engine.current;
    e.setTv(!['off', 'idle'].includes(now.at));
    if (now.at === 'story') e.setNews(false);
    if (now.beat === 'react' && now.speaker) { e.act(now.reaction.by, now.reaction.kind); room.current?.act(now.reaction.by, now.reaction.kind); }
  }), []);

  const shown = card && CARDS[card.name];
  const app = { open, home: goHome, say, engine: engine.current, card, fly, chatOpened, closeMore: () => setMore(false), mark: kind => { setMark(kind); room.current?.act(state.viewer, kind); } };
  const tapSpot = (id, who) => (id === 'radio' ? open('radio') : id === 'phone' ? open('chat') : who === state.viewer ? open('who') : open('person', { person: who }));

  return (
    <>
      <main ref={host} className={`house${wantsRoom ? ' entering' : ''}`} />
      {inside && card && <LivingRoom state={state} free={free} showing={card.name === 'tv'} mark={mark} roomRef={room} onOpen={tapSpot} more={more} onMore={() => setMore(m => !m)} />}
      <ul className="sr-only" aria-label="Who is where">
        {members.map(m => <li key={m.id}>{m.id === state.viewer ? `${m.name} (you)` : m.name}: {home.people[m.id].doing}, {ROOM_WORDS[roomAt(PEOPLE_SPOTS[m.id].x, PEOPLE_SPOTS[m.id].y)] ?? 'at home'}.</li>)}
      </ul>
      {stage === 'door' && <Arrival boardRef={setCardEl} name={me.name} onEnter={enter} />}
      {stage === 'welcome' && <Welcome boxRef={setCardEl} onDone={welcomed} />}
      {entered && (
        <>
          {wantsRoom ? (
            <header className="top room-top" ref={topRef}>
              <button type="button" className="btn" onClick={goHome}><Icon name="home" size={24} />All rooms</button>
              <h1 className="sign">TV Room</h1>
              <nav aria-label="Sound"><button type="button" className="btn" aria-pressed={!state.muted} onClick={() => set({ muted: !state.muted })}><Icon name={state.muted ? 'soundOff' : 'soundOn'} size={24} />{state.muted ? 'Sound off' : 'Sound on'}</button></nav>
            </header>
          ) : <TopBar barRef={topRef} name={me.name} muted={state.muted} onSound={() => set({ muted: !state.muted })} onOpen={open} />}
          {shown && (
            <Card key={card.name + (card.person ?? '')} folded={card.name === 'tv' && !more} title={typeof shown.title === 'function' ? shown.title(card) : shown.title} line={shown.line} wide={shown.wide} onHome={goHome} cardRef={setCardEl}>
              {shown.Body && <shown.Body state={state} app={app} card={card} />}
            </Card>
          )}
          <Dock dockRef={dockRef} inRoom={wantsRoom} inputRef={inputRef} card={card?.name ?? null} feedback={feedback} voiceState={voiceState} heard={heard}
            onSend={words => { voice.unlock(); engine.current.gust(); act(words); }} onMic={mic} onOpen={name => { open(name); if (name) say(`Here’s ${CARDS[name].title}.`); }} />
        </>
      )}
    </>
  );
}
