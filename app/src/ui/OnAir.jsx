import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { canvas as surface } from '../art/draw.js';
import { director, needsOf, nameOf, tonight, get, canAir, watchAgain } from '../state/store.js';
import { PRESENTERS } from '../voice/presenters.js';
import reactions from '../data/reactions.json';
import endcard from '../data/endcard.json';
import { familyNow, askedTongue } from '../state/store.js';
import { showWords } from '../core/showwords.js';
import { NewsCanvas } from './Screen.jsx';
import { drawNews, newsOf, cachedImage } from './broadcast.js';
import { sceneFor } from '../core/scene.js';
import { personFor } from './channel.js';
import { stageOf } from './stage.js';
import { roomSrc } from '../core/stage.js';
import { lookId } from './looks.js';
import { photoSrc, smallSrc } from './photo.js';
import { pictureOf } from '../core/filephoto.js';
import { htmlLang } from '../core/showtongues.js';
import { toldAlready, tongueNow } from '../state/telling.js';
import { messageOf, viaWords, capital } from '../core/message.js';
import { needsReading, TONGUES } from '../core/tongues.js';
import Bars from './Bars.jsx';
import Face from './Face.jsx';
import Icon from './Icon.jsx';

// The face the sender pulls when the family answers.
const REACT_POSE = { scold: 'scold', tease: 'tease', proud: 'proud', fuss: 'fuss', love: 'love', clap: 'clap', whistle: 'whistle', hug: 'hug' };

export const useShow = () => useSyncExternalStore(director.subscribe, director.get);
// "Rohan, your brother", for someone who asked to be reminded.
export const whoIs = (state, id) => {
  const relation = needsOf(state).whoIsWho && familyNow(state).relation(state.viewer, id);
  return relation ? `${nameOf(id)}, ${relation.line}` : nameOf(id);
};

// The other headlines of the evening, for the line that crawls along the bottom.
// On a one-story evening it says what anyone at home would.
export const tickerFor = (state, id) => {
  const rest = tonight(state).filter(x => x.story.id !== id).map(x => toldAlready(x.story, state).headline);
  return (rest.length ? rest : ['Ghar Darshan, the news from your own home', 'Seen something funny today? Tell everyone', 'A call home takes two minutes']).join('     •     ');
};
const clock = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

// Their own words for the bubble, with the face they wear in this house.
export const bubbleFor = (story, state) => {
  const msg = messageOf(story, { name: nameOf, chat: familyNow(state).chat });
  return msg && { ...msg, sprite: lookId(familyNow(state).sprites[msg.by] ?? msg.by, state.look[msg.by]) };
};

const unlabelled = msg => msg && { ...msg, from: msg.name };

// What the set rests on between stories, in the language being listened in.
const restingCard = (state, over) => {
  const card = endcard[tongueNow(state)];
  return { kicker: card.kicker, headline: over ? card.done : card.headline };
};

// One line of the big show on the set: scene.js says what is in the picture, and bigshow.js paints it.
function partFrame(show) {
  const family = familyNow(), big = sceneFor(show, { people: family.people, clocks: family.clocks });
  if (!big) return null;
  const sample = big.photo || big.kind === 'round' ? 'Sample photo' : '';
  const frame = {
    big, src: big.photo ? photoSrc(big.photo) : null, sample, hard: big.hard, line: `${big.beat}`, time: clock(),
    // What a screen reader is told the picture is; the words said are in the caption.
    kicker: big.place ?? (show.part.caller ? `On the line: ${nameOf(show.part.caller)}` : 'Ghar Darshan'), headline: big.title,
    ...(big.kind === 'justin' && { kicker: big.title, headline: big.headline, msg: { name: big.who.name, words: big.words }, note: big.note }),
  };
  // A new picture for each tease, a title card on the way in, and otherwise one screen that the part plays on.
  const id = big.kind === 'bumper' ? `bumper-${big.id}` : big.hard ? `${big.id}-${big.beat}` : big.id;
  return { id, frame };
}

// The small set in the living room: what is on air, or else tonight's photos, one after another.
export function livingRoomSet(home, still, guest) {
  // Drawn large, then smoothed down to about the size of the set, so faces stay clear in the room.
  const big = surface(480, 270), g = big.getContext('2d', { willReadFrequently: true });
  const tv = surface(160, 90), small = tv.getContext('2d', { willReadFrequently: true });
  small.imageSmoothingQuality = 'high';
  let on = null, since = 0;
  const show = () => {
    const now = director.get(), live = ['story', 'replay'].includes(now.at) ? now.story : null;
    // News that came while nobody was watching waits on the set. In a house somebody is only invited to, the set rests.
    const came = !guest && now.at === 'off' && now.waiting.find(s => canAir(get(), s));
    const items = guest ? [] : tonight(get()), clockNow = performance.now();
    const photos = items.filter(x => pictureOf(x.story)), list = photos.length ? photos : items;
    const story = live ?? (came || list[Math.floor(clockNow / 6000) % list.length]?.story);
    const tape = live && ['tape', 'turn'].includes(now.beat) ? now.tape : null;
    const frame = story ? newsOf(story, { tape, justIn: came ? true : live && now.justIn }) : restingCard(get());
    // The set is small, so it shows the small copy.
    const shown = pictureOf(tape ?? story);
    if (shown) frame.src = smallSrc(shown);
    const img = cachedImage(frame.src);
    if (img === null) return;
    const key = (tape ?? story)?.id;
    if (key !== on) { on = key; since = clockNow; }
    drawNews(g, 480, 270, { ...frame, img: img || null, t: still ? 14 : (clockNow - since) / 1000, small: true });
    small.drawImage(big, 0, 0, tv.width, tv.height);
    home.current?.set({ tv });
  };
  show();
  const timer = setInterval(show, still ? 1000 : 125);
  // Something that has just come in is on the set at once.
  let waited = director.get().waiting;
  const told = director.subscribe(() => { if (director.get().waiting !== waited) { waited = director.get().waiting; show(); } });
  return () => { clearInterval(timer); told(); };
}

// What is on the big television.
export function Picture({ state, mark, style, foot = 0, side = 0, head = 0 }) {
  const show = useShow();
  const { story, tape } = show;
  const onAir = ['story', 'replay'].includes(show.at) && story;
  // Between two stories the last picture stays up, and the next one swipes over it.
  const held = useRef(null);
  const [joke, setJoke] = useState(null), [answered, setAnswered] = useState(null);
  useEffect(() => {
    if (show.beat === 'sidekick') setJoke(story?.id);
    else if (show.beat === 'react') setAnswered(story?.id);
    else if (show.beat === 'headline') { setJoke(null); setAnswered(null); }
  }, [show.beat, story?.id]);
  // A part of the big show has a screen of its own.
  const part = show.part ? partFrame(show) : null;
  useEffect(() => { for (const b of [show.part?.story, ...(show.part?.beats ?? [])]) if (b?.photo) cachedImage(photoSrc(b.photo)); }, [show.part?.id]);
  // Every photograph of the big show is fetched as it starts, so a lost connection leaves no empty frames.
  useEffect(() => {
    if (!show.special) return;
    import('../data/special.json').then(m => {
      const beats = m.default.parts.flatMap(p => [...p.beats, ...(p.instead?.beats ?? [])]), told = m.default.parts.map(p => familyNow().stories.find(s => s.id === p.story));
      for (const x of [...beats, ...told]) if (x?.photo) cachedImage(photoSrc(x.photo));
    }, () => {});
  }, [show.special]);
  // Tonight's photos are fetched before they are needed.
  useEffect(() => { for (const x of tonight(state)) if (pictureOf(x.story)) cachedImage(photoSrc(pictureOf(x.story))); }, [state]);
  // The story that flew in from the cold open lets its headline wait for the message to land.
  const flown = useRef(null);
  if (show.cold === 'fly') flown.current = story.id;
  else if (show.at === 'cold' || show.at === 'between') flown.current = null;
  // Its picture and its room are fetched while the message is being read.
  useEffect(() => {
    if (show.at !== 'cold' || !story) return;
    if (pictureOf(story)) cachedImage(photoSrc(pictureOf(story)));
    const stage = stageOf(story, familyNow());
    if (stage.room) cachedImage(stage.room);
  }, [show.at, story?.id]);

  const old = tape && (show.beat === 'tape' || show.beat === 'turn') ? tape : null;
  let next;
  if (onAir) {
    const frame = newsOf(story, { tape: old, justIn: show.justIn, by: story.by === 'desk' ? '' : `From ${whoIs(state, story.by)}` });
    // While Tara tells it, the picture is the photograph. After the family has answered it stays in the house,
    // rather than cutting away again for the last moment.
    const full = !old && (show.beat === 'anchor' || (show.beat === 'ask' && answered !== story.id));
    const gentle = story.show === 'tender' || Boolean(story.sensitive);
    next = { id: (old ?? story).id, frame: { ...frame, full, gentle, msg: old ? null : bubbleFor(story, state), landing: flown.current === story.id, ticker: tickerFor(state, story.id), time: clock() }, gag: !old && joke === story.id };
  } else if (part) next = part;
  else if (show.at === 'between' && held.current) next = held.current;
  else {
    const quiet = show.at === 'idle' || show.at === 'off';
    next = {
      id: show.at === 'justin' ? `justin-${story.id}` : quiet ? 'idle' : show.at === 'cold' ? 'cold' : 'desk',
      // News breaking in: how it came, and their own message, before the headline is read.
      frame: show.at === 'justin'
        // The headline says how it came, so the bubble only needs to say who.
        ? { kicker: 'JUST IN', headline: capital(viaWords(story, nameOf(story.by))), msg: unlabelled(bubbleFor(story, state)), ticker: tickerFor(state, story.id), time: clock() }
        : { ...restingCard(state, quiet), ticker: tickerFor(state), time: clock() },
    };
  }
  held.current = next;
  next = { ...next, frame: { ...next.frame, foot, side, head } };
  const sprite = id => lookId(familyNow().sprites[id] ?? id, state.look[id]);
  if (show.at === 'justin' && story.by !== 'desk') {
    const stage = stageOf(story, familyNow(), { look: state.look, name: nameOf });
    if (stage.who) next = { ...next, frame: { ...next.frame, stage } };
  } else if (onAir && !old) {
    const id = story.by === 'desk' ? story.people.find(p => p !== 'desk') : story.by;
    const react = show.beat === 'react' && show.reaction;
    const pose = show.speaker === story.by ? 'speak' : react ? REACT_POSE[react.kind] ?? 'laugh' : joke === story.id ? 'laugh' : 'stand';
    const person = id && personFor(sprite(id), nameOf(id), pose);
    // A picture somebody really sent keeps the whole screen. Everything else is filmed in the house.
    const stage = !story.picture && !story.video && stageOf(story, familyNow(), { look: state.look, name: nameOf, pose: pose === 'stand' ? undefined : pose });
    if (person) next = { ...next, frame: { ...next.frame, person, ...(stage && { stage }) } };
  } else if (!onAir && !part && show.at !== 'justin') {
    // Between shows, everyone in tonight's news stands in the studio.
    const ids = [...new Set(tonight(state).map(x => x.story.by).filter(id => id !== 'desk'))].slice(0, 6);
    // They stand in their own living room.
    next = { ...next, frame: { ...next.frame, stage: { room: roomSrc(`${familyNow().home}-living`) }, cast: ids.map(id => personFor(sprite(id), nameOf(id), 'wave')).filter(Boolean) } };
  }

  const video = onAir && !old && story.video;
  const answer = onAir && show.beat === 'react' ? { id: show.reaction.by, name: nameOf(show.reaction.by), kind: show.reaction.kind } : mark ? { id: state.viewer, name: 'You', kind: mark.kind } : null;
  return (
    <div className="screen" style={style}>
      <NewsCanvas {...next} label={`${next.frame.kicker}. ${next.frame.headline}${next.frame.msg ? `. ${next.frame.msg.name} wrote: ${next.frame.msg.words}` : ''}${next.frame.note ? `. ${next.frame.note}` : ''}${next.frame.sample ? `. ${next.frame.sample}` : ''}`} />
      {video && <video className="news" src={story.video} autoPlay muted loop playsInline onClick={e => { e.currentTarget.muted = !e.currentTarget.muted; }} title="Play its sound" />}
      {answer && <p className="banner" key={`${answer.id}-${answer.kind}`}><Face id={answer.id} size={40} />{answer.name} {reactions.act[answer.kind]}</p>}
    </div>
  );
}

// The words, large, under the set, with the show's two buttons.
export function Caption({ state, style, more, onMore, onTell, onCall, note }) {
  const show = useShow(), w = showWords(askedTongue(state));
  const { story, tape } = show;
  const onAir = ['story', 'replay'].includes(show.at) && story;
  const idle = show.at === 'idle' || show.at === 'off';
  // In the big show a line stays on screen for a breath after it is said, and still says whose it was.
  const who = show.speaker ?? (show.at === 'part' ? show.part.beats[show.beat]?.by : null);
  // Somebody's own news can be rung about while it is told. The way out is still at the top, and by asking.
  const call = onCall && onAir && !['desk', state.viewer].includes(story.by) && story.by;
  const teller = who && (PRESENTERS[who]?.name ?? nameOf(who));
  return (
    <div className={show.at === 'cold' ? 'caption cold-open' : 'caption'} style={style}>
      <div className="caption-words">
        {onAir && !tape && story.video && <h3>{story.headline}</h3>}
        {onAir && !tape && needsOf(state).whoIsWho && story.by !== 'desk' && <p className="who"><Face id={story.by} size={32} />From {whoIs(state, story.by)}</p>}
        <p className="speaker">{show.part && familyNow(state).sprites[who] && <Face id={who} size={32} />}{teller ?? 'Ghar Darshan'} <Bars on={Boolean(show.speaker)} /></p>
        {idle ? <p>Watch it again, or call someone who made you smile.</p> : show.line !== story?.headline && <p lang={htmlLang(show.lang)} className={show.at === 'part' && show.part.quiet ? 'sr-only' : undefined}>{show.line}</p>}
        {note && <p className="means" role="status">{note}</p>}
        {onAir && show.beat === 'voice' && show.own && <p className="means">{nameOf(story.by)}’s own voice, put into {TONGUES[show.own].name} by Sarvam.</p>}
        {onAir && show.beat === 'voice' && !show.own && story.means && !story.tongue && needsReading(story.source) && <p className="means">{story.means}</p>}
      </div>
      <div className={idle ? 'choices idle' : 'choices'} lang={idle ? undefined : w.lang}>
        {idle
          ? <>{onTell && <button type="button" className="btn primary" onClick={onTell}><Icon name="mic" size={24} />Now tell them something</button>}
            <button type="button" className={onTell ? 'btn' : 'btn primary'} onClick={watchAgain}><Icon name="play" size={24} />Watch again</button></>
          : <><button type="button" className="btn primary" aria-describedby="up-next" onClick={() => director.skip()}><Icon name="next" size={24} />{w.next}</button>
            {call ? <button type="button" className="btn" onClick={() => onCall(call)}><Icon name="phone" size={24} />{w.call(nameOf(call))}</button>
              : <button type="button" className="btn" onClick={() => director.stop()}><Icon name="stop" size={24} />{w.stop}</button>}</>}
        <button type="button" className="btn more" aria-expanded={more} onClick={onMore}>{more ? w.close : w.answer}</button>
      </div>
    </div>
  );
}
