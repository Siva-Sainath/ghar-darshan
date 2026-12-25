import { useState } from 'react';
import { familyNow, nameOf, forMoti } from '../state/store.js';

const DID = { fed: 'fed Moti', ball: 'threw the ball', treat: 'left a treat' };
const at = when => new Date(when).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

// A photo from this phone, made small enough to keep.
async function shrink(file) {
  const image = await createImageBitmap(file), k = Math.min(1, 480 / Math.max(image.width, image.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * k), height: Math.round(image.height * k) });
  c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8);
}

// The house dog: feed him, throw the ball, leave a treat, and keep his photos.
export default function Moti({ state }) {
  const [said, setSaid] = useState('');
  const [bad, setBad] = useState(false);
  const did = state.moti.filter(x => x.what !== 'photo').slice(-3).reverse();
  const photo = state.moti.filter(x => x.what === 'photo').at(-1);
  const walker = familyNow(state).id === 'raichand' ? ' with Krish' : '';
  const act = (what, words) => { forMoti({ what }); setSaid(words); };
  return (
    <>
      <div className="choices">
        <button type="button" className="btn primary" onClick={() => act('fed', 'Moti ate it all and looked for more.')}>Feed him</button>
        <button type="button" className="btn primary" onClick={() => act('ball', 'He ran, he fetched, he did not give it back.')}>Throw the ball</button>
        <button type="button" className="btn" onClick={() => act('treat', 'A treat is waiting for him. The next person here will see it.')}>Leave a treat</button>
      </div>
      {said && <p className="announce" role="status">{said}</p>}
      {did.map(x => <p key={x.id}>{x.from === state.viewer ? 'You' : nameOf(x.from)} {DID[x.what]} at {at(x.at)}.</p>)}
      <p>Last walk: this morning, 25 minutes{walker}. <span className="note">Sample, not from a tracker.</span></p>
      {photo && <img className="pet-photo" src={photo.photo} alt={`Photo of the dog, added by ${nameOf(photo.from)}`} />}
      <label className="btn">{photo ? 'Change his photo' : 'Add his photo'}
        <input type="file" accept="image/*" className="sr-only" onChange={async e => { const f = e.target.files[0]; if (!f) return; setBad(false); try { forMoti({ what: 'photo', photo: await shrink(f) }); } catch { setBad(true); } }} />
      </label>
      {bad && <p className="note" role="status">That photo didn’t open. Try another one.</p>}
    </>
  );
}
