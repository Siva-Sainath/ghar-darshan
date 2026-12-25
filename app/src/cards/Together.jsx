// "Tell them something" and "What do you miss?": pick one, or say it.
import { TELL, MISS } from '../core/together.js';
import { ROOM_NAMES } from '../iso/rooms.js';
import TalkRow from '../ui/TalkRow.jsx';

function List({ kind, items, app }) {
  return (
    <>
      <TalkRow speakOnly label="Say it" onWords={app.hear} />
      {Object.keys(ROOM_NAMES).filter(room => items.some(x => x.room === room)).map(room => (
        <div key={room} className="group">
          <h3>{ROOM_NAMES[room]}</h3>
          <div className="choices">{items.filter(x => x.room === room).map(x => <button type="button" key={x.id} className="btn small" onClick={() => app.open('compose', { type: kind, id: x.id })}>{x.say}</button>)}</div>
        </div>
      ))}
    </>
  );
}
export const Tell = ({ app }) => <List kind="tell" items={TELL} app={app} />;
export const Miss = ({ app }) => <List kind="miss" items={MISS} app={app} />;
