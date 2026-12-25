import { Picture, Caption } from './OnAir.jsx';
import Icon from './Icon.jsx';

// The view has gone into the television: the picture is the screen now.
export default function TvFull({ state, mark, more, onMore, onBack, onSound }) {
  return (
    <section className="tvfull" aria-label="Family TV">
      <header>
        <button type="button" className="btn" onClick={onBack}><Icon name="home" size={24} />Back to the room</button>
        <h1 className="sign">Family TV</h1>
        <button type="button" className="btn" aria-pressed={!state.muted} onClick={onSound}><Icon name={state.muted ? 'soundOff' : 'soundOn'} size={24} />{state.muted ? 'Sound off' : 'Sound on'}</button>
      </header>
      <div className="tvstage">
        <Picture state={state} mark={mark} />
        <Caption state={state} more={more} onMore={onMore} />
      </div>
    </section>
  );
}
