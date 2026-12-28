import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Picture, Caption, useShow } from './OnAir.jsx';
import { director, voice, get, set, borrowSeat, returnSeat, storiesOf, membersOf, consentOf, familyNow, nameOf, watchAgain, watchBigShow, askedTongue } from '../state/store.js';
import { endingFor, PEEK } from '../core/ending.js';
import { readDraft } from '../state/saying.js';
import YourTurn from './YourTurn.jsx';
import Dots from './Dots.jsx';
import { hearAs } from '../core/episode.js';
import Cheers from './Cheers.jsx';
import Icon from './Icon.jsx';
import TuneIn from './TuneIn.jsx';
import Tongues from './Tongues.jsx';
import { htmlLang, showTongue } from '../core/showtongues.js';
import { TONGUES } from '../core/tongues.js';
import { showWords } from '../core/showwords.js';
import ColdOpen from './ColdOpen.jsx';
import { TUNE_MS } from '../core/coldopen.js';
import { useHome, askReady, canAnswer } from '../state/sync.js';
import Card from './Card.jsx';
import Answer from '../cards/Answer.jsx';
import '../tv.css';
import '../cards/cards.css';

// The view has gone into the television: the news fills the whole screen, and the words are said along the bottom.
export default function TvFull({ state, app, handed, cold, under, mark, onMark, more, onMore, onBack, onSound, onTell, onAnywhere, onPaper, onCall, onMic, voiceState, heard, feedback }) {
  const show = useShow();
  const { ready } = useHome();
  const w = showWords(askedTongue(state));
  useEffect(() => { askReady(); }, []);
  // Your own news, seen from someone else's seat.
  const borrowed = state.seat && show.story?.by === state.seat;
  const whose = borrowed ? `Your own news, so this is ${nameOf(state.viewer)}’s TV.` : '';
  // The news is over once Tara signs off, or somebody stops it. Before it has begun is not "over".
  const begun = useRef(false), last = useRef(null), [tuned, setTuned] = useState(0);
  if (show.at !== 'off') begun.current = true;
  if (show.at === 'story') last.current = show.story.id;
  const over = show.at === 'signoff' || show.at === 'idle' || (show.at === 'off' && begun.current);
  const aired = over ? storiesOf(state).find(s => s.id === last.current) : null;
  // The visitor's own story can be heard again as an elder at home hears it.
  const elder = aired?.sent && !aired.prank ? hearAs(aired, { family: familyNow(state), members: membersOf(state), viewer: state.viewer, prefs: state.prefs, consent: consentOf(state) }) : null;
  // How the big show ended, still known after Stop. `peek` is looking at the hidden part from another seat.
  const big = useRef(false), held = useRef(false), peek = useRef(false);
  if (show.at !== 'off') big.current = show.special;
  if (show.at === 'open' && !peek.current) held.current = false;
  if (show.at === 'signoff' && show.special) held.current = show.heldBack;
  const peeked = peek.current && Boolean(state.seat);
  const ending = over && (big.current || peeked)
    ? endingFor({ viewer: state.seat ?? state.viewer, relation: familyNow(state).relation, name: nameOf, heldBack: held.current, peeked, draft: Boolean(readDraft()), words: w })
    : null;
  const press = {
    call: b => onCall(b.person),
    peek: () => { voice.unlock(); peek.current = true; borrowSeat(PEEK.as); watchBigShow(PEEK.part); },
    back: () => { peek.current = false; returnSeat(); },
    tell: onTell,
    paper: onPaper,
    again: () => { peek.current = false; watchAgain(); },
  };
  const ICONS = { call: 'phone', tell: 'mic', again: 'play' };
  const choice = (b, i) => <button type="button" key={b.id} className={`btn${b.big ? (i ? ' main second' : ' primary main') : ' small'}`} onClick={() => press[b.id](b)}>{ICONS[b.id] && <Icon name={ICONS[b.id]} size={24} />}{b.label}</button>;
  // Something that broke in is not one of the parts, so after it comes the show again.
  const here = show.outline?.findIndex(p => p.id === (show.part?.id ?? show.story?.id));
  const onward = here < 0 ? 'the show' : show.outline?.[here + 1]?.title ?? 'Goodnight';
  const call = aired && aired.by !== 'desk' && aired.by !== state.viewer && aired.by !== state.seat ? aired.by : null;
  function retune() {
    voice.unlock();
    borrowSeat(elder.id);
    set({ prefs: { ...get().prefs, [elder.id]: { ...get().prefs[elder.id], tongue: elder.tongue } } });
    setTuned(n => n + 1);
    director.play(aired, { last: true });
  }
  const say = <button type="button" className={elder ? 'btn small' : 'btn primary main'} onClick={onTell}><Icon name="mic" size={24} />{w.mine}</button>;
  // Answering somebody over the news: the broadcast waits where it is, and carries on when the panel is closed.
  const [answering, setAnswering] = useState(null);
  useEffect(() => {
    if (!answering) return;
    voice.hold();
    return () => voice.release();
  }, [answering]);
  const answer = story => setAnswering({ story: story.id, to: story.by });
  const answerAired = canAnswer(state, aired)
    ? <button type="button" className="btn small" onClick={() => answer(aired)}>{w.reply(nameOf(aired.by))}</button> : null;
  const words = useRef(null), [foot, setFoot] = useState(0);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(() => setFoot(words.current?.offsetHeight ?? 0));
    watch.observe(words.current);
    return () => watch.disconnect();
  }, []);
  const listening = voiceState === 'listening';
  // A language the big show is not ready in: it is in English, and says so as it starts and when that language is chosen.
  const asked = askedTongue(state), english = show.special && showTongue(asked) !== asked;
  const [just, setJust] = useState(false), was = useRef(asked);
  useEffect(() => {
    if (was.current === asked) return;
    was.current = asked;
    setJust(true);
    const t = setTimeout(() => setJust(false), 10_000);
    return () => clearTimeout(t);
  }, [asked]);
  const unready = english && (just || show.part?.id === 'teases') ? `The big show isn’t in ${TONGUES[asked].own} yet, so this one is in English.` : '';
  // What the home heard, said over the picture for a few seconds, since the bar is behind the TV.
  const told = listening ? heard || 'Listening. Say “next”, “laugh at that” or “go to the kitchen”.' : feedback?.text;
  const [shown, setShown] = useState('');
  const first = useRef(told);
  useEffect(() => {
    if (told === first.current) return;
    first.current = null;
    setShown(told);
    if (listening || feedback?.action) return;
    const t = setTimeout(() => setShown(''), 5000);
    return () => clearTimeout(t);
  }, [told, listening, feedback]);
  return (
    <section className="tvfull" aria-label="Family TV" style={{ '--foot': `${foot}px` }} inert={under}>
      <header>
        <button type="button" className="btn" lang={w.lang} onClick={onBack}><Icon name="home" size={24} />{w.back}{!w.lang && <span className="wide">to the room</span>}</button>
        <h1 className="sr-only">Family TV</h1>
        <button type="button" className="btn" lang={w.lang} aria-pressed={!state.muted} onClick={onSound}><Icon name={state.muted ? 'soundOff' : 'soundOn'} size={24} />{state.muted ? w.soundOff : w.soundOn}</button>
        <button type="button" className={`btn mic${listening ? ' on' : ''}`} lang={w.lang} aria-pressed={listening} onClick={onMic}><Icon name="mic" size={24} />{listening ? w.send : w.talk}</button>
        {big.current && <Tongues state={state} />}
      </header>
      <div className="tvheard" role="status" aria-live="polite">
        {/* While the news is being told this is said with the words, where it covers nobody's message. */}
        {whose && over && !shown && <p>{whose}</p>}
        {shown && <p>{shown}{!listening && feedback?.action && <button type="button" className="btn primary" onClick={feedback.action.run}>{feedback.action.label}</button>}</p>}
      </div>
      {/* The buttons along the top and the answers down the side are kept clear of their message. */}
      <Picture state={state} mark={mark} foot={foot} side={innerWidth < 760 ? 82 : 110} head={innerHeight <= 500 ? 56 : 72} />
      <ColdOpen state={state} />
      <TuneIn key={tuned} ms={cold && !tuned ? TUNE_MS : undefined} />
      <Cheers state={state} mark={mark} onMark={onMark} onAnswer={answer} />
      {/* What Next leads to, for someone who cannot see the dots. */}
      <p className="sr-only" id="up-next" aria-live="polite">{!over && show.outline ? `Next: ${onward}` : ''}</p>
      {show.turn && <YourTurn state={state} app={app} handed={handed} />}
      {answering && <div className="home-sheet"><Card title={`Answer ${nameOf(answering.to)}`} onHome={() => setAnswering(null)}><Answer state={state} card={answering} app={app} /></Card></div>}
      <div className="tvwords" ref={words}>
        {!over && <Dots show={show} />}
        {ending ? (
          <div className="ending of-big" lang={w.lang}>
            <p role="status" lang={!ending.line && show.at === 'signoff' ? htmlLang(show.lang) : undefined}>{ending.line ?? (show.at === 'signoff' ? show.line : w.home)}</p>
            {ending.buttons.filter(b => b.big).map(choice)}
            <div className="ending-more">
              {ending.buttons.filter(b => !b.big).map(choice)}
              {!peeked && elder && <button type="button" className="btn small" onClick={retune}>{w.as(elder.name)}</button>}
              {!peeked && ready && <button type="button" className="btn small from-phone" onClick={onAnywhere}>{w.phone}</button>}
              {!peeked && <button type="button" className="btn small more" aria-expanded={more} onClick={onMore}>{more ? w.close : w.on}</button>}
            </div>
          </div>
        ) : over ? (
          <div className="ending" lang={w.lang}>
            <p role="status">{show.at === 'signoff' ? show.line : w.home}</p>
            {elder ? <button type="button" className="btn primary main" onClick={retune}>{w.as(elder.name)}</button> : say}
            <div className="ending-more">
              {elder && say}
              {answerAired}
              <button type="button" className="btn small" onClick={watchAgain}><Icon name="play" size={24} />{w.again}</button>
              <button type="button" className="btn small" onClick={onPaper}>{w.paper}</button>
              {call && <button type="button" className="btn small" onClick={() => onCall(call)}><Icon name="phone" size={24} />{w.call(nameOf(call))}</button>}
              {ready && <button type="button" className="btn small from-phone" onClick={onAnywhere}>{w.phone}</button>}
              <button type="button" className="btn small more" aria-expanded={more} onClick={onMore}>{more ? w.close : w.on}</button>
            </div>
          </div>
        ) : show.at !== 'off' && <Caption state={state} onCall={onCall} more={more} onMore={onMore} note={whose || unready} />}
      </div>
    </section>
  );
}
