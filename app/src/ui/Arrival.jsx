// The first screen: a name board and one way in.
export default function Arrival({ name, onEnter, boardRef }) {
  return (
    <section className="arrival" aria-labelledby="arrival-title">
      <div className="board" ref={boardRef}>
        <h1 id="arrival-title">Ghar Darshan</h1>
        <p className="lead">Everyone’s home.</p>
        <button type="button" className="btn primary big" onClick={onEnter}>Come in as {name}</button>
        <p className="note">A pretend family with sample stories. Everything stays on this device.</p>
      </div>
    </section>
  );
}
