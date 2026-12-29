import { useEffect, useRef, useState } from 'react';
import { send, post, updatesOf, storyFor, membersOf, sayYes, keepOff, whoIs, borrowSeat, director, nameOf, familyNow, audienceOf } from '../state/store.js';
import { canAnswer, isShared } from '../state/sync.js';
import { concerned, blocked, mayAir } from '../core/bulletin.js';
import { consentOf } from '../state/store.js';
import { parseExport, memberFor } from '../core/whatsapp.js';
import { isNews } from '../core/feed.js';
import { touches } from '../core/audience.js';
import Recorder from '../ui/Recorder.jsx';
import Waiting from '../ui/Waiting.jsx';
import { viaWords, capital } from '../core/message.js';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import personas from '../data/personas.json';
import { CAST } from '../core/cast.js';

// A photo, made small enough to keep on this device.
const shrink = file => new Promise((done, fail) => {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const k = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    done(c.toDataURL('image/jpeg', .78));
  };
  img.onerror = fail;
  img.src = url;
});
const short = file => new Promise(done => {
  const v = document.createElement('video');
  v.preload = 'metadata';
  v.onloadedmetadata = () => done(v.duration <= 31);
  v.onerror = () => done(false);
  v.src = URL.createObjectURL(file);
});
const src = photo => (photo.startsWith('data:') || photo.startsWith('blob:') ? photo : `/photos/${photo}`);

export default function Chat({ state, app }) {
  const messages = updatesOf(state);
  const members = membersOf(state);
  const [text, setText] = useState('');
  const [files, setFiles] = useState({ photos: [], video: null });
  const [why, setWhy] = useState(null);
  const [note, setNote] = useState('');
  const [imported, setImported] = useState(null);
  const end = useRef(null), list = useRef(null);
  // Tap a face to read only theirs, and to be reminded who they are.
  const [only, setOnly] = useState(null);
  const from = [...new Set(messages.map(m => m.by))];
  const persona = only && personas[only];
  const about = useRef(null);
  useEffect(() => { about.current?.scrollIntoView({ block: 'start' }); }, [only]);
  const seen = useRef(null);
  const onTv = m => { const story = storyFor(state, m); return story && !blocked(story, members, consentOf(state)) ? story : null; };
  const news = messages.filter(onTv).map(m => m.id);

  // A line that becomes news lifts out of the chat and flies into the TV.
  useEffect(() => {
    if (seen.current) for (const id of news) if (!seen.current.has(id)) {
      const el = list.current.querySelector(`[data-id="${id}"] .bubble`);
      if (el) setTimeout(() => app.fly(el), 500);
    }
    seen.current = new Set([...(seen.current ?? []), ...news]);
  }, [news.join()]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length]);
  useEffect(() => { app.chatOpened(); }, []);

  async function attach(e) {
    const chosen = [...e.target.files];
    e.target.value = '';
    setNote('');
    const video = chosen.find(f => f.type.startsWith('video/'));
    if (video && !(await short(video))) return setNote('That video is longer than 30 seconds.');
    const photos = await Promise.all(chosen.filter(f => f.type.startsWith('image/')).slice(0, 4).map(shrink)).catch(() => []);
    setFiles({ photos, video: video ? URL.createObjectURL(video) : null });
  }
  async function submit(e) {
    e.preventDefault();
    const words = text.trim();
    if (!words && !files.photos.length && !files.video) return;
    const sample = familyNow(state).suggestions[state.viewer]?.find(x => x.text === words);
    const many = files.photos.length > 1 || Boolean(files.video);
    // Who hears it is asked first. Only the sample line, which says it goes to everyone, is sent from here.
    if (!many && (!sample || files.photos.length)) return app.open('say', { words, how: 'Typed', photo: files.photos[0] });
    // Several pictures can't go through that question, so words that may be private don't go with them.
    if (many && touches(words)) return setNote('These words may be private. Send them with one picture or none, so you can choose who hears them.');
    setText(''); setFiles({ photos: [], video: null });
    const out = await send(words, { story: sample?.story, photos: files.photos.length ? files.photos : undefined, video: files.video ?? undefined });
    setNote(out.result.kind === 'refused' ? out.result.why : out.result.kind === 'chat' ? 'Added to updates. It is ordinary talk, so it stays here.' : '');
  }
  async function readExport(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const lines = parseExport(await file.text());
    const found = lines.map(l => ({ ...l, by: memberFor(l.sender, members) })).filter(l => l.by && isNews(l.text)).slice(-20);
    setImported({ total: lines.length, found, chosen: new Set() });
  }
  async function bringIn() {
    for (const [i, l] of imported.found.entries()) if (imported.chosen.has(i)) await post({ by: l.by, at: l.at, text: l.text, source: 'whatsapp' });
    setImported(null);
  }

  const mine = [...messages].reverse().find(m => m.by === state.viewer && state.results[m.id]);
  const mineResult = mine && state.results[mine.id];
  const mineStory = mine && storyFor(state, mine);
  // Someone who would actually see it: not you, and not anyone it is about.
  const other = mineStory && members.find(m => m.id !== state.viewer && mayAir(mineStory, [m.id], members, consentOf(state)))?.id;
  const suggestion = familyNow(state).suggestions[state.viewer]?.find(x => !messages.some(m => m.by === state.viewer && m.text === x.text));

  function seeAs() {
    const story = mineStory;
    borrowSeat(other);
    app.open('tv');
    director.play(story, { justIn: true });
    app.say(`You are now ${nameOf(other)}.`);
  }
  const reasons = m => (state.results[m.id] ?? state.read[m.id])?.trace?.map(t => t.result)
    ?? ['It looked like news.', `It is about ${storyFor(state, m).people.map(nameOf).join(' and ')}. They will not see it.`, 'Sample line with a script that was checked beforehand.'];

  return (
    <>
      <div className="cast" role="group" aria-label="Whose updates">
        <button type="button" className="who-tab" aria-pressed={!only} onClick={() => setOnly(null)}><span className="all"><Icon name="people" size={28} /></span>All</button>
        {from.map(id => <button type="button" key={id} className="who-tab" style={{ '--who': CAST[id]?.colour }} aria-pressed={only === id} onClick={() => setOnly(only === id ? null : id)}><Face id={id} size={52} />{id === state.viewer ? 'You' : nameOf(id)}</button>)}
      </div>
      <Waiting state={state} app={app} />
      {persona && (
        <div className="persona" ref={about} style={{ '--who': CAST[only]?.colour }}>
          <h3>{nameOf(only)}{CAST[only] && <small>{CAST[only].title}</small>}</h3>
          <p>{persona.is}</p>
          <p className="says">&ldquo;{persona.hello}&rdquo;</p>
          {only !== state.viewer && <button type="button" className="btn small" onClick={() => app.open('person', { person: only })}><Icon name="phone" size={24} />Call {nameOf(only)}</button>}
        </div>
      )}
      <ol className="chat updates" ref={list}>
        {messages.filter(m => !only || m.by === only).map(m => {
          const story = onTv(m);
          return (
            <li key={m.id} data-id={m.id} className={m.by === state.viewer ? 'mine' : ''} style={{ '--who': CAST[m.by]?.colour }}>
              <Face id={m.by} size={44} />
              <div className="bubble">
                <p className="meta"><b>{m.by === state.viewer ? 'You' : nameOf(m.by)}</b>{CAST[m.by] && <i>{CAST[m.by].title}</i>}<time>{m.at}</time></p>
                {m.via && <p className="via">{capital(viaWords(m, nameOf(m.by)))}</p>}
                {m.art && <p>Good morning picture</p>}
                {(m.photos ?? (m.photo ? [m.photo] : [])).map((p, i) => <img key={i} src={src(p)} alt="Photo from the sender" />)}
                {m.video && <video src={m.video} controls playsInline />}
                {m.voice && <p className="voice-note"><Icon name="voice" size={24} />Voice note, {m.voice} seconds</p>}
                {m.clip && <audio controls src={m.clip} />}
                {m.text && <p>{m.text}</p>}
                {story && <button type="button" className="tv-tag" aria-expanded={why === m.id} onClick={() => setWhy(why === m.id ? null : m.id)}><Icon name="tv" size={24} />On the family TV</button>}
                {canAnswer(state, story) && m.by === story.by && <button type="button" className="btn small" onClick={() => app.open('answer', { story: story.id, to: m.by })}>Answer them</button>}
                {why === m.id && <ul className="why">{reasons(m).map((r, i) => <li key={i}>{r}</li>)}</ul>}
              </div>
            </li>
          );
        })}
      </ol>
      <div ref={end} />

      {mineResult?.kind === 'story' && mineStory && (
        <div className="announce" role="status">
          <p>This will play on your family&rsquo;s TV. You will not see news about yourself.</p>
          {other && <button type="button" className="btn primary" onClick={seeAs}>See it as {nameOf(other)}</button>}
        </div>
      )}
      {mineResult?.kind === 'waiting' && mineStory && (
        <div className="announce">
          <p>Big news. It waits for a yes from {concerned(mineStory).map(nameOf).join(' and ')}. Silence means no.</p>
          {concerned(mineStory).includes(state.viewer) && !state.off.includes(mineStory.id) && (
            <div className="choices">
              <button type="button" className="btn primary" onClick={() => sayYes(mineStory.id, state.viewer)}>Yes, tell them</button>
              <button type="button" className="btn" onClick={() => keepOff(mineStory.id)}>Keep it off the TV</button>
            </div>
          )}
        </div>
      )}
      {mineResult?.kind === 'unsure' && (
        <div className="announce">
          <p>Who do you mean by {mineResult.story.unsure.join(' and ')}?</p>
          <div className="choices">{members.filter(p => p.id !== state.viewer).map(p => <button type="button" key={p.id} className="btn small" onClick={() => whoIs(mine.id, p.id)}>{p.name}</button>)}
            <button type="button" className="btn small" onClick={() => whoIs(mine.id, null)}>Nobody here</button></div>
        </div>
      )}
      {note && <p className="announce" role="status">{note}</p>}

      {suggestion && <button type="button" className="btn suggestion" onClick={() => setText(suggestion.text)}>Use this line, for everyone: {suggestion.text}</button>}
      <form className="compose" onSubmit={submit}>
        <label className="sr-only" htmlFor="line">Add your update</label>
        <textarea id="line" rows="2" value={text} onChange={e => setText(e.target.value)} placeholder="Add your update" />
        <button type="submit" className="btn primary"><Icon name="send" size={24} />Send</button>
      </form>
      {familyNow(state).suggestions[state.viewer]?.some(x => x.text === text.trim()) && !files.photos.length && !files.video && <p className="note">This sample line goes to everyone when you press Send.</p>}
      <div className="choices">
        <label className="btn file"><Icon name="photo" size={24} />Photos or video<input type="file" accept="image/*,video/*" multiple onChange={attach} /></label>
        <Recorder onDone={({ clip, seconds }) => app.open('say', { how: 'Heard', clip, seconds })} />
      </div>
      {(files.photos.length > 0 || files.video) && <p className="note">{files.video ? 'Video added. ' : ''}{files.photos.length ? `${files.photos.length} photo${files.photos.length > 1 ? 's' : ''} added. ` : ''}Press Send.{files.video || files.photos.length > 1 ? ' These go to everyone.' : ''}</p>}
      <p className="note">{isShared() ? 'This home is shared. News you add here reaches the other phones.' : 'This is a demo. Messages stay on this device.'}</p>

      <label className="btn file small">Bring in a WhatsApp chat<input type="file" accept=".txt,text/plain" onChange={readExport} /></label>
      <p className="note">Choose an exported .txt file. It is read on this device and nothing is uploaded. It is a one-time copy, not a live link.</p>
      {imported && (
        <div className="announce">
          <p>{imported.total} lines read, {imported.found.length} could be news. Choose which to add.</p>
          {imported.found.map((l, i) => (
            <label key={i} className="check"><input type="checkbox" checked={imported.chosen.has(i)} onChange={e => { const chosen = new Set(imported.chosen); if (e.target.checked) chosen.add(i); else chosen.delete(i); setImported({ ...imported, chosen }); }} /><span><b>{nameOf(l.by)}</b>: {l.text}</span></label>
          ))}
          <div className="choices">
            <button type="button" className="btn primary" disabled={!imported.chosen.size} onClick={bringIn}>Add these</button>
            <button type="button" className="btn" onClick={() => setImported(null)}>Cancel</button>
          </div>
        </div>
      )}
    </>
  );
}
