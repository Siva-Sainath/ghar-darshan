import test from 'node:test';
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { FAMILIES, familyOf, customFamily } from '../src/core/families.js';
import { added } from '../src/core/factcheck.js';
import { stiff } from '../src/core/plain.js';
import { mayAir } from '../src/core/bulletin.js';
import { peopleIn } from '../src/core/feed.js';
import { PRANKS, checkPicture, picturesFor } from '../src/core/share.js';
import { LOOK } from '../src/art/people.js';
import { programmeFor } from '../src/core/programmes.js';
import { VOICE_FOR } from '../src/core/director.js';
import { SMALL_COPIES } from '../src/ui/photo.js';

const photos = new URL('../public/photos/', import.meta.url);
const credits = readFileSync(new URL('CREDITS.txt', photos), 'utf8');
const all = FAMILIES.map(f => familyOf(f.id));

test('every photo named in the data is there and credited', () => {
  for (const f of all) for (const x of [...f.stories, ...f.tapes, ...f.memories, ...f.pictures]) {
    if (!x.photo) continue;
    assert.ok(existsSync(new URL(x.photo, photos)), x.photo);
    assert.match(credits, new RegExp(`^${x.photo.replace('.', '\\.')}: .+licence .+\\n\\s+https://`, 'm'), x.photo);
  }
});

// The Raichand lines are held to the same rules in newsroom.test.js and plain.test.js, with their own allowances.
test('every story of the other families says only what was sent, the way a person would', () => {
  for (const f of all.filter(f => f.id !== 'raichand')) {
    const names = f.people.map(p => p.name);
    for (const s of f.stories) {
      const lines = [s.headline, s.anchor, s.sidekick].filter(Boolean);
      assert.deepStrictEqual(added(lines.join('. '), s.source, names), [], s.id);
      for (const line of lines) assert.deepStrictEqual(stiff(line), [], `${s.id}: ${line}`);
    }
  }
});

test('every memory has real people, says only what was remembered, and asks someone who was there', () => {
  for (const f of all) {
    assert.ok(f.memories.length >= 3, f.id);
    for (const m of f.memories) {
      for (const id of m.people) assert.ok(f.people.some(p => p.id === id), `${m.id} ${id}`);
      assert.ok(f.people.some(p => p.id !== f.you && m.people.includes(p.id) && m.ask.includes(p.name)), `${m.id}: ${m.ask}`);
      assert.ok(m.photo, m.id);
      if (f.id === 'raichand') continue;
      for (const line of [m.title, ...m.tell, m.found]) assert.deepStrictEqual(stiff(line).filter(p => !p.startsWith('starts')), [], `${m.id}: ${line}`);
      assert.deepStrictEqual(added(m.tell.join(' '), m.source, f.people.map(p => p.name)), [], m.id);
    }
  }
});

test('pictures and pranks go between real people and keep surprises', () => {
  for (const f of all) {
    const ids = f.people.map(p => p.id);
    assert.ok(f.pictures.length >= 4 && f.pictures.length <= 10, f.id);
    assert.strictEqual(f.pictures.filter(p => p.about === 'moti').length, 2, f.id);
    assert.strictEqual(f.pictures.filter(p => p.to === f.you).length, 1, f.id);
    for (const p of f.pictures) {
      assert.ok(ids.includes(p.from) && (p.to === 'all' || ids.includes(p.to)) && p.from !== p.to, p.id);
      assert.ok(p.at <= Date.now() && checkPicture({ ...p, people: f.people }).ok, p.id);
      if (p.to === 'all') for (const id of peopleIn(p.words, f.people, p.from)) if (id !== p.from) assert.ok(p.hide.includes(id), `${p.id} shows ${id}`);
      for (const s of p.said) assert.ok(ids.includes(s.from) && ['love', 'laugh', 'proud', 'more'].includes(s.kind), p.id);
    }
    assert.ok(picturesFor(f.pictures, f.you).length, f.id);
    assert.strictEqual(f.pranks.length, 1, f.id);
    for (const p of f.pranks) assert.ok(PRANKS[p.kind] && ids.includes(p.from) && p.to === f.you && p.from !== p.to, p.id);
  }
  const own = familyOf('own', customFamily({ name: 'The Raos', home: 'south', city: 'Kochi', you: { name: 'Ravi', sex: 'm' }, people: [{ id: 'a', name: 'Sita', is: 'mother' }] }));
  assert.deepStrictEqual([own.pictures, own.pranks], [[], []]);
});

// The Raichands have old album tapes too, which wear the album look instead of a programme.
test('every story of the other families has a programme of its own, with a voice', () => {
  for (const f of all.filter(f => f.id !== 'raichand')) {
    const shows = [...new Set(f.stories.map(s => s.show))];
    assert.ok(shows.length >= 4, `${f.id} has ${shows.length} programmes: ${shows}`);
    for (const show of shows) {
      assert.ok(programmeFor(show), `${f.id}: no programme for ${show}`);
      assert.ok(VOICE_FOR[show], `${f.id}: no voice for ${show}`);
    }
  }
});

test('each viewer has five stories or more to watch', () => {
  for (const f of all) {
    const mine = f.stories.filter(s => mayAir(s, [f.you], f.people, {}));
    assert.ok(mine.length >= 5, `${f.id} ${mine.length}`);
  }
});

test('every story has a comic sticker of four words or fewer', () => {
  for (const f of all) for (const s of f.stories) assert.ok(s.gag && s.gag.trim().split(/\s+/).length <= 4, `${s.id}: ${s.gag}`);
});

test('everyone in a sample family has a drawing', () => {
  for (const f of all) for (const c of f.cast(f.you)) assert.ok(LOOK[c.id], `${f.id} ${c.member}`);
});

test('a series airs in order, with every part and one title', () => {
  const bySeries = new Map();
  for (const f of all) for (const s of f.stories) if (s.series) bySeries.set(`${f.id}:${s.series.title}`, [...(bySeries.get(`${f.id}:${s.series.title}`) ?? []), s]);
  assert.strictEqual(bySeries.size, 3);
  for (const [name, parts] of bySeries) {
    assert.deepStrictEqual(parts.map(s => s.series.part), parts.map((_, i) => i + 1), name);
    for (const s of parts) {
      assert.strictEqual(s.series.of, parts.length, s.id);
      assert.ok(s.people.includes(s.by), `${s.id}: sent by someone who was there`);
    }
  }
});

// A JPEG says how big it is in its first frame header.
const sizeOf = file => {
  const b = readFileSync(new URL(file, photos));
  for (let i = 2; i + 9 < b.length; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  throw new Error(`${file}: not a JPEG`);
};
// Photos that fill the screen should be large. These are not, and this is why.
const UNDER_SIZE = {
  'marathon.jpg': 'Flickr offers the original to signed-in people only',
  'mehndi.jpg': 'the copy kept here is 960 pixels, as it came',
  'kite-stuck.jpg': 'Flickr offers 1024 pixels without signing in',
  'mishti.jpg': 'Flickr offers 1024 pixels without signing in',
  'pickle.jpg': 'Wikimedia Commons refused a larger download (too many requests)',
  'london-rain.jpg': 'Wikimedia Commons refused a larger download (too many requests)',
};

test('every Raichand story has a large enough photo of its own, credited', () => {
  for (const s of all.find(f => f.id === 'raichand').stories) {
    assert.ok(s.photo, `${s.id} has no photo`);
    assert.ok(s.sample, `${s.id}: the photo is not marked as a sample`);
    assert.ok(existsSync(new URL(s.photo, photos)), s.photo);
    assert.match(credits, new RegExp(`^${s.photo.replace('.', '\\.')}: .+licence .+\\n\\s+https://`, 'm'), s.photo);
    // The walls and the small set use a small copy, so the door does not fetch the large one.
    assert.ok(SMALL_COPIES.has(s.photo) && existsSync(new URL(`small/${s.photo}`, photos)), `${s.photo} has no small copy`);
    if (!UNDER_SIZE[s.photo]) assert.ok(Math.max(...sizeOf(s.photo)) >= 1200, `${s.photo} is ${sizeOf(s.photo).join('x')}`);
  }
});

test('the Raichand stories range over eight topics or more, and none is in more than half of them', () => {
  const { stories } = familyOf('raichand'), count = {};
  for (const s of stories) for (const t of s.topics) count[t] = (count[t] ?? 0) + 1;
  assert.ok(Object.keys(count).length >= 8, Object.keys(count).join());
  for (const [topic, n] of Object.entries(count)) assert.ok(n <= stories.length / 2, `${topic}: ${n} of ${stories.length}`);
});
