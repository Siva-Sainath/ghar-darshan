import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { voice, nameOf } from '../state/store.js';
import { telLink, whatsappLink } from '../core/dial.js';
import Face from './Face.jsx';
import Icon from './Icon.jsx';

// Ringing someone. A made-up family picks up with something they really said, and says that it is practice.
// Your own family rings for real, from the number you type, which stays on this phone.
export default function CallScreen({ family, member, onEnd }) {
  const key = `ghar-number-${family.id}-${member.id}`;
  const real = family.id === 'own';
  const [picked, setPicked] = useState(false);
  const [number, setNumber] = useState(() => { try { return localStorage.getItem(key) ?? ''; } catch { return ''; } });
  const line = family.reactions?.find(r => r.by === member.id) ?? { text: `Hello! It’s ${nameOf(member.id)}. I was just thinking of you.` };

  useEffect(() => {
    if (real) return;
    voice.unlock();
    const stop = new AbortController();
    const ring = setInterval(() => voice.cue('ping'), 900);
    const up = setTimeout(() => { clearInterval(ring); setPicked(true); voice.say({ text: line.text, role: member.id, audio: line.audio }, stop.signal); }, 2600);
    return () => { clearInterval(ring); clearTimeout(up); stop.abort(); };
  }, [member.id]);

  function keep(value) {
    setNumber(value);
    try { localStorage.setItem(key, value); } catch { /* private mode */ }
  }

  return (
    <Dialog.Root open onOpenChange={open => !open && onEnd()}>
      <Dialog.Portal>
        <Dialog.Overlay className="call-shade" />
        <Dialog.Content className="call">
          <Face id={member.id} size={160} />
          <Dialog.Title>{member.name}</Dialog.Title>
          <Dialog.Description role="status">{real ? 'Type their number once. It stays on this phone.' : picked ? `“${line.text}”` : 'Ringing…'}</Dialog.Description>
          {real ? (
            <>
              <input type="tel" inputMode="tel" aria-label={`${member.name}’s number with country code`} placeholder="+91 98765 43210" value={number} onChange={e => keep(e.target.value)} />
              {telLink(number) && <a className="btn primary big" href={telLink(number)}><Icon name="phone" />Ring</a>}
              {whatsappLink(number) && <a className="btn" href={whatsappLink(number)} target="_blank" rel="noreferrer">Open WhatsApp</a>}
            </>
          ) : <p className="note">A practice call with a made-up family. With your own family this rings them.</p>}
          <Dialog.Close className="btn hangup">{real ? 'Close' : 'Hang up'}</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
