// The big show's language, on the show's own screen: the one being heard, and a short list of the ready ones.
import { useEffect, useRef, useState } from 'react';
import { askedTongue, chooseTongue } from '../state/store.js';
import { htmlLang, readyTongues, showTongue } from '../core/showtongues.js';
import { TONGUES } from '../core/tongues.js';

export default function Tongues({ state }) {
  const ready = Object.keys(TONGUES).filter(t => readyTongues().includes(t)), now = showTongue(askedTongue(state));
  const [open, setOpen] = useState(false);
  const box = useRef(null), button = useRef(null);
  const close = () => { setOpen(false); button.current?.focus(); };
  useEffect(() => {
    if (!open) return;
    box.current.querySelector('[aria-current]')?.focus();
    // A tap anywhere else puts the list away, and Escape does too before it can close the whole set.
    const away = e => { if (!box.current.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', escape, true);
    return () => { window.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', escape, true); };
  }, [open]);
  // With nothing to change to, there is nothing to offer.
  if (ready.length < 2) return null;
  return (
    <div className="tongue-pick" ref={box}>
      <button type="button" className="btn" ref={button} aria-expanded={open} aria-label={`${TONGUES[now].own}, language of the show`} onClick={() => setOpen(!open)}><span lang={htmlLang(now)}>{TONGUES[now].own}</span><span aria-hidden="true">▾</span></button>
      {open && (
        <ul className="tongue-list" aria-label="Language of the show">
          {ready.map(t => <li key={t}><button type="button" className="btn" aria-current={t === now ? 'true' : undefined} aria-label={t === 'en' ? 'English' : `${TONGUES[t].own}, ${TONGUES[t].name}`}
            onClick={() => { chooseTongue(t); close(); }}><span lang={htmlLang(t)}>{TONGUES[t].own}</span></button></li>)}
        </ul>
      )}
    </div>
  );
}
