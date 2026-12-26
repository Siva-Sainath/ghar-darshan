// The first screen: a name board and one way in. With an invitation, it says who it is from.
export default function Arrival({ name, onEnter, onNews, onTalk, boardRef, invite, onJoin, onStay }) {
  const own = invite?.own, me = own?.people.find(p => p.id === invite.as);
  return (
    <section className="arrival" aria-labelledby="arrival-title">
      <div className="board" ref={boardRef}>
        <h1 id="arrival-title">Ghar Darshan</h1>
        {invite ? (
          <>
            <p className="lead">{own ? `${me?.name ?? 'You'}, your family is here. ${own.name}.` : 'Your family has called you home.'}</p>
            <button type="button" className="btn primary big" onClick={onJoin}>Come in</button>
            <button type="button" className="btn fine" onClick={onStay}>Not now</button>
          </>
        ) : (
          <>
            <p className="lead">Your family’s day, told as the evening news. Then you call them.</p>
            {name ? <button type="button" className="btn primary big" onClick={onEnter}>Come in as {name}</button> : (
              <>
                <button type="button" className="btn primary big" onClick={onNews}>Watch tonight’s news</button>
                <button type="button" className="btn" onClick={onEnter}>Choose a family</button>
                <button type="button" className="btn" onClick={onTalk}>Just talk to me</button>
              </>
            )}
          </>
        )}
        <p className="note">{own ? 'What you choose is kept on this device.' : 'Meet the Raichands, a pretend family with sample stories. Their house is full of secrets. What you choose is kept on this device.'}</p>
        {!own && <p className="fineprint">The Raichand names are a fan tribute to Kabhi Khushi Kabhie Gham. Not connected with the film or its makers.</p>}
      </div>
    </section>
  );
}
