// The first screen: a name board and one way in. With an invitation, it says who it is from.
import { useEffect, useState } from 'react';
import { useStore, askedTongue, chooseDoorTongue, membersOf, familyNow } from '../state/store.js';
import { doorWords } from '../core/doorwords.js';
import { askReady, useHome, pendingKey, pendingDoor, forgetKey, joinHome } from '../state/sync.js';
import WhoAreYou from './WhoAreYou.jsx';
import { familyOf } from '../core/families.js';
import { radioOwner } from '../core/radiowords.js';
import { HomeShare } from '../cards/Invite.jsx';

export default function Arrival({ name, onEnter, onNews, onTalk, boardRef, invite, onJoin, onStay, onFound, onRadio }) {
  const state = useStore();
  const { ready } = useHome();
  const owner = radioOwner(membersOf(state), state.viewer, familyNow(state).custom);
  // Hindi only once it is chosen here: whoever set the show to Hindi inside keeps the door they know.
  const tongue = state.doorTongue === 'hi' && askedTongue(state) === 'hi' ? 'hi' : 'en', words = doorWords[tongue];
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
    <section className="arrival" aria-labelledby="arrival-title" lang={tongue}>
      <div className="board" ref={boardRef}>
        <h1 id="arrival-title">{words.title}</h1>
        <button type="button" className="btn fine door-tongue" lang={tongue === 'hi' ? 'en' : 'hi'} onClick={() => chooseDoorTongue(tongue === 'hi' ? 'en' : 'hi')}>{words.other}</button>
        {door ? (
          <WhoAreYou words={words} door={door} onFound={onFound} onIn={() => { setDoor(null); onStay(); onEnter(); }} onLeave={leave} />
        ) : invite ? (
          <>
            <p className="lead">{keyed ? words.waiting(keyed.name, family.name) : own ? words.here(me?.name, own.name) : words.called}</p>
            <button type="button" className="btn primary big" onClick={keyed ? comeHome : onJoin}>{keyed ? words.comeInAs(keyed.name) : words.comeIn}</button>
            <button type="button" className="btn fine" onClick={leave}>{words.notNow}</button>
          </>
        ) : share ? (
          <>
            <HomeShare state={state} />
            <button type="button" className="btn fine" onClick={() => setShare(false)}>{words.back}</button>
          </>
        ) : (
          <>
            <p className="lead">{words.lead}</p>
            {name ? <button type="button" className="btn primary big" onClick={onEnter}>{words.comeInAs(name)}</button> : (
              <>
                <button type="button" className="btn primary big" onClick={onNews}>{words.news}</button>
                <button type="button" className="btn" onClick={onEnter}>{words.choose}</button>
                <button type="button" className="btn" onClick={onTalk}>{words.talk}</button>
              </>
            )}
            {owner && <button type="button" className="btn" onClick={onRadio}>{words.radio(owner.name)}</button>}
            {/* For trying it as two people. Only where the server can share a home. */}
            {ready && state.family === 'raichand' && <button type="button" className="btn" onClick={() => setShare(true)}>{words.another}</button>}
          </>
        )}
        {!share && !door && <p className="note">{keyed ? words.travels : own ? words.kept : words.meet}</p>}
        {!own && !share && !door && <p className="fineprint">{words.tribute}</p>}
      </div>
    </section>
  );
}
