import { useState } from 'react';
import { CITIES, ROLES, customFamily } from '../core/families.js';
import { HOMES } from '../iso/homes.js';

const Pick = ({ label, value, onChange, options }) => (
  <label className="field"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
);
const cities = Object.keys(CITIES).map(c => [c, c]);

// Your own family: its name, its home, and who is in it.
export default function OwnFamily({ onDone, onBack }) {
  const [name, setName] = useState('');
  const [home, setHome] = useState('modern');
  const [city, setCity] = useState('Delhi');
  const [people, setPeople] = useState([{ name: '', role: 'daughter', city: 'Bengaluru' }, { name: '', role: 'mother', city: 'Delhi' }]);
  const [you, setYou] = useState(0);
  const [note, setNote] = useState('');
  const change = (i, patch) => setPeople(people.map((p, n) => (n === i ? { ...p, ...patch } : p)));

  function submit(e) {
    e.preventDefault();
    if (!people[you]?.name.trim()) return setNote('Write your own name first.');
    if (people.filter(p => p.name.trim()).length < 2) return setNote('Add at least one more person.');
    onDone(customFamily({ name, home, city, people, you: people.slice(0, you).filter(p => p.name.trim()).length }));
  }
  return (
    <form className="own" onSubmit={submit}>
      <label className="field"><span>Family name</span><input value={name} onChange={e => setName(e.target.value)} placeholder="The Sharmas" /></label>
      <Pick label="Home looks like" value={home} onChange={setHome} options={Object.entries(HOMES).map(([id, h]) => [id, h.label])} />
      <Pick label="Home city" value={city} onChange={setCity} options={cities} />
      {people.map((p, i) => (
        <fieldset key={i}>
          <legend>Person {i + 1}</legend>
          <label className="field"><span>Name</span><input value={p.name} onChange={e => change(i, { name: e.target.value })} /></label>
          <Pick label="Is the" value={p.role} onChange={role => change(i, { role })} options={ROLES.map(r => [r, r])} />
          <Pick label="Lives in" value={p.city} onChange={c => change(i, { city: c })} options={cities} />
          <label className="check"><input type="radio" name="you" checked={you === i} onChange={() => setYou(i)} /><span>This is me</span></label>
        </fieldset>
      ))}
      {people.length < 8 && <button type="button" className="btn" onClick={() => setPeople([...people, { name: '', role: 'son', city }])}>Add a person</button>}
      {note && <p className="announce" role="alert">{note}</p>}
      <div className="choices"><button type="submit" className="btn primary">That’s us</button><button type="button" className="btn" onClick={onBack}>Back</button></div>
    </form>
  );
}
