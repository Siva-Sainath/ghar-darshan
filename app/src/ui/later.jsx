// A screen that is fetched only when it is opened. If it can't be fetched (the network dropped, or a newer version
// went up while this one was open), say so in its place: the house stays standing.
import { lazy } from 'react';

function Missing({ onClose }) {
  return (
    <div role="alert" className={onClose ? 'later-missing over' : 'later-missing'}>
      <p>This page didn’t load. Check the connection and try again.</p>
      <button type="button" className="btn primary" onClick={() => location.replace(location.pathname)}>Open the house again</button>
      {onClose && <button type="button" className="btn" onClick={onClose}>Back to the house</button>}
    </div>
  );
}

export default load => lazy(() => load().catch(() => ({ default: Missing })));
