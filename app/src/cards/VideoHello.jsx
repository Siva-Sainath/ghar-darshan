import { useEffect, useRef, useState } from 'react';
import { membersOf, nameOf, addNote, voice } from '../state/store.js';
import { isShared, sendFilm } from '../state/sync.js';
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
      rec = new MediaRecorder(s, { ...(mimeType && { mimeType }), videoBitsPerSecond: 850_000, audioBitsPerSecond: 64_000 });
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

// You say it to the camera, and they see it just as you said it. Only when they don't know the language does Sarvam put
// it in theirs, still in your voice.
export default function VideoHello({ state, card }) {
  const people = membersOf(state).filter(p => p.id !== state.viewer);
  const close = membersOf(state).find(p => p.id === state.viewer)?.prefs.close ?? [];
  const [to, setTo] = useState([card?.to, ...close, people[0]?.id].find(id => people.some(p => p.id === id)));
  const theirs = people.find(p => p.id === to)?.prefs.tongue ?? 'hi';
  const [picked, setPicked] = useState(null), tongue = picked ?? theirs;
  const [film, setFilm] = useState(false), [take, setTake] = useState(null), [agreed, setAgreed] = useState(false), [note, setNote] = useState(''), [going, setGoing] = useState(false);
  const made = useVideoHello();
  useEffect(() => resumeHello(state.viewer), []);
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);
  const mine = made?.from === state.viewer ? made : null;

  function have(blob) {
    setFilm(false);
    if (blob.size > BIGGEST) return setNote(WHY.big);
    setNote(''); setTake({ id: `f${crypto.randomUUID()}`, blob, url: URL.createObjectURL(blob) });
  }
  function choose(e) { const f = e.target.files[0]; e.target.value = ''; if (f) have(f); }
  function left(id) {
    setNote(`${nameOf(id)} will find it under “Left for you”${isShared() ? '' : ', on this device'}.`);
    voice.cue('ping'); setTake(null);
  }
  function leave(video, words, who, id) { addNote({ ...(id && { id }), to: who, text: words, video, room: 'chai', private: true }); left(who); }
  async function sendMine() {
    const { id } = take;
    setNote(''); setGoing(true);
    const went = await sendFilm(id, to, take.blob);
    setGoing(false);
    if (went) leave(`own:${id}`, `A video hello from ${nameOf(state.viewer)}.`, to, id);
    else setNote('It didn’t go through. Your video is still here, so try again.');
  }
  const file = take && new File([take.blob], `hello.${take.blob.type.includes('webm') ? 'webm' : 'mp4'}`, { type: take.blob.type.split(';')[0] });
  async function share(what) {
    try { await navigator.share(what); } catch { /* closed again */ }
  }

  if (mine?.step === 'working') return <div className="hello"><p className="huge-text" role="status">{mine.line}</p><progress aria-label="Making your video" /><p>It takes a minute or two. You can close this, and it will carry on.</p></div>;
  if (mine?.step === 'ready') return (
    <div className="hello">
      <p className="huge-text">Watch it first. This is you, in {TONGUES[mine.tongue].name}.</p>
      <video src={mine.url} controls playsInline aria-label={`Your video, in ${TONGUES[mine.tongue].name}`} />
      <p className="note">Sarvam Content Studio made this voice from yours.{typeof navigator.share === 'function' && ' A link you send lasts about 6 hours.'}</p>
      <button type="button" className="btn primary big" onClick={() => { leave(mine.id, `A video hello from ${nameOf(state.viewer)}, in ${TONGUES[mine.tongue].name}.`, mine.to); dropHello(); }}>Send to {nameOf(mine.to)}</button>
      <div className="choices">
        {typeof navigator.share === 'function' && <button type="button" className="btn" onClick={() => share({ title: `For ${nameOf(mine.to)}`, url: mine.url })}>Send it on WhatsApp or anywhere</button>}
        <button type="button" className="btn quiet" onClick={() => { dropHello(); setTake(null); }}>Start again</button>
      </div>
    </div>
  );
  return (
    <div className="hello">
      {card?.missing && !take && <p className="note">There’s no {card.missing} in this home yet, so check who it’s for.</p>}
      <p className={film || take ? undefined : 'huge-text'}>{take ? `This is what ${nameOf(to)} will see.` : `Say it to the camera. ${nameOf(to)} sees it just as you said it.`}</p>
      {(note || mine?.why) && <p className="slip found" role="status">{note || mine.why}</p>}
      {!film && !take && <>
        <div className="choices" role="group" aria-label="Who is it for">
          {people.map(p => <button type="button" key={p.id} className="btn chip small" aria-pressed={p.id === to} onClick={() => { setTo(p.id); setPicked(null); }}><Face id={p.id} size={32} />{p.name}</button>)}
        </div>
      </>}
      {film ? <Camera onDone={have} onFail={() => { setFilm(false); setNote('I couldn’t open the camera. Allow it for this site, or choose a video.'); }} />
        : take ? (
          <>
            <video src={take.url} controls playsInline aria-label="What you recorded" />
            <button type="button" className="btn primary big" disabled={going} onClick={sendMine}>{going ? 'Sending' : `Send to ${nameOf(to)}`}</button>
            <div className="choices">
              {navigator.canShare?.({ files: [file] }) && <button type="button" className="btn" onClick={() => share({ files: [file] })}>Send it on WhatsApp or anywhere</button>}
              <button type="button" className="btn quiet" onClick={() => setTake(null)}>Record again</button>
            </div>
            <details>
              <summary>{nameOf(to)} doesn’t know this language?</summary>
              <div className="hello">
                <p>Sarvam can say it in theirs, still in your voice.</p>
                <label className="field"><span>They listen in</span><select value={tongue} onChange={e => setPicked(e.target.value)}>{Object.entries(TONGUES).map(([id, t]) => <option key={id} value={id}>{t.name}</option>)}</select></label>
                <label className="check"><input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} /><span>Yes, that’s me, and Sarvam may say this in my voice<small>For this video only.</small></span></label>
                <button type="button" className="btn" disabled={!agreed || going} onClick={() => { setNote(''); startHello({ blob: take.blob, to, tongue, from: state.viewer }); }}>Put it in {TONGUES[tongue].name}</button>
              </div>
            </details>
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
