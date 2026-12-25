import { useState } from 'react';
import { sharePicture, nameOf } from '../state/store.js';
import Recorder from '../ui/Recorder.jsx';

// Your own voice, to everyone. Sarvam writes down the words too, for anyone who can't listen just now.
export default function Say({ state }) {
  const [step, setStep] = useState('ready');
  const [out, setOut] = useState(null);
  async function heard({ clip, seconds }) {
    setStep('writing');
    let words = '';
    try {
      const said = await (await fetch(clip)).blob(), res = await fetch('/api/hear', { method: 'POST', headers: { 'content-type': said.type }, body: said, signal: AbortSignal.timeout(14_000) });
      if (res.ok) words = (await res.json()).text?.trim() ?? '';
    } catch { /* the voice goes without its words */ }
    const sent = sharePicture({ words, clip, seconds });
    setOut(sent.ok ? { words } : { why: sent.about ? `That’s big news about ${sent.about.map(nameOf).join(' and ')}. They should be the one to tell it.` : sent.why });
    setStep('done');
  }
  if (step === 'writing') return <p className="huge-text" role="status">One moment. I’m writing it down.</p>;
  if (step === 'done') return (
    <>
      <p className="announce huge-text" role="status">{out.why ?? 'Everyone will hear you.'}</p>
      {out.words && <p>“{out.words}”</p>}
      {!out.why && <p>I’ll show you who listened, in Family pictures.</p>}
      <button type="button" className="btn" onClick={() => setStep('ready')}>{out.why ? 'Say something else' : 'Say one more thing'}</button>
    </>
  );
  return (
    <>
      <p className="huge-text">Anything at all. What you ate, what you remembered, what you think of the news.</p>
      <Recorder label="Start talking" onDone={heard} />
      <p className="note">Up to 30 seconds. Sarvam turns it into words as well. Your voice is kept on this device.</p>
    </>
  );
}
