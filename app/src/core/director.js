// The only owner of what is on air and of sound. Screens read its state and call its methods.
import { mayAir, relatedTape } from './bulletin.js';
import { episodeFor } from './episode.js';
import { coldStory, holdFor, TUNE_MS, FLY_MS } from './coldopen.js';
import { rundownFor } from './rundown.js';

export const VOICE_FOR = { cricket: 'bunty', style: 'bunty', truck: 'bunty', matchbox: 'bunty', hello: 'bunty', topper: 'bunty', missing: 'bunty', board: 'station', card: 'station', tape: 'album', tender: 'tara', pets: 'bunty', farm: 'station', music: 'album', tech: 'bunty', house: 'station' };
const OFF = { at: 'off', story: null, beat: null, line: '', speaker: null, justIn: false, tape: null, why: '', reaction: null, own: null, cold: null, special: false, part: null, onLine: null, turn: null, heldBack: false, lang: undefined };
// The big show: how long your turn waits, the air after each line, and the air before a part.
export const TURN_MS = 8000;
const AFTER = { teases: 600, weather: 900, round: 1200 }, BREATH = 800, BETWEEN = 1400, HUSH = 2000;
const lineKey = (part, b) => `${part.id}/${b.n}`;

// `floor` says whether somebody is recording or listening (voice/floor.js).
export function createDirector({ say, cue = () => {}, context, wait = sleep, floor }) {
  // context() returns { audience, members, stories, tapes, state, desk, onAired } fresh every time.
  let now = { ...OFF, waiting: [] }, abort = null, seen = new Set(), queue = [], usedTapes = [], aired = [], only = false;
  // The news that has arrived and not been told, and the one being brought in just now.
  let waiting = [], current = null, hurried = false, wake = null;
  // The big show being played, or null on every other evening; and your turn in it, while it lasts.
  let big = null, gate = null, straight = false;
  // News being told in the middle of the big show, and whether your turn was being kept open, for `retell`.
  let telling = null, kept = false;
  // Your own news, told from another seat: how to give the seat back, once it has been told or left.
  let owed = null;
  const pay = () => { const f = owed?.after; owed = null; f?.(); };
  const listeners = new Set();
  // `outline` is the big show's parts as this audience may see them, for the dots. Nothing else is in it.
  const set = patch => { now = { ...now, ...patch, waiting, outline: big?.outline ?? null }; listeners.forEach(f => f()); };
  // Kept as one list until it changes, so a screen that shows it is not drawn again for every line.
  const counted = () => { waiting = queue.filter(x => x.justIn).map(x => x.story); };
  const allowed = story => { const c = context(); return mayAir(story, c.audience, c.members, c.state); };

  async function line(text, speaker, audio, signal, tongue, slowly) {
    set({ line: text, speaker });
    const c = context(), pace = slowly ? 'slow' : c.members.find(m => m.id === c.audience[0]).prefs.pace;
    await say({ text, role: speaker, audio, pace, tongue }, signal);
    signal.throwIfAborted();
    set({ speaker: null });
  }
  const pause = async (ms, signal) => { await wait(ms, signal); signal.throwIfAborted(); };
  // The next arrival is not begun while somebody has the floor. Answers what to wait for, or nothing.
  const freeFloor = signal => queue[0]?.justIn && floor?.taken() && new Promise(done => {
    const off = floor.on(() => { if (!floor.taken()) { off(); done(); } });
    signal.addEventListener('abort', () => { off(); done(); }, { once: true });
  });

  // A wait in the cold open, which Next or a tap cuts short.
  async function linger(ms, signal) {
    if (!hurried) await Promise.race([wait(ms, signal), new Promise(done => { wake = done; })]);
    signal.throwIfAborted();
  }

  // Tonight's first message as it was really sent, before it becomes the news.
  async function coldOpen(story, signal) {
    hurried = false;
    set({ ...OFF, at: 'cold', story, cold: 'tune' });
    await linger(TUNE_MS, signal);
    if (!hurried) set({ cold: 'message' });
    await linger(holdFor(story.source), signal);
  }

  async function tell(story, why, justIn, signal, short, cold) {
    const c = context();
    if (cold) { /* The message itself has brought it in. */ }
    else if (justIn && story.show !== 'tender') {
      set({ at: 'justin', story, beat: null, justIn, why, line: '', speaker: null, lang: undefined });
      cue('whistle');
      await pause(1400, signal);
      await line(c.desk.justin.text, 'tara', c.desk.justin.audio, signal, c.desk.justin.tongue);
    } else {
      set({ at: 'between', story: null, beat: null, speaker: null, justIn });
      if (story.show !== 'tender') cue('wipe');
      await pause(story.show === 'tender' ? 1200 : 600, signal);
    }
    // The sender in their own voice, in this person's language, is made while Tara is still talking.
    const own = story.clip && c.own ? c.own(story) : null;
    // Told in the language and the family words of whoever is watching.
    story = await (c.told?.(story) ?? story);
    signal.throwIfAborted();
    if (!allowed(story)) return;
    // The message lifts off the dark room and lands where the headline forms.
    set({ at: 'story', story, beat: 'headline', justIn, why, line: story.headline, lang: undefined, tape: null, reaction: null, own: null, cold: cold && !hurried ? 'fly' : null });
    current = null;
    if (cold) await linger(FLY_MS, signal);
    else await pause(1100, signal);
    set({ beat: 'anchor', cold: null });
    await line(story.anchor, 'tara', story.audio?.anchor, signal, story.tongue);
    context().onAired?.(story);
    // Then the sender, in their own voice.
    if (story.clip) {
      if (!allowed(story)) return;
      const mine = await own;
      signal.throwIfAborted();
      set({ beat: 'voice', speaker: story.by, line: mine?.text ?? story.source, own: mine?.tongue ?? null });
      await say({ clip: mine?.clip ?? story.clip, seconds: story.seconds, text: story.source, role: story.by }, signal);
      signal.throwIfAborted();
      set({ speaker: null });
    }
    const comedy = c.members.find(m => m.id === c.audience[0]).prefs.comedy;
    const role = VOICE_FOR[story.show] ?? 'bunty';
    if (story.sidekick && story.show === 'tender') await line(story.sidekick, 'tara', story.audio?.sidekick, signal);
    // A presenter who has been turned off takes their joke with them.
    else if (story.sidekick && comedy && !context().silent?.includes(role)) {
      set({ beat: 'sidekick' });
      cue(story.show);
      await line(story.sidekick, role, story.audio?.sidekick, signal);
    }
    set({ beat: 'ask' });
    await pause(story.picture || short ? 700 : 1800, signal);
    // Then the family answers back, each in their own voice. The minute-long evening has room for one.
    for (const r of (context().answers?.(story) ?? []).slice(0, short ? 1 : 3)) {
      set({ beat: 'react', reaction: r });
      cue(r.kind);
      await line(r.text, r.by, r.audio, signal);
      await pause(700, signal);
    }
    set({ beat: 'ask', reaction: null });
    aired.push(story);
    // For someone who likes no hurry, the next story waits for "Next".
    if (context().waits) await pause(2 ** 31 - 1, signal);
    await pause(800, signal);
  }

  // "The family answers": one part of the ordinary evening, in their own recordings. A typed one is read out by Tara.
  async function together(story, signal) {
    set({ at: 'between', story: null, beat: null, speaker: null, justIn: false });
    cue('wipe');
    await pause(600, signal);
    set({ at: 'story', story, beat: 'anchor', justIn: false, why: story.onAir ? 'Answered on the radio, just for you' : 'Your family answered today’s question', line: story.anchor, tape: null, reaction: null, own: null, cold: null });
    await line(`${story.headline}. ${story.anchor}`, 'tara', null, signal);
    for (const v of story.voices) {
      // Asked again each time: somebody may have sat down since it began.
      if (context().audience.some(id => v.about.includes(id))) continue;
      const name = context().members.find(m => m.id === v.by)?.name ?? v.by;
      if (v.clip) {
        set({ beat: 'voice', speaker: v.by, line: `${name}: ${v.text}` });
        await say({ clip: v.clip, seconds: v.seconds, text: v.text, role: v.by }, signal);
        signal.throwIfAborted();
        set({ speaker: null });
      } else await line(`${name} says: ${v.text}`, 'tara', null, signal);
      await pause(700, signal);
    }
    await pause(800, signal);
  }

  // One old tape, after the news is over, about someone who was in it. Never straight after a quiet story.
  async function replay(signal) {
    const c = context();
    // The album is told in English, so it waits for someone who watches in English.
    if (c.desk.open.tongue) return;
    let story = null, tape = null;
    if (!usedTapes.length && aired.at(-1)?.show !== 'tender')
      for (story of aired) if (story.show !== 'tender' && (tape = relatedTape(story, c.tapes, c.audience, c.members, c.state, usedTapes))) break;
    if (!tape) return;
    usedTapes.push(tape.id);
    set({ at: 'replay', tape, story, beat: 'turn' });
    await line(`That reminds me. Here is one from the family album, ${tape.year}.`, 'tara', null, signal);
    cue('rewind');
    set({ beat: 'tape' });
    await pause(900, signal);
    const off = context().silent?.includes('album');
    await line(tape.anchor, off ? 'tara' : 'album', off ? null : tape.audio?.anchor, signal);
    await pause(1200, signal);
  }

  // ---- The big show: a script, told part by part. rundown.js says what is in it for this audience.
  function rundown() {
    const c = context();
    // Whoever has watched any of it stays unnamed to the end, even after someone takes another seat.
    c.audience.forEach(id => big.watchers.add(id));
    const audience = [...new Set([...c.audience, ...big.watchers])];
    const out = rundownFor(big.script, { audience, members: c.members, state: c.state, sent: c.sent, stories: c.samples ?? c.stories });
    // A peek is one part of the script and nothing else.
    const parts = big.only ? out.parts.filter(p => p.id === big.only) : out.parts;
    big.outline = parts.map(p => ({ id: p.id, title: p.title ?? (p.sent ? 'From home' : 'First message') }));
    return { parts, heldBack: !big.only && out.heldBack };
  }
  // The first thing not yet told: a line of the script, or a piece of real news.
  function untold() {
    for (const part of rundown().parts) {
      if (part.sent) { if (!seen.has(part.story.id)) return { part }; continue; }
      if (part.story && seen.has(part.story.id)) continue;
      const beat = part.beats.findIndex(b => !big.told.has(lineKey(part, b)));
      if (beat >= 0) return { part, beat };
    }
    return null;
  }
  const passOver = part => part.beats.forEach(b => big.told.add(lineKey(part, b)));
  const onPart = (part, more) => ({ ...OFF, special: true, part, onLine: part.caller ?? null, story: part.story ?? null, ...more });
  // A presenter who has been turned off takes their line with them, and so does comedy.
  function dropped(b) {
    const c = context();
    return Boolean(c.silent?.includes(b.by) || (b.joke && !c.members.find(m => m.id === c.audience[0]).prefs.comedy));
  }
  async function enter(part, signal) {
    if (part.kind === 'cold') { straight = false; return; }
    if (!part.quiet) cue('wipe');
    // Someone who has just pressed Next has no way in to sit through.
    if (straight) { straight = false; return; }
    hurried = false;
    set(onPart(part, { at: 'between', story: null }));
    await linger(part.quiet ? HUSH : BETWEEN, signal);
  }
  // Their own message fills the screen, as they sent it.
  async function coldLine(part, signal) {
    hurried = false;
    const { text, tongue } = part.beats[0];
    // Their message is shown, not spoken: in another language it is the script's words for it.
    set(onPart(part, { at: 'cold', beat: 0, cold: 'tune', lang: tongue, ...(tongue && { story: { ...part.story, source: text } }) }));
    await linger(TUNE_MS, signal);
    set({ cold: 'message' });
    await linger(holdFor(text), signal);
  }
  // Eight seconds for them, or for as long as they are recording or typing. Someone who likes no hurry has as
  // long as they like.
  async function theirTurn(mine, signal) {
    signal.addEventListener('abort', mine.go, { once: true });
    const clock = context().waits ? mine.gone : wait(TURN_MS, signal).then(() => mine.held && mine.gone);
    await Promise.race([clock, mine.gone]);
    signal.throwIfAborted();
  }
  function openGate() {
    let go;
    const gone = new Promise(done => { go = done; });
    return { go, gone, held: false };
  }
  async function sayBeat(part, beat, signal) {
    const b = part.beats[beat];
    if (part.kind === 'cold') return coldLine(part, signal);
    gate = part.kind === 'turn' ? openGate() : null;
    const mine = gate;
    if (mine) { mine.held = kept; kept = false; }
    set(onPart(part, { at: 'part', beat, line: b.text, lang: b.tongue, turn: mine && (mine.held ? 'held' : 'open') }));
    await line(b.text, b.by, b.audio, signal, b.tongue, part.quiet);
    if (mine) await theirTurn(mine, signal);
    else await pause(part.quiet ? HUSH : AFTER[part.kind] ?? BREATH, signal);
    gate = null;
  }
  // Answers false when there is no script to be had.
  async function bigShow(signal) {
    const script = await big.script;
    signal.throwIfAborted();
    if (!script) return false;
    big.script = script;
    // The part whose way in has been shown.
    let on = null;
    for (;;) {
      // The first message opens the show, even when something is waiting. The script is not looked at before an
      // arrival is taken: your own may be told from another seat, and that seat is not watching the show.
      const opening = !big.told.size && untold()?.part.kind === 'cold';
      const held = !opening && !big.only && freeFloor(signal);
      if (held) { await held; signal.throwIfAborted(); }
      const urgent = opening || big.only ? null : queue.shift();
      const next = urgent ? null : untold();
      if (urgent || next?.part.sent) {
        const story = urgent?.story ?? next.part.story;
        if (urgent) counted();
        seen.add(story.id);
        if (allowed(story)) {
          current = urgent ?? { story };
          on = null;
          set({ part: null, beat: null, onLine: null, turn: null });
          telling = { story, justIn: Boolean(urgent?.justIn) };
          await tell(story, urgent && !urgent.justIn ? 'You asked for it' : 'Just in from the family', Boolean(urgent?.justIn), signal, false);
          telling = null;
        }
        if (owed?.id === story.id) pay();
        continue;
      }
      if (!next) break;
      const { part, beat } = next, key = lineKey(part, part.beats[beat]);
      if (dropped(part.beats[beat])) { big.told.add(key); continue; }
      // Checked again after the way in, so nothing is said on an old permission.
      if (on !== part.id) { on = part.id; await enter(part, signal); continue; }
      await sayBeat(part, beat, signal);
      big.told.add(key);
      if (context().waits && !['cold', 'turn'].includes(part.kind) && part.beats.every(b => big.told.has(lineKey(part, b)))) await pause(2 ** 31 - 1, signal);
    }
    // A peek ends quietly: goodnight has been said once already.
    if (big.only) { set({ ...OFF, special: true, at: 'idle' }); return true; }
    const { end } = big.script;
    set({ ...OFF, special: true, at: 'signoff', lang: end.tongue, heldBack: rundown().heldBack });
    await line(end.text, end.by, end.audio, signal, end.tongue);
    set({ at: 'idle' });
    return true;
  }

  async function run(opening, signal, cold) {
    try {
      if (big) {
        if (await bigShow(signal)) return queue.length && !big.only ? run(false, signal) : undefined;
        big = null;
        opening = true;
      }
      let c = context(), short = false;
      const first = cold && coldStory(episodeFor(c.audience, c.stories, c.members, c.state).items);
      if (first && allowed(first.story)) {
        const list = episodeFor(c.audience, c.stories, c.members, c.state).items;
        c.prepare?.(list.map(x => x.story));
        short = list.some(x => x.short);
        seen.add(first.story.id);
        await coldOpen(first.story, signal);
        await tell(first.story, first.why, false, signal, short, true);
      } else if (opening) {
        set({ ...OFF, at: 'open' });
        cue('open');
        await pause(2600, signal);
        c.prepare?.(episodeFor(c.audience, c.stories, c.members, c.state).items.map(x => x.story));
        await line(c.desk.open.text, 'tara', c.desk.open.audio, signal, c.desk.open.tongue);
      }
      for (;;) {
        c = context();
        const held = freeFloor(signal);
        if (held) { await held; signal.throwIfAborted(); }
        const list = episodeFor(c.audience, c.stories, c.members, c.state).items;
        const urgent = queue.shift();
        if (urgent) counted();
        const item = urgent
          ? { story: urgent.story, why: urgent.justIn ? 'Just in from the family chat' : list.find(x => x.story.id === urgent.story.id)?.why ?? 'You asked for it' }
          : only ? null : list.find(x => !seen.has(x.story.id));
        if (!item) break;
        short = list.some(x => x.short);
        seen.add(item.story.id);
        if (!allowed(item.story)) continue;
        current = urgent ?? item;
        await tell(item.story, item.why, Boolean(urgent?.justIn), signal, short);
      }
      // Parts in the family's own voices: answers given on air for whoever is watching, and today's question.
      const extra = !only && context().extra?.();
      for (const answers of [extra || []].flat().filter(Boolean)) {
        if (seen.has(answers.id)) continue;
        // Next moves past it; news that breaks in puts it back for afterwards, as it does any story.
        seen.add(answers.id);
        current = { story: answers };
        await together(answers, signal);
        if (answers.onAir) context().aired?.(answers.onAir);
        current = null;
        if (queue.length) return run(false, signal);
      }
      // The old tape waits for a longer evening.
      if (!only && !short) await replay(signal);
      c = context();
      const desk = seen.size ? c.desk.end : c.desk.none;
      set({ ...OFF, at: 'signoff' });
      await line(desk.text, 'tara', desk.audio, signal, desk.tongue);
      set({ at: 'idle' });
      // Something came in while Tara was saying goodnight.
      if (queue.length) return run(false, signal);
    } catch (e) { if (!signal.aborted) throw e; }
  }

  function begin(opening, cold) { abort?.abort(); abort = new AbortController(); current = null; telling = null; return run(opening, abort.signal, cold); }
  // What was being brought in and had not reached its headline is kept for later.
  function keep() {
    if (!current) return;
    if (current.justIn) { queue.unshift(current); counted(); } else seen.delete(current.story.id);
    current = null;
  }

  // Whether an arrival may break in just now. It never cuts into a family voice, or into somebody who has the floor.
  const mayBreakIn = () => !floor?.taken() && now.beat !== 'voice' && !big?.only && !now.justIn && now.turn !== 'held'
    && ['idle', 'signoff', 'story', 'replay', 'between', 'open', 'part'].includes(now.at) && !now.cold;
  // What waited for the floor comes on as soon as it is free, in the order it came.
  floor?.on(() => { if (queue.some(x => x.justIn) && mayBreakIn()) { keep(); begin(false); } });

  // Another kind of evening takes over from the big show.
  const usual = () => { pay(); big = null; gate = null; };

  return {
    subscribe: f => (listeners.add(f), () => listeners.delete(f)),
    get: () => now,
    // `cold` is the way in from the door. Anything that has arrived and not been told comes early.
    start({ cold = false } = {}) { usual(); keep(); seen = new Set(); usedTapes = []; aired = []; only = false; queue = queue.filter(x => x.justIn); counted(); return begin(true, cold); },
    // The big show, from the top. `script` may still be on its way. `only` names one part, for a peek at it.
    special(script, { only: just } = {}) {
      abort?.abort(); pay(); keep();
      seen = new Set(); usedTapes = []; aired = []; only = false; queue = queue.filter(x => x.justIn); counted();
      big = { script, only: just, told: new Set(), watchers: new Set(), outline: null };
      straight = false;
      kept = false;
      set({ ...OFF, special: true, at: 'open' });
      return begin(false);
    },
    // The show in other words, while it is on: the line on air is said again in them, and it goes on from there.
    async retell(script) {
      const show = big, next = await script;
      if (!next || !show || big !== show || ['off', 'idle'].includes(now.at)) return false;
      big.script = next;
      kept = now.turn === 'held';
      // News being told is told again from its top.
      if (telling) {
        seen.delete(telling.story.id);
        queue = [telling, ...queue.filter(x => x.story.id !== telling.story.id)];
        counted();
      }
      straight = true;
      begin(false);
      return true;
    },
    // Keeps your turn open while you record or type. `goOn` carries the show on.
    hold() {
      if (!gate || now.turn !== 'open') return false;
      gate.held = true;
      set({ turn: 'held' });
      return true;
    },
    // Chosen while Tara is still asking, it does not wait for her to finish.
    goOn() {
      gate?.go();
      if (now.turn && now.speaker) { passOver(now.part); begin(false); }
    },
    // A story that just arrived. It is refused if this audience may not see it. On air it interrupts, unless
    // another arrival or a family voice is on, or somebody has the floor: then it waits its turn. With the news off it
    // waits for `watch`.
    breaking(story) {
      if (!allowed(story)) return false;
      if (queue.some(x => x.story.id === story.id) || aired.some(x => x.id === story.id) || now.story?.id === story.id) return false;
      queue.push({ story, justIn: true });
      counted();
      only = false;
      if (mayBreakIn()) { keep(); begin(false); }
      else set({});
      return true;
    },
    // Only what arrived, and then the ending.
    watch() { if (!queue.some(x => x.justIn)) return false; usual(); only = true; aired = []; begin(false); return true; },
    // Somebody's own story, just sent, is the whole show: the ending follows it (`last`).
    // Sent in the middle of the big show, it breaks in and the show carries on.
    // `after` is called once, when it has been told or left.
    play(story, { justIn = false, last = justIn, after } = {}) {
      if (!allowed(story)) return false;
      const during = big && !big.only && justIn && !['off', 'idle', 'signoff'].includes(now.at);
      if (during && now.turn) passOver(now.part);
      if (!during) usual();
      keep();
      if (after) owed = { id: story.id, after };
      queue = [{ story, justIn }, ...queue.filter(x => x.justIn && x.story.id !== story.id)];
      counted();
      only = !during && last;
      begin(false);
      return true;
    },
    // During the cold open Next goes straight to the story. During the sign-off it ends the news: starting
    // it over would only say the sign-off again.
    // In the big show Next goes to the next part, or straight into the one that is on its way.
    skip() {
      pay();
      if (big && now.part && now.at === 'between') { hurried = true; wake?.(); }
      else if (big && now.part) { passOver(now.part); straight = true; begin(false); }
      else if (now.cold) { hurried = true; wake?.(); }
      else if (now.at === 'signoff') { abort?.abort(); set({ at: 'idle' }); }
      else if (now.at !== 'off' && now.at !== 'idle') begin(false);
    },
    // Straight to one part of the big show, or past them all to goodnight.
    jump(id) {
      if (!big?.outline || big.only || now.at === 'off') return false;
      pay();
      const { parts } = rundown(), to = id === 'end' ? parts.length : parts.findIndex(p => p.id === id);
      if (to < 0) return false;
      keep();
      parts.forEach((p, i) => {
        const mark = i < to ? 'add' : 'delete';
        p.beats.forEach(b => big.told[mark](lineKey(p, b)));
        if (p.story) seen[mark](p.story.id);
      });
      straight = to < parts.length;
      begin(false);
      return true;
    },
    stop() { abort?.abort(); usual(); keep(); queue = queue.filter(x => x.justIn); set(OFF); },
    // Another family: nothing that was waiting is theirs.
    forget() { abort?.abort(); usual(); current = null; queue = []; counted(); set(OFF); },
  };
}

function sleep(ms, signal) {
  return new Promise(resolve => { const t = setTimeout(resolve, ms); signal?.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true }); });
}
