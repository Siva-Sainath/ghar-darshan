import { useState } from 'react';
import { familyNow } from '../state/store.js';
import { inviteLink } from '../core/invite.js';
import Face from '../ui/Face.jsx';

const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
export default function Invite({ state }) {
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
