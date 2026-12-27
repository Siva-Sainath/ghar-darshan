// Where we are in the big show: a dot for each part you may see and one for goodnight. Tap a dot to go there.
import { director } from '../state/store.js';

export default function Dots({ show }) {
  const parts = show.outline;
  if (!parts || parts.length < 2) return null;
  const all = [...parts, { id: 'end', title: 'Goodnight' }];
  const on = show.at === 'signoff' ? 'end' : show.part?.id ?? show.story?.id;
  return (
    <nav className="dots" aria-label="Parts of the show">
      {all.map((p, i) => <button type="button" key={p.id} aria-current={p.id === on ? 'step' : undefined} aria-label={`Part ${i + 1} of ${all.length}: ${p.title}`} title={p.title} onClick={() => director.jump(p.id)} />)}
    </nav>
  );
}
