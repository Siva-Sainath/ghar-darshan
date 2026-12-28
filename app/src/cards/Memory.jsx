import { useEffect, useRef, useState } from 'react';
import { familyNow, membersOf, nameOf, addMemory, addNote, addDoor, removeDoor, set, get, voice, hearClip } from '../state/store.js';
import { allMemories, neighbours, withPerson, nearest, goodYear, FIRST_YEAR } from '../core/memories.js';
import { onThisDay } from '../core/onthisday.js';
import { talkOn, waitingFor, ownerOf } from '../core/photoask.js';
import { missingYear } from '../core/missingyear.js';
import { keeperOf } from '../core/almirah.js';
import Recorder from '../ui/Recorder.jsx';
import LookingToo from '../ui/LookingToo.jsx';
import { isShared } from '../state/sync.js';
import { shrink, photoSrc, shareFile, readPage } from '../ui/photo.js';
import { postcard } from '../ui/postcard.js';
import TalkRow from '../ui/TalkRow.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import Leave from './Leave.jsx';
import './cards.css';

export const memoryOf = (family, id) => allMemories(family, get().memories).find(m => m.id === id) ?? null;

export default function Memory({ state, app, card }) {
  const family = familyNow(state);
  const all = allMemories(family, state.memories);
  const m = all.find(x => x.id === card.id);
  if (!m) return <Hang state={state} app={app} trunk={card.id === 'trunk'} />;
  return <Page state={state} app={app} card={card} all={all} m={m} />;
}

// The same place on every page: the year before, every year, the year after, and whose days to show.
function Turn({ app, card, all, m }) {
  const who = card.with, list = withPerson(all, who), { before, after } = neighbours(list, m.id);
  const to = (page, withId = who) => page && app.open('memory', { id: page.id, with: withId });
  const faces = [...new Set(all.flatMap(x => x.people ?? []))];
  const current = useRef(null);
  useEffect(() => { current.current?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [who]);
  const keys = useRef(null);
  keys.current = e => {
    if (e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT|AUDIO/.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') to(before);
    if (e.key === 'ArrowRight') to(after);
  };
  useEffect(() => { const f = e => keys.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  return (
    <>
      <nav className="album-turn" aria-label="Turn the pages">
        <button type="button" className="btn before" disabled={!before} onClick={() => to(before)} aria-label={before ? `Back to ${before.year}, ${before.title}` : 'This is the first page'}>‹ {before?.year ?? 'Start'}</button>
        <div className="years" role="group" aria-label="Jump to a year">
          {list.map(x => <button type="button" key={x.id} ref={x.id === m.id ? current : null} className="year-dot" aria-current={x.id === m.id ? 'page' : undefined} aria-label={`${x.year}, ${x.title}`} onClick={() => to(x)}>{x.year}</button>)}
          <button type="button" className="year-dot add" aria-label="Hang a new memory" onClick={() => app.open('memory', { id: 'm-new-0' })}>+ New</button>
        </div>
        <button type="button" className="btn after" disabled={!after} onClick={() => to(after)} aria-label={after ? `On to ${after.year}, ${after.title}` : 'This is the last page'}>{after?.year ?? 'End'} ›</button>
      </nav>
      <div className="with-row" role="group" aria-label="Show only days with">
        <button type="button" className="face-chip" aria-pressed={!who} onClick={() => to(m, undefined)}>All days</button>
        {faces.map(id => (
          <button type="button" key={id} className="face-chip" aria-pressed={who === id} aria-label={`Only days with ${nameOf(id)}`}
            onClick={() => (who === id ? to(m, undefined) : to(m.people.includes(id) ? m : nearest(withPerson(all, id), m.year), id))}><Face id={id} size={32} />{who === id ? `with ${nameOf(id)}` : nameOf(id)}</button>
        ))}
      </div>
    </>
  );
}

const read = (text, tongue) => { voice.unlock(); voice.say({ text, role: 'tara', tongue }, new AbortController().signal); };
// As much of a letter as can be read in one go, ending at the end of a line.
const opening = text => (text.length <= 480 ? text : text.slice(0, 480).replace(/[^\n.।]*$/, '') || text.slice(0, 480));

// One old day, as a page of the family album.
function Page({ state, app, card, all, m }) {
  const family = familyNow(state);
  const [found, setFound] = useState(false);
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);
  const added = state.memories.filter(x => x.itemId === m.id);
  // Someone who was there, to ask one thing.
  const owner = ownerOf(m, family.people, state.viewer), elder = owner && family.people.find(p => p.id === owner);
  const talk = talkOn(state.notes, m.id, state.viewer), asked = waitingFor(state.notes, m.id, state.viewer);
  const told = (m.tell ?? []).join(' ');
  const today = onThisDay(all, Date.now(), state.viewer);

  // A swipe across the photo turns the page too.
  const start = useRef(null);
  const swipe = e => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x, dy = e.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
    const { before, after } = neighbours(withPerson(all, card.with), m.id), page = dx > 0 ? before : after;
    if (page) app.open('memory', { id: page.id, with: card.with });
  };
  async function sendOn() {
    const how = await shareFile(await postcard({ photo: photoSrc(m.photo), words: `${m.year}. ${m.title}`, by: nameOf(state.viewer), family: family.name }), m.title);
    setNote(how === 'saved' ? 'Saved to your downloads. You can send it from there.' : '');
  }
  function takeDown() {
    const { before, after } = neighbours(all, m.id), page = before ?? after;
    removeDoor(m.id);
    app.open(page ? 'memory' : null, page ? { id: page.id } : undefined);
  }
  // Words and voice both stay under the picture.
  function add({ text, clip, seconds }) {
    if (clip) set(s => ({ memories: [...s.memories, { id: `v${Date.now().toString(36)}`, itemId: m.id, from: s.viewer, words: text, clip, seconds }] }));
    else addMemory(m.id, text);
    setOpen(null);
  }
  function askThem({ text, clip, seconds }) {
    const to = elder.id, id = m.id;
    addNote({ to, text, clip, seconds, room: 'archive', private: true, about: id, ask: true });
    setOpen(null);
    setNote(`${elder.name} will find your question on this photo. Only ${elder.name} can see it.`);
    // The pretend family answers back from what the page already knows, so the photo talks even in a demo.
    if (!isShared() && m.found) setTimeout(() => { addNote({ from: to, to: get().viewer, text: m.found, room: 'archive', private: true, about: id, received: true }); voice.cue('ping'); }, 3500);
  }
  function answerThem(q, { text, clip, seconds }) {
    addNote({ to: q.from, text, clip, seconds, room: 'archive', private: true, about: m.id });
    setOpen(null);
    setNote(`${nameOf(q.from)} will hear your answer on this photo.`);
  }

  return (
    <article className="album">
      <Turn app={app} card={card} all={all} m={m} />
      <LookingToo viewer={state.viewer} app={app} />
      {today?.memory.id === m.id && (
        <p className="on-this-day"><b>On this day</b>, {today.ago.toLowerCase()}.{today.call && <button type="button" className="btn small" onClick={() => app.open('person', { person: today.call })}><Icon name="phone" size={20} />Call {nameOf(today.call)} about it</button>}</p>
      )}
      <figure className="print" onPointerDown={e => { start.current = { x: e.clientX, y: e.clientY }; }} onPointerUp={swipe} onPointerCancel={() => { start.current = null; }}>
        {m.photo ? <img src={photoSrc(m.photo)} alt={m.title} draggable="false" /> : <div className="no-photo"><span>No photo of this day yet</span></div>}
        <figcaption><span className="big-year">{m.year}</span><span className="title">{m.title}</span></figcaption>
      </figure>
      {m.people?.length > 0 && (
        <ul className="were-there" aria-label="Who was there">
          {m.people.map(id => <li key={id}><Face id={id} size={56} /><span>{nameOf(id)}</span></li>)}
        </ul>
      )}
      {told && <div className="telling">{m.tell.map(line => <p key={line}>{line}</p>)}</div>}
      {m.letter?.text && (
        <section className="letter">
          <h3>What the page says</h3>
          <p className="letter-words" lang={m.letter.tongue}>{m.letter.text}</p>
          <button type="button" className="btn" onClick={() => read(opening(m.letter.text), m.letter.tongue)}><Icon name="soundOn" size={24} />Hear it as it was written</button>
        </section>
      )}
      {m.door && <p className="by">{m.from === state.viewer ? 'You hung this one.' : `${nameOf(m.from)} hung this one.`}</p>}
      <div className="choices">
        {told && <button type="button" className="btn primary" onClick={() => read(`${m.year}. ${told}`)}>Read it to me</button>}
        <button type="button" className="btn" onClick={() => app.open('slideshow', { id: m.id })}><Icon name="play" size={24} />Sit with the album</button>
        {m.find && <button type="button" className="btn" onClick={() => { setFound(true); voice.cue('ping'); }}>{m.find.replace(/^Tap/, 'Look at')}</button>}
        {m.photo && <button type="button" className="btn" onClick={sendOn}><Icon name="send" size={24} />Send it on</button>}
      </div>
      {found && <p className="slip found" role="status">{m.found}</p>}

      <section className="remembered">
        {added.length > 0 && <h3>The family remembers</h3>}
        {added.map(x => (
          <div key={x.id} className="slip">
            <Face id={x.from} size={40} />
            <div><p><b>{nameOf(x.from)}</b></p>{x.words && <p>{x.words}</p>}{x.clip && <audio controls src={x.clip} aria-label={`${nameOf(x.from)}’s voice`} />}</div>
          </div>
        ))}
        {open === 'add'
          ? <Leave label="What do you remember?" button="Put it under the photo" onLeave={add} />
          : <button type="button" className="btn" onClick={() => setOpen('add')}><Icon name="mic" size={24} />Add what you remember</button>}
      </section>

      {talk.length > 0 && (
        <section className="photo-talk" aria-label="Talk on this photo">
          <h3>Talk on this photo</h3>
          {talk.map(n => (
            <div key={n.id} className={`photo-line${n.from === state.viewer ? ' mine' : ''}`}>
              <Face id={n.from} size={36} />
              <div><p><b>{n.from === state.viewer ? 'You' : nameOf(n.from)}</b>{n.ask ? ' asked' : ''}</p>{n.text && <p>{n.text}</p>}{n.clip && <audio controls src={n.clip} aria-label={`${nameOf(n.from)}’s voice`} />}</div>
            </div>
          ))}
          {asked.map(q => (open === `answer-${q.id}`
            ? <Leave key={q.id} label={`Your answer for ${nameOf(q.from)}`} button={`Answer ${nameOf(q.from)}`} onLeave={said => answerThem(q, said)} />
            : <button type="button" key={q.id} className="btn primary" onClick={() => setOpen(`answer-${q.id}`)}><Icon name="mic" size={24} />Answer {nameOf(q.from)} by voice</button>))}
          {talk.some(n => n.from !== state.viewer) && <button type="button" className="btn small" onClick={() => app.open('person', { person: talk.findLast(n => n.from !== state.viewer).from })}><Icon name="phone" size={20} />Call {nameOf(talk.findLast(n => n.from !== state.viewer).from)}</button>}
        </section>
      )}
      {elder && (
        <section className="ask-slip">
          <p>{m.ask ?? `Ask ${elder.name} about this photo.`}</p>
          {open === 'ask'
            ? <Leave label={`Your question for ${elder.name}`} button={`Ask ${elder.name}`} onLeave={askThem} />
            : <button type="button" className="btn" onClick={() => setOpen('ask')}><Face id={elder.id} size={32} />Ask {elder.name}</button>}
        </section>
      )}
      {note && <p className="slip found" role="status">{note}</p>}
      <button type="button" className="btn" onClick={() => app.open('memory', { id: 'm-new-0' })}><Icon name="photo" size={24} />Hang a new memory</button>
      {m.door && m.from === state.viewer && <button type="button" className="quiet-link" onClick={() => (sure ? takeDown() : setSure(true))}>{sure ? 'Yes, take it down' : 'Take it down'}</button>}
    </article>
  );
}

// An empty door: one photo or a few words, the year, and who was there.
function Hang({ state, app, trunk }) {
  const now = new Date().getFullYear();
  const family = familyNow(state), keeper = keeperOf(family.people), gap = !trunk && missingYear(allMemories(family, state.memories), now);
  const [photo, setPhoto] = useState(null);
  const [year, setYear] = useState(String(now));
  const [words, setWords] = useState('');
  const [people, setPeople] = useState([]);
  const [note, setNote] = useState('');
  // A photo of a letter or a recipe can be read: its words, and what they mean.
  const page = useRef(null);
  const [letter, setLetter] = useState(null), [reading, setReading] = useState(false);
  async function readIt(tongue) {
    setReading(true); setNote('');
    const f = page.current, out = await readPage(f, tongue);
    if (page.current !== f) return;
    setReading(false);
    if (!out) return setNote('I couldn’t read it just now. Please try once more, or write a line yourself.');
    if (!out.text) return setNote('I couldn’t find any writing on it. A closer, brighter photo may help.');
    setLetter(out);
    if (out.english && out.english !== out.text) setWords(old => old.trim() || out.english.slice(0, 1500));
    voice.cue('ping');
  }
  async function choose(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    setNote(''); setLetter(null); setReading(false);
    page.current = f;
    try { setPhoto(await shrink(f)); } catch { setNote('That photo didn’t open. Try another one.'); return; }
    if (trunk) readIt();
  }
  // The elder tells the missing year in her own voice. The voice is kept on the new page, as it was said.
  const [telling, setTelling] = useState(false);
  async function tellYear({ clip, seconds }) {
    setTelling(true); setNote('');
    const { words: said } = await hearClip(clip);
    const out = addDoor({ year: gap, words: said || `What ${nameOf(keeper)} remembers of ${gap}.`, people: [keeper] });
    setTelling(false);
    if (!out.ok) return setNote(out.why === 'needs-yes' ? 'That is somebody else’s news to tell. Try another memory.' : out.why);
    set(s => ({ memories: [...s.memories, { id: `v${Date.now().toString(36)}`, itemId: out.id, from: s.viewer, words: said, clip, seconds }] }));
    voice.cue('ping');
    app.open('memory', { id: out.id });
  }
  function askYear() {
    addNote({ to: keeper, text: `What happened in ${gap}? Open an empty door in the memories room and tell it in your own voice.`, room: 'archive', private: true, ask: true });
    setNote(`${nameOf(keeper)} will find your question. Only ${nameOf(keeper)} can see it.`);
  }
  const step = by => setYear(y => String(Math.min(now, Math.max(FIRST_YEAR, (Number(goodYear(y)) || now) + by))));
  function hang() {
    const out = addDoor({ year, words, photo, people, letter: letter && { text: letter.text, tongue: letter.tongue } });
    if (!out.ok) return setNote(out.why === 'needs-yes' ? `That’s big news about ${out.about.map(nameOf).join(' and ')}. They should be the one to tell it.` : out.why);
    voice.cue('ping');
    app.open('memory', { id: out.id });
  }
  const decades = [1960, 1970, 1980, 1990, 2000, 2010, 2020];
  return (
    <article className="album hang">
      {trunk && <section className="trunk-intro"><h3 className="hang-title">{family.key === 'raichand' ? 'Dadi’s trunk' : 'The old trunk'}</h3><p>Photograph an old letter or a handwritten recipe. Sarvam reads the handwriting, tells you what it says, and reads it out in the language it was written in. Then it is kept here for everyone.</p></section>}
      {gap && keeper && (
        <section className="missing-year">
          <Face id={keeper} size={56} />
          <div>
            <h3>What happened in {gap}?</h3>
            <p>The album has nothing from the {gap.slice(0, 3)}0s. {keeper === state.viewer ? 'Tell it in your own voice, and it becomes a new door.' : `${nameOf(keeper)} was there.`}</p>
            {keeper === state.viewer
              ? (telling ? <p role="status">Keeping it safe…</p> : <Recorder main label={`Tell ${gap} in your voice`} onDone={tellYear} />)
              : <button type="button" className="btn" onClick={askYear}><Face id={keeper} size={28} />Ask {nameOf(keeper)} about {gap}</button>}
          </div>
        </section>
      )}
      {!trunk && <h3 className="hang-title">{gap ? 'Or hang any memory here' : 'Hang a memory here'}</h3>}
      <div className="print">
        {photo ? <img src={photo} alt="The photo you chose" /> : <div className="no-photo"><Icon name="photo" size={48} /><span>Your photo goes here</span></div>}
        <div className="choices">
          <label className={`btn file${photo ? '' : ' primary'}`}>{photo ? 'Another photo' : 'Choose a photo'}<input type="file" accept="image/*" onChange={choose} /></label>
          {!photo && <label className="btn file">Take one now<input type="file" accept="image/*" capture="environment" onChange={choose} /></label>}
        </div>
      </div>
      {photo && !letter && (
        <section className="letter ask">
          <h3>Is it a letter or a recipe?</h3>
          <p>This app can read old handwriting, and tell you what it says. The photo is sent to Sarvam, an Indian AI service, for that.</p>
          {reading ? <p className="slip" role="status">Reading the page. This takes a few seconds.</p> : (
            <div className="choices">
              <button type="button" className="btn primary" onClick={() => readIt()}>Yes, read it</button>
              <button type="button" className="btn" onClick={() => readIt('en')}>It’s in English</button>
            </div>
          )}
        </section>
      )}
      {letter && (
        <section className="letter">
          <h3>What the page says</h3>
          <p className="letter-words" lang={letter.tongue}>{letter.text}</p>
          <button type="button" className="btn" onClick={() => read(opening(letter.text), letter.tongue)}><Icon name="soundOn" size={24} />Read it to me</button>
        </section>
      )}

      <section>
        <h3>Which year was it?</h3>
        <div className="year-pick">
          <button type="button" className="btn" aria-label="One year earlier" onClick={() => step(-1)}>‹</button>
          <input aria-label="Year" inputMode="numeric" maxLength={4} value={year} onChange={e => setYear(e.target.value.replace(/\D/g, ''))} />
          <button type="button" className="btn" aria-label="One year later" onClick={() => step(1)}>›</button>
        </div>
        <div className="with-row" role="group" aria-label="Jump to a time">
          {decades.map(d => <button type="button" key={d} className="face-chip" aria-pressed={year.slice(0, 3) === String(d).slice(0, 3)} onClick={() => setYear(String(d))}>{d}s</button>)}
        </div>
      </section>

      <section>
        <h3>{letter && letter.tongue !== 'en' ? 'What it says in English' : 'What happened?'}</h3>
        <textarea className="lined" aria-label="What happened" placeholder="A line or two is plenty." rows={letter ? 7 : 3} maxLength={1500} value={words} onChange={e => setWords(e.target.value)} />
        <TalkRow speakOnly label="Say what happened" onWords={w => setWords(old => (old.trim() ? `${old.trim()} ${w}` : w))} />
      </section>

      <section>
        <h3>Who was there?</h3>
        <div className="faces" role="group" aria-label="Who was there">
          {membersOf(state).map(p => <button type="button" key={p.id} className="face-tile" aria-pressed={people.includes(p.id)} onClick={() => setPeople(x => (x.includes(p.id) ? x.filter(id => id !== p.id) : [...x, p.id]))}><Face id={p.id} size={56} /><span>{p.name}</span></button>)}
        </div>
      </section>

      {note && <p className="slip found" role="alert">{note}</p>}
      <button type="button" className="btn primary big" onClick={hang}>Hang it up</button>
      <p className="by">It stays on this device for now.</p>
    </article>
  );
}
