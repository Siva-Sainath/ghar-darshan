import test from 'node:test';
import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { familyOf } from '../src/core/families.js';
import { createDirector } from '../src/core/director.js';
import { rundownFor } from '../src/core/rundown.js';
import special from '../src/data/special.json' with { type: 'json' };

const f = familyOf('raichand'), everyone = f.people.map(p => p.id);
const sent = (id, by = 'dadi') => ({ id, by, people: [by], topics: ['food'], show: 'matchbox', headline: id, anchor: `${id}.`, ask: '', audio: {}, source: `${id} words`, sent: true });
const tick = () => new Promise(r => setImmediate(r));

// A house with a clock of its own: speech is fourteen letters a second, and every wait passes at once.
function house({ viewer = 'rahul', stories = f.stories, wait, say, waits, silent, members = f.people } = {}) {
  const h = { clock: 0, said: [], states: [], audience: [viewer], state: { yes: {}, off: [] }, sent: [], parts: new Map() };
  const director = createDirector({
    say: say ?? (async line => { h.said.push(line); h.clock += (line.text.length / 14) * 1000; }),
    wait: wait ?? (async ms => { h.clock += ms; await tick(); }),
    context: () => ({ audience: h.audience, members, stories, samples: stories, sent: h.sent, tapes: f.tapes, state: h.state, desk: f.desk, waits, silent }),
  });
  director.subscribe(() => h.states.push({ ...director.get(), clock: h.clock }));
  h.director = director;
  h.until = async (what, turns = 20000) => { for (let i = 0; i < turns; i++) { if (what(director.get())) return; await tick(); } assert.fail(`never came: ${JSON.stringify(h.said.map(s => s.text).slice(-4))}`); };
  h.ended = () => h.until(s => s.at === 'idle');
  h.texts = () => h.said.map(s => s.text);
  h.partsSeen = () => h.states.filter(s => s.part).map(s => s.part.id).filter((x, i, all) => all.indexOf(x) === i);
  return h;
}
const script = viewer => rundownFor(special, { audience: [viewer], members: f.people, stories: f.stories });
const spoken = viewer => script(viewer).parts.filter(p => p.kind !== 'cold').flatMap(p => p.beats.map(b => b.text));
const at = (part, beat) => s => s.part?.id === part && (beat === undefined || s.beat === beat);
// Stops on a line until the test lets it be said.
function gated() {
  const g = { said: [], stop: null };
  let held = null;
  g.say = (line, signal) => new Promise(done => {
    g.said.push(line.text);
    if (g.stop && line.text.startsWith(g.stop)) { held = done; signal.addEventListener('abort', done); } else done();
  });
  g.go = () => { g.stop = null; held?.(); };
  return g;
}

// Lines rewritten since the last recording have no audio yet, and are waiting for `node scripts/record-live.mjs`.
// Until then the show reads them live, so this is marked to do rather than passing quietly.
const showLines = [special.end, ...special.parts.flatMap(p => [p, p.instead]).filter(p => p && p.kind !== 'cold').flatMap(p => p.beats)];
const waiting = showLines.filter(b => b.audio === null).length;
test('every line of the show is recorded', { todo: waiting ? `${waiting} rewritten lines wait for node scripts/record-live.mjs` : false }, () => {
  for (const b of showLines) assert.ok(b.audio && existsSync(new URL(`../public/audio/${b.audio}.mp3`, import.meta.url)), b.text);
});

test('every viewer hears their own version from start to end, in order, each line once', async () => {
  for (const viewer of everyone) {
    const h = house({ viewer, members: f.people.map(p => ({ ...p, prefs: { ...p.prefs, comedy: true } })) });
    h.director.special(special);
    await h.ended();
    assert.deepStrictEqual(h.texts(), [...spoken(viewer), special.end.text], viewer);
    assert.deepStrictEqual(h.partsSeen(), script(viewer).parts.map(p => p.id), viewer);
    assert.strictEqual(h.director.get().heldBack, ['rahul', 'yash'].includes(viewer), viewer);
    assert.strictEqual(h.director.get().special, true);
  }
});

test('the state says who is on the line, who is speaking and where in the part we are', async () => {
  const g = gated(), h = house({ say: g.say });
  g.stop = 'Hello?';
  h.director.special(special);
  await h.until(() => g.said.some(t => t.startsWith('Hello?')));
  const now = h.director.get();
  assert.deepStrictEqual([now.at, now.onLine, now.beat, now.line], ['part', 'yash', 1, 'Hello? Hello? Is this thing on?']);
  assert.strictEqual(now.speaker, 'yash');
  g.go();
  await h.ended();
  const cold = h.states.find(s => s.cold === 'message');
  assert.deepStrictEqual([cold.at, cold.story.id, cold.part.id], ['cold', 'laddoo-1', 'cold']);
});

test('the quiet part is told slowly and with no sting, and recordings are used where there are any', async () => {
  const cues = [], h = house();
  h.director.special(special);
  await h.ended();
  assert.ok(h.said.filter(s => s.text.startsWith('He was in Bombay')).every(s => s.pace === 'slow'));
  assert.strictEqual(h.said.find(s => s.text.startsWith('And now, the family weather')).audio, 'big-weather-1-2508af');
});

test('a presenter turned off takes their line with them, and so does comedy off', async () => {
  const off = house({ silent: ['bunty'] });
  off.director.special(special);
  await off.ended();
  assert.ok(!off.said.some(s => s.role === 'bunty'));
  const yash = house({ viewer: 'nandini', members: f.people.map(p => ({ ...p, prefs: { ...p.prefs, comedy: false } })) });
  yash.director.special(special);
  await yash.ended();
  assert.ok(!yash.texts().some(t => t.startsWith('Attention please') || t.startsWith('Ten kilometres! She')));
});

test('news breaking in between parts is told, and the show carries on from the next line', async () => {
  const g = gated(), h = house({ say: g.say });
  g.stop = 'It’s on, Yash ji';
  h.director.special(special);
  await h.until(() => g.said.some(t => t.startsWith('Yes, we can hear')));
  assert.ok(h.director.breaking(sent('m-a')));
  g.stop = null;
  await h.ended();
  const i = g.said.indexOf('m-a.');
  assert.ok(i > 0 && g.said.includes(f.desk.justin.text));
  // The line it cut across is said again, in full, and nothing before it.
  assert.ok(g.said.slice(i).includes('Yes, we can hear you. We wanted to ask about the laddoos.'));
  assert.ok(!g.said.slice(i).includes('Hello? Hello? Is this thing on?'));
  for (const text of spoken('rahul').filter(t => !t.startsWith('Yes, we can hear'))) if (!text.startsWith('One person')) assert.strictEqual(g.said.filter(x => x === text).length, 1, text);
});

test('news that arrives once the family has sent it is told once', async () => {
  const g = gated(), h = house({ say: g.say }), story = sent('m-a');
  g.stop = 'Checking them for what?';
  h.director.special(special);
  await h.until(() => g.said.includes('Checking them for what?'));
  h.sent = [story];
  h.director.breaking(story);
  g.stop = null;
  await h.ended();
  assert.strictEqual(g.said.filter(x => x === 'm-a.').length, 1);
});

test('news someone else sent follows the teases, and you are still asked for yours', async () => {
  const h = house();
  h.sent = [sent('m-a')];
  h.director.special(special);
  await h.ended();
  const t = h.texts();
  assert.ok(t.indexOf('m-a.') > t.indexOf('I’m Tara. Welcome to Ghar Darshan.') && t.indexOf('m-a.') < t.indexOf(spoken('rahul')[5]));
  assert.ok(t.some(x => x.startsWith('One person')));
});

test('Next goes to the next part, never a line at a time', async () => {
  const g = gated(), h = house({ say: g.say });
  h.director.special(special);
  assert.strictEqual(h.director.get().at, 'open');
  await h.until(s => s.at === 'cold');
  g.stop = 'Tonight.';
  h.director.skip();
  await h.until(() => g.said.length);
  assert.strictEqual(h.director.get().part.id, 'teases');
  g.stop = 'Last night';
  h.director.skip();
  await h.until(at('case'));
  g.go();
  await h.ended();
  assert.strictEqual(g.said.filter(t => t.startsWith('Poo tries')).length, 0);
});

test('Next on the way into a part goes into that part, not past it', async () => {
  const g = gated(), h = house({ say: g.say, wait: ms => (ms === 1400 ? new Promise(() => {}) : tick()) });
  h.director.special(special);
  await h.until(s => s.at === 'between' && s.part.id === 'teases');
  g.stop = 'Tonight.';
  h.director.skip();
  await h.until(() => g.said.length);
  assert.ok(g.said[0].startsWith('Tonight,'));
  // And Next on a part that is being told lands on the next one with no way in to sit through.
  g.stop = 'Last night';
  h.director.skip();
  await h.until(() => g.said.some(t => t.startsWith('Last night')));
});

test('Next on a story that broke in goes back to the show, not past a part', async () => {
  const g = gated(), h = house({ say: g.say });
  g.stop = 'Checking them for what?';
  h.director.special(special);
  await h.until(() => g.said.includes('Checking them for what?'));
  g.stop = 'm-a.';
  h.director.breaking(sent('m-a'));
  await h.until(() => g.said.includes('m-a.'));
  g.stop = null;
  h.director.skip();
  await h.ended();
  assert.strictEqual(g.said.filter(x => x === 'Checking them for what?').length, 2);
  assert.strictEqual(g.said.filter(x => x === 'm-a.').length, 1);
});

test('each line is checked again just before it is said', async () => {
  const g = gated(), h = house({ say: g.say });
  g.stop = 'And now, the family weather';
  h.director.special(special);
  await h.until(() => g.said.some(t => t.startsWith('And now, the family weather')));
  h.state = { off: ['special-sport'] };
  g.go();
  await h.ended();
  assert.ok(!g.said.some(t => t.startsWith('Ten kilometres! She') || t.startsWith('I ran ten kilometres')));
});

test('whoever has been watching stays unnamed, even after someone takes another seat', async () => {
  const g = gated(), h = house({ say: g.say });
  g.stop = 'Checking them for what?';
  h.director.special(special);
  await h.until(() => g.said.includes('Checking them for what?'));
  h.audience = ['dadi'];
  g.go();
  await h.ended();
  assert.ok(!g.said.some(t => /nine laddoos in a box/.test(t)));
  // Asked for again from that seat, it is Dadi’s own show.
  g.said.length = 0;
  h.director.special(special);
  await h.ended();
  assert.ok(g.said.some(t => /nine laddoos in a box/.test(t)));
});

test('your turn waits eight seconds, or until told to go on', async () => {
  const timers = [], h = house({ wait: (ms, signal) => (ms === 8000 ? new Promise(done => timers.push(done)) : tick()) });
  h.director.special(special);
  await h.until(s => s.turn === 'open' && s.speaker === null && timers.length);
  assert.strictEqual(h.director.get().part.id, 'turn');
  h.director.goOn();
  await h.ended();
  assert.ok(h.texts().some(t => t.startsWith('And now, the family weather')));
  timers.length = 0;
  h.director.special(special);
  await h.until(() => timers.length);
  timers[0]();
  await h.ended();
});

test('held open, your turn does not run out, and news from elsewhere waits', async () => {
  const timers = [], h = house({ wait: (ms, signal) => (ms === 8000 ? new Promise(done => timers.push(done)) : tick()) });
  h.director.special(special);
  await h.until(() => timers.length);
  assert.ok(h.director.hold());
  assert.strictEqual(h.director.get().turn, 'held');
  timers[0]();
  assert.ok(h.director.breaking(sent('m-a')));
  for (let i = 0; i < 20; i++) await tick();
  assert.strictEqual(h.director.get().part.id, 'turn');
  assert.ok(!h.texts().includes('m-a.'));
  h.director.goOn();
  await h.ended();
  assert.ok(h.texts().indexOf('m-a.') < h.texts().findIndex(t => t.startsWith('And now, the family weather')));
  assert.strictEqual(h.director.hold(), false, 'only during your turn');
});

test('what you send in your turn breaks in, and the show carries on after it', async () => {
  const timers = [], h = house({ wait: (ms, signal) => (ms === 8000 ? new Promise(done => timers.push(done)) : tick()) });
  h.director.special(special);
  await h.until(() => timers.length);
  h.director.hold();
  h.director.play(sent('m-a'), { justIn: true });
  await h.ended();
  const t = h.texts();
  assert.ok(t.indexOf('m-a.') < t.findIndex(x => x.startsWith('And now, the family weather')));
  assert.strictEqual(t.filter(x => x.startsWith('One person')).length, 1);
  assert.strictEqual(t.filter(x => x === special.end.text).length, 1);
});

test('someone who likes no hurry moves from part to part with Next', async () => {
  const h = house({ waits: true, wait: ms => (ms > 1e8 ? new Promise(() => {}) : tick()) });
  h.director.special(special);
  await h.until(() => h.texts().includes('I’m Tara. Welcome to Ghar Darshan.'));
  for (let i = 0; i < 50; i++) await tick();
  assert.strictEqual(h.director.get().part.id, 'teases');
  h.director.skip();
  await h.until(() => h.texts().includes('Umm, I can’t really say. He’s sitting right behind me.'));
});

test('stop ends it, watch tells only what arrived, start is the usual evening, forget clears it', async () => {
  const g = gated(), h = house({ say: g.say });
  g.stop = 'Checking them for what?';
  h.director.special(special);
  await h.until(() => g.said.includes('Checking them for what?'));
  h.director.stop();
  assert.strictEqual(h.director.get().at, 'off');
  h.director.breaking(sent('m-a'));
  g.said.length = 0;
  g.stop = null;
  assert.ok(h.director.watch());
  await h.ended();
  assert.deepStrictEqual(g.said, [f.desk.justin.text, 'm-a.', f.desk.end.text]);
  g.said.length = 0;
  h.director.special(special);
  h.director.start();
  await h.ended();
  assert.ok(!h.director.get().special && g.said[0] === f.desk.open.text);
  h.director.special(special);
  h.director.forget();
  for (let i = 0; i < 20; i++) await tick();
  assert.strictEqual(h.director.get().at, 'off');
});

test('the script may arrive later, and if it cannot, the usual evening is told', async () => {
  const h = house();
  h.director.special(Promise.resolve(special));
  await h.ended();
  assert.ok(h.director.get().special);
  h.said.length = 0;
  h.director.special(Promise.resolve(null));
  await h.ended();
  assert.strictEqual(h.texts()[0], f.desk.open.text);
});

// Timed from Rahul’s seat. Others are shorter by what is about them.
test('the big show takes about three minutes', async () => {
  for (const viewer of everyone) {
    const h = house({ viewer });
    h.director.special(special);
    await h.ended();
    // Each stretch belongs to the part that was on the air when it began.
    const spent = new Map();
    let part = 'cold', from = 0;
    for (const s of h.states) {
      const next = s.at === 'signoff' || s.at === 'idle' ? 'end' : s.part?.id ?? part;
      if (next !== part) { spent.set(part, (spent.get(part) ?? 0) + s.clock - from); part = next; from = s.clock; }
    }
    spent.set(part, (spent.get(part) ?? 0) + h.clock - from);
    const total = h.clock / 1000;
    console.log(`# ${viewer}: ${total.toFixed(0)} s. ${[...spent].map(([id, ms]) => `${id} ${(ms / 1000).toFixed(1)}`).join(', ')}`);
    assert.ok(total >= (viewer === 'rahul' ? 160 : 110) && total <= 240, `${viewer}: ${total}`);
  }
});

// ---- the viewer's part: your turn, another seat, the dots and the peek

// What the page does when your own news is told from another seat: sit there, tell it, come back.
async function sentFromAnotherSeat({ seat = 'dadi', news = sent('m-mine', 'rahul'), during } = {}) {
  const g = gated(), h = house({ say: g.say });
  g.stop = 'One person';
  h.director.special(special);
  await h.until(() => g.said.some(t => t.startsWith('One person')));
  h.director.hold();
  h.audience = [seat];
  h.after = 0;
  g.stop = `${news.id}.`;
  h.director.play(news, { justIn: true, after: () => { h.after++; h.audience = ['rahul']; } });
  await h.until(() => g.said.includes(`${news.id}.`));
  during?.(h);
  g.go();
  return { g, h };
}

test('your own news is told from another seat, then you have your seat back and the show is still yours', async () => {
  const { g, h } = await sentFromAnotherSeat();
  await h.ended();
  assert.strictEqual(h.after, 1);
  assert.strictEqual(h.audience[0], 'rahul');
  // Dadi's part is still told: sitting there for a moment did not make her a viewer.
  assert.ok(g.said.some(t => t.startsWith('He was in Bombay')));
  assert.ok(!g.said.some(t => /nine laddoos in a box/.test(t)));
  assert.strictEqual(g.said.filter(t => t === 'm-mine.').length, 1);
  assert.strictEqual(h.director.get().heldBack, true);
});

test('news about you that arrives while you are in another seat is never told to you', async () => {
  const about = { ...sent('m-about', 'nandini'), people: ['nandini', 'rahul'] };
  const { g, h } = await sentFromAnotherSeat({ during: h => h.director.breaking(about) });
  await h.ended();
  assert.ok(!g.said.includes('m-about.'));
});

test('Next, Stop or a dot while your own news is told gives your seat back at once', async () => {
  for (const leave of [d => d.skip(), d => d.stop(), d => d.jump('weather'), d => d.special(special), d => d.start(), d => d.forget()]) {
    const { h } = await sentFromAnotherSeat({ during: h => { leave(h.director); assert.strictEqual(h.after, 1); } });
    for (let i = 0; i < 30; i++) await tick();
    assert.strictEqual(h.after, 1);
    h.director.stop();
  }
});

test('someone who likes no hurry has their turn until they choose, and Later carries the show on', async () => {
  const h = house({ waits: true, wait: ms => (ms > 1e8 ? new Promise(() => {}) : tick()) });
  h.director.special(special);
  await h.until(() => h.director.get().outline);
  h.director.jump('turn');
  await h.until(s => s.turn === 'open' && s.speaker === null);
  for (let i = 0; i < 50; i++) await tick();
  assert.strictEqual(h.director.get().part.id, 'turn');
  h.director.goOn();
  await h.until(() => h.texts().some(t => t.startsWith('And now, the family weather')));
});

test('Later while Tara is still asking moves on at once', async () => {
  const g = gated(), h = house({ say: g.say });
  g.stop = 'One person';
  h.director.special(special);
  await h.until(s => s.turn === 'open' && s.speaker === 'tara');
  h.director.goOn();
  await h.until(() => g.said.some(t => t.startsWith('And now, the family weather')));
  assert.strictEqual(g.said.filter(t => t.startsWith('One person')).length, 1);
});

test('the dots are the parts you may see, and no other part is named', async () => {
  for (const viewer of ['rahul', 'dadi', 'yash']) {
    const g = gated(), h = house({ viewer, say: g.say });
    g.stop = 'Tonight';
    h.director.special(special);
    await h.until(() => g.said.length);
    const want = script(viewer).parts.map(p => p.id);
    assert.deepStrictEqual(h.director.get().outline.map(p => p.id), want, viewer);
    assert.ok(h.director.get().outline.every(p => p.title), viewer);
    assert.strictEqual(want.includes('secret'), viewer === 'dadi');
  }
});

test('a dot jumps to its part, forwards and back, and the end dot goes to goodnight', async () => {
  const g = gated(), h = house({ say: g.say });
  g.stop = 'Tonight';
  h.director.special(special);
  await h.until(() => g.said.length);
  g.stop = 'And now, the family weather';
  assert.ok(h.director.jump('weather'));
  await h.until(at('weather'));
  g.stop = 'Last night';
  assert.ok(h.director.jump('case'));
  await h.until(() => g.said.some(t => t.startsWith('Last night')));
  assert.strictEqual(h.director.get().part.id, 'case');
  assert.strictEqual(h.director.jump('secret'), false, 'no such part for you');
  g.stop = special.end.text;
  assert.ok(h.director.jump('end'));
  await h.until(s => s.at === 'signoff');
  assert.strictEqual(h.director.get().heldBack, true);
});

test('the peek tells only the hidden part, and nothing that arrives is told during it', async () => {
  const g = gated(), h = house({ viewer: 'dadi', say: g.say });
  h.sent = [sent('m-a', 'nandini')];
  g.stop = 'Dadu has packed';
  h.director.special(special, { only: 'secret' });
  await h.until(() => g.said.length);
  h.director.breaking({ ...sent('m-about', 'nandini'), people: ['rahul'] });
  g.stop = null;
  g.go();
  await h.ended();
  const secret = script('dadi').parts.find(p => p.id === 'secret').beats.map(b => b.text);
  assert.deepStrictEqual(g.said, secret);
  assert.strictEqual(h.director.get().special, true);
  assert.strictEqual(h.director.get().heldBack, false);
});
