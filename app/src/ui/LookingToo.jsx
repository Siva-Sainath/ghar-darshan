// "Looking together": whoever else is in the memories room right now, with a wave and a call, so an old photo is
// something to share and not a museum. Only people really here are shown; nobody is told where anyone was before.
import { useState } from 'react';
import { nameOf } from '../state/store.js';
import { useHome, wave } from '../state/sync.js';
import Face from './Face.jsx';
import Icon from './Icon.jsx';
import { lookingToo } from '../core/looking.js';


export default function LookingToo({ viewer, app }) {
  const { around } = useHome(), ids = lookingToo(around, viewer), [waved, setWaved] = useState({});
  if (!ids.length) return null;
  const names = ids.map(nameOf), who = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)} are` : `${names[0]} is`;
  return (
    <div className="looking-too" role="status">
      <span className="looking-faces">{ids.map(id => <Face key={id} id={id} size={36} />)}</span>
      <p>{who} in the memories room too.</p>
      {ids.slice(0, 2).map(id => (
        <span key={id} className="choices">
          <button type="button" className="btn small" disabled={waved[id]} onClick={async () => { const out = await wave(id); setWaved(w => ({ ...w, [id]: out.ok })); }}>{waved[id] ? `Waved at ${nameOf(id)}` : `Wave at ${nameOf(id)}`}</button>
          <button type="button" className="btn small" onClick={() => app.open('person', { person: id })}><Icon name="phone" size={20} />Call</button>
        </span>
      ))}
    </div>
  );
}
