import { useEffect, useMemo, useState } from 'react';
import { calendarFile } from '../core/reminder.js';
import { sundayShow, SUNDAY } from '../core/sunday.js';
import Icon from '../ui/Icon.jsx';
import './cards.css';

// The family show's one fixed time a week. Nobody is counted and nothing is lost by missing it: it is only a time
// the whole family knows, so that people sit down together. The calendar can ring for it; this app sends nothing.
export default function Sunday({ app }) {
  const show = sundayShow(), [done, setDone] = useState(false), title = 'Ghar Darshan family show';
  const url = useMemo(() => URL.createObjectURL(new Blob([calendarFile({ title: `${title}, every Sunday`, at: show.at, weekly: true })], { type: 'text/calendar' })), [+show.at]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return (
    <>
      <h3>{show.live ? 'It is on now.' : `Next: ${show.words}.`}</h3>
      <p>The family show plays {SUNDAY.spoken}, India time. It is longer than a weekday show: the whole week at home, every shout-out, and the picture round.</p>
      {show.live ? <button type="button" className="btn primary big" onClick={() => app.open('tv')}><Icon name="tv" size={24} />Watch it now</button>
        : <button type="button" className="btn big" onClick={() => app.open('tv')}><Icon name="tv" size={24} />Watch tonight’s news</button>}
      <a className="btn" href={url} download="family-show.ics" onClick={() => setDone(true)}>Add it to my calendar</a>
      {done && <p className="note" role="status">A calendar file is saved. Open it to add the show to your calendar every Sunday.</p>}
      <p className="note">Miss one and nothing is lost. The news waits for you.</p>
    </>
  );
}
