import { useEffect, useRef, useState } from 'react';
import { membersOf, nameOf, addNote, voice } from '../state/store.js';
import { isShared } from '../state/sync.js';
import { useVideoHello, startHello, dropHello, resumeHello, WHY } from '../state/videohello.js';
import { LONGEST, BIGGEST } from '../core/videohello.js';
import { TONGUES } from '../core/tongues.js';
import { canRecord } from '../voice/listen.js';
import { audioSession } from '../voice/session.js';
import { floor } from '../voice/floor.js';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import './cards.css';

const KINDS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'];

// The camera, for twenty seconds at most, and small enough to travel.
function Camera({ onDone, onFail }) {
  const [secs, setSecs] = useState(null), look = useRef(null), stop = useRef(() => {});
  useEffect(() => {
    let gone = false, stream, rec, timer;
    const free = floor.take(), parts = [];
    audioSession('play-and-record');
    navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } } }).then(s => {
      stream = s;
      if (gone) return s.getTracks().forEach(t => t.stop());
      if (look.current) look.current.srcObject = s;
      const mimeType = KINDS.find(k => MediaRecorder.isTypeSupported?.(k));
      rec = new MediaRecorder(s, { ...(mimeType && { mimeType }), videoBitsPerSecond: 1_100_000, audioBitsPerSecond: 64_000 });
      rec.ondataavailable = e => e.data?.size && parts.push(e.data);
      rec.onstop = () => { if (!gone) onDone(new Blob(parts, { type: (rec.mimeType || mimeType || 'video/mp4').split(';')[0] })); };
      rec.start(500);
      let n = 0;
      setSecs(0);
      timer = setInterval(() => { n += 1; setSecs(n); if (n >= LONGEST) stop.current(); }, 1000);
      stop.current = () => { clearInterval(timer); if (rec.state === 'recording') rec.stop(); };
    }).catch(() => { if (!gone) onFail(); });
    return () => { gone = true; clearInterval(timer); if (rec?.state === 'recording') rec.stop(); stream?.getTracks().forEach(t => t.stop()); audioSession('playback'); free?.(); };
  }, []);
  return (
    <div className="hello-camera">
      <video ref={look} autoPlay muted playsInline aria-label="You, on camera" />
      <button type="button" className="btn primary recording" disabled={secs === null} onClick={() => stop.current()}>{secs === null ? 'Opening the camera' : `Stop (${LONGEST - secs} s left)`}</button>
    </div>
  );
}

// You say it once, in your own language, to the camera. They watch it in theirs, still in your voice.
export default function VideoHello({ state, card }) {
  const people = membersOf(state).filter(p => p.id !== state.viewer);
  const close = membersOf(state).find(p => p.id === state.viewer)?.prefs.close ?? [];
  const [to, setTo] = useState([card?.to, ...close, people[0]?.id].find(id => people.some(p => p.id === id)));
  const theirs = people.find(p => p.id === to)?.prefs.tongue ?? 'hi';
  const [picked, setPicked] = useState(null), tongue = picked ?? theirs;
  const [film, setFilm] = useState(false), [take, setTake] = useState(null), [agreed, setAgreed] = useState(false), [note, setNote] = useState('');
  const made = useVideoHello();
  useEffect(() => resumeHello(state.viewer), []);
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);
  const mine = made?.from === state.viewer ? made : null;

  function have(blob) {
    setFilm(false);
    if (blob.size > BIGGEST) return setNote(WHY.big);
    setNote(''); setTake({ blob, url: URL.createObjectURL(blob) });
  }
  function choose(e) { const f = e.target.files[0]; e.target.value = ''; if (f) have(f); }
  function sendOn() {
    addNote({ to: mine.to, text: `A video hello from ${nameOf(state.viewer)}, in ${TONGUES[mine.tongue].name}.`, video: mine.id, room: 'chai', private: true });
    setNote(`${nameOf(mine.to)} will find it under “Left for you”${isShared() ? '' : ', on this device'}.`);
    voice.cue('ping'); dropHello(); setTake(null);
  }
  async function share() {
    try { await navigator.share({ title: `For ${nameOf(mine.to)}`, url: mine.url }); } catch { /* closed again */ }
  }

  if (mine?.step === 'working') return <div className="hello"><p className="huge-text" role="status">{mine.line}</p><progress aria-label="Making your video" /><p>It takes a minute or two. You can close this, and it will carry on.</p></div>;
  if (mine?.step === 'ready') return (
    <div className="hello">
      <p className="huge-text">Watch it first. This is you, in {TONGUES[mine.tongue].name}.</p>
      <video src={mine.url} controls playsInline aria-label={`Your video, in ${TONGUES[mine.tongue].name}`} />
      <p className="note">Sarvam Content Studio made this voice from yours.{typeof navigator.share === 'function' && ' A link you send lasts about 6 hours.'}</p>
      <button type="button" className="btn primary big" onClick={sendOn}>Send to {nameOf(mine.to)}</button>
      <div className="choices">
        {typeof navigator.share === 'function' && <button type="button" className="btn" onClick={share}>Send it on WhatsApp or anywhere</button>}
        <button type="button" className="btn quiet" onClick={() => { dropHello(); setTake(null); }}>Start again</button>
      </div>
    </div>
  );
  return (
    <div className="hello">
      <p className={film || take ? undefined : 'huge-text'}>Say it in your own language. {nameOf(to)} watches it in {TONGUES[tongue].name}, in your voice.</p>
      {(note || mine?.why) && <p className="slip found" role="status">{note || mine.why}</p>}
      {!film && !take && <>
        <div className="choices" role="group" aria-label="Who is it for">
          {people.map(p => <button type="button" key={p.id} className="btn chip small" aria-pressed={p.id === to} onClick={() => { setTo(p.id); setPicked(null); }}><Face id={p.id} size={32} />{p.name}</button>)}
        </div>
        <label className="field"><span>They listen in</span><select value={tongue} onChange={e => setPicked(e.target.value)}>{Object.entries(TONGUES).map(([id, t]) => <option key={id} value={id}>{t.name}</option>)}</select></label>
      </>}
      {film ? <Camera onDone={have} onFail={() => { setFilm(false); setNote('I couldn’t open the camera. Allow it for this site, or choose a video.'); }} />
        : take ? (
          <>
            <video src={take.url} controls playsInline aria-label="What you recorded" />
            <label className="check"><input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} /><span>Yes, that’s me, and Sarvam may say this in my voice<small>For this video only.</small></span></label>
            <button type="button" className="btn primary big" disabled={!agreed} onClick={() => { setNote(''); startHello({ blob: take.blob, to, tongue, from: state.viewer }); }}>Put it in {TONGUES[tongue].name}</button>
            <button type="button" className="btn quiet" onClick={() => setTake(null)}>Record again</button>
          </>
        ) : (
          <div className="choices">
            {canRecord() && <button type="button" className="btn primary big" onClick={() => { voice.unlock(); setNote(''); setFilm(true); }}>Record a video</button>}
            <label className="btn file"><Icon name="photo" size={24} />Choose a video<input type="file" accept="video/*" onChange={choose} /></label>
          </div>
        )}
      <p className="by">Up to {LONGEST} seconds.</p>
    </div>
  );
}
