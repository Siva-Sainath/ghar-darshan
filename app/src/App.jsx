import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, lazy, Suspense } from 'react';
import { decide, shortcut } from './core/decide.js';
import { changeTo } from './core/changes.js';
import { looksFor, sexOf } from './art/people.js';
import { tasksIn } from './core/tasks.js';
import { allMemories } from './core/memories.js';
import { askAction, homeFor } from './voice/ask.js';
import { phraseIn } from './voice/phrase.js';
import { mayAir } from './core/bulletin.js';
import { listen, HEARING } from './voice/listen.js';
import { floor } from './voice/floor.js';
import { useStore, get, set, membersOf, audienceOf, consentOf, storiesOf, messagesOf, storyFor, tonight, receive, nameOf, applyNeeds, needsOf, director, voice, familyNow, watchAgain, watchBigShow, chooseTongue, lightDiya, markPrank, gentleOf, chooseFamily, watchAs, borrowSeat, returnSeat, canAir } from './state/store.js';
import { readDraft } from './state/saying.js';
import TopBar from './ui/TopBar.jsx';
import Dock from './ui/Dock.jsx';
import Card from './ui/Card.jsx';
import Home from './ui/Home.jsx';
import TvFull from './ui/TvFull.jsx';
import Waiting, { MineCame } from './ui/Waiting.jsx';
import Today, { listed, useLamps } from './ui/Today.jsx';
import Ways from './ui/Ways.jsx';
import PrankShow from './ui/PrankShow.jsx';
import RoomThing from './ui/RoomThing.jsx';
import { ROOM_PRANKS } from './iso/cousins.js';
import Secret from './ui/Secret.jsx';
import { wordSecret, tapSecret, secretsFor, foundCount, nextPrank } from './core/eggs.js';
import TalkIn from './ui/TalkIn.jsx';
import { ROOM_NAMES, beside, QUIRKS } from './iso/rooms.js';
import { isProblem } from './core/helpcorner.js';
import { firstView } from './iso/draw.js';
import { picturesFor, waitingPrank, prankNews, newFor, makePrank, PRANKS } from './core/share.js';
import { readInvite } from './core/invite.js';
import { familyOf } from './core/families.js';
import { askReady, useHome, homeNow, lightLamp, heardCame, inRoom, heardArrivals, heardWaves, wave } from './state/sync.js';
import { whoIs } from './ui/OnAir.jsx';
import Arrival from './ui/Arrival.jsx';
// Fetched only when asked for, so the first load doesn't carry it.
const EasyRadio = lazy(() => import('./ui/EasyRadio.jsx'));
import { radioOwner } from './core/radiowords.js';
import Welcome, { lineFor, speak } from './ui/Welcome.jsx';
import { listenTo } from './core/needs.js';
import { lookId } from './ui/looks.js';
import { WAYS } from './ui/ways.js';
import { CARDS } from './cards/index.js';
import { compose } from './core/together.js';
import { answersForYou } from './core/family.js';
import reactions from './data/reactions.json';
import { jarsFor } from './core/cooking.js';
import { announce, ask, permission, kindsOn } from './state/notifying.js';
import { kindOfNote } from './core/notify.js';
import { callWindow } from './core/callwindow.js';
import { whereabouts } from './core/now.js';
import { ROOM_DOING } from './core/families.js';
import { viaWords, capital } from './core/message.js';

// The things that open a screen, and the room each room's screens belong to.
const OPENS = { tv: 'tv', radio: 'radio', phone: 'picture', photos: 'pictures', clock: 'everyone', stove: 'cook', cups: 'chai', chair: 'chai', voicenote: 'chai', moti: 'moti', bowl: 'moti', ball: 'moti', petphoto: 'moti', 'q-alarm': 'remind', almirah: 'almirah' };
const ROOM_OF = { cook: 'kitchen', jar: 'kitchen', chai: 'chai', memory: 'archive', moti: 'pets' };
const HERE = { bedroom: 'Bedroom. Quiet, someone may be napping.', living: 'Living room. Tap the TV for the news.', chai: 'Evening chai. Sit a while, or pour a cup.', kitchen: 'Kitchen. Look in the jars, or cook something.', archive: 'Memories. Tap a year to go back.', pets: 'Bruno’s courtyard. He’s been waiting.' };
const NONE = [];
const tidy = words => words.replace(/[.!?]+$/, '');
const stillWanted = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const state = useStore();
  const family = familyNow(state);
  const members = membersOf(state);
  const me = members.find(m => m.id === state.viewer);
  const [stage, setStage] = useState('door');
  // The simple radio lies over everything else. "…/#radio" opens straight onto it.
  const [easy, setEasy] = useState(() => location.hash === '#radio');
  // It is only ever a grandparent's: anyone else sees it as theirs, and gets their own seat back on closing.
  function openEasy() {
    const owner = radioOwner(membersOf(get()), get().viewer, familyNow().custom);
    // A home with no grandparent has the ordinary radio.
    if (!owner) { setEasy(false); return open('radio'); }
    borrowSeat(owner.id);
    voice.unlock();
    director.stop();
    talk.current?.abort();
    set({ muted: false });
    setCard(null);
    setEasy(true);
  }
  function closeEasy() {
    if (location.hash === '#radio') history.replaceState(null, '', location.pathname);
    setEasy(false);
  }
  // The radio ends in a call: the person's own screen, in the house.
  function callFromEasy(person) {
    closeEasy();
    setStage('in');
    open('person', { person });
  }
  const entered = stage === 'in';
  const needs = needsOf(state);
  const talk = useRef(null);
  const [card, setCard] = useState(null);
  const [feedback, setFeedback] = useState({ text: '' });
  const [voiceState, setVoiceState] = useState('idle');
  const [heard, setHeard] = useState('');
  const home = useRef(null), topRef = useRef(null), dockRef = useRef(null), inputRef = useRef(null);
  const stopListening = useRef(null), micAt = useRef('off'), moved = useRef(false);
  const [cardEl, setCardEl] = useState(null);
  const [at, setAt] = useState('living');
  // What was tapped in the room, so the view can go to it.
  const [focus, setFocus] = useState(null);
  useEffect(() => { if (!card) setFocus(null); }, [card]);
  const [full, setFull] = useState(false);
  const [mark, setMark] = useState(null);
  const throwIt = kind => setMark({ kind });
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
    // Settled in: only what matters stays named.
    const t = first && setTimeout(() => setIntro(false), 9000);
    return () => clearTimeout(t);
  }, [entered, at]);

  // Into the television: the living room first, then closer until the picture is the screen. A card opened over the
  // news carries `back`, where it was opened from, so the set stays on behind it.
  const watching = entered && (card?.name === 'tv' || Boolean(card?.back));
  useEffect(() => {
    if (!watching) { setFull(false); home.current?.zoom(false); return; }
    let live = true;
    // Coming from another room, let the view slide across first.
    // From the door there is no walk up to the set: the message is there at once.
    if (card.cold) { setFull(true); return; }
    const t = setTimeout(async () => { await home.current?.zoom(true); if (live) setFull(true); }, moved.current && !stillWanted() && !get().still ? 600 : 0);
    moved.current = false;
    return () => { live = false; clearTimeout(t); };
  }, [watching]);
  useEffect(() => { document.documentElement.toggleAttribute('data-inside', full); }, [full]);

  const say = (text, action) => setFeedback({ text, action });
  // Said to the home during your turn in the big show: the panel on the TV takes it, and the show waits.
  const [handed, setHanded] = useState(null);

  function open(name, params = {}) {
    if (!name) return goHome();
    if (name === 'say' && director.get().turn) {
      director.hold();
      return setHanded({ words: params.words, how: params.how, stamp: Date.now() });
    }
    if (name === 'easyradio') return openEasy();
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
    if (name === 'tv' && params.big) { voice.unlock(); watchBigShow(); }
    // Opened over the news, it closes back to where it was. A card that belongs to a room takes you there instead.
    const overTv = full && name !== 'tv' && name !== 'compose' && !ROOM_OF[name];
    setCard(c => ({ name, ...params, kind: undefined, back: overTv ? c : undefined }));
  }
  // Through a door, into another room.
  function go(room) {
    director.stop();
    setCard(null);
    setAt(room);
    say(HERE[room]);
  }
  function goHome() {
    director.stop();
    setCard(null);
    setAt('living');
    say('We’re home. What would you like?');
  }
  // Back to where it was opened from: over the news, or the room you were in.
  function close() {
    director.stop();
    setCard(c => (c?.back ? { ...c.back, resumed: true } : null));
    say('');
  }

  // Hearing the news as Dadi lasts as long as the news. Then you are yourself again.
  useEffect(() => { if (card?.name !== 'tv' && !easy) returnSeat(); }, [card?.name, easy]);
  // Opened straight from its address.
  useEffect(() => { if (easy) openEasy(); }, []);

  // Back from the news, the next cousin has a prank ready. The first is Poo’s: too many Motis.
  const teased = useRef(false);
  function leaveTv() {
    close();
    setCard(null);
    say('Back in the living room. Try saying “go to the kitchen” or “give me a hint”.');
    const s = get();
    // The cousins tease once a visit. Anything more is somebody playing it on purpose.
    if (teased.current || familyNow().id !== 'raichand' || needsOf(s).easy || s.noPranks.includes(s.viewer) || waitingPrank(s.pranks, s.viewer, at, s.noPranks, gentleOf(s))) return;
    const next = nextPrank(s.viewer, s.pranks);
    const prank = next && makePrank({ ...next, at: Date.now(), gentle: gentleOf(s) });
    if (prank) { teased.current = true; set({ pranks: [...s.pranks, prank] }); }
  }

  // A secret of the house: say what it has to say, once counted.
  const [secret, setSecret] = useState(null);
  function reveal(egg) {
    const s = get(), id = familyNow().id;
    const found = s.eggs.includes(egg.id) ? s.eggs : [...s.eggs, egg.id];
    if (found !== s.eggs) set({ eggs: found });
    voice.unlock();
    voice.cue(egg.cue ?? 'ping');
    if (egg.rain || egg.dark || egg.testcard) setSecret({ ...egg, at: Date.now() });
    say(`${egg.line} Secret ${foundCount(found, id, s.viewer)} of ${secretsFor(id, s.viewer).length}.`);
  }

  // Words from the mic or the text box: Sarvam Prism picks the action, core/decide.js says what it means here.
  const asked = useRef(0);
  // `heard` is there when the words were spoken: what was said, and in which language.
  async function act(words, heard) {
    endPrank();
    const n = ++asked.current;
    // Short orders for whatever is open need no help.
    const command = words.toLowerCase().match(/^(next|back|again|slower|pause|stop)[.!]?$/)?.[1];
    if (command && (card?.name === 'cook' || (command !== 'back' && ['tv', 'radio', 'see'].includes(card?.name)))) {
      if (card.name === 'tv') command === 'next' ? director.skip() : command === 'again' ? watchAgain() : director.stop();
      setCard(c => ({ ...c, command, stamp: Date.now() }));
      setVoiceState('success');
      return say(`Heard: “${tidy(words)}”.`);
    }
    // "Do it" sets up the prank that is chosen on the screen.
    if (card?.name === 'prank' && /^(yes,? )?(do it|set it up|go ahead|send it)[.!]?$/i.test(words.trim())) {
      setCard(c => ({ ...c, command: 'go', stamp: Date.now() }));
      return setVoiceState('success');
    }
    if (/^(stop|cancel|never ?mind)[.!]?$/i.test(words.trim())) setQueue([]);
    const egg = wordSecret(words, familyNow().id, get().viewer);
    if (egg) { setVoiceState('success'); return reveal(egg); }
    // Several jobs in one breath are done one at a time.
    const [first, ...later] = tasksIn(words, membersOf(get()), get().viewer);
    setQueue([]);
    const rest = later.map(task => ({ words: task, heard: heard && { said: task, tongue: heard.tongue } }));
    // One job keeps every word and full stop as it was said.
    await work(later.length ? first : words, later.length && heard ? { said: first, tongue: heard.tongue } : heard, n, rest);
  }
  async function work(words, heard, n, rest = []) {
    setVoiceState('thinking');
    const quoted = heard?.said ?? words, tongue = heard?.tongue ?? 'en';
    say(`Heard: “${tidy(quoted)}”. One moment.`);
    // Plain orders in English are obeyed at once. The rest goes to Sarvam 105B, which also answers in your language.
    // Words marked private never leave the device.
    const short = shortcut(words);
    const answer = short ? null : await askAction(words, { ...homeFor(membersOf(get()), get().viewer), said: quoted, tongue });
    if (n !== asked.current) return;
    const onAir = card?.name === 'tv' && ['story', 'replay'].includes(director.get().at);
    carryOut(decide({ words, answer, members: membersOf(get()), viewer: get().viewer, cooks: familyNow().cooks, advisers: familyNow().advisers, onAir, room: at, family: familyNow().id, found: get().eggs, memories: allMemories(familyNow(), get().memories) }), words, { spoken: Boolean(heard), quoted, tongue, later: rest });
    setQueue(rest);
  }
  // Voice first: what you said out loud is answered out loud, unless what opens has a voice of its own.
  function answerAloud(text, tongue) {
    talk.current?.abort(); talk.current = new AbortController();
    spoken.current = voice.say({ text, role: 'tara', tongue: tongue === 'en' ? undefined : tongue }, talk.current.signal);
  }
  // Answers are always the app's own line, put into the speaker's language by Mayura. A model's own sentence is never
  // shown as the answer: it can claim things that did not happen, like a gift sent or a reminder set.
  function answerIn(how, english, { heard, tail = '', action, speak }) {
    const n = asked.current, show = (text, tongue) => { say(`Heard: “${heard}”. ${text}${tail}`, action); if (speak) answerAloud(text, tongue); };
    if (!how.tongue || how.tongue === 'en') return show(english, 'en');
    phraseIn(english.slice(0, 200), how.tongue).then(async put => {
      // The buttons under a suggestion are read in their language too.
      const label = async b => b && { ...b, label: (await phraseIn(b.label.slice(0, 200), how.tongue))?.text || b.label };
      if (action?.also && put?.text) action = { ...await label(action), also: await label(action.also) };
      if (n === asked.current) show(put?.text || english, put?.text ? how.tongue : 'en');
    });
  }
  function carryOut(out, words, how = {}) {
    const quoted = how.quoted ?? words;
    const aloud = how.spoken && !out.then && !['tv', 'radio', 'see', 'poo'].includes(out.open) && !(['tv', 'radio', 'see'].includes(card?.name) && !out.open && out.do !== 'go');
    setVoiceState(out.miss ? 'error' : 'success');
    if (out.do === 'comfort') return adjust(words);
    if (out.do === 'change') return changeHome(out, words, how);
    if (out.do === 'home') return goHome();
    // It greets for itself, so nothing else is said over it.
    if (out.open === 'easyradio') return openEasy();
    if (out.do === 'go') {
      go(out.room);
      if (out.then) return carryOut(out.then, words, how);
      return answerIn(how, HERE[out.room], { heard: tidy(quoted), speak: aloud });
    }
    if (out.do === 'hush') set({ quiet: true });
    // The lamp stands in the living room, so that is where you see it lit.
    if (out.do === 'diya') { lightDiya(get().viewer); lightLamp(); voice.cue('ping'); go('living'); return say(`Heard: “${tidy(words)}”. ${out.say}`); }
    if (out.do === 'react') open('react', { kind: out.kind });
    const button = o => o && { label: o.label, run: () => (o.words ? act(o.words) : carryOut(o.plan, words, how)) };
    let reply = out.say, offered = out.offer && { ...button(out.offer), also: button(out.also) };
    if (out.open) {
      open(out.open, out.open === 'say' ? { ...out.params, how: how.spoken ? 'Heard' : 'Typed' } : out.params);
      // "Any news of Rohan?" goes straight to his story, or says there is none and offers a call.
      const about = out.params?.about;
      if (about) {
        // Tonight's first, then anything else of theirs: a short evening doesn't mean they had nothing to say.
        const story = [...tonight(get()).map(x => x.story), ...storiesOf(get()).filter(x => canAir(get(), x))].find(x => x.by === about || x.people.includes(about));
        if (story) director.play(story);
        else { reply = `Nothing new about ${nameOf(about)} tonight.`; offered = { label: `Call ${nameOf(about)}`, run: () => open('person', { person: about }) }; }
      }
    }
    if (out.then) return carryOut(out.then, words, how);
    // With more to do, the rest waits for this screen to be closed, or for a tap.
    const next = how.later?.[0]?.words;
    answerIn(how, reply, { heard: tidy(quoted), tail: next ? ` Next: “${tidy(next)}”.` : '', action: next ? { label: 'Next', run: () => step.current() } : offered, speak: aloud });
  }
  const [queue, setQueue] = useState([]);
  // A step that opened nothing goes straight on; one that opened a screen waits until it is closed.
  const step = useRef(null);
  step.current = () => {
    const [task, ...rest] = queue;
    if (!task) return;
    setQueue([]);
    work(task.words, task.heard, ++asked.current, rest);
  };
  useEffect(() => {
    if (card || !queue.length) return;
    // Long enough to see what the last one did and hear it said.
    const t = setTimeout(() => step.current(), 2500);
    return () => clearTimeout(t);
  }, [card, queue]);
  // A change to the home shows at once, and can be taken back.
  const undone = useRef(null);
  function changeHome(out, words, how) {
    const s = get(), me = s.viewer, needs = needsOf(s), back = out.change === 'undo:last';
    const made = back ? { say: undone.current ? 'Put back the way it was.' : 'There’s nothing to put back.', house: undone.current?.house } : changeTo(out.change, { style: s.style, own: familyNow().home, big: s.big, family: s.family, view: s.view ?? firstView(), look: s.look[me], avatars: looksFor(sexOf(familyNow().sprites[me])) });
    if (back && undone.current) {
      if (undone.current.family) moveTo(undone.current.family); else set(undone.current.was);
      undone.current = null;
    } else if (made.family) {
      undone.current = { house: true, family: s.family };
      moveTo(made.family);
    } else if (made.listen !== undefined) setHandsFree(made.listen);
    else if (made.patch || made.pref || made.easy !== undefined || made.look !== undefined) {
      undone.current = { house: made.house, was: { style: s.style, big: s.big, contrast: s.contrast, muted: s.muted, still: s.still, prefs: s.prefs, needs: s.needs, way: s.way, look: s.look, view: s.view ?? firstView() } };
      if (made.patch) set(made.patch);
      // The language belongs to whoever is really watching, not to a borrowed seat.
      if (made.pref?.tongue) chooseTongue(made.pref.tongue);
      else if (made.pref) set({ prefs: { ...s.prefs, [me]: { ...s.prefs[me], ...made.pref } } });
      if (made.easy !== undefined) applyNeeds({ ...needs, easy: made.easy });
      if (made.look !== undefined) set({ look: { ...s.look, [me]: made.look } });
    }
    // The house is behind whatever is open, so close that first.
    if (made.house && (card || made.family)) goHome();
    answerIn(how, made.say, { heard: tidy(how.quoted ?? words), action: undone.current && { label: 'Undo', run: () => changeHome({ change: 'undo:last' }, 'undo', {}) }, speak: how.spoken });
  }
  // Another family, without being welcomed all over again.
  function moveTo(id) {
    chooseFamily(id);
    set({ greeted: [...new Set([...get().greeted, get().viewer])] });
  }
  // Hands-free: once an answer has been said, the mic opens again by itself, until you stop it or stop talking.
  const [handsFree, setHandsFree] = useState(false);
  const spoken = useRef(null);
  // Words said inside a card are handled exactly like words said to the bar.
  const hear = words => act(words);

  function mic() {
    // A second tap ends the recording and sends it.
    if (voiceState === 'listening') { stopListening.current?.(); return; }
    // Tapped again while the last words are still being written down: these ones count instead.
    if (micAt.current === 'sent') { stopListening.current?.cancel(); voice.release(); }
    voice.unlock();
    talk.current?.abort();
    endPrank();
    // The set holds its breath, so the mic hears you and not the news. "Next" and "laugh at that" still mean this story.
    voice.hold();
    // Speaking during your turn is your turn: it does not run out while you talk.
    director.hold();
    setHeard('');
    setVoiceState('listening');
    micAt.current = 'on';
    stopListening.current = listen({
      onInterim: setHeard,
      // Sent: the button stops counting and stops asking for a tap to send, while the words are written down.
      onSent: () => { micAt.current = 'sent'; setVoiceState('thinking'); say('One moment.'); },
      // What arrives waits until the words have been acted on, so "next" means the story they were said over.
      onWords: (words, heard) => { micAt.current = 'off'; const done = floor.take(); voice.release(); act(words, heard).finally(done); },
      onFail: why => {
        micAt.current = 'off'; voice.release(); setVoiceState('error');
        // Nothing more to say ends hands-free, so the mic is never left opening on an empty room.
        setHandsFree(false);
        if (handsFree && why === 'silent') return say('I’ll stop listening now. Tap “Tap to talk” when you want me.');
        say(HEARING[why] ?? HEARING.mic); inputRef.current?.focus();
      },
      onLevel: () => {},
    });
  }

  // Walking off to another room while it records is changing your mind: the mic closes and nothing is sent.
  useEffect(() => {
    if (micAt.current !== 'on') return;
    micAt.current = 'off';
    stopListening.current?.cancel();
    voice.release();
    setHeard(''); setVoiceState('idle');
  }, [at]);

  function offer() {
    const waiting = get().notes.filter(n => n.to === get().viewer && !n.thanked).length;
    if (waiting) return say(waiting === 1 ? 'Something has been left for you.' : `${waiting} things have been left for you.`, { label: 'Open', run: () => open('notes') });
    const count = tonight(get()).length, w = WAYS[get().way[get().viewer] ?? 'watch'];
    const usual = () => say(count ? `${count} stories came in while you were away. ${w.offer}?` : 'It’s quiet today. A nice time to call someone.', { label: w.offer, news: count > 0, run: () => { talk.current?.abort(); open(w.card); } });
    if (count || familyNow().id !== 'own') return usual();
    // A typed-in home with nobody else in it yet: the thing to do is bring them in.
    askReady().then(shares => {
      const home = homeNow(), alone = !home || home.gone || (home.door && !home.in?.some(id => id !== home.as));
      const first = familyNow().people.find(p => p.id !== get().viewer);
      if (!shares || !alone || !first) return usual();
      say('It’s quiet today. Nobody else is in yet.', { label: `Bring ${first.name} in`, run: () => open('invite') });
    });
  }
  // The others in a shared home. Who has joined or just come home is said once, in the room, never over the news.
  const shared = useHome(), joined = shared.home?.came, around = shared.around;
  useEffect(() => { inRoom(at); }, [at]);
  // Somebody recording, dictating or listening to a family voice is not spoken over.
  const busy = useSyncExternalStore(floor.on, floor.taken);
  const quietRoom = entered && !card && !busy && director.get().at === 'off';
  useEffect(() => {
    if (!quietRoom || !(joined?.length || shared.arrivals.length)) return;
    voice.cue('ping');
    if (joined?.length) say(`${listed(joined)} ${joined.length > 1 ? 'have' : 'has'} come home.`);
    else say(`${listed(shared.arrivals)} just came home.`);
    if (joined?.length) heardCame(); else heardArrivals();
  }, [quietRoom, joined?.join(), shared.arrivals.join()]);
  // When everybody who has joined has lit a lamp, the living room glows, and Tara says so once that day.
  const lamps = useLamps();
  useEffect(() => {
    if (!lamps?.all || !quietRoom || state.glowed === lamps.day) return;
    set({ glowed: lamps.day });
    const words = 'Every lamp is lit tonight. The whole house is glowing.';
    say(words);
    talk.current?.abort(); talk.current = new AbortController();
    voice.say({ text: words, role: 'tara' }, talk.current.signal);
  }, [lamps?.all, lamps?.day, quietRoom]);
  // A wave shows at once, wherever you are in the house.
  useEffect(() => {
    if (!entered || !shared.waves.length) return;
    const from = shared.waves.at(-1);
    voice.cue('ping');
    say(`${listed(shared.waves)} waved to you.`, { label: 'Wave back', run: async () => say((await wave(from)).ok ? `You waved to ${nameOf(from)}.` : 'Give it a moment, then wave again.') });
    heardWaves();
  }, [entered, shared.waves.join()]);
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

  // A link from the family: it knows which family this is, and who it was sent to.
  const [invite, setInvite] = useState(() => readInvite(location.hash));
  function join() {
    const { family: id, own, as, talk: aloud } = invite;
    chooseFamily(id, own);
    if (familyNow().people.some(p => p.id === as)) watchAs(as);
    history.replaceState(null, '', location.pathname);
    setInvite(null);
    voice.cue('ping'); voice.unlock();
    setStage(aloud ? 'talkin' : 'welcome');
  }
  // What the family's one link led to, once the server has said.
  const [behind, setBehind] = useState(null);
  function enter() {
    // A door bell, then in.
    voice.cue('ping');
    voice.unlock();
    if (get().greeted.includes(get().viewer)) { setStage('in'); offer(); } else setStage('welcome');
  }
  // Into the room that fits what they said.
  function welcomed({ room, hard = [], voiceOnly, speaking, then, params }) {
    talk.current = speaking ?? null;
    set({ greeted: [...new Set([...get().greeted, get().viewer])] });
    setAt(room);
    setStage('in');
    if (then) return open(then, params);
    // Someone who cannot see has the radio start by itself.
    if (voiceOnly) return open('radio');
    if (hard[0] === 'time') return say('See who is free right now.', { label: 'Who is free', run: () => open('everyone') });
    if (room === 'living') offer();
  }

  const reopen = useRef(null);
  reopen.current = mic;
  useEffect(() => {
    // Not over the news, the radio or a call: it would only hear them.
    if (easy || !handsFree || !['success', 'error'].includes(voiceState) || ['tv', 'radio', 'see', 'poo', 'person', 'cook'].includes(card?.name)) return;
    let live = true, t = 0;
    Promise.resolve(spoken.current).catch(() => {}).then(() => { if (live) t = setTimeout(() => reopen.current(), 700); });
    return () => { live = false; clearTimeout(t); };
  }, [handsFree, voiceState, card]);
  useEffect(() => () => { stopListening.current?.cancel(); voice.release(); }, []);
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

  // News that came while the set was off. It never takes the screen from someone; it asks to be watched.
  const waiting_ = useSyncExternalStore(director.subscribe, () => director.get().waiting);
  const off = useSyncExternalStore(director.subscribe, () => director.get().at === 'off');
  const came = entered && off ? waiting_.filter(s => canAir(state, s)) : [];
  const rung = useRef(new Set());
  useEffect(() => {
    const fresh = came.filter(s => !rung.current.has(s.id));
    if (!fresh.length) return;
    for (const s of fresh) rung.current.add(s.id);
    voice.cue('whistle');
  }, [came.map(s => s.id).join()]);
  function watchNews() {
    voice.unlock();
    director.watch();
    open('tv');
  }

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
    // Never in the middle of the news.
    const next = wait => { t = setTimeout(() => { if (['off', 'idle'].includes(director.get().at)) deliver(); next(40000); }, wait); };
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
      if (!story || card || state.quiet || director.get().waiting.some(x => x.id === id) || !mayAir(story, audienceOf(state), membersOf(state), consentOf(state))) continue;
      voice.cue('ping');
      say(`A new family broadcast is ready: ${story.headline}`, { label: 'Watch it', news: true, run: () => open('tv') });
    }
  }, [state.arrived, entered]);

  // Something the family sent has been read, checked and made into news: a new broadcast is ready.
  const airing = useRef(null);
  useEffect(() => {
    if (!entered) return;
    const ready = tonight(state).map(x => x.story).filter(x => x.sent), fresh = airing.current && ready.find(x => !airing.current.has(x.id));
    airing.current = new Set(ready.map(x => x.id));
    if (!fresh) return;
    announce('broadcast', { count: ready.length, name: nameOf(fresh.by) });
    if (card || state.quiet || director.get().waiting.some(x => x.id === fresh.id)) return;
    voice.cue('ping');
    say(`A new family broadcast is ready. ${nameOf(fresh.by)} has news.`, { label: 'Watch it', news: true, run: () => open('tv') });
  }, [state.read, entered]);

  // Things worth a notification while you are looking elsewhere.
  const seenNotes = useRef(null), seenHere = useRef(Date.now());
  useEffect(() => {
    const fresh = state.notes.filter(n => n.to === state.viewer && seenNotes.current && !seenNotes.current.has(n.id));
    // Someone asking the family for a hand is said once, with the way to help.
    const asking = state.notes.filter(n => isProblem(n) && n.to === 'all' && n.from !== state.viewer && seenNotes.current && !seenNotes.current.has(n.id));
    seenNotes.current = new Set(state.notes.map(n => n.id));
    for (const n of asking.slice(-1)) say(`${nameOf(n.from)} could use a hand: ${n.text}`, { label: 'Help', run: () => open('help') });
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
  // Asked once, after the first show has ended, and only as an offer to tap. It waits until you are back in the
  // room: over the ending it would hide the picture.
  const [ended, setEnded] = useState(false);
  useEffect(() => director.subscribe(() => { if (director.get().at === 'idle') setEnded(true); }), []);
  useEffect(() => {
    if (!ended || !entered || card || get().asked || permission() !== 'default' || !kindsOn(get()).broadcast) return;
    set({ asked: true });
    say('Shall I tell you when there’s news from home?', { label: 'Yes, tell me', run: async () => say(await ask() === 'granted' ? 'I will, while the home is open in a tab.' : 'That’s all right. I’ll tell you here.') });
  }, [ended, entered, card]);

  // Words that were not sent yet are not forgotten: back in the room, they are a tap away.
  useEffect(() => {
    if (entered && !card && readDraft()) say('Your words are still here.', { label: 'Finish', run: () => open('say') });
  }, [entered, card]);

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

  // Somebody has answered your news, with words or their own voice. Not said over the big show.
  const inShow = () => director.get().special && !['off', 'idle'].includes(director.get().at);
  const replied = state.replies.filter(r => r.received && r.to === state.viewer && !state.heard.includes(r.id)).at(-1);
  useEffect(() => {
    if (!replied || !entered || inShow() || (card && card.name !== 'tv')) return;
    set({ heard: [...get().heard, ...state.replies.filter(r => r.received && r.to === state.viewer && r.storyId === replied.storyId && r.from === replied.from).map(r => r.id)] });
    voice.cue('ping');
    say(`${nameOf(replied.from)} answered you.`, {
      label: replied.clip ? 'Hear it' : 'Read it',
      run: () => {
        open('answer', { story: replied.storyId, to: replied.from });
        if (!replied.clip) return;
        voice.unlock();
        talk.current?.abort(); talk.current = new AbortController();
        voice.say({ clip: replied.clip, seconds: replied.seconds, text: replied.text, role: replied.from }, talk.current.signal);
      },
    });
  }, [replied?.id, entered, card?.name]);

  // Someone sent love, or a chappal, for your news. From another phone it is said at once, even over the news.
  const forYou = entered && !state.quiet ? answersForYou(storiesOf(state), state.reactions, state.viewer, state.heard) : null;
  const sentYou = forYou && (!card || (forYou.last.remote && card.name === 'tv' && !inShow())) ? forYou : null;
  useEffect(() => {
    if (!sentYou) return;
    const t = setTimeout(() => {
      const { last, story, others, ids } = sentYou;
      set({ heard: [...get().heard, ...ids] });
      voice.cue(last.kind);
      say(`${nameOf(last.from)}${others ? ` and ${others} more` : ''} ${(last.remote && !others && reactions.toYou[last.kind]) || reactions.did[last.kind]} your news: ${story.headline}`, { label: `Call ${nameOf(last.from)}`, run: () => open('person', { person: last.from }) });
    }, sentYou.last.remote ? 300 : 3500);
    return () => clearTimeout(t);
  }, [sentYou?.last.id]);

  const labelOf = spot => {
    if (spot.kind === 'person') {
      if (spot.here) return `${nameOf(spot.id)}, here now`;
      if (prank?.kind === 'names' && !prank.found) return nameOf(state.viewer);
      return spot.id === state.viewer ? 'You' : whoIs(state, spot.id);
    }
    const jar = spot.id.startsWith('jar-') && jarsFor(family.id).find(j => `jar-${j.id}` === spot.id);
    if (jar && (jar.to === state.viewer || state.recipes.some(r => r.jar === jar.id && r.to === state.viewer))) return `${spot.label}, something for you`;
    return spot.label;
  };
  // What a tap on something in the room does.
  function pick(spot) {
    setFocus(spot.id);
    // Tapping what happened brings it to the middle of a phone.
    if (spot.id.startsWith('ev-')) homeRef.current?.look(spot.x + spot.w / 2);
    if (spot.kind === 'door') return go(spot.id.slice(5));
    if (spot.kind === 'person') {
      return spot.id === state.viewer ? open('who') : open('person', { person: spot.id });
    }
    const egg = tapSecret(spot.id, family.id, state.viewer);
    if (egg) return reveal(egg);
    if (ROOM_PRANKS.includes(spot.id.slice(2)) && prank && !prank.found) return found();
    // Oreo, the cat on the wall, has her photograph in the pets' scrapbook.
    if (spot.id === 'q-cat') { voice.cue('ping'); say(QUIRKS['q-cat']); return open('moti', { cat: true }); }
    if (QUIRKS[spot.id]) { voice.cue('ping'); return say(QUIRKS[spot.id]); }
    if (OPENS[spot.id]) return open(OPENS[spot.id]);
    if (spot.id.startsWith('jar-')) return open('jar', { id: spot.id.slice(4) });
    if (spot.id === 'plate') return open('compose', { type: 'miss', id: 'eating' });
    if (spot.id === 'paper') return open('paper');
    if (spot.id === 'diya' || spot.id === 'tulsi') { lightDiya(state.viewer); voice.cue('ping'); return say(lightLamp() ? 'Your lamp is lit. The family can see it.' : 'Your lamp is lit. Anyone using this home here will find it.'); }
    // Whatever else is drawn in the memory room holds a memory.
    if (at === 'archive') return open('memory', { id: spot.id });
  }
  // You are wherever you are looking; the others are where the family left them.
  // Someone asleep has no room, so is not drawn.
  const now = whereabouts(family, members, state.viewer);
  // Someone whose phone is in the house now stands in the room they are looking at, and is given a place first.
  const cast = family.cast(state.viewer).map(({ id, member, you }) => ({ id: lookId(id, state.look[member]), member, room: you ? at : around[member] ?? now[member]?.room, you, name: nameOf(member), ...(!you && around[member] && { here: true }) }))
    .sort((a, b) => Boolean(b.here) - Boolean(a.here));

  // A prank waits until you are in its room with nothing else open. It never cuts into the news.
  const [prank, setPrank] = useState(null);
  // Never while somebody is watching, speaking or being answered.
  const talking = busy || voiceState === 'listening' || voiceState === 'thinking';
  const waiting = entered && !card && !full && !talking && !easy && !prank && !state.quiet ? waitingPrank(state.pranks, state.viewer, at, state.noPranks, gentleOf(state)) : null;
  useEffect(() => { if (!waiting) return; const t = setTimeout(() => { voice.cue('ping'); setPrank(waiting); }, 2600); return () => clearTimeout(t); }, [waiting?.id]);
  useEffect(() => { setPrank(null); }, [state.viewer]);
  // The ones that happen to the room itself.
  const roomPrank = prank && !prank.found && ROOM_PRANKS.includes(prank.kind) ? prank.kind : null;
  // One that fills the screen gets out of the way: at once when somebody speaks, types or opens something,
  // and by itself after twelve seconds. It doesn't come back.
  function endPrank() { if (!prank || prank.found) return; markPrank(prank.id, { found: Date.now(), open: false }); setPrank(null); }
  useEffect(() => { endPrank(); }, [card?.name, at, talking, easy]);
  useEffect(() => { if (!prank || prank.found) return; document.addEventListener('input', endPrank, { once: true }); return () => document.removeEventListener('input', endPrank); }, [prank?.id, prank?.found]);
  useEffect(() => {
    if (!prank || prank.found) return;
    const by = prank.from, mine = prank.trial;
    const t = setTimeout(() => { endPrank(); if (!mine) say(`${nameOf(by)} played a prank on you.`, { label: `Get ${nameOf(by)} back`, run: () => open('prank', { to: by }) }); }, 12_000);
    return () => clearTimeout(t);
  }, [prank?.id, prank?.found]);
  // Trying one on yourself ends without a word.
  function found() { if (prank.trial) return setPrank(null); markPrank(prank.id, { found: Date.now(), open: true }); setPrank({ ...prank, found: Date.now() }); voice.cue('laugh'); }
  function afterPrank(what) { const p = prank; markPrank(p.id, { open: false }); if (what === 'laugh') { markPrank(p.id, { laughed: true }); voice.cue('laugh'); } setPrank(null); if (what === 'call') open('person', { person: p.from }); else if (what === 'back') open('prank', { to: p.from }); else say(what === 'laugh' ? `${nameOf(p.from)} will hear that you laughed.` : ''); }
  // The one who set it up hears that it worked, and new pictures are mentioned once.
  const fell = entered && !card && !prank ? prankNews(state.pranks, state.viewer) : null;
  useEffect(() => { if (!fell) return; markPrank(fell.id, { told: true }); say(fell.laughed ? `${nameOf(fell.to)} found your ${PRANKS[fell.kind].name.toLowerCase()}, and laughed.` : `${nameOf(fell.to)} fell for it: ${PRANKS[fell.kind].name.toLowerCase()}.`); }, [fell?.id]);
  const fresh = newFor(state.pictures, state.viewer, state.seenPics), freshId = entered && !card ? fresh[0]?.id : null;
  const mentioned = useRef(new Set());
  useEffect(() => {
    if (!freshId || mentioned.current.has(freshId) || state.quiet) return;
    const t = setTimeout(() => {
      mentioned.current.add(freshId);
      const p = fresh[0];
      // News has a notice of its own (JUST IN, or a broadcast is ready), so the same message is not said twice.
      if (storiesOf(get()).some(x => x.id === `m-${p.id}` && canAir(get(), x))) return;
      say(p.photo ? `${nameOf(p.from)} put up a new picture.` : `${nameOf(p.from)} said something to everyone.`, { label: p.photo ? 'See it' : 'Hear it', run: () => open('pictures') });
    }, 7000);
    // Asked something in the meantime: what was answered stays up long enough to be read first.
    return () => clearTimeout(t);
  }, [freshId, talking, feedback.text]);

  // Somebody invited sees their own family's house behind the welcome: its people, its rooms, and nothing of this one's.
  const visit = stage === 'door' ? behind ?? invite : null;
  const house = visit ? familyOf(visit.family, visit.own) : family, guest = house.key === family.key ? null : house;
  const guestCast = () => {
    const there = whereabouts(guest, guest.people), as = behind ? null : visit.as;
    return guest.cast(as).map(({ id, member, you }) => ({ id, member, room: there[member]?.room, you, name: guest.people.find(p => p.id === member).name }));
  };
  const guestLabel = spot => (spot.kind !== 'person' ? spot.label : !behind && spot.id === visit.as ? 'You' : guest.people.find(p => p.id === spot.id)?.name ?? spot.label);
  const shown = card && CARDS[card.name];
  const someone = members.find(m => m.id !== state.viewer)?.name;
  const app = { open, hear, home: goHome, go, room: at, say, card, fly, chatOpened, closeMore: () => setMore(false), mark: throwIt, taken: () => setHanded(null), tryPrank: p => setPrank({ id: 'trial', from: state.viewer, ...p, trial: true }) };

  // The family's memories, then the ones added here; and the newest pictures this person may see.
  const memories = useMemo(() => [...(family.memories ?? []), ...state.memories.filter(m => m.door)].sort((a, b) => a.year - b.year), [family, state.memories]);
  const wall = useMemo(() => [...picturesFor(state.pictures, state.viewer).filter(p => p.photo && p.about !== 'moti').map(p => p.photo), ...tonight(state).map(x => x.story.photo).filter(Boolean)].filter((p, i, all) => all.indexOf(p) === i).slice(0, 6), [state.pictures, state.viewer, family]);
  return (
    <>
      {/* Behind the full screen TV the room can be neither tabbed to nor read out. */}
      <Home away={full || Boolean(guest)} focus={focus} guest={Boolean(guest)} city={house.city} dogs={house.id === 'raichand'} prank={guest ? null : roomPrank} aside={entered && card && card.name !== 'tv' && (shown?.left ? 'left' : 'right')} room={at} homeStyle={guest ? guest.home : state.style ?? family.home} cast={guest ? guestCast() : cast} still={state.still || stillWanted()} memories={guest ? guest.memories : memories} intro={intro} label={guest ? guestLabel : labelOf} onPick={spot => (prank && !prank.found ? found() : pick(spot))} homeRef={home} upside={prank?.kind === 'upside' && !prank.found} photos={guest ? NONE : wall} />
      {lamps?.all && !full && at === 'living' && <div className="glow" aria-hidden="true" />}
      <ul className="sr-only" aria-label="Who is where">
        {!guest && members.map(m => <li key={m.id}>{m.id === state.viewer ? `${m.name} (you)` : m.name}: {around[m.id] && m.id !== state.viewer ? `here now, ${ROOM_NAMES[around[m.id]]}` : now[m.id]?.doing ?? ROOM_DOING[at]}.</li>)}
      </ul>
      {easy && <Suspense fallback={null}><EasyRadio state={state} onClose={closeEasy} onCall={callFromEasy} /></Suspense>}
      {stage === 'door' && !easy && <Arrival onRadio={openEasy} boardRef={setCardEl} name={state.greeted.includes(state.viewer) ? me.name : null} onEnter={enter} onNews={() => { voice.cue('ping'); voice.unlock(); welcomed({ room: 'living', then: 'tv', params: { cold: true } }); }} onTalk={() => { voice.cue('ping'); voice.unlock(); setStage('talkin'); }} invite={invite} onFound={setBehind} onJoin={join} onStay={() => { history.replaceState(null, '', location.pathname); setInvite(null); }} />}
      {stage === 'talkin' && <TalkIn boxRef={setCardEl} known={state.greeted.includes(state.viewer)} onDone={welcomed} onTap={() => setStage('welcome')} />}
      {stage === 'welcome' && <Welcome boxRef={setCardEl} onDone={welcomed} />}
      {entered && (
        <>
          {full ? <TvFull state={state} app={app} handed={handed} cold={card?.cold} under={Boolean(card?.back)} mark={mark} more={more} onMore={() => setMore(m => !m)} onMark={throwIt} onBack={leaveTv} onTell={() => open('say')} onAnywhere={() => open('anywhere')} onPaper={() => open('paper')} onCall={person => open('person', { person })} onSound={() => set({ muted: !state.muted })}
            onMic={mic} voiceState={voiceState} heard={heard} feedback={feedback} />
            : <TopBar barRef={topRef} family={family} muted={state.muted} onSound={() => set({ muted: !state.muted })} onOpen={open} onSecret={() => { const egg = tapSecret('sign', family.id, state.viewer); if (egg) reveal(egg); }} />}
          {came.length > 0 && (
            <div className="justin" role="status">
              <p><b>JUST IN</b><span>{capital(viaWords(came[0], nameOf(came[0].by)))}{came.length > 1 ? `, and ${came.length - 1} more` : ''}</span></p>
              <button type="button" className="btn primary" onClick={watchNews}>Watch it</button>
            </div>
          )}
          {!guest && !card && !full && !prank && <RoomThing room={at} state={state} open={open} />}
          {!card && !full && !prank && at === 'living' && (
            <div className="room-notes">
              <MineCame onSee={() => open('tv')} />
              <Waiting state={state} app={app} />
              <Today app={app} />
            </div>
          )}
          {shown && (card.name !== 'tv' || full) && (
            <Card key={card.name + (card.person ?? '') + (card.id ?? '') + (card.hard ?? '') + (card.name === 'video' ? card.to ?? '' : '')} over={Boolean(card.back)} folded={card.name === 'tv' && !more} title={typeof shown.title === 'function' ? shown.title(card) : shown.title} line={typeof shown.line === 'function' ? shown.line(card) : shown.line} wide={shown.wide} small={shown.small} left={shown.left} onHome={close} cardRef={setCardEl}>
              {shown.Body && <shown.Body state={state} app={app} card={card} />}
            </Card>
          )}
          {!full && !prank && !(card && matchMedia('(max-width: 759px)').matches) && <Ways left={beside(at, -1)} right={beside(at, 1)} onGo={go} />}
          {secret && <Secret key={secret.at} secret={secret} still={state.still || stillWanted()} onDone={() => setSecret(null)} />}
          {/* A card's own buttons come first: the prank waits behind until the card is closed. */}
          {/* Found or not, it waits while you are telling the family something or watching. */}
          {prank && (prank.trial || !card) && !full && <PrankShow prank={prank} relation={family.relation(state.viewer, prank.from)} still={state.still || stillWanted()} onFound={found} onDone={afterPrank} />}
          <Dock easy={needs.easy && !card} fresh={fresh.length} onOpen={open} dockRef={dockRef} inputRef={inputRef} card={card?.name ?? null}
            // One thing to press: the other offer to watch steps aside while news is waiting.
            feedback={came.length && feedback.action?.news ? { text: '' } : feedback} hint={card || !someone ? '' : `Say: call ${someone}`} voiceState={voiceState} heard={heard}
            onSend={words => { voice.unlock(); act(words); }} onMic={mic} onRooms={() => open('rooms')} muted={state.muted} onSound={() => set({ muted: !state.muted })} />
        </>
      )}
    </>
  );
}
