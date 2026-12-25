import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { decide, shortcut } from './core/decide.js';
import { askAction } from './voice/ask.js';
import { mayAir } from './core/bulletin.js';
import { listen } from './voice/listen.js';
import { useStore, get, set, membersOf, audienceOf, consentOf, storiesOf, messagesOf, storyFor, tonight, receive, nameOf, applyNeeds, needsOf, director, voice, familyNow, lightDiya } from './state/store.js';
import TopBar from './ui/TopBar.jsx';
import Dock from './ui/Dock.jsx';
import Card from './ui/Card.jsx';
import Home from './ui/Home.jsx';
import TvFull from './ui/TvFull.jsx';
import { ROOM_NAMES } from './iso/rooms.js';
import { whoIs } from './ui/OnAir.jsx';
import Arrival from './ui/Arrival.jsx';
import Welcome, { lineFor, speak } from './ui/Welcome.jsx';
import { listenTo } from './core/needs.js';
import { lookId } from './ui/looks.js';
import { WAYS } from './ui/ways.js';
import { CARDS } from './cards/index.js';
import { compose } from './core/together.js';
import { jarsFor } from './core/cooking.js';
import { announce, ask, permission, kindsOn } from './state/notifying.js';
import { kindOfNote } from './core/notify.js';
import { callWindow } from './core/callwindow.js';

const HEARING = {
  silent: 'I didn’t hear anything. Tap Speak and try again.',
  server: 'I couldn’t catch that just now. Could you type it?',
  mic: 'I couldn’t hear the mic here. Could you type it?',
};
// The things that open a screen, and the room each room's screens belong to.
const OPENS = { tv: 'tv', radio: 'radio', phone: 'chat', clock: 'everyone', stove: 'cook', cups: 'chai', chair: 'chai', voicenote: 'chai', moti: 'moti', bowl: 'moti', ball: 'moti', petphoto: 'moti' };
const ROOM_OF = { cook: 'kitchen', jar: 'kitchen', chai: 'chai', memory: 'archive', moti: 'pets' };
const tidy = words => words.replace(/[.!?]+$/, '');
const stillWanted = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const state = useStore();
  const family = familyNow(state);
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
  const home = useRef(null), topRef = useRef(null), dockRef = useRef(null), inputRef = useRef(null);
  const stopListening = useRef(null), moved = useRef(false);
  const [cardEl, setCardEl] = useState(null);
  const [at, setAt] = useState('living');
  const [full, setFull] = useState(false);
  const [mark, setMark] = useState(null);
  // The TV's extra buttons stay folded away on a phone until asked for.
  const [more, setMore] = useState(false);
  useEffect(() => { setMore(false); }, [card?.name]);
  useEffect(() => { if (!mark) return; const t = setTimeout(() => setMark(null), 2500); return () => clearTimeout(t); }, [mark]);

  // A room's things are named the first time you are in it.
  const [intro, setIntro] = useState(false);
  useEffect(() => {
    if (!entered) return;
    const first = !get().visited.includes(at);
    setIntro(first);
    if (first) set({ visited: [...get().visited, at] });
  }, [entered, at]);

  // Into the television: the living room first, then closer until the picture is the screen.
  const watching = entered && card?.name === 'tv';
  useEffect(() => {
    if (!watching) { setFull(false); home.current?.zoom(false); return; }
    let live = true;
    // Coming from another room, let the view slide across first.
    const t = setTimeout(async () => { await home.current?.zoom(true); if (live) setFull(true); }, moved.current && !stillWanted() && !get().still ? 600 : 0);
    moved.current = false;
    return () => { live = false; clearTimeout(t); };
  }, [watching]);
  useEffect(() => { document.documentElement.toggleAttribute('data-inside', full); }, [full]);

  const say = (text, action) => setFeedback({ text, action });

  function open(name, params = {}) {
    if (!name) return goHome();
    // A screen that isn't built is never opened.
    if (name !== 'react' && !CARDS[name]) return;
    // Something told or missed happens in its own room.
    if (name === 'compose') {
      const c = compose(params.type, params.id);
      if (!c) return;
      if (c.open) { say(c.about); return open(c.open, { why: c.why }); }
      setAt(c.room);
    }
    if (name !== 'tv') director.stop();
    if (ROOM_OF[name]) setAt(ROOM_OF[name]);
    // The offer has been taken up.
    setFeedback(f => (f.action ? { text: '' } : f));
    // "Laugh at that" answers whatever is on the TV.
    if (name === 'react') return setCard(c => ({ ...(c?.name === 'tv' ? c : { name: 'tv' }), kind: params.kind, stamp: Date.now() }));
    if (name === 'tv' && at !== 'living') { moved.current = true; setAt('living'); }
    setCard({ name, ...params, kind: undefined });
  }
  // Through a door, into another room.
  function go(room) {
    director.stop();
    setCard(null);
    setAt(room);
    say(`${room === 'pets' ? 'Moti’s courtyard' : ROOM_NAMES[room]}.`);
  }
  function goHome() {
    director.stop();
    setCard(null);
    setAt('living');
    say('We’re home. What would you like?');
  }
  // Back to the room you were in.
  function close() {
    director.stop();
    setCard(null);
    say('');
  }

  // Words from the mic or the text box: Sarvam Prism picks the action, core/decide.js says what it means here.
  const asked = useRef(0);
  async function act(words) {
    const n = ++asked.current;
    // Short orders for whatever is open need no help.
    const command = words.toLowerCase().match(/^(next|back|again|slower|pause|stop)[.!]?$/)?.[1];
    if (command && (card?.name === 'cook' || (command !== 'back' && ['tv', 'radio', 'see'].includes(card?.name)))) {
      if (card.name === 'tv') command === 'next' ? director.skip() : command === 'again' ? director.start() : director.stop();
      setCard(c => ({ ...c, command, stamp: Date.now() }));
      setVoiceState('success');
      return say(`Heard: “${tidy(words)}”.`);
    }
    setVoiceState('thinking');
    say(`Heard: “${tidy(words)}”. One moment.`);
    const answer = shortcut(words) ? null : await askAction(words);
    if (n !== asked.current) return;
    const onAir = card?.name === 'tv' && ['story', 'replay'].includes(director.get().at);
    carryOut(decide({ words, answer, members: membersOf(get()), viewer: get().viewer, cooks: familyNow().cooks, advisers: familyNow().advisers, onAir }), words);
  }
  function carryOut(out, words) {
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
  // Words said inside a card are handled exactly like words said to the bar.
  const hear = words => act(words);

  function mic() {
    // A second tap ends the recording and sends it.
    if (voiceState === 'listening') { stopListening.current?.(); return; }
    voice.unlock();
    director.stop();
    setHeard('');
    setVoiceState('listening');
    stopListening.current = listen({
      onInterim: setHeard,
      onWords: words => act(words),
      onFail: why => { setVoiceState('error'); say(HEARING[why] ?? HEARING.mic); inputRef.current?.focus(); },
      onLevel: () => {},
    });
  }

  function offer() {
    const waiting = get().notes.filter(n => n.to === get().viewer && !n.thanked).length;
    if (waiting) return say(waiting === 1 ? 'Something has been left for you.' : `${waiting} things have been left for you.`, { label: 'Open', run: () => open('notes') });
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
    say(line.text);
    talk.current?.abort(); talk.current = new AbortController();
    const signal = talk.current.signal;
    await speak(line, signal);
    if (signal.aborted) return;
    if (card?.name === 'tv' && story) director.play(story);
    if (card?.name === 'radio') setCard(c => ({ ...c, command: 'again', stamp: Date.now() }));
  }

  function enter() {
    // A door bell, then in.
    voice.cue('ping');
    voice.unlock();
    if (get().greeted.includes(get().viewer)) { setStage('in'); offer(); } else setStage('welcome');
  }
  // Into the room that fits what they said.
  function welcomed({ room, hard, voiceOnly, speaking }) {
    talk.current = speaking ?? null;
    set({ greeted: [...new Set([...get().greeted, get().viewer])] });
    setAt(room);
    setStage('in');
    // Someone who cannot see has the radio start by itself.
    if (voiceOnly) return open('radio');
    if (hard[0] === 'time') return say('See who is free right now.', { label: 'Who is free', run: () => open('everyone') });
    if (room === 'living') offer();
  }

  useEffect(() => () => stopListening.current?.cancel(), []);
  useEffect(() => { document.documentElement.toggleAttribute('data-one', Boolean(needs.oneThing)); document.documentElement.toggleAttribute('data-talk', Boolean(needs.voiceOnly)); }, [needs.oneThing, needs.voiceOnly]);
  useEffect(() => {
    document.documentElement.dataset.big = state.big;
    document.documentElement.toggleAttribute('data-contrast', state.contrast);
    document.documentElement.toggleAttribute('data-still', state.still);
  }, [state.big, state.contrast, state.still]);

  // Cards stop just above the bar, however tall the line over it has grown.
  useLayoutEffect(() => {
    const measure = () => document.documentElement.style.setProperty('--dock', `${dockRef.current?.offsetHeight ?? 0}px`);
    measure();
    const watch = new ResizeObserver(measure);
    if (dockRef.current) watch.observe(dockRef.current);
    return () => watch.disconnect();
  }, [stage, feedback.text]);

  // The bubble that lifts out of the chat and lands in the TV.
  function fly(el) {
    const set_ = document.querySelector('[data-spot="tv"]')?.getBoundingClientRect();
    if (!set_ || stillWanted() || get().still) return voice.cue('ping');
    const from = el.getBoundingClientRect(), to = { x: set_.x + set_.width / 2, y: set_.y + set_.height / 2 };
    const ghost = el.cloneNode(true);
    ghost.className = 'bubble flying';
    Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px` });
    document.body.append(ghost);
    const dx = to.x - (from.left + from.width / 2), dy = to.y - (from.top + from.height / 2);
    ghost.animate([{ transform: 'none' }, { transform: `translate(${dx * .5}px, ${dy * .5 - 80}px) scale(.6)`, offset: .5 }, { transform: `translate(${dx}px, ${dy}px) scale(.08)`, opacity: .7 }],
      { duration: 1200, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.finally(() => { ghost.remove(); voice.cue('ping'); });
  }

  // Lines from the rest of the family arrive by themselves, slowly.
  const pending = () => familyNow().incoming.filter(line => !get().sent.some(m => m.id === line.id));
  function deliver(id) {
    const line = pending().find(x => x.id === id) ?? (id ? null : pending()[0]);
    if (!line) return;
    voice.cue('ping');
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
      say(`On the TV: ${story.headline}`, { label: 'Watch', run: () => open('tv') });
    }
  }, [state.arrived, entered]);

  // Things worth a notification while you are looking elsewhere.
  const seenNotes = useRef(null), seenHere = useRef(Date.now());
  useEffect(() => {
    const fresh = state.notes.filter(n => n.to === state.viewer && seenNotes.current && !seenNotes.current.has(n.id));
    seenNotes.current = new Set(state.notes.map(n => n.id));
    for (const n of fresh) announce(kindOfNote(n), { name: nameOf(n.from) });
  }, [state.notes, state.viewer]);
  useEffect(() => {
    if (!state.arrived.length) return;
    const items = tonight(get()), about = items[0]?.story.people.find(id => id !== get().viewer);
    if (about) announce('broadcast', { count: items.length, name: nameOf(about) });
  }, [state.arrived]);
  // Another tab on this device, as someone else, counts as them coming home.
  useEffect(() => {
    if (!entered) return;
    set({ here: { ...get().here, [state.viewer]: Date.now() } });
  }, [entered, state.viewer]);
  useEffect(() => {
    for (const [id, when] of Object.entries(state.here)) if (id !== state.viewer && when > seenHere.current) { seenHere.current = when; announce('together', { name: nameOf(id) }); }
  }, [state.here]);
  useEffect(() => {
    if (!entered) return;
    const t = setTimeout(() => {
      const close = membersOf(get()).find(m => m.id === get().viewer)?.prefs.close ?? [];
      const free = membersOf(get()).find(m => close.includes(m.id) && !callWindow(m, familyNow().clocks).asleep);
      if (free) announce('goodtime', { name: free.name, time: callWindow(free, familyNow().clocks).time });
    }, 60000);
    return () => clearTimeout(t);
  }, [entered, state.viewer]);
  // Asked once, after the first show has ended, and only as an offer to tap.
  useEffect(() => director.subscribe(() => {
    if (director.get().at !== 'idle' || get().asked || permission() !== 'default' || !kindsOn(get()).broadcast) return;
    set({ asked: true });
    say('Shall I tell you when there’s news from home?', { label: 'Yes, tell me', run: async () => say(await ask() === 'granted' ? 'I will, while the home is open in a tab.' : 'That’s all right. I’ll tell you here.') });
  }), []);

  // Someone has answered something you sent: they walk over and say it.
  useEffect(() => {
    if (!entered || card?.name === 'chat') return;
    const mine = messagesOf(state).filter(m => m.by === state.viewer && state.results[m.id]).map(m => storyFor(state, m)).filter(Boolean);
    const reply = familyNow(state).reactions.find(r => r.by !== state.viewer && !state.heard.includes(r.on) && mine.some(x => x.id === r.on));
    if (!reply || card) return;
    say(`${nameOf(reply.by)} has something to say.`, {
      label: 'Hear it',
      run: () => {
        set({ heard: [...get().heard, reply.on] });
        voice.unlock();
        voice.say({ text: reply.text, role: reply.by, audio: reply.audio }, new AbortController().signal);
        say(`${nameOf(reply.by)}: “${reply.text}”`);
      },
    });
  }, [state.viewer, card, entered]);

  const memberOf = sprite => members.find(m => family.sprites[m.id] === sprite.split('~')[0])?.id;
  const labelOf = spot => {
    if (spot.kind === 'person') {
      const id = memberOf(spot.id);
      return id === state.viewer ? `You, ${nameOf(id)}` : whoIs(state, id);
    }
    const jar = spot.id.startsWith('jar-') && jarsFor(family.id).find(j => `jar-${j.id}` === spot.id);
    if (jar && (jar.to === state.viewer || state.recipes.some(r => r.jar === jar.id && r.to === state.viewer))) return `${spot.label}, something for you`;
    // The memory doors drawn in the room are the Raichands' own.
    if (family.id !== 'raichand' && spot.id.startsWith('m-')) return 'Add a memory';
    return spot.label;
  };
  // What a tap on something in the room does.
  function pick(spot) {
    if (spot.kind === 'door') return go(spot.id.slice(5));
    if (spot.kind === 'person') {
      const id = memberOf(spot.id);
      return id === state.viewer ? open('who') : open('person', { person: id });
    }
    if (OPENS[spot.id]) return open(OPENS[spot.id]);
    if (spot.id.startsWith('jar-')) return open('jar', { id: spot.id.slice(4) });
    if (spot.id === 'plate') return open('compose', { type: 'miss', id: 'eating' });
    if (spot.id === 'paper') return open('compose', { type: 'miss', id: 'old-stories' });
    if (spot.id === 'photos') return go('archive');
    if (spot.id === 'diya' || spot.id === 'tulsi') { lightDiya(state.viewer); voice.cue('ping'); return say('Your lamp is lit. Anyone using this home here will find it.'); }
    // Whatever else is drawn in the memory room holds a memory.
    if (at === 'archive') return open('memory', { id: spot.id });
  }
  // You are wherever you are looking; the others are where the family left them.
  const cast = family.cast(state.viewer).map(({ id, member, room, you }) => ({ id: lookId(id, state.look[member]), room: you ? at : room, you, name: nameOf(member) }));

  const shown = card && CARDS[card.name];
  const app = { open, hear, home: goHome, go, room: at, say, card, fly, chatOpened, closeMore: () => setMore(false), mark: setMark };

  return (
    <>
      <Home aside={entered && card && card.name !== 'tv' && (shown?.left ? 'left' : 'right')} room={at} homeStyle={state.style ?? family.home} cast={cast} still={state.still || stillWanted()} waiting={family.id !== 'raichand'} intro={intro} label={labelOf} onPick={pick} homeRef={home} />
      <ul className="sr-only" aria-label="Who is where">
        {members.map(m => <li key={m.id}>{m.id === state.viewer ? `${m.name} (you)` : m.name}: {family.doing[m.id]}.</li>)}
      </ul>
      {stage === 'door' && <Arrival boardRef={setCardEl} name={state.greeted.includes(state.viewer) ? me.name : null} onEnter={enter} />}
      {stage === 'welcome' && <Welcome boxRef={setCardEl} onDone={welcomed} />}
      {entered && (
        <>
          {full ? <TvFull state={state} mark={mark} more={more} onMore={() => setMore(m => !m)} onBack={close} onSound={() => set({ muted: !state.muted })} />
            : <TopBar barRef={topRef} clocks={family.clocks} muted={state.muted} onSound={() => set({ muted: !state.muted })} onOpen={open} />}
          {shown && (card.name !== 'tv' || full) && (
            <Card key={card.name + (card.person ?? '') + (card.id ?? '')} folded={card.name === 'tv' && !more} title={typeof shown.title === 'function' ? shown.title(card) : shown.title} line={shown.line} wide={shown.wide} small={shown.small} left={shown.left} onHome={close} cardRef={setCardEl}>
              {shown.Body && <shown.Body state={state} app={app} card={card} />}
            </Card>
          )}
          <Dock dockRef={dockRef} inputRef={inputRef} card={card?.name ?? null} feedback={feedback} voiceState={voiceState} heard={heard}
            onSend={words => { voice.unlock(); act(words); }} onMic={mic} onRooms={() => open('rooms')} muted={state.muted} onSound={() => set({ muted: !state.muted })} />
        </>
      )}
    </>
  );
}
