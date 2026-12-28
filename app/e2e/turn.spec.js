// The viewer's part of the big show: your turn, the dots and the ending. No Sarvam and no network: the words that
// were heard are a stand-in, the writer is off, and the real api/home.js runs with a Redis kept in memory.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { homeApi } from '../api/home.js';
import { newsApi } from '../api/_news.js';
import { sarvam } from '../test/raichand-server.js';
import { fakeRedis } from '../test/fake-redis.js';
import { inside, typeIn } from './dock.js';

test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } });

const WORDS = 'I planted tulsi by the window this morning.';
const button = (page, name) => page.getByRole('button', { name }).first();
const panel = page => page.getByRole('dialog', { name: 'What happened today?' });
const tv = page => page.locator('.tvfull canvas.news');
const dot = (page, title) => page.getByRole('button', { name: new RegExp(`^Part \\d+ of \\d+: ${title}$`) });
const mine = page => page.evaluate(() => JSON.parse(localStorage.getItem('ghar-darshan-v3') ?? '{}'));
// What has really gone to the family from this phone.
const sent = page => page.evaluate(() => (JSON.parse(localStorage.getItem('ghar-shared-v1') ?? '{}').pictures ?? []).filter(p => !p.sample && !p.id.startsWith('s')));
const notes = page => page.evaluate(() => JSON.parse(localStorage.getItem('ghar-shared-v1') ?? '{}').notes ?? []);
let errors;

test.beforeEach(async ({ page }, info) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // A home is asked for news by the clock, so there the clock has to run.
  if (!info.title.includes('another phone')) await page.clock.setFixedTime(new Date('2026-12-26T19:00:00+05:30'));
});
test.afterEach(() => expect(errors).toEqual([]));

async function accessible(page, part, where) {
  const { violations } = await new AxeBuilder({ page }).include(part).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map(v => `${where}: ${v.id} ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([]);
}
async function frame(page, info, name) {
  if (!process.env.FRAMES) return;
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${process.env.FRAMES}/${name}-${info.project.name}.png` });
}
const words = (page, text) => page.route('**/api/hear', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ text, by: 'Dictate' }) }));

async function start(page) {
  await page.goto('/');
  await button(page, /Watch tonight/).click();
  await expect(dot(page, 'YOUR TURN')).toBeVisible();
}
async function myTurn(page) {
  await start(page);
  await dot(page, 'YOUR TURN').click();
  await expect(panel(page)).toBeVisible();
}
async function typed(page, text = WORDS) {
  await panel(page).getByRole('button', { name: 'Type it' }).click();
  await page.getByRole('textbox', { name: 'Type what happened' }).fill(text);
  await panel(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expect(panel(page).getByRole('heading', { name: 'Who should hear this?' })).toBeVisible();
}
const carriedOn = async page => {
  await expect(panel(page)).toHaveCount(0);
  await expect(tv(page)).toHaveAttribute('aria-label', /FAMILY WEATHER|Ghar Darshan\. FAMILY/i, { timeout: 15_000 });
};

test('your turn asks over the picture, and typed words go to everyone, onto the TV, and the show carries on', async ({ page }, info) => {
  await myTurn(page);
  const ways = panel(page);
  for (const name of ['Say it', 'Type it', 'Later']) await expect(ways.getByRole('button', { name, exact: true })).toBeVisible();
  await expect(ways.getByRole('button', { name: 'Send from my phone' }), 'no server, so not offered').toHaveCount(0);
  await expect(ways.locator('.ready-lines .btn')).toHaveCount(3);
  await expect(ways.locator('.ring'), 'once Tara has asked').toBeVisible({ timeout: 20_000 });
  await expect(ways).toBeFocused();
  await frame(page, info, 'turn');
  await accessible(page, '.yourturn', 'turn');
  await accessible(page, '.dots', 'dots');
  await typed(page);
  expect(await sent(page), 'nothing goes before a choice').toEqual([]);
  await frame(page, info, 'turn-who');
  await accessible(page, '.yourturn', 'who');
  await ways.getByRole('button', { name: 'Send to everyone' }).click();
  await expect(tv(page)).toHaveAttribute('aria-label', /^JUST IN\. From Rahul/, { timeout: 15_000 });
  await expect(page.getByText(/Your own news, so this is .+’s TV\./)).toBeVisible();
  // It is said with the words, not over the picture and their message.
  await expect(page.locator('.tvwords .caption-words')).toContainText('Your own news, so this is');
  await expect(page.locator('.tvheard p')).toHaveCount(0);
  expect((await mine(page)).seat).toBe('rahul');
  await frame(page, info, 'turn-on-air');
  // Once it has been told you are yourself again, and the show goes on where it was.
  await expect.poll(async () => (await mine(page)).viewer, { timeout: 45_000 }).toBe('rahul');
  expect((await mine(page)).seat).toBeNull();
  await carriedOn(page);
  await expect(dot(page, 'FROM HOME'), 'Dadi did not become a viewer').toHaveCount(1);
  expect(await sent(page)).toHaveLength(1);
});

test('Say it starts recording at once, and what was heard is asked about', async ({ page }, info) => {
  await words(page, WORDS);
  await myTurn(page);
  await panel(page).getByRole('button', { name: 'Say it' }).click();
  await expect(panel(page).getByRole('button', { name: /^Stop \(\d+ s\)/ })).toBeVisible();
  await frame(page, info, 'turn-record');
  await page.waitForTimeout(1200);
  await panel(page).getByRole('button', { name: /^Stop/ }).click();
  await expect(panel(page).getByText(`“${WORDS}”`)).toBeVisible();
  await expect(panel(page).locator('audio')).toBeVisible();
  await expect(panel(page).getByRole('heading', { name: 'Who should hear this?' })).toBeVisible();
});

test('silence keeps the recording, and the words can be typed under it', async ({ page }) => {
  await words(page, '');
  await myTurn(page);
  await panel(page).getByRole('button', { name: 'Say it' }).click();
  await page.waitForTimeout(1200);
  await panel(page).getByRole('button', { name: /^Stop/ }).click();
  await expect(panel(page).getByText('Your words could not be written down. Your voice is safe here.')).toBeVisible();
  await expect(panel(page).locator('audio')).toBeVisible();
  await expect(panel(page).getByRole('button', { name: 'Choose who hears it' })).toBeDisabled();
  await panel(page).getByRole('button', { name: 'Type what you said' }).click();
  await page.getByRole('textbox', { name: 'Type what happened' }).fill(WORDS);
  await panel(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expect(panel(page).locator('audio'), 'the voice stays with the typed words').toBeVisible();
});

test('with the mic refused there is still a box to type in and a line to tap', async ({ page }, info) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
  await myTurn(page);
  await panel(page).getByRole('button', { name: 'Say it' }).click();
  await expect(panel(page).getByRole('alert')).toHaveText('The microphone did not work here. You can type it, or tap a line.');
  await expect(page.getByRole('textbox', { name: 'Type what happened' })).toBeVisible();
  await frame(page, info, 'turn-type');
  await panel(page).locator('.ready-lines .btn').first().click();
  await expect(panel(page).getByRole('heading', { name: 'Who should hear this?' })).toBeVisible();
});

test('private words suggest one person, never reach the TV, and the show goes on', async ({ page }) => {
  const asked = [];
  page.on('request', r => r.url().includes('/api/write') && asked.push(r.postData()));
  await myTurn(page);
  await typed(page, 'I have had a fever since morning.');
  await expect(panel(page).getByRole('button', { name: /^One person/ })).toHaveAttribute('aria-pressed', 'true');
  await panel(page).getByRole('button', { name: 'Dadi' }).click();
  await panel(page).getByRole('button', { name: 'Send to Dadi' }).click();
  await expect(page.locator('.tvheard')).toContainText('Only Dadi gets it');
  await carriedOn(page);
  expect(await sent(page)).toEqual([]);
  expect((await notes(page)).at(-1)).toMatchObject({ to: 'dadi', private: true });
  expect(asked, 'private words are never sent to be read').toEqual([]);
});

test('a line that is refused says why and keeps the words', async ({ page }) => {
  await myTurn(page);
  await typed(page, 'Dadi is engaged.');
  await panel(page).getByRole('button', { name: /^Everyone/ }).click();
  await panel(page).getByRole('button', { name: 'Send to everyone' }).click();
  await expect(panel(page).getByRole('alert')).toContainText('That’s big news about Dadi');
  await expect(panel(page).getByText('“Dadi is engaged.”')).toBeVisible();
  expect(await sent(page)).toEqual([]);
});

test('Next while typing moves on, keeps the words, and offers them again at the end and in the room', async ({ page }) => {
  await myTurn(page);
  await panel(page).getByRole('button', { name: 'Type it' }).click();
  await page.getByRole('textbox', { name: 'Type what happened' }).fill(WORDS);
  await expect(page.locator('#up-next')).toHaveText('Next: FAMILY WEATHER');
  await expect(page.locator('.tvwords').getByRole('button', { name: /^Next/ })).toHaveAccessibleDescription('Next: FAMILY WEATHER');
  await page.locator('.tvwords').getByRole('button', { name: /^Next/ }).click();
  await expect(panel(page)).toHaveCount(0);
  await dot(page, 'Goodnight').click();
  await expect(button(page, 'Finish telling your news')).toBeVisible({ timeout: 20_000 });
  await button(page, /^Back/).click();
  await expect(page.getByText('Your words are still here.')).toBeVisible();
  await button(page, 'Finish').click();
  await expect(page.getByRole('textbox', { name: 'Or type it' })).toHaveValue(WORDS);
});

test('Stop, then the ending, still has the words', async ({ page }) => {
  await myTurn(page);
  await typed(page);
  await page.locator('.tvwords').getByRole('button', { name: /^Stop/ }).click();
  await expect(panel(page)).toHaveCount(0);
  await button(page, 'Finish telling your news').click();
  await expect(page.locator('.card').getByRole('textbox', { name: 'Or type it' })).toHaveValue(WORDS);
  expect(await sent(page)).toEqual([]);
});

test('a reload in the middle keeps the words', async ({ page }) => {
  await myTurn(page);
  await panel(page).getByRole('button', { name: 'Type it' }).click();
  await page.getByRole('textbox', { name: 'Type what happened' }).fill(WORDS);
  await page.reload();
  await button(page, /Watch tonight|Come in/).click();
  await expect(async () => {
    if (await page.locator('.tvfull').isVisible()) await button(page, /^Back/).click();
    await expect(inside(page)).toBeVisible({ timeout: 500 });
  }).toPass();
  await button(page, /^Tell family/).click();
  await expect(page.getByRole('textbox', { name: 'Or type it' })).toHaveValue(WORDS);
});

test('with no shared home, news is said to be on this device, and not that the family has it', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', greeted: ['rahul'] })));
  await page.goto('/');
  await button(page, /^Come in as/).click();
  await button(page, /^Tell family/).click();
  await page.locator('.ready-lines .btn').first().click();
  await button(page, /^Send to everyone/).click();
  await expect(page.getByText('Thank you. It’s family news now, on this device.')).toBeVisible();
  await expect(page.getByText('Your family has it now')).toHaveCount(0);
});

test('the keyboard is not rushed, and Escape is Later', async ({ page }) => {
  await myTurn(page);
  await page.keyboard.press('Tab');
  await expect(panel(page).locator('.ring')).toHaveCount(0);
  await page.waitForTimeout(9000);
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await carriedOn(page);
});

test('left alone, the show goes on by itself', async ({ page }) => {
  await myTurn(page);
  await expect(panel(page)).toHaveCount(0, { timeout: 25_000 });
  await carriedOn(page);
});

test('what is said to the home during your turn goes to the panel, not over the show', async ({ page }) => {
  await myTurn(page);
  await page.route('**/api/route', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ action: 'share', sure: 1 }) }));
  await words(page, WORDS);
  await page.locator('.tvfull header').getByRole('button', { name: 'Tap to talk' }).click();
  await page.waitForTimeout(1200);
  await page.locator('.tvfull header').getByRole('button', { name: 'Tap to send' }).click();
  await expect(panel(page).getByRole('heading', { name: 'Who should hear this?' })).toBeVisible({ timeout: 15_000 });
  await expect(panel(page).getByText(`“${WORDS}”`)).toBeVisible();
  await expect(page.locator('.card .say')).toHaveCount(0);
});

test('the ending calls Papa, shows what Dadi saw from her seat, and gives your own back', async ({ page }, info) => {
  await start(page);
  await dot(page, 'Goodnight').click();
  const ending = page.locator('.ending');
  await expect(ending.getByRole('button')).toContainText(['Call Papa', 'See what Dadi saw', 'Tell your own news', 'Watch again', 'Send it on'], { timeout: 20_000 });
  await expect(ending.locator('.btn.main')).toHaveCount(2);
  await frame(page, info, 'ending');
  await accessible(page, '.ending', 'ending');
  await ending.getByRole('button', { name: 'See what Dadi saw' }).click();
  await expect(tv(page)).toHaveAttribute('aria-label', /CASE CLOSED|The kitchen/i, { timeout: 15_000 });
  expect((await mine(page)).viewer).toBe('dadi');
  await frame(page, info, 'peek');
  await expect(ending.getByRole('status')).toHaveText('Yash hasn’t told Rahul yet. Now you know why he asks about the weather.', { timeout: 60_000 });
  await expect(ending.getByRole('button')).toHaveText(['Call Papa', 'Back to being Rahul']);
  await frame(page, info, 'ending-dadi');
  await accessible(page, '.ending', 'Dadi’s ending');
  await ending.getByRole('button', { name: 'Back to being Rahul' }).click();
  expect((await mine(page)).viewer).toBe('rahul');
  await expect(ending.getByRole('button', { name: 'Watch again' })).toBeVisible();
  // A call from Dadi's seat is made as yourself.
  await ending.getByRole('button', { name: 'See what Dadi saw' }).click();
  await ending.getByRole('button', { name: 'Call Papa' }).click({ timeout: 60_000 });
  await expect(page.locator('.card')).toContainText('Yash');
  expect((await mine(page)).viewer).toBe('rahul');
});

test('whatever is opened from the big show’s ending closes back to it', async ({ page }, info) => {
  await start(page);
  await dot(page, 'Goodnight').click();
  const ending = page.locator('.ending'), buttons = ['Call Papa', 'See what Dadi saw', 'Tell your own news', 'Watch again', 'Send it on'];
  await expect(ending.getByRole('button')).toContainText(buttons, { timeout: 20_000 });
  for (const name of ['Call Papa', 'Tell your own news']) {
    await ending.getByRole('button', { name }).click();
    await expect(page.locator('.card')).toBeVisible();
    await frame(page, info, `over-${name.split(' ')[0]}`);
    await page.locator('.card .card-head').getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('.card:not(.folded)')).toHaveCount(0);
    await expect(ending.getByRole('button')).toContainText(buttons);
  }
});

test('a reload while looking from Dadi’s seat comes back as yourself', async ({ page }) => {
  await start(page);
  await dot(page, 'Goodnight').click();
  await button(page, 'See what Dadi saw').click({ timeout: 20_000 });
  await expect.poll(async () => (await mine(page)).viewer).toBe('dadi');
  await page.reload();
  await expect.poll(async () => (await mine(page)).viewer).toBe('rahul');
});

test('the big show is asked for from the news and by name', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })));
  await page.goto('/');
  await button(page, /Watch tonight/).click();
  await expect(tv(page)).toBeVisible();
  await expect(page.locator('.dots')).toHaveCount(0);
  await button(page, /Answer or send/).click();
  await button(page, 'Watch the big show').click();
  await expect(dot(page, 'YOUR TURN')).toBeVisible({ timeout: 15_000 });
  await button(page, /^Back/).click();
  await typeIn(page, 'poora samachar');
  await button(page, /^Send$/).click();
  await expect(dot(page, 'YOUR TURN')).toBeVisible({ timeout: 15_000 });
});

// ---- what a fresh pair of eyes found
const boxesOf = async page => JSON.parse(await tv(page).getAttribute('data-boxes'));
const apart = (a, b) => a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1;

test('just in shows the hands large, with the stamp clear of them and of her face', async ({ page }, info) => {
  await start(page);
  await dot(page, 'JUST IN').click();
  await expect(tv(page)).toHaveAttribute('aria-label', /^JUST IN\. Poo is engaged!\. Poo wrote: He asked\. I said yes!!\. Poo said we may tell you\. Sample photo$/, { timeout: 15_000 });
  await expect.poll(async () => Boolean((await boxesOf(page)).stamp)).toBe(true);
  const { photo, person, stamp } = await boxesOf(page), canvas = await tv(page).boundingBox();
  expect(photo.w, 'the photograph is large').toBeGreaterThan(canvas.width * (info.project.name === 'phone' ? .8 : .45));
  expect(apart(stamp, photo), 'stamp on the hands').toBe(true);
  expect(apart(stamp, person), 'stamp on her face').toBe(true);
  expect(apart(photo, person)).toBe(true);
  await frame(page, info, 'just-in');
});

test('the channel mark never lies under the buttons along the top', async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })));
  await page.goto('/');
  await button(page, /Watch tonight/).click();
  await expect.poll(async () => Boolean((await boxesOf(page)).headline), { timeout: 30_000 }).toBe(true);
  const clearOf = async () => {
    const { mark } = await boxesOf(page);
    if (!mark) return true;
    for (const b of await page.locator('.tvfull header .btn').all()) {
      const r = await b.boundingBox();
      if (!apart(mark, { x: r.x, y: r.y, w: r.width, h: r.height })) return false;
    }
    return true;
  };
  if (info.project.name === 'phone') expect((await boxesOf(page)).mark, 'no room for it beside the buttons').toBeUndefined();
  expect(await clearOf()).toBe(true);
  // A tablet held upright.
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect.poll(clearOf).toBe(true);
});

test('at night in Delhi the sun is on a card that says Today', async ({ page }) => {
  await start(page);
  await dot(page, 'FAMILY WEATHER').click();
  await expect(tv(page)).toHaveAttribute('aria-label', /FAMILY WEATHER/, { timeout: 15_000 });
  await expect.poll(async () => Boolean((await boxesOf(page)).today), { timeout: 20_000 }).toBe(true);
  const { today } = await boxesOf(page), canvas = await tv(page).boundingBox();
  expect(today.x >= 0 && today.x + today.w <= canvas.width, JSON.stringify(today)).toBe(true);
});

test('a line still says whose it was once it has been said', async ({ page }) => {
  await myTurn(page);
  await expect(panel(page).locator('.ring'), 'she has finished asking').toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.tvwords .speaker')).toContainText('Tara');
});

test('a finger has 44 pixels to hit a dot on a phone', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  await start(page);
  expect((await dot(page, 'YOUR TURN').boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('the buttons of your turn stay readable under a pointer', async ({ page }) => {
  await myTurn(page);
  for (const name of ['Type it', 'Later']) {
    await panel(page).getByRole('button', { name, exact: true }).hover();
    await page.waitForTimeout(300);
    await accessible(page, '.yourturn', `hovering ${name}`);
  }
  await panel(page).locator('.ready-lines .btn').first().hover();
  await page.waitForTimeout(300);
  await accessible(page, '.yourturn', 'hovering a line');
});

test('every screen of the show passes the accessibility checks', async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  for (const title of ['TONIGHT', 'CASE FILE', 'ON THE LINE', 'WARDROBE WATCH', 'FAMILY WEATHER', 'SPORT', 'JUST IN', 'PICTURE ROUND', 'FROM HOME', 'CASE CLOSED']) {
    await dot(page, title).click();
    await page.waitForTimeout(2200);
    await accessible(page, '.tvfull', title);
  }
});

test('a photograph that arrives late is still shown on the call', async ({ page }) => {
  await page.route('**/photos/newspaper.jpg', async route => { await new Promise(done => setTimeout(done, 3000)); await route.continue(); });
  await start(page);
  await dot(page, 'ON THE LINE').click();
  await expect(tv(page)).toHaveAttribute('aria-label', /On the line: Yash.*Sample photo/, { timeout: 15_000 });
  // A blank mount is one flat colour. A photograph has many.
  await expect.poll(() => page.evaluate(() => {
    const canvas = document.querySelector('.tvfull canvas.news'), b = JSON.parse(canvas.dataset.boxes).photo;
    if (!b) return 0;
    const k = canvas.width / canvas.clientWidth, d = canvas.getContext('2d').getImageData((b.x + b.w * .25) * k, (b.y + b.h * .25) * k, b.w * .5 * k, b.h * .5 * k).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 400) seen.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
    return seen.size;
  }), { timeout: 15_000 }).toBeGreaterThan(20);
});

test('once the show has started, a lost connection leaves no empty frames', async ({ page }) => {
  const fetched = new Set();
  page.on('response', r => r.url().includes('/photos/') && fetched.add(r.url().split('/').pop()));
  await start(page);
  await expect.poll(() => ['newspaper.jpg', 'dhaniya.jpg', 'station.jpg', 'sweet-hands.jpg', 'letters.jpg'].filter(f => !fetched.has(f)), { timeout: 20_000 }).toEqual([]);
});

test('behind the TV nothing in the room takes the keyboard', async ({ page }) => {
  await start(page);
  await expect(page.locator('main.stage')).toHaveAttribute('inert', '');
  await button(page, /^Back/).click();
  await expect(page.locator('main.stage')).not.toHaveAttribute('inert', '');
});

test('turned on its side, a phone still shows the picture and the whole of your turn’s buttons', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  await myTurn(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => (await page.locator('.tvwords').boundingBox()).height).toBeLessThan(130);
  for (const name of ['Say it', 'Type it', 'Later']) {
    const b = await panel(page).getByRole('button', { name, exact: true }).boundingBox(), words = await page.locator('.tvwords').boundingBox();
    expect(b.y + b.height, name).toBeLessThan(words.y);
  }
});

// ---- a shared home: news from another phone, and your own from yours
const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };
async function shared(page) {
  const redis = fakeRedis(() => Date.now()), home = homeApi({ env: ENV, send: redis.fetch });
  const api = async body => home(new Request('http://localhost:5199/api/home', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:5199', host: 'localhost:5199' }, body }));
  const news = newsApi({ env: ENV, send: redis.fetch, chat: sarvam() });
  const it = { keys: null, phone: null };
  await page.route('**/api/home', async route => {
    const res = await api(route.request().postData()), text = await res.text(), out = JSON.parse(text);
    if (out.keys) it.keys = out.keys;
    if (out.url) it.phone = out.key;
    await route.fulfill({ status: res.status, contentType: 'application/json', body: text });
  });
  // What the page a scanned code opens sends.
  it.fromPhone = async text => (await news(new Request('http://localhost:5199/api/news', { method: 'POST', headers: { authorization: `Bearer ${it.phone}`, 'content-type': 'application/json' }, body: JSON.stringify({ text, via: 'other' }) }))).json();
  it.add = async (person, thing) => (await api(JSON.stringify({ op: 'add', key: it.keys[person], thing }))).json();
  return it;
}

test('news from another phone waits while you type, and your own from your phone breaks in', async ({ page }, info) => {
  test.setTimeout(150_000);
  const home = await shared(page);
  await myTurn(page);
  await panel(page).getByRole('button', { name: 'Send from my phone' }).click();
  await panel(page).getByRole('button', { name: /From your phone’s camera/ }).click();
  await expect.poll(() => Boolean(home.phone)).toBe(true);
  await frame(page, info, 'turn-phone');
  await panel(page).getByRole('button', { name: 'Other ways' }).click();
  await panel(page).getByRole('button', { name: 'Type it' }).click();
  const box = page.getByRole('textbox', { name: 'Type what happened' });
  await box.fill('I planted');
  const body = { id: 'm-nani1', headline: 'Dadi made pickle', anchor: 'Dadi made mango pickle today.', source: 'I made mango pickle today.', people: ['dadi'], topics: ['food'], show: 'matchbox', ask: 'Call Dadi.', sent: true };
  expect(await home.add('dadi', { id: 'm-nani1', kind: 'story', body })).toHaveProperty('n');
  await expect(panel(page).getByText('News from home has come in. It plays after your turn.')).toBeVisible({ timeout: 20_000 });
  await expect(box).toHaveValue('I planted');
  await panel(page).getByRole('button', { name: 'Other ways' }).click();
  await panel(page).getByRole('button', { name: 'Send from my phone' }).click();
  expect(await home.fromPhone('I made my own dal and ate it all.')).toMatchObject({ status: 'on air' });
  await expect(tv(page)).toHaveAttribute('aria-label', /^JUST IN\. .*Rahul/, { timeout: 20_000 });
  expect((await mine(page)).seat).toBe('rahul');
  await expect.poll(async () => (await mine(page)).viewer, { timeout: 45_000 }).toBe('rahul');
  await expect(tv(page)).toHaveAttribute('aria-label', /pickle/i, { timeout: 30_000 });
});

test('news from another phone breaks into a live part, and the show carries on', async ({ page }) => {
  test.setTimeout(150_000);
  const home = await shared(page);
  await myTurn(page);
  await panel(page).getByRole('button', { name: 'Send from my phone' }).click();
  await panel(page).getByRole('button', { name: /From your phone’s camera/ }).click();
  await expect.poll(() => Boolean(home.phone)).toBe(true);
  await dot(page, 'CASE FILE').click();
  await expect(tv(page)).toHaveAttribute('aria-label', /^The kitchen\. CASE FILE/, { timeout: 15_000 });
  const body = { id: 'm-nani1', headline: 'Dadi made pickle', anchor: 'Dadi made mango pickle today.', source: 'I made mango pickle today.', people: ['dadi'], topics: ['food'], show: 'matchbox', ask: 'Call Dadi.', sent: true };
  expect(await home.add('dadi', { id: 'm-nani1', kind: 'story', body })).toHaveProperty('n');
  await expect(tv(page)).toHaveAttribute('aria-label', /pickle/i, { timeout: 30_000 });
  await expect(tv(page)).toHaveAttribute('aria-label', /^The kitchen\. CASE FILE/, { timeout: 60_000 });
});
