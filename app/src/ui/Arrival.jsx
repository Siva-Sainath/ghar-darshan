// The first screen: a name board and one way in. With an invitation, it says who it is from.
import { useEffect, useState } from 'react';
import { useStore } from '../state/store.js';
import { askReady, useHome, pendingKey, pendingDoor, forgetKey, joinHome } from '../state/sync.js';
import WhoAreYou from './WhoAreYou.jsx';
import { familyOf } from '../core/families.js';
import { HomeShare } from '../cards/Invite.jsx';

export default function Arrival({ name, onEnter, onNews, onTalk, boardRef, invite, onJoin, onStay, onFound, onRadio }) {
  const state = useStore();
  const { ready } = useHome();
  const [share, setShare] = useState(false);
  useEffect(() => { askReady(); }, []);
  const own = invite?.own, me = own?.people.find(p => p.id === invite.as);
  // A link with a door key: this phone is that person, with no questions about who they are.
  const key = invite && pendingKey(), family = key && familyOf(invite.family, invite.own);
  const keyed = family?.people.find(p => p.id === key.split('.')[1]);
  // The family's one link: this phone says which person it is.
  const [door, setDoor] = useState(pendingDoor);
  const leave = () => { forgetKey(); setDoor(null); onFound(null); onStay(); };
  function comeHome() {
    joinHome(invite, key);
    onStay();
    (invite.talk ? onTalk : onEnter)();
  }
  return (
    <section className="arrival" aria-labelledby="arrival-title">
      <div className="board" ref={boardRef}>
        <h1 id="arrival-title">Ghar Darshan</h1>
        {door ? (
          <WhoAreYou door={door} onFound={onFound} onIn={() => { setDoor(null); onStay(); onEnter(); }} onLeave={leave} />
        ) : invite ? (
          <>
            <p className="lead">{keyed ? `${keyed.name}, your family is waiting. ${family.name}.` : own ? `${me?.name ?? 'You'}, your family is here. ${own.name}.` : 'Your family has called you home.'}</p>
            <button type="button" className="btn primary big" onClick={keyed ? comeHome : onJoin}>{keyed ? `Come in as ${keyed.name}` : 'Come in'}</button>
            <button type="button" className="btn fine" onClick={leave}>Not now</button>
          </>
        ) : share ? (
          <>
            <HomeShare state={state} />
            <button type="button" className="btn fine" onClick={() => setShare(false)}>Back</button>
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
            <button type="button" className="btn" onClick={onRadio}>Simple radio, big buttons</button>
            {/* For trying it as two people. Only where the server can share a home. */}
            {ready && state.family === 'raichand' && <button type="button" className="btn" onClick={() => setShare(true)}>Open this on another phone</button>}
          </>
        )}
        {!share && !door && <p className="note">{keyed ? 'What you share with everyone travels to the others. Nobody sees news about themselves.' : own ? 'What you choose is kept on this device.' : 'Meet the Raichands, a pretend family with sample stories. Their house is full of secrets. What you choose is kept on this device.'}</p>}
        {!own && !share && !door && <p className="fineprint">The Raichand names are a fan tribute to Kabhi Khushi Kabhie Gham. Not connected with the film or its makers.</p>}
      </div>
    </section>
  );
}
