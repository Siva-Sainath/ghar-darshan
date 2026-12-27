import { useEffect, useState } from 'react';
import { useHome, askReady, showsMe, isShared, addPerson } from '../state/sync.js';
import { set, get, chooseFamily, watchAs, familyNow, applyNeeds, needsOf, reset, askedTongue, chooseTongue } from '../state/store.js';
import { htmlLang } from '../core/showtongues.js';
import { FAMILIES, MOST_PEOPLE } from '../core/families.js';
import { HARD, hardIn } from '../core/welcome.js';
import { listenTo } from '../core/needs.js';
import { firstView } from '../iso/draw.js';
import HomePicker from '../ui/HomePicker.jsx';
import { WALK, ROOM_NAMES } from '../iso/rooms.js';
import { kindsOn, ask, permission } from '../state/notifying.js';
import together from '../data/together.json';
import OwnFamily from '../ui/OwnFamily.jsx';
import Avatars from '../ui/Avatars.jsx';
import TalkRow from '../ui/TalkRow.jsx';
import { TONGUES } from '../core/tongues.js';
import Face from '../ui/Face.jsx';

const SIZES = ['Normal words', 'Bigger words', 'Biggest words'];
// What "hard to see or hear" turns on when nothing more is said.
const EASIER = { words: 'xl', strong: true, captions: true, waits: true, slow: true };

const Toggle = ({ on, onClick, children }) => <button type="button" className="btn" aria-pressed={on} onClick={onClick}>{children}: {on ? 'on' : 'off'}</button>;

export default function Settings({ state, app }) {
  const family = familyNow(state);
  const left = state.notes.filter(n => n.to === state.viewer && !n.thanked).length;
  const needs = needsOf(state);
  const hard = needs.hard ?? [];
  const [own, setOwn] = useState(false);
  const [sure, setSure] = useState(false);
  const { ready, home } = useHome();
  const [added, setAdded] = useState('');
  useEffect(() => { askReady(); }, []);
  const slow = (state.prefs[state.viewer]?.pace ?? family.people.find(p => p.id === state.viewer)?.prefs.pace) === 'slow';
  const kinds = kindsOn(state);
  const [allowed, setAllowed] = useState(permission);
  // The browser is only asked when someone turns a kind on.
  async function turn(id) {
    set({ notify: { ...state.notify, [state.viewer]: { ...state.notify[state.viewer], [id]: !kinds[id] } } });
    if (!kinds[id]) setAllowed(await ask());
  }

  // Changing family keeps you inside: no welcome again.
  function move(id, entry) {
    chooseFamily(id, entry);
    set({ greeted: [...new Set([...get().greeted, get().viewer])] });
    setOwn(false);
  }
  async function add(person) {
    const out = await addPerson(person);
    if (!out.ok) return out.why;
    setAdded(person.name.trim().slice(0, 20));
    setOwn(false);
  }
  function setHard(list, heard) {
    const settings = list.includes('see') ? { ...EASIER, ...heard } : {};
    applyNeeds({ ...settings, hard: list });
    if (hard.includes('see') && !list.includes('see')) set({ big: 0, contrast: false, prefs: { ...get().prefs, [get().viewer]: { ...get().prefs[get().viewer], pace: 'normal' } } });
  }
  const say = words => {
    const found = hardIn(words);
    if (found.length) setHard([...new Set([...hard, ...found])], listenTo(words).settings);
  };

  const shared = isShared();
  // In a shared home only whoever started it may add somebody: their phone holds everyone's key, or is them.
  const starter = Boolean(home?.keys) || Boolean(home?.from && home.from === home.as);
  const started = family.people.find(p => p.id === home?.from)?.name;
  if (own) return <OwnFamily from={own === 'more' ? state.own : undefined} onAdd={own === 'more' && shared ? add : undefined} onDone={entry => move('own', entry)} onBack={() => setOwn(false)} />;
  return (
    <>
      <h3>Who I am</h3>
      <div className="choices">{family.people.map(p => <button type="button" key={p.id} className="btn chip" aria-pressed={p.id === state.viewer} onClick={() => watchAs(p.id)}><Face id={p.id} size={32} />{p.name}</button>)}</div>

      <h3>Around the house</h3>
      <div className="choices">
        <button type="button" className="btn" onClick={() => app.open('chat')}>Updates</button>
        <button type="button" className="btn" onClick={() => app.open('paper')}>Family newspaper</button>
        <button type="button" className="btn" onClick={() => app.open('picture')}>Share a picture</button>
        <button type="button" className="btn" onClick={() => app.open('notes')}>Left for you{left > 0 ? `, ${left} new` : ''}</button>
        <button type="button" className="btn" onClick={() => app.open('tell')}>Tell one person something</button>
        <button type="button" className="btn" onClick={() => app.open('miss')}>What do you miss?</button>
      </div>
      <div className="choices">{WALK.map(id => <button type="button" key={id} className="btn small" aria-current={app.room === id ? 'page' : undefined} onClick={() => app.go(id)}>{ROOM_NAMES[id]}</button>)}</div>

      <h3>Tara tells me the news in</h3>
      <div className="choices tongues">{Object.entries(TONGUES).map(([id, t]) => <button type="button" key={id} className="btn" lang={htmlLang(id)} aria-label={t.name} aria-pressed={askedTongue(state) === id} onClick={() => chooseTongue(id)}>{t.own}</button>)}</div>
      <p className="by">Everyone speaks in their own language. You hear it in yours.</p>

      <h3>How I look</h3>
      <Avatars />

      <h3>View</h3>
      <div className="choices">{[['front', 'Facing the wall'], ['corner', 'From the corner']].map(([id, name]) => <button type="button" key={id} className="btn" aria-pressed={(state.view ?? firstView()) === id} onClick={() => set({ view: id })}>{name}</button>)}</div>

      <button type="button" className="btn" onClick={() => { set({ arranging: true }); app.go(app.room); }}>Move the furniture</button>

      <h3>Home style</h3>
      <HomePicker value={state.style ?? family.home} onPick={id => set({ style: id })} />

      <h3>Family</h3>
      <div className="choices">
        {FAMILIES.map(f => <button type="button" key={f.id} className="btn" aria-pressed={state.family === f.id} onClick={() => move(f.id)}>{f.name}</button>)}
        {state.own && <button type="button" className="btn" aria-pressed={state.family === 'own'} onClick={() => move('own')}>{state.own.name}</button>}
        <button type="button" className="btn" onClick={() => setOwn(true)}>Make your own</button>
      </div>
      {added && <p className="announce" role="status">{added} is added. Send {added} the family link or their own link: Bring your family in, below.</p>}
      {state.family === 'own' && (shared && !starter
        ? <p className="note">To add someone, ask {started ?? 'whoever started this home'}.</p>
        : family.people.length < MOST_PEOPLE
        ? <button type="button" className="btn" onClick={() => { setAdded(''); setOwn('more'); }}>Add someone to {family.name}</button>
        : <p className="note">This home is full. {MOST_PEOPLE} people is the most.</p>)}

      {shared && (
        <>
          <div className="choices"><Toggle on={showsMe(state)} onClick={() => set({ prefs: { ...state.prefs, [state.viewer]: { ...state.prefs[state.viewer], show: !showsMe(state) } } })}>Show when I’m home</Toggle></div>
          <p className="note">While the home is open, the others see which room you are in. Never why you are away, or when you were last here.</p>
        </>
      )}
      <button type="button" className="btn primary" onClick={() => app.open('invite')}>Bring your family in</button>
      {ready && <button type="button" className="btn" onClick={() => app.open('anywhere')}>Send news from anywhere</button>}

      <h3>Sound</h3>
      <div className="choices">
        <Toggle on={!state.muted} onClick={() => set({ muted: !state.muted })}>Sound</Toggle>
        <Toggle on={slow} onClick={() => set({ prefs: { ...state.prefs, [state.viewer]: { ...state.prefs[state.viewer], pace: slow ? 'normal' : 'slow' } } })}>Speak slowly</Toggle>
        <Toggle on={!state.quiet} onClick={() => set({ quiet: !state.quiet })}>Mention new stories</Toggle>
      </div>

      <h3>Comfort</h3>
      <div className="choices">{SIZES.map((label, i) => <button type="button" key={label} className="btn" aria-pressed={state.big === i} onClick={() => set({ big: i })}>{label}</button>)}</div>
      <div className="choices">
        <Toggle on={Boolean(needs.easy)} onClick={() => applyNeeds({ ...needs, easy: !needs.easy })}>Four big buttons</Toggle>
        <Toggle on={state.contrast} onClick={() => set({ contrast: !state.contrast })}>Stronger colours</Toggle>
        <Toggle on={state.still} onClick={() => set({ still: !state.still })}>Stay still</Toggle>
      </div>

      <h3>Tell me when</h3>
      <div className="choices">
        {Object.entries(together.notify.kinds).map(([id, k]) => <Toggle key={id} on={kinds[id]} onClick={() => turn(id)}>{k.label}</Toggle>)}
      </div>
      {allowed === 'default' && <button type="button" className="btn primary" onClick={async () => setAllowed(await ask())}>Let this browser tell me</button>}
      <p className="note">{allowed === 'denied' ? 'This browser has notifications blocked, so I’ll tell you here, inside the home.'
        : allowed === 'unsupported' ? 'This browser can’t show notifications, so I’ll tell you here, inside the home.'
          : 'At most two a day, never in your quiet hours, and never what was said. They only come while the home is open in a tab.'}</p>

      <h3>What’s hard lately</h3>
      <p className="note">Only you see this.</p>
      <div className="choices">{Object.entries(HARD).map(([id, h]) => <button type="button" key={id} className="btn" aria-pressed={hard.includes(id)} onClick={() => setHard(hard.includes(id) ? hard.filter(x => x !== id) : [...hard, id])}>{h.say}</button>)}</div>
      <TalkRow label="Or say it your way" onWords={say} />

      <h3>Start again</h3>
      {sure ? (
        <div className="announce"><p>This forgets your choices and messages on this device.</p>
          <div className="choices"><button type="button" className="btn primary" onClick={reset}>Yes, start again</button><button type="button" className="btn" onClick={() => setSure(false)}>No, keep them</button></div></div>
      ) : <button type="button" className="btn" onClick={() => setSure(true)}>Start again</button>}
    </>
  );
}
