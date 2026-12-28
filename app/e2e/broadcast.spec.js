// The first seconds, and the message that stays in the picture.
import { test, expect } from '@playwright/test';
import { ask } from './dock.js';
import raichand from '../src/data/raichand.json' with { type: 'json' };
import special from '../src/data/special.json' with { type: 'json' };

// The first evening on a device opens the big show, with Krish's message. Lines are read from the script itself, so
// rewriting the show does not break these.
const line = (id, n) => special.parts.find(p => p.id === id).beats[n - 1].text;
const FIRST = line('cold', 1);
const button = (page, name) => page.getByRole('button', { name }).first();
const tv = page => page.locator('.tvfull canvas.news');
const day = n => new Date(Date.parse('2026-12-26T19:00:00+05:30') + n * 86400_000);
let errors;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(day(0));
  await page.goto('/');
});
test.afterEach(() => expect(errors).toEqual([]));

// A device that has had its first evening, so the short one is told.
const pastTheFirst = async page => {
  await page.evaluate(() => localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })));
  await page.reload();
};
const fromTheDoor = async page => {
  await button(page, /Watch tonight/).click();
  await expect(page.locator('.cold-bubble')).toBeVisible();
};

test('the first evening opens the big show: Krish’s message as sent, then tonight’s four pictures', async ({ page }, info) => {
  await fromTheDoor(page);
  await expect(page.locator('.cold-words')).toHaveText(FIRST);
  await expect(page.locator('.cold-who')).toContainText('Krish');
  await expect(page.locator('.cold-line')).toHaveText('Your family’s messages, told as the evening news.');
  // Said once to a screen reader, and nothing takes the focus.
  await expect(page.locator('.tvfull [role=status].sr-only')).toContainText(FIRST);
  expect(await page.evaluate(() => Boolean(document.activeElement.closest('.cold')))).toBe(false);
  const box = await page.locator('.cold-bubble').boundingBox(), { width, height } = page.viewportSize();
  expect(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, JSON.stringify(box)).toBe(true);
  await info.attach('cold', { body: await page.screenshot(), contentType: 'image/png' });
  await expect(page.getByText(line('teases', 1), { exact: false })).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.cold')).toHaveCount(0);
  await expect(tv(page)).toHaveAttribute('aria-label', /^Ghar Darshan\. TONIGHT\./);
  await expect(page.locator('.tvfull [role=status].sr-only')).toHaveText('');
});

test('Next goes a part at a time to the end, and Watch again is the big show once more', async ({ page }) => {
  await fromTheDoor(page);
  const parts = new Set();
  const again = page.getByRole('button', { name: 'Watch again' });
  await expect(async () => {
    const label = await tv(page).getAttribute('aria-label');
    for (const title of ['TONIGHT', 'CASE FILE', 'ON THE LINE', 'YOUR TURN', 'FAMILY WEATHER', 'SPORT', 'PICTURE ROUND', 'FROM HOME', 'CASE CLOSED']) if (label.includes(title)) parts.add(title);
    if (!(await again.isVisible())) await button(page, /^Next/).click({ timeout: 1000 });
    await page.waitForTimeout(1600);
    await expect(again).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 80_000, intervals: [100] });
  expect(parts.size, [...parts].join(', ')).toBe(9);
  await expect(page.getByText(special.end.text, { exact: false })).toBeVisible();
  await again.click();
  await expect(page.locator('.cold-words')).toHaveText(FIRST);
});

test('a tap, Next, Space or Escape leaves the message for what comes next', async ({ page }) => {
  const ways = {
    tap: () => page.mouse.click(page.viewportSize().width / 2, page.viewportSize().height / 3),
    next: () => button(page, /^Next/).click(),
    space: () => page.keyboard.press('Space'),
    escape: () => page.keyboard.press('Escape'),
  };
  for (const [way, skip] of Object.entries(ways)) {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await fromTheDoor(page);
    await skip();
    await expect(page.locator('.cold'), way).toHaveCount(0, { timeout: 1500 });
    await expect(tv(page), way).toHaveAttribute('aria-label', /^Ghar Darshan\. TONIGHT\./, { timeout: 4000 });
  }
});

test('the big show left halfway is still there next time, and once it has ended the short news is next', async ({ page }) => {
  const isWatched = () => page.evaluate(() => Boolean(JSON.parse(localStorage.getItem('ghar-device-v1') ?? '{}').watched));
  const again = async () => {
    await page.evaluate(() => localStorage.removeItem('ghar-darshan-v3'));
    await page.reload();
    await button(page, /Watch tonight/).click();
  };
  await fromTheDoor(page);
  await button(page, /^Next/).click();
  await expect(tv(page)).toHaveAttribute('aria-label', /^Ghar Darshan\. TONIGHT\./);
  // Closed by a reload, and then by Back.
  await again();
  expect(await isWatched(), 'after a reload').toBe(false);
  await expect(page.locator('.dots')).toBeVisible({ timeout: 15_000 });
  await button(page, /^Back/).click();
  await again();
  expect(await isWatched(), 'after Back').toBe(false);
  await page.getByRole('button', { name: /: CASE CLOSED$/ }).click({ timeout: 15_000 });
  await expect(async () => {
    if (!(await page.getByRole('button', { name: 'Watch again' }).isVisible())) await button(page, /^Next/).click({ timeout: 1000 });
    await expect(page.getByRole('button', { name: 'Watch again' })).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 30_000 });
  expect(await isWatched(), 'after the end').toBe(true);
});

test('the next evening is the short one, and Watch again goes straight to its news', async ({ page }) => {
  // The big show has been seen to its end, and one short evening is watched and left.
  await pastTheFirst(page);
  await fromTheDoor(page);
  await button(page, /^Next/).click();
  await button(page, /^Back/).click();
  // A visitor who has not made themselves at home yet meets the same door again.
  await page.evaluate(() => localStorage.removeItem('ghar-darshan-v3'));
  await page.reload();
  await button(page, /Watch tonight/).click();
  await expect(page.locator('.cold-words')).toBeVisible();
  await expect(page.locator('.cold-words')).not.toHaveText(FIRST);
  await button(page, /^Next/).click();
  const again = page.getByRole('button', { name: 'Watch again' });
  await expect(async () => {
    if (!(await again.isVisible())) await button(page, /^Next/).click({ timeout: 1000 });
    await expect(again).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 60_000, intervals: [300] });
  await again.click();
  await expect(tv(page)).toBeVisible();
  await page.waitForTimeout(400);
  await expect(page.locator('.cold')).toHaveCount(0);
});

test('with motion, the message flies and lands on the headline itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await pastTheFirst(page);
  await fromTheDoor(page);
  const landed = await page.evaluate(() => new Promise(done => {
    const look = () => {
      const bubble = document.querySelector('.cold.fly .cold-bubble'), flight = bubble?.getAnimations().find(a => a.effect.getKeyframes().some(k => k.transform?.includes('rotate(-5deg)')));
      if (!flight) return requestAnimationFrame(look);
      flight.pause();
      flight.currentTime = flight.effect.getTiming().duration * .86;
      const at = bubble.getBoundingClientRect(), canvas = document.querySelector('.tvfull canvas.news'), c = canvas.getBoundingClientRect(), h = JSON.parse(canvas.dataset.boxes).headline;
      done({ off: Math.hypot(at.x + at.width / 2 - (c.x + h.x + h.w / 2), at.y + at.height / 2 - (c.y + h.y + h.h / 2)), wider: at.width - h.w, taller: at.height - h.h, moves: [...new Set(flight.effect.getKeyframes().flatMap(k => Object.keys(k)))].filter(k => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)).sort() });
    };
    look();
  }));
  expect(landed.off).toBeLessThan(4);
  expect(landed.wider).toBeLessThan(2);
  expect(landed.taller).toBeLessThan(2);
  expect(landed.moves).toEqual(['opacity', 'transform']);
});

test('with less motion it only fades', async ({ page }) => {
  await pastTheFirst(page);
  await fromTheDoor(page);
  const seen = await page.evaluate(() => new Promise(done => {
    const look = () => {
      const layer = document.querySelector('.cold.fly');
      if (!layer) return requestAnimationFrame(look);
      done({ layer: getComputedStyle(layer).animationName, moving: document.getAnimations().filter(a => a.effect.target?.closest?.('.cold')).flatMap(a => a.effect.getKeyframes()).filter(k => k.transform && k.transform !== 'none').length, static: document.querySelectorAll('.tunein').length });
    };
    look();
  }));
  expect(seen).toEqual({ layer: 'cold-gone', moving: 0, static: 0 });
});

// Nothing of the bubble lies on anybody, on the photo, on the headline, on the answers or on a button.
const SIZES = [[390, 844], [360, 740], [1366, 768]];
async function clear(page, where) {
  const boxes = JSON.parse(await tv(page).getAttribute('data-boxes')), b = boxes.bubble, c = await tv(page).boundingBox();
  expect(b, `${where}: no bubble`).toBeTruthy();
  const at = { x: c.x + b.x, y: c.y + b.y, w: b.w, h: b.h };
  // While their photograph fills the picture it is behind everything, so the message lies over it.
  const full = boxes.photo && boxes.photo.w >= c.width - 1;
  const others = Object.entries(boxes).filter(([k]) => ['person', 'other', 'photo', 'headline', 'kicker', 'sample'].includes(k) && !(full && k === 'photo')).map(([k, o]) => [k, { x: c.x + o.x, y: c.y + o.y, w: o.w, h: o.h }]);
  for (const el of await page.locator('.tvfull header .btn, .cheers, .tvwords .choices .btn').all()) {
    const r = await el.boundingBox();
    if (r) others.push([await el.getAttribute('class'), { x: r.x, y: r.y, w: r.width, h: r.height }]);
  }
  // A pixel of rounding is not an overlap.
  const hits = others.filter(([, o]) => at.x < o.x + o.w - 1 && o.x < at.x + at.w - 1 && at.y < o.y + o.h - 1 && o.y < at.y + at.h - 1);
  expect(hits.map(([k, o]) => `${k} ${JSON.stringify(o)}`), `${where}: bubble ${JSON.stringify(at)}`).toEqual([]);
  const { width, height } = page.viewportSize();
  expect(at.x >= 0 && at.y >= 0 && at.x + at.w <= width && at.y + at.h <= height, `${where}: off screen ${JSON.stringify(at)}`).toBe(true);
}
const onAir = async page => {
  await expect.poll(async () => JSON.parse(await tv(page).getAttribute('data-boxes') ?? '{}').bubble ?? null, { timeout: 8000 }).not.toBeNull();
  await expect(page.locator('.cheers')).toBeVisible();
  await page.waitForTimeout(700);
};

test('the message stays in the picture and covers nothing, at three sizes', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'it brings its own sizes');
  test.setTimeout(240_000);
  for (const [width, height] of SIZES) for (let n = 0; n < 4; n++) {
    await page.setViewportSize({ width, height });
    await page.clock.setFixedTime(day(n));
    // The evenings after the first, which rotate.
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await pastTheFirst(page);
    await fromTheDoor(page);
    await button(page, /^Next/).click();
    const seen = new Set();
    for (let story = 0; story < 3; story++) {
      await expect.poll(async () => { const on = JSON.parse(await tv(page).getAttribute('data-boxes') ?? '{}').on; return Boolean(on && !['cold', 'desk'].includes(on) && !seen.has(on)); }, { timeout: 8000 }).toBe(true);
      await onAir(page);
      const { on } = JSON.parse(await tv(page).getAttribute('data-boxes'));
      seen.add(on);
      await clear(page, `${width}x${height} day ${n} ${on}`);
      if (story < 2) await button(page, /^Next/).click();
    }
  }
});

test('their photograph fills the picture while Tara tells it, and nothing covers the sample label', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'it brings its own sizes');
  test.setTimeout(180_000);
  const boxes = async () => JSON.parse(await tv(page).getAttribute('data-boxes') ?? '{}');
  const apart = (a, b) => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;
  const storyOn = async not => { let on; await expect.poll(async () => { on = (await boxes()).on; return raichand.stories.some(x => x.id === on) && on !== not; }, { timeout: 15_000 }).toBe(true); return on; };
  const open = async () => {
    await page.goto('/');
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })); });
    await page.reload();
    await fromTheDoor(page);
    await button(page, /^Next/).click();
    await expect(page.locator('.cold')).toHaveCount(0);
    const lead = await storyOn();
    await button(page, /^Next/).click();
    const second = await storyOn(lead);
    return raichand.stories.find(x => x.id === second) ?? {};
  };
  // The first evening whose second story has a photograph and somebody answering back.
  let told;
  for (let n = 0; n < 12 && !(told?.photo && told.sidekick); n++) { await page.clock.setFixedTime(day(n)); told = await open(); }
  for (const [width, height] of [[390, 844], [768, 1024], [1366, 768]]) {
    const where = `${width}x${height}`;
    await page.setViewportSize({ width, height });
    expect((await open()).id, where).toBe(told.id);
    // Pinned up in the house for the headline, then the whole picture from its top corner to the ticker.
    let b, c;
    await expect.poll(async () => { b = await boxes(); c = await tv(page).boundingBox(); return b.on === told.id && b.photo?.x === 0 && b.photo.y === 0 && b.photo.w >= c.width - 1; }, { timeout: 8000, message: where }).toBe(true);
    expect(b.photo.h, where).toBeGreaterThan(c.height * .55);
    expect(b.person, `${where}: nobody is reported behind the photograph`).toBeUndefined();
    expect(b.sample, `${where}: the sample label is drawn`).toBeTruthy();
    expect(b.sample.x >= 0 && b.sample.y >= 0 && b.sample.x + b.sample.w <= c.width && b.sample.y + b.sample.h <= c.height, where).toBe(true);
    await expect(tv(page)).toHaveAttribute('aria-label', /Sample photo$/);
    await page.waitForTimeout(700);
    await clear(page, `${where} photo full`);
    // The joke's sticker, in the house and again over the full photograph.
    for (const full of [false, true]) {
      await expect.poll(async () => { const b = await boxes(); return Boolean(b.sticker && b.sample) && (b.photo?.x === 0 && b.photo.y === 0) === full; }, { timeout: 30_000, intervals: [100], message: `${where} sticker, full ${full}` }).toBe(true);
      const at = await boxes();
      expect(apart(at.sticker, at.sample), `${where}: sticker ${JSON.stringify(at.sticker)} on label ${JSON.stringify(at.sample)}`).toBe(true);
    }
  }
});

// Your own words, seen by the others: filmed in the house, with the message where a photo would be.
// (Nothing in the photo library fits these words; the ones it does fit are in filephoto.spec.js.)
test('a story you type is filmed in the house, for Rahul and for Dadi, at three sizes', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'it brings its own sizes');
  test.setTimeout(180_000);
  for (const [width, height] of SIZES) for (const who of ['rahul', 'dadi']) {
    await page.setViewportSize({ width, height });
    await page.goto('/photos/mangoes.jpg'); // the app isn't running here, so nothing writes over the new person
    await page.evaluate(who => { localStorage.clear(); localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: who, greeted: [who], visited: ['living'] })); }, who);
    await page.goto('/');
    await button(page, /Come in as/).click();
    await ask(page, 'show family updates');
    await page.locator('#line').fill('I finished counting every stair in this house today, and there are far more of them than anybody ever told me.');
    await button(page, /^Send$/).click();
    await expect(page.getByRole('heading', { name: 'Who should hear this?' })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ghar-shared-v1') ?? '{}').pictures?.filter(p => !p.sample).length ?? 0), 'nothing goes before a choice').toBe(0);
    await button(page, /^Send to everyone/).click();
    await button(page, /^See it on TV/).click();
    const name = who === 'rahul' ? 'Rahul' : 'Dadi';
    // It breaks in: how it came, their own message, then the story.
    await expect(tv(page)).toHaveAttribute('aria-label', new RegExp(`^JUST IN\\. From ${name}\\. ${name} wrote: I finished counting`), { timeout: 10_000 });
    await expect.poll(async () => JSON.parse(await tv(page).getAttribute('data-boxes') ?? '{}').person ?? null).not.toBeNull();
    await page.waitForTimeout(500);
    await clear(page, `${width}x${height} ${who} just in`);
    await expect(tv(page)).not.toHaveAttribute('aria-label', /^JUST IN\. From/, { timeout: 10_000 });
    await onAir(page);
    const boxes = JSON.parse(await tv(page).getAttribute('data-boxes'));
    expect(boxes.person, 'they stand in the picture').toBeTruthy();
    expect(boxes.photo).toBeUndefined();
    await clear(page, `${width}x${height} ${who} story`);
  }
});
