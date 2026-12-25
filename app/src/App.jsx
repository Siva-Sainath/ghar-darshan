import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { House, Volume2, VolumeX, X } from 'lucide-react';
import Broadcast from './ui/Broadcast.jsx';
import data from './data/raichand.json';
import { useStore, set, director, voice, watchAs } from './state/store.js';

const nameOf = id => data.people.find(p => p.id === id).name;

function tuneIn() {
  voice.unlock();
  // iPhone Safari has no full screen for a page; there the layout just fills the window.
  document.documentElement.requestFullscreen?.().catch(() => {});
  set({ tuned: true });
  director.start();
}

function Welcome({ viewer }) {
  return (
    <main className="welcome">
      <div className="copy">
        <p className="mark"><i />घर दर्शन · Ghar Darshan</p>
        <h1>Tonight’s news is <em>your family</em>.</h1>
        <p>What the Raichands said in the family chat today, told to you like the evening bulletin.</p>
        <button className="tunein" onClick={tuneIn}>Tune in</button>
        <small>You are joining as {nameOf(viewer)}. Every person here is invented.</small>
      </div>
      <div className="cabinet" aria-hidden="true">
        <div className="screen"><b>घर दर्शन</b><span>Ghar Darshan</span></div>
        <div className="knobs"><i /><i /><s /></div>
      </div>
    </main>
  );
}

function CallSheet({ sheet }) {
  return (
    <Dialog.Root open={Boolean(sheet)} onOpenChange={open => !open && set({ sheet: null })}>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim" />
        <Dialog.Content className="sheet">
          <Dialog.Title asChild><h2>Call {sheet && nameOf(sheet.call)}</h2></Dialog.Title>
          <Dialog.Description>This is a demo family, so there is no number to dial. At home, this button rings them.</Dialog.Description>
          <Dialog.Close className="close" aria-label="Close"><X size={18} /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function App() {
  const s = useStore();
  const [muted, setMuted] = useState(s.muted);
  if (!s.tuned) return <Welcome viewer={s.viewer} />;
  const toggleMute = () => { set({ muted: !muted }); setMuted(!muted); };
  return (
    <div className="app">
      <header className="bar">
        <div className="bug"><House size={24} /><span>Ghar Darshan</span></div>
        <label className="watching"><span>Watching as</span>
          <select value={s.viewer} onChange={e => { director.stop(); watchAs(e.target.value); director.start(); }}>
            {data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <button aria-label={muted ? 'Turn sound on' : 'Turn sound off'} aria-pressed={muted} onClick={toggleMute}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
      </header>
      <main><Broadcast /></main>
      <CallSheet sheet={s.sheet} />
    </div>
  );
}
