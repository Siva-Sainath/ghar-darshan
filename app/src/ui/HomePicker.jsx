import { HOMES } from '../iso/homes.js';
import { roomSrc } from '../core/stage.js';

// Every kind of home, each shown as a picture of its own living room.
export default function HomePicker({ value, onPick }) {
  return (
    <div className="homes">{Object.entries(HOMES).map(([id, h]) => <button type="button" key={id} className="btn home" aria-pressed={value === id} onClick={() => onPick(id)}><img src={roomSrc(`${id}-living`)} alt="" loading="lazy" width="680" height="530" /><span>{h.label}</span></button>)}</div>
  );
}
