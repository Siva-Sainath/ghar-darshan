import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

// A voice note of up to 30 seconds, kept on this device.
export default function Recorder({ onDone, label = 'Voice note', main }) {
  const [secs, setSecs] = useState(null);
  const [failed, setFailed] = useState(false);
  const rec = useRef(null), timer = useRef(0);
  const stop = () => { clearInterval(timer.current); if (rec.current?.state === 'recording') rec.current.stop(); };
  useEffect(() => () => { if (rec.current) rec.current.onstop = null; stop(); rec.current?.stream.getTracks().forEach(t => t.stop()); }, []);

  async function start() {
    setFailed(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Small enough that half a minute can also travel to another phone.
      const r = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 }), parts = [];
      let n = 0;
      r.ondataavailable = e => parts.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        setSecs(null);
        const reader = new FileReader();
        reader.onload = () => onDone({ clip: reader.result, seconds: Math.max(1, n) });
        reader.readAsDataURL(new Blob(parts, { type: r.mimeType }));
      };
      rec.current = r;
      r.start();
      setSecs(0);
      // Sarvam takes 30 seconds at most, and a clip runs a little over its count.
      timer.current = setInterval(() => { n += 1; setSecs(n); if (n >= 29) stop(); }, 1000);
    } catch { setFailed(true); }
  }

  return (
    <>
      <button type="button" className={`btn${main ? ' primary' : ''}${secs === null ? '' : ' recording'}`} onClick={secs === null ? start : stop}>
        <Icon name="mic" size={24} />{secs === null ? label : `Stop (${secs} s)`}
      </button>
      {failed && <p className="note">The microphone did not work here. You can type instead.</p>}
    </>
  );
}
