// The simple radio: one phone screen with very big buttons, that says out loud what each one did. For anyone who
// doesn't want the house. What is said into it goes nowhere until they choose who hears it, as everywhere else.
import { useEffect, useRef, useState } from 'react';
import { voice, hearClip, nameOf, membersOf, tonight, storiesOf, consentOf, sayYes, addReply } from '../state/store.js';
import { sundayShow, SUNDAY } from '../core/sunday.js';
import { sendLine, readDraft, saveDraft } from '../state/saying.js';
import { toldFor } from '../state/telling.js';
import { became } from '../core/audience.js';
import { radioKey, radioAnswer, radioCall } from '../core/radiowords.js';
import RECORDED from '../data/radiolines.json';
import { STATIONS } from '../cards/radioStations.js';
import WhoHears, { useReader, pickedFor } from './WhoHears.jsx';
import Recorder from './Recorder.jsx';
import './easyradio.css';

const WELCOME = 'This is your radio. Press play to hear the news. Press talk, and say next, again, or my messages. Or tell your family something.';
// The family show keeps one time a week, so it is said out loud, and on the night the radio says it is on.
const welcome = () => [WELCOME, sundayShow().live ? 'It is Sunday evening, so the family show is on: the whole week at home.' : `The family show is ${SUNDAY.spoken}.`];

// The set's own marks, drawn smooth: the house's pixel icons look out of place on polished keys.
const SHAPES = {
  play: 'M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.8l-10-6.5a1 1 0 0 0-1.5.9z',
  stop: 'M7 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
  again: 'M12 5a7 7 0 1 1-6.7 9h2.2A5 5 0 1 0 12 7H9.8l2 2-1.5 1.4L5.9 6l4.4-4.4L11.8 3l-2 2z',
  next: 'M5 6.3v11.4a.8.8 0 0 0 1.3.7L14 12.7v5.1h3V6.2h-3v5.1L6.3 5.6a.8.8 0 0 0-1.3.7z',
  phone: 'M6.6 2.8 9 2.3a1 1 0 0 1 1.1.6l1.6 3.8a1 1 0 0 1-.3 1.2L9.6 9.4a12 12 0 0 0 5 5l1.5-1.8a1 1 0 0 1 1.2-.3l3.8 1.6a1 1 0 0 1 .6 1.1l-.5 2.4a3 3 0 0 1-3 2.4C10 19.4 4.600 14 4.200 5.800a3 3 0 0 1 2.400-3z',
};
const Glyph = ({ name }) => <svg className="easy-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d={SHAPES[name]} /></svg>;

export default function EasyRadio({ state, onClose, onCall }) {
  const [station, setStation] = useState('today');
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState('radio');
  const [draft, setDraft] = useState(null);
  const [mode, setMode] = useState(null), [person, setPerson] = useState(null), [note, setNote] = useState('');
  const [sent, setSent] = useState(null), [aired, setAired] = useState(null);
  const talking = useRef(null), turn = useRef(0), told = useRef(null);
  // What is being said now, so what comes next can wait for it.
  const saying = useRef(Promise.resolve());
  const members = membersOf(state), me = members.find(m => m.id === state.viewer);
  const [reader, read] = useReader(me);
  const items = STATIONS[station].items(state);
  const item = items[Math.min(at, items.length - 1)];
  // The places along the dial are where the family lives, as old sets named their cities.
  const towns = [...new Set(members.map(m => m.city).filter(Boolean))].slice(0, 4);
  // The needle sits where this story is along the dial.
  const needle = items.length ? (Math.min(at, items.length - 1) + .5) / items.length * 100 : 50;
  // Who to ring: whoever this is from, or else the one this person is closest to.
  // Not whoever is only looking in from their own seat: ringing yourself goes nowhere.
  const others = members.filter(m => m.id !== state.viewer && m.id !== state.seat);
  const close = others.find(m => m.id === me.prefs?.close?.[0]) ?? others[0];
  const callButton = who => who && <button type="button" className="btn easy-call" onClick={() => press(() => onCall(who.id))}><Glyph name="phone" />Call {who.name}</button>;

  function hush() { talking.current?.abort(); setPlaying(false); }
  // Says the lines one after another. Answers false if something else was pressed meanwhile.
  function speak(lines) {
    hush();
    const stop = new AbortController();
    talking.current = stop;
    setPlaying(true);
    saying.current = (async () => {
      for (const line of lines) {
        await voice.say({ role: 'tara', pace: 'slow', ...line }, stop.signal);
        if (stop.signal.aborted) return false;
      }
      setPlaying(false);
      return true;
    })();
    return saying.current;
  }
  // The set's own fixed lines are recorded, so it still talks when Sarvam can't be reached.
  const line = text => ({ text, audio: RECORDED[text] });

  // Plays from one story to the end of the station. Today's news is told in this person's language.
  async function play(from, id = station) {
    voice.unlock();
    const list = STATIONS[id].items(state);
    if (!list.length) return speak([line(id === 'you' ? 'No messages for you yet.' : 'No news yet.')]);
    for (let i = from % list.length; i < list.length; i++) {
      setAt(i);
      let lines = list[i].lines;
      const story = id === 'today' && tonight(state).find(x => x.story.id === list[i].id)?.story;
      if (story) {
        hush();
        const mine = ++turn.current;
        setPlaying(true);
        const out = await toldFor(story, state);
        if (mine !== turn.current) return;
        if (out.tongue) lines = [{ text: out.anchor, tongue: out.tongue }];
      }
      if (!await speak([line(`${list[i].who}.`), ...lines])) return;
    }
  }
  // Any press makes what was on its way stale.
  const press = what => { turn.current++; voice.unlock(); hush(); what?.(); };
  const tune = id => press(() => { setStation(id); setAt(0); play(0, id); });

  // Answering on air: one press, her own voice, back to whoever told the news. It plays in their next show.
  async function onAir(to, storyId, { clip, seconds }) {
    const mine = ++turn.current;
    setStep('writing');
    const { words } = await hearClip(clip);
    if (mine !== turn.current) return;
    addReply(storyId, to, { text: words, clip, seconds, onAir: true });
    setAired({ to, words });
    setStep('aired');
    speak([line(`Thank you. ${nameOf(to)} will hear you in the next show, in your own voice.`)]);
  }

  function ask(words, clip, seconds, wrote) {
    setDraft({ words, how: 'Heard', clip, seconds, wrote });
    saveDraft({ words, how: 'Heard', clip, seconds, wrote });
    setMode(null); setPerson(null); setNote(''); setStep('who');
    read(words);
    speak([line(words ? 'Here is what you said.' : 'I could not write down the words, but your voice is safe. Here it is.'), { clip, seconds }, line('Who should hear it? Everyone, one person, or only you? Press answer and tell me, or press a button.')]);
  }
  async function heard({ clip, seconds }) {
    const mine = ++turn.current;
    setStep('writing');
    saveDraft({ words: '', how: 'Heard', clip, seconds });
    const { words, by } = await hearClip(clip);
    if (mine !== turn.current) return;
    // "Next" or "again" said into it works the radio. It is not news for the family.
    const key = radioKey(words), ring = radioCall(words, others, state.viewer);
    if (!key && !ring) return ask(words, clip, seconds, by);
    saveDraft(null);
    setStep('radio');
    if (ring) return onCall(ring.id);
    if (key === 'help') return speak([line('Press talk and say: next, again, stop, news, my messages, or call, and a name. Or tell your family what happened.')]);
    if (key === 'close') return onClose();
    if (key === 'stop') return hush();
    if (key === 'next') return play(at + 1);
    if (key === 'again') return play(at);
    const id = key === 'you' ? 'you' : 'today';
    setStation(id); setAt(0); play(0, id);
  }
  // The answer to "who should hear it", said instead of pressed. Nothing goes until "send" is said or pressed.
  async function answer({ clip }) {
    const mine = turn.current;
    setNote('');
    const { words } = await hearClip(clip);
    if (mine !== turn.current) return;
    const said = radioAnswer(words, members, state.viewer);
    if (said === 'cancel') return cancel();
    if (said === 'send') {
      const { picked } = pickedFor(draft.words, reader, mode);
      if (picked && (picked !== 'one' || person)) return send(picked);
      return speak([line(picked === 'one' ? 'Say the name of the person first.' : 'Say who should hear it first.')]);
    }
    if (!said) return speak([line('I didn’t get that. Say everyone, a name, or only me.')]);
    setMode(said.mode); setPerson(said.person ?? null);
    speak([line(said.mode === 'one' && !said.person ? 'Which person? Say their name.' : `${said.person ? nameOf(said.person) : said.mode === 'all' ? 'Everyone' : 'Only you'}. Say send, or press the button.`)]);
  }
  function cancel() {
    press(() => { saveDraft(null); setDraft(null); setStep('radio'); speak([line('All right. Nothing was sent.')]); });
  }
  function send(picked) {
    press();
    const out = sendLine({ draft, mode: picked, person });
    if (!out.ok) { if (out.why) { setNote(out.why); speak([line(out.why)]); } return; }
    saveDraft(null);
    voice.cue('ping');
    setSent({ mode: picked, id: out.picture?.id, to: out.way.thing.to });
    setStep('sent');
    speak([line(picked === 'all' ? 'Thank you. Your words are going on the family news.' : picked === 'one' ? `Thank you. Only ${nameOf(out.way.thing.to)} will get it.` : 'Kept. Only you have it.')]);
  }

  // Sent to everyone: once it has been read, say what became of it, and read it out as the broadcast.
  const result = sent?.mode === 'all' ? state.read[sent.id] : null;
  const story = result && storiesOf(state).find(x => x.id === `m-${sent.id}`);
  const outcome = result && became({ result, story, viewer: state.viewer, members, consent: consentOf(state) });
  const broadcast = () => [line('Here it is on the family news.'), line(outcome.story.anchor)];
  useEffect(() => {
    const key = outcome && `${sent.id}${Boolean(outcome.story)}`;
    if (!key || told.current === key) return;
    const mine = turn.current;
    // After the thank you, and only if nothing else was pressed meanwhile.
    saying.current.then(() => {
      if (mine !== turn.current || told.current === key) return;
      told.current = key;
      speak(outcome.story ? broadcast() : [line(outcome.why)]);
    });
  }, [sent?.id, result?.kind, Boolean(outcome?.story)]);

  useEffect(() => {
    // Words not sent before a reload are still here.
    const left = readDraft();
    if (left?.clip) ask(left.words ?? '', left.clip, left.seconds, left.wrote);
    else speak(welcome().map(line));
    return () => talking.current?.abort();
  }, []);

  return (
    <section className="easy-radio" aria-labelledby="easy-title">
      <div className="easy-set">
      <header>
        <h1 id="easy-title">{me.name}’s radio</h1>
        <button type="button" className="btn" onClick={() => press(onClose)}>Close</button>
      </header>

      {step === 'radio' && <>
        {/* The cloth over the speaker, behind brass bars. The green eye opens while the set is talking. */}
        <div className={`easy-grille${playing ? ' on' : ''}`} aria-hidden="true"><b /><i /></div>
        <div className="easy-now" role="status">
          <span className="easy-scale" aria-hidden="true">
            <span className="easy-towns">{towns.map(t => <em key={t}>{t}</em>)}</span>
            <b style={{ left: `${needle}%` }} />
          </span>
          <p className="easy-who">{item ? item.who : STATIONS[station].label}</p>
          <p>{item ? item.title : station === 'you' ? 'No messages for you yet.' : 'No news yet.'}</p>
        </div>
        <div className="easy-pair">
          {callButton(others.find(m => m.name === item?.who) ?? close)}
          {station === 'today' && item && others.some(m => m.id === item.by) && (
            <div className="easy-onair" onClickCapture={() => press()}>
              <Recorder label={`Answer ${item.who} on air`} onDone={said => onAir(item.by, item.id, said)} />
            </div>
          )}
        </div>
        {/* Piano keys, as on the set in the front room, with the two bands below. */}
        <div className="easy-piano">
          <button type="button" className="btn" onClick={() => press(() => play(at))}><Glyph name="again" />Again</button>
          <button type="button" className="btn easy-play" onClick={() => press(() => { if (!playing) play(at); })}><Glyph name={playing ? 'stop' : 'play'} />{playing ? 'Stop' : 'Play'}</button>
          <button type="button" className="btn" onClick={() => press(() => play(at + 1))}><Glyph name="next" />Next</button>
        </div>
        <div className="easy-bands">
          <button type="button" className="btn" aria-pressed={station === 'today'} onClick={() => tune('today')}>News</button>
          <button type="button" className="btn" aria-pressed={station === 'you'} onClick={() => tune('you')}>For me</button>
        </div>
        <div className="easy-talk" onClickCapture={() => press()}>
          <Recorder main label="Talk to family" onDone={heard} />
        </div>
      </>}

      {step === 'writing' && <p className="easy-big" role="status">One moment. I’m writing it down.</p>}

      {step === 'who' && <>
        <p className="easy-big">{draft.words ? `“${draft.words}”` : 'Your voice is safe here.'}</p>
        <button type="button" className="btn" onClick={() => press(() => speak([{ clip: draft.clip, seconds: draft.seconds }]))}>Hear it again</button>
        <div className="easy-answer" onClickCapture={() => press()}><Recorder label="Answer by talking" onDone={answer} /></div>
        <WhoHears words={draft.words} reader={reader} viewer={state.viewer} members={members} mode={mode} person={person}
          onMode={id => { setNote(''); setMode(id); press(() => speak([line(id === 'all' ? 'Everyone. Now press send.' : id === 'one' ? 'One person. Press their name.' : 'Only you. Now press keep.')])); }}
          onPerson={id => { setPerson(id); press(() => speak([line(`${nameOf(id)}. Now press send.`)])); }} note={note} onSend={send} />
        <button type="button" className="btn" onClick={cancel}>Don’t send it</button>
      </>}

      {step === 'aired' && aired && <>
        <p className="easy-big" role="status">Sent to {nameOf(aired.to)}. It plays in {nameOf(aired.to)}’s next show, in your own voice.</p>
        {aired.words && <p>“{aired.words}”</p>}
        {callButton(others.find(m => m.id === aired.to))}
        <button type="button" className="btn primary" onClick={() => press(() => { setStep('radio'); setAired(null); })}>Back to the radio</button>
      </>}

      {step === 'sent' && <>
        <p className="easy-big" role="status">{sent.mode === 'all' ? 'Thank you.' : sent.mode === 'one' ? `Left for ${nameOf(sent.to)}. Only ${nameOf(sent.to)} gets it.` : 'Kept on this phone.'}</p>
        {sent.mode === 'all' && !outcome && <p role="status">Tara is reading it.</p>}
        {outcome?.story && <>
          <p className="easy-big">{outcome.story.anchor}</p>
          <button type="button" className="btn primary" onClick={() => press(() => speak(broadcast()))}><Glyph name="play" />Hear it on the news</button>
        </>}
        {outcome && !outcome.story && <p className="easy-big" role="status">{outcome.why}</p>}
        {outcome?.ask && <button type="button" className="btn primary" onClick={() => press(() => sayYes(outcome.ask.id, state.viewer))}>Yes, tell them</button>}
        {callButton(others.find(m => m.id === sent.to) ?? close)}
        <button type="button" className="btn" onClick={() => press(() => { setStep('radio'); setSent(null); })}>Back to the radio</button>
      </>}
      </div>
    </section>
  );
}
