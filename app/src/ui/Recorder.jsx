import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { HEARING, whyNot, recorderFor, canRecord } from '../voice/listen.js';
import { audioSession } from '../voice/session.js';
import { floor } from '../voice/floor.js';

// A voice note of up to 30 seconds, or less if `most` says so, kept on this device.
export default function Recorder({ onDone, onFail, label = 'Voice note', main, auto, most = 30 }) {
  const [secs, setSecs] = useState(null);
  const [failed, setFailed] = useState('');
  const rec = useRef(null), timer = useRef(0), given = useRef(null);
  const over = () => { given.current?.(); given.current = null; };
  // The microphone can be slow to answer, and by then this may be gone or asked twice.
  const gone = useRef(false), asking = useRef(false);
  const stop = () => { clearInterval(timer.current); if (rec.current?.state === 'recording') rec.current.stop(); };
  useEffect(() => {
    gone.current = false;
    if (auto) start();
    return () => { gone.current = true; if (rec.current) rec.current.onstop = null; stop(); rec.current?.stream.getTracks().forEach(t => t.stop()); over(); };
  }, []);

  async function start() {
    if (asking.current) return;
    asking.current = true;
    setFailed('');
    if (!canRecord()) { asking.current = false; setFailed('unsupported'); onFail?.(); return; }
    given.current ??= floor.take();
    audioSession('play-and-record');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (gone.current) { over(); return stream.getTracks().forEach(t => t.stop()); }
      // Small enough that half a minute can also travel to another phone.
      const r = recorderFor(stream, { audioBitsPerSecond: 32_000 }), parts = [];
      let n = 0;
      r.ondataavailable = e => e.data?.size && parts.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        audioSession('playback');
        setSecs(null);
        const said = new Blob(parts, { type: r.mimeType || parts[0]?.type || 'audio/webm' });
        // Nothing came out of the mic: say so, and hand nothing on.
        if (!said.size) { over(); if (!gone.current) { setFailed('mic'); onFail?.(); } return; }
        const reader = new FileReader();
        reader.onload = () => { if (!gone.current) onDone({ clip: reader.result, seconds: Math.max(1, n) }); over(); };
        reader.readAsDataURL(said);
      };
      rec.current = r;
      // In small pieces, so a phone that drops the last one still leaves the rest.
      r.start(250);
      setSecs(0);
      // Sarvam takes 30 seconds at most, and a clip runs a little over its count.
      timer.current = setInterval(() => { n += 1; setSecs(n); if (n >= Math.min(29, most)) stop(); }, 1000);
    } catch (error) { over(); audioSession('playback'); if (!gone.current) { setFailed(whyNot(error)); onFail?.(); } }
    finally { asking.current = false; }
  }

  return (
    <>
      <button type="button" className={`btn${main ? ' primary' : ''}${secs === null ? '' : ' recording'}`} onClick={secs === null ? start : stop}>
        <Icon name="mic" size={24} />{secs === null ? label : `Stop (${secs} s)`}
      </button>
      {failed && <p className="note">{HEARING[failed]}</p>}
    </>
  );
}
