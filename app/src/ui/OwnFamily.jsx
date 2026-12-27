import { useEffect, useRef, useState } from 'react';
import { CITIES, MOST_PEOPLE, addTo, customFamily } from '../core/families.js';
import { RELATIONS, whose, treeFrom, relation } from '../core/kin.js';
import { HOMES } from '../iso/homes.js';

const Pick = ({ label, value, onChange, children }) => <label className="field"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value)}>{children}</select></label>;
const cities = Object.keys(CITIES).map(c => <option key={c}>{c}</option>);
const groups = Object.entries(RELATIONS).reduce((all, [id, r]) => { (all[r.group] ??= []).push([id, r.label]); return all; }, {});
// The next free id, so somebody added later never takes over another's.
const blank = (city, people = []) => ({ id: `p${1 + Math.max(0, ...people.map(p => Number(p.id.slice(1)) || 0))}`, name: '', is: '', of: '', call: '', city });

// Your own family, one person at a time: what they are to you, and everyone else's place follows from that.
// With `from`, a family made earlier, it is the same home with more people in it.
// With `onAdd`, the home is shared already: one person is added at a time, and it answers why not, if not.
export default function OwnFamily({ from, onDone, onBack, onAdd }) {
  const told = from?.told;
  const [me, setMe] = useState(told?.you ?? { name: '', sex: '', city: 'Bengaluru' });
  const [name, setName] = useState(told?.name ?? '');
  const [home, setHome] = useState(told?.home ?? 'modern');
  const [city, setCity] = useState(told?.city ?? 'Delhi');
  const [drafted, setPeople] = useState(told?.people ?? []);
  // A shared family may grow on another phone while this is open.
  const people = onAdd ? told.people : drafted;
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => blank(told?.city ?? 'Delhi', told?.people));
  const here = new Set(told?.people.map(p => p.id)), form = useRef(null);
  // Opened from low down in Settings, it starts at its top.
  useEffect(() => { if (from) form.current.scrollIntoView({ block: 'start' }); }, []);
  const [note, setNote] = useState('');
  const ready = me.name.trim() && me.sex, choices = whose(now.is, people);
  const taken = is => RELATIONS[is].one && people.some(p => p.is === is);
  const tree = me.sex ? treeFrom({ id: 'me', sex: me.sex }, people) : null;

  function add() {
    const { why } = addTo({ you: me, people, city }, now);
    if (why) return setNote(why), false;
    const list = [...people, { ...now, of: now.of || choices[0]?.id }];
    setPeople(list); setNow(blank(now.city, list)); setNote('');
    return list;
  }
  async function send() {
    const { why } = addTo(told, now);
    if (why) return setNote(why);
    setBusy(true);
    const out = await onAdd({ ...now, of: now.of || choices[0]?.id });
    if (out) { setBusy(false); setNote(out); }
  }
  function submit(e) {
    e.preventDefault();
    if (onAdd) return busy || send();
    if (!me.name.trim()) return setNote('Tell me your own name first.');
    if (!me.sex) return setNote('At home, are you a daughter or a son? Tap one.');
    const list = now.name.trim() ? add() : people;
    if (!list) return;
    if (!list.length) return setNote('Add at least one more person.');
    onDone(customFamily({ fid: from?.fid, name, home, city, you: me, people: list, base: told?.base }));
  }
  return (
    <form className="own" ref={form} onSubmit={submit}>
      {!from && <p className="note">You and one other person is enough to start. You can add the rest later in Settings, even after you share your home.</p>}
      {onAdd && <p className="note">They join the home on every phone, and hear what is sent from now on. Someone added can’t be taken out again.</p>}
      {!from && <fieldset>
        <legend>You</legend>
        <label className="field"><span>Your name</span><input value={me.name} maxLength={20} onChange={e => setMe({ ...me, name: e.target.value })} /></label>
        <Pick label="You live in" value={me.city} onChange={v => setMe({ ...me, city: v })}>{cities}</Pick>
        <div className="field"><span>At home you’re a</span><div className="choices">{[['f', 'Daughter'], ['m', 'Son']].map(([v, t]) => <button type="button" key={v} className="btn small" aria-pressed={me.sex === v} onClick={() => setMe({ ...me, sex: v })}>{t}</button>)}</div></div>
      </fieldset>}
      {people.length > 0 && <ul className="whoswho">{people.map(p => <li key={p.id}><b>{p.name}</b> {relation(tree, 'me', p.id)?.detail ?? 'like family'}{!here.has(p.id) && <button type="button" className="btn small" aria-label={`Take out ${p.name}`} onClick={() => setPeople(people.filter(q => q !== p))}>Remove</button>}</li>)}</ul>}
      {ready && people.length < MOST_PEOPLE - 1 && (
        <fieldset>
          <legend>{people.length ? 'Who else?' : 'Who’s at home?'}</legend>
          <label className="field"><span>Their name</span><input value={now.name} maxLength={20} onChange={e => setNow({ ...now, name: e.target.value })} /></label>
          <Pick label="They are your" value={now.is} onChange={is => setNow({ ...now, is, of: '' })}><option value="">Choose</option>{Object.entries(groups).map(([g, list]) => <optgroup key={g} label={g}>{list.filter(([id]) => !taken(id)).map(([id, t]) => <option key={id} value={id}>{t}</option>)}</optgroup>)}</Pick>
          {choices.length > 0 && <Pick label={RELATIONS[now.is].marries ? 'Married to' : 'Child of'} value={now.of || choices[0].id} onChange={of => setNow({ ...now, of })}>{choices.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</Pick>}
          {now.is === 'friend' && <Pick label="They are a" value={now.sex ?? 'm'} onChange={sex => setNow({ ...now, sex })}><option value="f">Woman or girl</option><option value="m">Man or boy</option></Pick>}
          <label className="field"><span>You call them</span><input value={now.call} maxLength={20} placeholder="Maa, Chachu, Bubu…" onChange={e => setNow({ ...now, call: e.target.value })} /></label>
          <Pick label="They live in" value={now.city} onChange={v => setNow({ ...now, city: v })}>{cities}</Pick>
          {onAdd
            ? <button type="submit" className="btn primary" disabled={busy}>{busy ? 'One moment' : 'Add them'}</button>
            : <button type="button" className="btn" onClick={add}>Add them</button>}
        </fieldset>
      )}
      {!onAdd && people.length > 0 && (
        <fieldset>
          <legend>Your home</legend>
          <label className="field"><span>Family name</span><input value={name} maxLength={40} onChange={e => setName(e.target.value)} placeholder="The Sharmas" /></label>
          <Pick label="Looks like" value={home} onChange={setHome}>{Object.entries(HOMES).map(([id, h]) => <option key={id} value={id}>{h.label}</option>)}</Pick>
          <Pick label="Is in" value={city} onChange={setCity}>{cities}</Pick>
        </fieldset>
      )}
      {note && <p className="announce" role="alert">{note}</p>}
      <div className="choices">{!onAdd && <button type="submit" className="btn primary">{from ? 'Save' : 'That’s us'}</button>}<button type="button" className="btn" onClick={onBack}>Back</button></div>
    </form>
  );
}
