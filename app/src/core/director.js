// The only owner of what is on air and of sound. Screens read its state and call its methods.
import { mayAir, relatedTape } from './bulletin.js';
import { episodeFor } from './episode.js';

export const VOICE_FOR = { cricket: 'bunty', truck: 'bunty', matchbox: 'bunty', topper: 'bunty', missing: 'bunty', board: 'station', card: 'station', tape: 'album', tender: 'tara', pets: 'bunty', farm: 'station', music: 'album', tech: 'bunty', house: 'station' };
const OFF = { at: 'off', story: null, beat: null, line: '', speaker: null, justIn: false, tape: null, why: '', reaction: null, own: null };

export function createDirector({ say, cue = () => {}, context, wait = sleep }) {
  // context() returns { audience, members, stories, tapes, state, desk, onAired } fresh every time.
  let now = OFF, abort = null, seen = new Set(), queue = [], usedTapes = [], aired = [], only = false;
  const listeners = new Set();
  const set = patch => { now = { ...now, ...patch }; listeners.forEach(f => f()); };
  const allowed = story => { const c = context(); return mayAir(story, c.audience, c.members, c.state); };

  async function line(text, speaker, audio, signal, tongue) {
    set({ line: text, speaker });
    const c = context(), pace = c.members.find(m => m.id === c.audience[0]).prefs.pace;
    await say({ text, role: speaker, audio, pace, tongue }, signal);
    signal.throwIfAborted();
    set({ speaker: null });
  }
  const pause = async (ms, signal) => { await wait(ms, signal); signal.throwIfAborted(); };

  async function tell(story, why, justIn, signal, short) {
    const c = context();
    if (justIn && story.show !== 'tender') {
      set({ at: 'justin', story, beat: null, justIn, why });
      cue('whistle');
      await pause(1900, signal);
      await line(c.desk.justin.text, 'tara', c.desk.justin.audio, signal, c.desk.justin.tongue);
    } else {
      set({ at: 'between', story: null, beat: null, speaker: null });
      if (story.show !== 'tender') cue('wipe');
      await pause(story.show === 'tender' ? 1200 : 600, signal);
    }
    // The sender in their own voice, in this person's language, is made while Tara is still talking.
    const own = story.clip && c.own ? c.own(story) : null;
    // Told in the language and the family words of whoever is watching.
    story = await (c.told?.(story) ?? story);
    signal.throwIfAborted();
    if (!allowed(story)) return;
    set({ at: 'story', story, beat: 'headline', justIn, why, line: story.headline, tape: null, reaction: null, own: null });
    await pause(1100, signal);
    set({ beat: 'anchor' });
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

  async function run(opening, signal) {
    try {
      let c = context(), short = false;
      if (opening) {
        set({ ...OFF, at: 'open' });
        cue('open');
        await pause(2600, signal);
        c.prepare?.(episodeFor(c.audience, c.stories, c.members, c.state).items.map(x => x.story));
        await line(c.desk.open.text, 'tara', c.desk.open.audio, signal, c.desk.open.tongue);
      }
      for (;;) {
        c = context();
        const list = episodeFor(c.audience, c.stories, c.members, c.state).items;
        const urgent = queue.shift();
        const item = urgent
          ? { story: urgent.story, why: urgent.justIn ? 'Just in from the family chat' : list.find(x => x.story.id === urgent.story.id)?.why ?? 'You asked for it' }
          : only ? null : list.find(x => !seen.has(x.story.id));
        if (!item) break;
        short = list.some(x => x.short);
        seen.add(item.story.id);
        if (!allowed(item.story)) continue;
        await tell(item.story, item.why, Boolean(urgent?.justIn), signal, short);
      }
      // The old tape waits for a longer evening.
      if (!only && !short) await replay(signal);
      c = context();
      const desk = seen.size ? c.desk.end : c.desk.none;
      set({ ...OFF, at: 'signoff' });
      await line(desk.text, 'tara', desk.audio, signal, desk.tongue);
      set({ at: 'idle' });
    } catch (e) { if (!signal.aborted) throw e; }
  }

  function begin(opening) { abort?.abort(); abort = new AbortController(); return run(opening, abort.signal); }

  return {
    subscribe: f => (listeners.add(f), () => listeners.delete(f)),
    get: () => now,
    start() { seen = new Set(); queue = []; usedTapes = []; aired = []; only = false; return begin(true); },
    // A story that just arrived. It interrupts, and is refused if this audience may not see it.
    breaking(story) {
      if (!allowed(story)) return false;
      queue.push({ story, justIn: true });
      only = false;
      if (now.at === 'idle' || now.at === 'signoff' || now.at === 'story' || now.at === 'replay') begin(false);
      return true;
    },
    // Somebody's own story, just sent, is the whole show: the ending follows it (`last`).
    play(story, { justIn = false, last = justIn } = {}) { if (!allowed(story)) return false; queue = [{ story, justIn }]; only = last; begin(false); return true; },
    // Next during the sign-off ends the news. Starting it over would only say the sign-off again.
    skip() { if (now.at === 'signoff') { abort?.abort(); set({ at: 'idle' }); } else if (now.at !== 'off' && now.at !== 'idle') begin(false); },
    stop() { abort?.abort(); queue = []; set(OFF); },
  };
}

function sleep(ms, signal) {
  return new Promise(resolve => { const t = setTimeout(resolve, ms); signal?.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true }); });
}
