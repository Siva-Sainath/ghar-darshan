import { useEffect, useRef, useState } from 'react';
import { familyNow } from '../state/store.js';
import { askReady, useHome, openHome, linkFor, familyLink, keepAsking } from '../state/sync.js';
import { inviteLink } from '../core/invite.js';
import Face from '../ui/Face.jsx';
import './home.css';

export const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
// What opening a home means, said before anyone does.
export const SHARING = 'After that, what you say, show and send here travels to the others, and is kept on our server for 14 days. Nobody gets news about themselves, and what is for one person goes only to them. While the home is open, the others see which room you are in; Settings can turn that off.';

// The link as a square to point another phone's camera at. Drawn here: the link never leaves the page.
// `stay` leaves the page where it is, when there are buttons above to be seen first.
export function Code({ link, label, stay }) {
  const [shape, setShape] = useState(null);
  const box = useRef(null);
  useEffect(() => {
    let live = true;
    import('qrcode-generator').then(({ default: qrcode }) => {
      const make = level => { const q = qrcode(0, level); q.addData(link); q.make(); return q; };
      let q;
      try { q = make('M'); } catch { q = make('L'); }
      const n = q.getModuleCount();
      let d = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
      if (live) setShape({ d, side: n + 8 });
    }).catch(() => { if (live) setShape({ failed: true }); });
    return () => { live = false; };
  }, [link]);
  useEffect(() => { if (shape && !stay) box.current?.scrollIntoView({ block: 'nearest' }); }, [shape?.d]);
  if (shape?.failed) return <p className="note">The square didn’t draw. Send the link instead.</p>;
  if (!shape) return <p className="note">One moment.</p>;
  return (
    <svg ref={box} className="qr" viewBox={`0 0 ${shape.side} ${shape.side}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={shape.side} height={shape.side} fill="#fff" /><path d={shape.d} fill="#000" />
    </svg>
  );
}

// The link is handed to the share sheet or copied, never put in a web address.
async function copyLink(words, link, done, setNote) {
  try { await navigator.clipboard.writeText(`${words}\n${link}`); setNote(done); }
  catch { setNote(link); }
}
async function shareLink(words, link, sent, copied, setNote) {
  if (navigator.share) {
    try { await navigator.share({ text: words, url: link }); return setNote(sent); } catch (e) { if (e.name === 'AbortError') return; }
  }
  window.open('https://wa.me/', '_blank', 'noopener');
  copyLink(words, link, copied, setNote);
}

// One link for the family group, and who has come in by it or by their own.
function FamilyDoor({ state, home, mayAdd, busy, onOpen }) {
  const family = familyNow(state), me = home?.as ?? state.viewer;
  const [note, setNote] = useState('');
  const link = mayAdd && home ? familyLink() : null;
  const words = `Our family’s home is on Ghar Darshan. Open this and tap your name. ${family.people.find(p => p.id === me)?.name}`;
  useEffect(() => {
    if (!home) return;
    keepAsking();
    const t = setInterval(keepAsking, 60_000);
    return () => clearInterval(t);
  }, [Boolean(home)]);
  const roster = home && (
    <ul className="roster" aria-label="Who is in" aria-live="polite">
      {family.people.filter(p => p.id !== me).map(p => {
        const here = home.in?.includes(p.id);
        return <li key={p.id} className={here ? 'in' : undefined}><Face id={p.id} size={36} /><span>{here ? <><b>{p.name}</b> is in</> : <><b>{p.name}</b>, not yet</>}</span></li>;
      })}
    </ul>
  );
  return (
    <>
      {mayAdd && (
        <section className="door family-door" aria-labelledby="family-door-title">
          <h3 id="family-door-title">One link for the family group</h3>
          {!home && (
            <>
              <p>Send it to your family’s group. Each person opens it and taps their name.</p>
              <button type="button" className="btn primary big" disabled={busy} onClick={onOpen}>{busy ? 'One moment' : 'Get the family link'}</button>
              <p className="note">Nothing leaves this phone before you do. {SHARING}</p>
            </>
          )}
          {link && (
            <>
              <div className="choices">
                <button type="button" className="btn primary" onClick={() => shareLink(words, link, 'Sent to your family.', 'Copied. Paste it in your family group.', setNote)}>Send on WhatsApp</button>
                <button type="button" className="btn" onClick={() => copyLink(words, link, 'Copied. Paste it in your family group.', setNote)}>Copy the family link</button>
              </div>
              {note && <p className="announce wrap" role="status">{note}</p>}
              <p>Anyone with the family link can come in as somebody who is not in yet.</p>
              <Code link={link} label="A code the whole family can join with" stay />
              {roster}
            </>
          )}
        </section>
      )}
      {!link && roster}
    </>
  );
}

// The shared home: open it, then give each person their own door. `group` leads with the one link for everybody.
export function HomeShare({ state, group }) {
  const { home } = useHome();
  const family = familyNow(state);
  const open = home && !home.gone ? home : null;
  const me = open?.as ?? state.viewer;
  // Only the phone that started the home holds everyone's key.
  const mayAdd = !open || Boolean(open.keys);
  const others = family.people.filter(p => p.id !== me);
  const elder = id => family.elders.includes(id);
  const [who, setWho] = useState(null);
  const [talk, setTalk] = useState({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const shown = open && family.people.find(p => p.id === who);
  const talks = shown && shown.id !== me && (talk[shown.id] ?? elder(shown.id));
  const link = shown && linkFor(shown.id, talks);
  const my = family.people.find(p => p.id === me);

  async function start() {
    setNote('');
    if (open) return true;
    setBusy(true);
    const out = await openHome();
    setBusy(false);
    if (!out.ok) setNote(out.why);
    return out.ok;
  }
  async function show(id) { if (await start()) setWho(id); }
  // The quick way in is for trying it: that phone goes straight into the home. "Add Dadi" still has Tara talk her in.
  function another() {
    const id = mayAdd ? (others.find(p => elder(p.id)) ?? others[0])?.id ?? me : me;
    setTalk(t => ({ ...t, [id]: false }));
    return show(id);
  }
  const words = () => (shown.id === me ? `${my.name}’s own door.` : talks ? `${shown.name}, open this and just talk. Tara will help you. ${my.name}` : `${shown.name}, come home. Everyone’s here. ${my.name}`);
  const copy = () => copyLink(words(), link, `Copied. Paste it to ${shown.name}.`, setNote);
  const whatsapp = () => shareLink(words(), link, `Sent to ${shown.name}.`, `Copied. Paste it to ${shown.name}.`, setNote);

  return (
    <div className="home-share">
      {home?.gone && <p className="announce" role="status">The last shared home has ended. It lasts 14 days. Start a new one below.</p>}
      {group && <FamilyDoor state={state} home={open} mayAdd={mayAdd} busy={busy} onOpen={start} />}
      {group && mayAdd && <><h3>One person at a time</h3><p>Their own link opens straight in as them. Good for elders.</p></>}
      <button type="button" className={group ? 'btn' : 'btn primary big'} disabled={busy} onClick={another}>{busy && !group ? 'One moment' : 'Open this on another phone'}</button>
      {link && (
        <div className="door">
          <p><b>{shown.id === me ? 'Your own phone: point its camera here.' : `${shown.name}’s phone: point its camera here.`}</b></p>
          <Code link={link} label={`A code that opens the home as ${shown.name}`} />
          <p>Anyone with {shown.name}’s link can open the home as {shown.name}.</p>
          <div className="choices">
            <button type="button" className="btn" onClick={whatsapp}>Send on WhatsApp</button>
            <button type="button" className="btn" onClick={copy}>Copy the link</button>
          </div>
          {shown.id !== me && <label className="check"><input type="checkbox" checked={Boolean(talks)} onChange={e => setTalk({ ...talk, [shown.id]: e.target.checked })} /><span>Tara talks them in</span></label>}
        </div>
      )}
      {note && <p className="announce wrap" role="status">{note}</p>}
      {mayAdd ? others.map(p => (
        <div key={p.id} className="invitee">
          <Face id={p.id} size={48} /><p><b>{p.name}</b><br /><small>{family.relation(me, p.id)?.detail ?? 'like family'}</small></p>
          <button type="button" className="btn small" aria-pressed={who === p.id && Boolean(open)} disabled={busy} onClick={() => { setTalk(t => ({ ...t, [p.id]: undefined })); show(p.id); }}>Add {p.name}</button>
        </div>
      )) : <p>You’re in this shared home as {my.name}. To bring someone else in, ask whoever started it.</p>}
      <p className="note">
        {open ? 'This home is shared. ' : 'Nothing leaves this phone until you open the home. '}
        {SHARING}
        {mayAdd && ' Whoever opens the home holds everyone’s link, and a link can’t be cancelled before the home ends.'}
        {local ? ' For now it opens only on this computer, until the home goes online.' : ''}
      </p>
    </div>
  );
}

// Without a shared home on the server: a link that opens the same family, and nothing travels.
function Links({ state }) {
  const family = familyNow(state), others = family.people.filter(p => p.id !== state.viewer), me = family.people.find(p => p.id === state.viewer);
  const [elders, setElders] = useState(() => others.filter(p => family.elders.includes(p.id)).map(p => p.id));
  const [note, setNote] = useState('');
  async function invite(p) {
    const url = inviteLink(location.origin, { family: state.family, own: state.own, as: p.id, talk: elders.includes(p.id) });
    const text = elders.includes(p.id) ? `${p.name}, open this and just talk. Tara will help you. ${me.name}` : `${p.name}, come home. Everyone’s here. ${me.name}`;
    try { if (navigator.share) { await navigator.share({ text, url }); return setNote(`Sent to ${p.name}.`); } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setNote(`Copied. Paste it to ${p.name} on WhatsApp.`); } catch { setNote(url); }
  }
  return (
    <>
      <p>Each person gets their own link. It opens straight into this home, as them. There’s no form to fill.</p>
      {others.map(p => (
        <div key={p.id} className="invitee">
          <Face id={p.id} size={48} /><p><b>{p.name}</b><br /><small>{family.relation(state.viewer, p.id)?.detail ?? 'like family'}</small></p>
          <button type="button" className="btn primary small" onClick={() => invite(p)}>Invite</button>
          <label className="check"><input type="checkbox" checked={elders.includes(p.id)} onChange={e => setElders(e.target.checked ? [...elders, p.id] : elders.filter(x => x !== p.id))} /><span>Tara talks them in</span></label>
        </div>
      ))}
      {note && <p className="announce" role="status">{note}</p>}
      <p className="note">The link holds your family’s names and cities, so send it only to them. {local ? 'For now it opens only on this computer, until the home goes online.' : ''} Pictures and pranks don’t travel between phones yet.</p>
    </>
  );
}

export default function Invite({ state, app }) {
  const { ready } = useHome();
  useEffect(() => { askReady(); }, []);
  if (ready === null) return <p>One moment.</p>;
  return (
    <>
      {/* First, so news from an assistant is not buried under everybody's links. */}
      <button type="button" className="btn" onClick={() => app.open('anywhere')}>Let my AI assistant send news</button>
      {ready ? <HomeShare state={state} group /> : <Links state={state} />}
    </>
  );
}
