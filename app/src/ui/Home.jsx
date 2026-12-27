import { useStore, storiesOf, membersOf, consentOf } from '../state/store.js';
import { eventsNow, EVENTS } from '../core/homeevents.js';
import { ROOM_NAMES } from '../iso/rooms.js';
import { blocked } from '../core/bulletin.js';
import Arrange from './Arrange.jsx';
import { firstView } from '../iso/draw.js';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createHome } from '../iso/home.js';
import { livingRoomSet } from './OnAir.jsx';
import { canvas as surface } from '../art/draw.js';
import { smallSrc } from './photo.js';
import { loadImage } from './postcard.js';

const HERO = { living: 'tv', chai: 'cups', kitchen: 'stove', pets: 'moti' };
// A button at least 48px each way, round the same centre, with small things lying over big ones.
const box = ({ x, y, w, h, kind }) => {
  const width = Math.max(48, w), height = Math.max(48, h);
  return { left: x - (width - w) / 2, top: y - (height - h) / 2, width, height, zIndex: (kind === 'person' ? 2000 : 1000) - Math.min(999, Math.round(width * height / 400)) };
};

// How far a name has to move to stay inside the picture, when what it names is near a side.
const nudge = (centre, width) => Math.max(width / 2 + 6 - centre, Math.min(0, innerWidth - 6 - width / 2 - centre));

// Whether something that fills the screen is lying over the house.
const COVERS = '.tvfull, .welcome-wrap.step-who, .talkin';
function useCovered() {
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    const look = () => setCovered(Boolean(document.querySelector(COVERS)));
    const seen = new MutationObserver(look);
    seen.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    look();
    return () => seen.disconnect();
  }, []);
  return covered;
}

// The room that fills the screen, with a real button over everything in it that can be tapped.
export default function Home({ away, aside, room, homeStyle, cast, still, memories, intro, label, onPick, homeRef, upside, photos = [], city, focus, dogs, guest, prank = null }) {
  const view = useRef(null), home = useRef(null), dragged = useRef(0);
  const [spots, setSpots] = useState([]);
  const covered = useCovered();
  const state = useStore(), { view: chosenView, moved, arranging } = state, facing = chosenView ?? firstView();
  // What the family said happened at home shows in the house: never what is held back, and never news about you from somebody else.
  const events = useMemo(() => {
    const members = membersOf(state), consent = consentOf(state);
    return eventsNow(storiesOf(state).filter(s => !blocked(s, members, consent) && (s.by === state.viewer || !s.people?.includes(state.viewer))), { fixed: state.mended ?? [] });
  }, [state.results, state.read, state.sent, state.arrived, state.off, state.yes, state.viewer, state.mended, state.family, state.own]);
  const [pieces, setPieces] = useState([]);

  useLayoutEffect(() => {
    const h = createHome(view.current, { still, onSpots: setSpots, onPieces: setPieces });
    home.current = h;
    homeRef.current = h;
    return () => { homeRef.current = null; h.destroy(); };
  }, [still]);
  // When something new happens at home, the house says so once, so nobody misses the torn sofa.
  const seenEvents = useRef(null), [news, setNews] = useState(null);
  useEffect(() => {
    const kinds = events.map(e => e.kind), before = seenEvents.current;
    seenEvents.current = kinds;
    const fresh = before && events.find(e => !before.includes(e.kind));
    if (!fresh) return;
    const where = fresh.room === 'all' ? 'all over the house' : fresh.room === room ? 'right here' : `in the ${ROOM_NAMES[fresh.room]?.toLowerCase() ?? 'house'}`;
    setNews(`${EVENTS[fresh.kind].label}, ${where}. The house shows what the family tells it.`);
  }, [JSON.stringify(events)]);
  // It waits for whatever is open to be closed, so it is said when the room can be seen.
  const hidden = away || covered || Boolean(aside);
  useEffect(() => {
    if (!news || hidden) return;
    const t = setTimeout(() => setNews(null), 7000);
    return () => clearTimeout(t);
  }, [news, hidden]);
  useLayoutEffect(() => { home.current.set({ room, home: homeStyle, view: facing, moved, cast, memories, city, dogs, events, prank }); }, [room, homeStyle, facing, moved, city, dogs, prank, JSON.stringify(cast), still, memories, JSON.stringify(events)]);

  // Real photos for the frames, the floor and the memory doors, loaded once each.
  const wall = photos.join('|'), doors = (memories ?? []).map(m => m.photo).filter(Boolean);
  useEffect(() => {
    let live = true;
    const small = src => loadImage(smallSrc(src)).then(img => { const k = Math.min(1, 420 / Math.max(img.width, img.height)), c = surface(Math.round(img.width * k), Math.round(img.height * k)); c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height); return c; }).catch(() => null);
    Promise.all([Promise.all(photos.map(small)), Promise.all(doors.map(small))]).then(([a, d]) => { if (live) home.current?.set({ photos: a.filter(Boolean), pics: new Map(doors.map((x, i) => [x, d[i]]).filter(([, c]) => c)) }); });
    return () => { live = false; };
  }, [wall, doors.join('|'), still]);

  // What is on the news is on the set in the living room too. Under a full screen neither is drawn.
  useEffect(() => { home.current.rest(covered); return covered ? undefined : livingRoomSet(home, still, guest); }, [still, covered, guest]);

  // A drag moves the view on a phone; letting go over a button must not count as a tap.
  const down = e => {
    const x = e.clientX;
    dragged.current = 0;
    const move = m => { dragged.current = Math.max(dragged.current, Math.abs(m.clientX - x)); };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };

  // Few names, and never one over another: the others first, then something left for you, then the one thing this room is for.
  const weight = s => (s.id.startsWith('ev-') ? 4 : s.kind === 'person' ? (s.you ? (intro ? 2 : 0) : 5) : label(s).includes('for you') ? 4 : intro && HERO[room] === s.id ? 3 : 0);
  const named = useMemo(() => {
    const taken = [], show = new Set();
    for (const s of spots.filter(weight).sort((a, b) => weight(b) - weight(a))) {
      // What is out of view is not named: half a name at the edge says nothing.
      const centre = s.x + s.w / 2;
      if (centre < 0 || centre > innerWidth) continue;
      const w = label(s).length * 8 + 14, x = centre + nudge(centre, w), r = { l: x - w / 2, r: x + w / 2, t: s.y - 24, b: s.y + 4 };
      if (taken.some(q => r.l < q.r && q.l < r.r && r.t < q.b && q.t < r.b)) continue;
      taken.push(r); show.add(s.id);
    }
    return s => show.has(s.id);
  }, [spots, intro, label]);
  // Measured, since each language and text size makes its own width.
  useLayoutEffect(() => {
    for (const tag of view.current.parentElement.querySelectorAll('.spot .tag')) {
      const spot = tag.parentElement, centre = parseFloat(spot.style.left) + parseFloat(spot.style.width) / 2;
      tag.style.setProperty('--nudge', `${nudge(centre, tag.offsetWidth)}px`);
    }
  });
  // The camera goes to what you tapped, and stays clear of the panel.
  const near = focus && aside && spots.find(s => s.id === focus);
  const camera = useMemo(() => {
    if (!near) return undefined;
    const w = innerWidth, h = innerHeight, tall = h > w, k = tall ? 1.18 : 1.42, card = document.querySelector('.card')?.offsetWidth ?? 460;
    const cx = tall ? w / 2 : aside === 'left' ? (w + card) / 2 : (w - card) / 2, cy = tall ? h * .26 : h * .44, x = near.x + near.w / 2, y = near.y + near.h / 2;
    return { transform: `translate(${cx - x * k}px, ${Math.min(0, Math.max(h * (tall ? 1.2 : 1) * (1 - k) - (tall ? h * .2 : 0), cy - y * k))}px) scale(${k})` };
  }, [near?.id, aside]);
  return (
    <>
    <main className={`stage${aside ? ` aside ${aside}` : ''}${upside ? ' upside' : ''}`} style={camera} onPointerDown={down} aria-label="The home" inert={away}>
      <canvas ref={view} aria-hidden="true" />
      {[...spots].sort((a, b) => a.x - b.x).map(s => (
        <button type="button" key={`${s.kind}-${s.id}`} data-spot={s.id} className={`spot ${s.kind}${named(s) ? ' named' : ''}${s.here ? ' here' : ''}`} style={box(s)}
          onPointerEnter={() => home.current?.hover(s.id)} onPointerLeave={() => home.current?.hover(null)} onFocus={e => e.target.matches(':focus-visible') && home.current?.hover(s.id)} onBlur={() => home.current?.hover(null)}
          onClick={e => { if (e.detail === 0 || dragged.current <= 6) if (s.kind === 'person') home.current?.greet(s.id); onPick(s); }}>
          <span className="tag">{label(s)}</span>
        </button>
      ))}
      {arranging && !away && <Arrange room={room} pieces={pieces} onLook={x => home.current?.look(x)} />}
    </main>
    {news && !hidden && <p className="happened" role="status">{news}</p>}
    </>
  );
}
