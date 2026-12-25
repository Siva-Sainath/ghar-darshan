import Icon from './Icon.jsx';
import { WAYS } from './ways.js';

// The first screen: a name board. The way you like your news already has an answer, so one tap goes in.
export default function Arrival({ name, way, onWay, onEnter, boardRef }) {
  return (
    <section className="arrival" aria-labelledby="arrival-title">
      <div className="board" ref={boardRef}>
        <h1 id="arrival-title">Ghar Darshan</h1>
        <p className="lead">Everyone is home.</p>
        <fieldset>
          <legend>How do you like your news?</legend>
          {Object.entries(WAYS).map(([id, w]) => (
            <button type="button" key={id} className="btn way" aria-pressed={way === id} onClick={() => onWay(id)}><Icon name={w.icon} />{w.label}<small>{w.hint}</small></button>
          ))}
        </fieldset>
        <button type="button" className="btn primary big" onClick={onEnter}>Come in as {name}</button>
        <p className="note">A demo family with sample stories. Saved only on this device.</p>
      </div>
    </section>
  );
}
