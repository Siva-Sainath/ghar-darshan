// Two phones in one home. Each browser context is a phone; all of them reach the real api/home.js, run here with
// a Redis kept in memory. No Sarvam, no network: the writer is off, so lines are quoted as they were typed.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { homeApi } from '../api/home.js';
import { fakeRedis } from '../test/fake-redis.js';
import { inviteLink } from '../src/core/invite.js';
import { newestFirst } from '../src/core/share.js';
import { inside } from './dock.js';
import { ask } from './dock.js';

// The same stand-in the server's own tests use, with what was written to any home's log laid out.
function redis() {
  const fake = fakeRedis();
  return {
    data: fake.data,
    send: fake.fetch,
    things: () => [...fake.data].filter(([k]) => k.endsWith(':log')).flatMap(([, v]) => v.map(t => JSON.parse(t))),
  };
}
const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };

const LAPTOP = { viewport: { width: 1366, height: 768 }, hasTouch: false, isMobile: false };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
async function phone(browser, info, handle, screen) {
  const context = await browser.newContext({ ...info.project.use, ...screen, permissions: ['clipboard-read', 'clipboard-write', 'microphone'] });
  // These are about two phones on an ordinary evening, past the big show a device opens with.
  await context.addInitScript(() => { if (!localStorage.getItem('ghar-device-v1')) localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })); });
  const it = { context, offline: false, refuse: null, answers: [], asked: [], errors: [], polls: 0 };
  await context.route('**/api/home', async route => {
    if (it.offline) return route.abort('internetdisconnected');
    const request = route.request(), body = request.postData();
    it.asked.push({ url: request.url(), body: JSON.parse(body) });
    // The server says no for good to news that is somebody else's to tell: here, to everything with these words in it.
    if (it.refuse && JSON.parse(body).op === 'add' && body.includes(it.refuse.words)) {
      const { error } = it.refuse;
      return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error }) });
    }
    const res = await handle(new Request(request.url(), { method: 'POST', headers: await request.allHeaders(), body }));
    const text = await res.text();
    it.answers.push(text);
    // Done on the server, and the answer lost on the way back.
    if (it.lose === JSON.parse(body).op) { it.lose = null; return route.abort('connectionreset'); }
    await route.fulfill({ status: res.status, contentType: 'application/json', body: text });
  });
  it.page = await context.newPage();
  it.page.on('pageerror', e => it.errors.push(e.message));
  it.button = name => it.page.getByRole('button', { name }).first();
  it.click = name => it.button(name).click();
  it.menu = async name => { await it.click(/^More/); await it.click(name); };
  // What is not a button any more is asked for, the way it would be said.
  it.ask = words => ask(it.page, words);
  it.updates = () => it.ask('show family updates');
  it.kept = () => it.page.evaluate(() => ({ homes: JSON.parse(localStorage.getItem('ghar-home-v1')), shared: JSON.parse(localStorage.getItem('ghar-shared-v1')), mine: JSON.parse(localStorage.getItem('ghar-darshan-v3')) }));
  return it;
}
// Typed into family updates, then asked who should hear it. Nothing leaves before that choice.
const say = async (p, words, store) => {
  // After a line has gone, the screen is what became of it, so family updates is opened again.
  if (!(await p.page.locator('#line').isVisible())) { await p.click(/^Close/); await p.updates(); }
  await p.page.locator('#line').fill(words);
  await p.click(/^Send$/);
  await expect(p.page.getByRole('heading', { name: 'Who should hear this?' })).toBeVisible();
  if (store) expect(JSON.stringify(store.things()), 'nothing goes before a choice').not.toContain(words);
  await p.click(/^Send to everyone/);
};
const shot = (p, info, name) => p.page.screenshot({ path: info.outputPath(`${name}.png`) }).then(() => info.attach(name, { path: info.outputPath(`${name}.png`), contentType: 'image/png' }));

const accessible = async (p, where) => expect((await new AxeBuilder({ page: p.page }).include(where).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ')}`)).toEqual([]);
// The smallest phone this is built for: nothing sideways, and every name still a good size to tap.
async function small(p, info, name) {
  if (info.project.name !== 'phone') return;
  await p.page.setViewportSize({ width: 360, height: 640 });
  await p.page.waitForTimeout(400);
  expect(await p.page.evaluate(() => [document.documentElement, ...document.querySelectorAll('.board, .card-body')].filter(e => e.scrollWidth > e.clientWidth + 1).length)).toBe(0);
  await shot(p, info, name);
  await p.page.setViewportSize({ width: 390, height: 844 });
}

test.use({ launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } });

test('two phones, one home, and a third that must not hear about itself', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const [a, b, c] = [await phone(browser, info, handle), await phone(browser, info, handle), await phone(browser, info, handle)];
  const base = info.project.use.baseURL;

  // A opens the home from the door and gets Dadi's code. Nothing was shared before that.
  await a.page.goto(base);
  await expect(a.button(/^Open this on another phone/)).toBeVisible();
  await shot(a, info, 'door');
  expect(a.asked.map(x => x.body.op)).toEqual(['ready']);
  await a.click(/^Open this on another phone/);
  await a.click(/^Open this on another phone/);
  await expect(a.page.getByRole('img', { name: 'A code that opens the home as Dadi' })).toBeVisible();
  await expect(a.page.getByText('Anyone with Dadi’s link can open the home as Dadi.')).toBeVisible();
  await a.page.waitForTimeout(400);
  await shot(a, info, 'invite');
  await a.click(/^Copy the link/);
  const dadi = (await a.page.evaluate(() => navigator.clipboard.readText())).split('\n')[1];
  expect(dadi).toMatch(/\/#join=[\w-]+&key=[a-f0-9]{32}\.dadi\.[\w-]{22}$/);
  const { keys } = (await a.kept()).homes.raichand;

  // B is Dadi, with no questions about who she is, and the key gone from the address.
  await b.page.goto(dadi);
  await expect(b.button(/^Come in as Dadi/)).toBeVisible();
  expect(b.page.url()).not.toContain('key=');
  await b.page.reload();
  await shot(b, info, 'arriving');
  await b.click(/^Come in as Dadi/);
  await expect(inside(b.page)).toBeVisible();
  expect(b.page.url()).not.toContain('#');
  expect((await b.kept()).homes.raichand.as).toBe('dadi');
  await b.menu(/^News$/);
  // Past Tara's opening, so a story is on.
  await expect(b.page.getByRole('group', { name: 'Answer this story' })).toBeVisible({ timeout: 40_000 });

  // C is Maa, whom the line is about.
  await c.page.goto(inviteLink(base, { family: 'raichand', as: 'nandini', key: keys.nandini }));
  await c.click(/^Come in as/);
  await expect(inside(c.page)).toBeVisible();

  // A says a line. B has it on TV within six seconds.
  await a.click(/^Back$/);
  await a.click(/Watch tonight/);
  await a.click(/^Back/);
  await a.updates();
  await say(a, 'Maa made mango halwa today.', store);
  // The set says JUST IN first, then the line itself.
  await expect(b.page.getByRole('img', { name: /JUST IN\. From Rahul|mango halwa/ })).toBeVisible({ timeout: 6500 });
  await expect(b.page.getByText(/mango halwa/).or(b.page.getByRole('img', { name: /mango halwa/ })).filter({ visible: true }).first()).toBeVisible({ timeout: 12_000 });
  await shot(b, info, 'dadi-hears');

  // A laddoo from B reaches A.
  await b.click(/^Laddoo/);
  await expect.poll(async () => (await a.kept()).shared.reactions.map(r => `${r.from} ${r.kind}`), { timeout: 12_000 }).toContain('dadi proud');

  // Something for Dadi alone.
  await a.click(/^Close/);
  await a.ask('tell them something');
  await a.click(/^Thank you for something/);
  await a.page.getByRole('dialog').getByRole('button', { name: 'Dadi' }).click();
  await a.page.locator('#words').fill('Thank you for the secret recipe.');
  await a.page.locator('.composer').getByRole('button').last().click();
  await expect.poll(async () => (await b.kept()).shared.notes.map(n => n.text), { timeout: 12_000 }).toContain('Thank you for the secret recipe.');

  // A big photo is made small enough to travel, and reaches B's wall.
  await a.click(/^Close/);
  await a.menu(/^Pictures/); await a.click(/^Share a picture/);
  const noisy = await a.page.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 1400, height: 1400 }), g = c.getContext('2d'), img = g.createImageData(1400, 1400);
    for (let i = 0; i < img.data.length; i++) img.data[i] = i % 4 === 3 ? 255 : Math.random() * 256;
    g.putImageData(img, 0, 0);
    return c.toDataURL('image/png').split(',')[1];
  });
  await a.page.locator('input[type=file]').first().setInputFiles({ name: 'noise.png', mimeType: 'image/png', buffer: Buffer.from(noisy, 'base64') });
  await a.page.getByRole('textbox', { name: 'One line about it' }).fill('Marigolds on the gate.');
  await a.click(/^Send to everyone/);
  const pictureSent = () => store.things().find(t => t.kind === 'picture' && t.body.words === 'Marigolds on the gate.');
  await expect.poll(() => pictureSent()?.body.photo.length ?? 0, { timeout: 15_000 }).toBeGreaterThan(1000);
  expect(JSON.stringify(pictureSent()).length).toBeLessThan(200_000);
  await expect.poll(async () => (await b.kept()).shared.pictures.filter(p => p.words === 'Marigolds on the gate.').length, { timeout: 12_000 }).toBe(1);

  // A prank crosses over, once.
  await a.click(/^Close/);
  await a.menu(/^Prank$/);
  await a.page.getByRole('dialog').getByRole('button', { name: 'Dadi' }).click();
  await a.click(/^Rubber lizard/);
  await a.click(/^Set it up/);
  await expect.poll(async () => (await b.kept()).shared.pranks.filter(p => p.from === 'rahul' && p.kind === 'lizard' && p.to === 'dadi').length, { timeout: 12_000 }).toBe(1);

  // So does a homemade one, with its photo.
  await a.click(/^One more/);
  await a.click(/^Make your own/);
  await a.page.locator('input[type=file]').first().setInputFiles({ name: 'noise.png', mimeType: 'image/png', buffer: Buffer.from(noisy, 'base64') });
  await a.click(/^Bounces everywhere/);
  await expect(a.page.locator('.composer img.tiny')).toBeVisible();
  await a.click(/^Set it up/);
  await expect.poll(async () => (await b.kept()).shared.pranks.find(p => p.kind === 'own')?.scene, { timeout: 12_000 }).toMatchObject({ act: 'bounce', photo: expect.stringMatching(/^data:image\/jpeg/) });

  // A refusal is said kindly, leaves the list, and does not hold up what follows.
  a.refuse = { error: 'sensitive', words: 'painted the old gate' };
  await a.click(/^Close/);
  await a.updates();
  await say(a, 'Rahul painted the old gate today.', store);
  await expect(a.page.getByText('This is theirs to tell. Send it to one person?')).toBeVisible({ timeout: 8000 });
  await say(a, 'Rahul watered every plant today.', store);
  await expect.poll(() => store.things().filter(t => t.body.source === 'Rahul watered every plant today.').length, { timeout: 12_000 }).toBe(1);
  expect(store.things().filter(t => t.body.source === 'Rahul painted the old gate today.')).toHaveLength(0);
  await expect.poll(async () => (await a.kept()).homes.raichand.out.length, { timeout: 5_000 }).toBe(0);

  // With no connection A keeps it, through a reload, and sends it once when the line is back.
  a.offline = true;
  await a.click(/^Close/);
  await a.updates();
  await say(a, 'Rahul finished the marathon today.', store);
  // What waits is the words and the story made of them.
  await expect.poll(async () => (await a.kept()).homes.raichand.out.length).toBe(2);
  await a.page.reload();
  expect((await a.kept()).homes.raichand.out.length).toBe(2);
  a.offline = false;
  await a.page.evaluate(() => dispatchEvent(new Event('online')));
  const marathons = () => store.things().filter(t => t.body.source === 'Rahul finished the marathon today.');
  await expect.poll(() => marathons().length, { timeout: 15_000 }).toBe(1);
  await expect.poll(async () => (await a.kept()).homes.raichand.out.length).toBe(0);
  const heard = async () => { const kept = await b.kept(); return [...Object.values(kept.mine.results), ...Object.values(kept.shared.read)].filter(r => r.story?.source === 'Rahul finished the marathon today.').length; };
  await expect.poll(heard, { timeout: 12_000 }).toBe(1);
  await b.page.reload();
  await b.page.waitForTimeout(6000);
  expect(await heard()).toBe(1);

  // Nothing B received was sent back.
  expect([...new Set(b.asked.filter(x => x.body.op === 'add').map(x => x.body.thing.kind))]).toEqual(['react']);
  // Maa was asking all along, and never once received anything about herself or meant for somebody else.
  expect(c.asked.filter(x => x.body.op === 'since').length).toBeGreaterThan(2);
  const toMaa = c.answers.join('\n');
  expect(toMaa).toContain('marathon');
  expect(toMaa).not.toContain('halwa');
  expect(toMaa).not.toContain('secret recipe');
  // The key is in request bodies only.
  for (const x of [...a.asked, ...b.asked, ...c.asked]) expect(x.url).not.toContain(keys.dadi.split('.')[0]);

  // Nothing is asked while the page is out of sight.
  await b.page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await b.page.waitForTimeout(500);
  const before = b.asked.length;
  await b.page.waitForTimeout(6000);
  expect(b.asked.length).toBe(before);

  // The home ends: A is told, and offered a new one.
  store.data.clear();
  await expect(a.page.getByText('This shared home has ended.', { exact: false })).toBeVisible({ timeout: 12_000 });
  await shot(a, info, 'ended');
  await a.click(/^Start a new one/);
  // The front door behind has a button of the same name, so this one is asked for by where it is.
  await a.page.getByRole('dialog').getByRole('button', { name: /^Open this on another phone/ }).click();
  await expect(a.page.getByRole('img', { name: /A code that opens the home as/ })).toBeVisible();

  expect([...a.errors, ...b.errors, ...c.errors]).toEqual([]);
  for (const p of [a, b, c]) await p.context.close();
});

test('a server with no shared home shows nothing about one', async ({ browser }, info) => {
  const handle = homeApi({ env: {}, send: () => { throw new Error('no database'); } });
  const a = await phone(browser, info, handle);
  await a.page.goto(info.project.use.baseURL);
  await expect(a.button(/Watch tonight/)).toBeVisible();
  await expect.poll(() => a.answers.length).toBe(1);
  await expect(a.button(/another phone/)).toHaveCount(0);
  await a.click(/Watch tonight/);
  await a.click(/^Back/);
  await a.menu(/^Bring your family in/);
  await expect(a.button(/^Invite/)).toBeVisible();
  await expect(a.button(/another phone/)).toHaveCount(0);
  expect(a.errors).toEqual([]);
  await a.context.close();
});

// The pair a judge will use: Rahul on the laptop, Dadi on a phone, and news going both ways.
test('a laptop as Rahul and a phone as Dadi, both ways', async ({ browser }, info) => {
  test.skip(info.project.name !== 'laptop', 'it brings its own two screens');
  test.setTimeout(240_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const rahul = await phone(browser, info, handle, LAPTOP), dadi = await phone(browser, info, handle, PHONE);
  // Dadi's words are written down by a stand-in; the writer is off.
  await dadi.context.route('**/api/hear', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ text: 'The tulsi has new leaves today.', by: 'Dictate' }) }));
  const onSet = (p, words) => p.page.getByRole('img', { name: words });
  const watch = async p => {
    await p.menu(/^News$/);
    await expect(p.page.getByRole('group', { name: 'Answer this story' })).toBeVisible({ timeout: 45_000 });
  };
  const reactions = async p => (await p.kept()).shared?.reactions?.map(r => `${r.from} ${r.kind}`) ?? [];

  await rahul.page.goto(info.project.use.baseURL);
  await rahul.click(/^Open this on another phone/);
  await rahul.click(/^Open this on another phone/);
  await expect(rahul.page.getByRole('img', { name: 'A code that opens the home as Dadi' })).toBeVisible();
  await rahul.click(/^Copy the link/);
  const link = (await rahul.page.evaluate(() => navigator.clipboard.readText())).split('\n')[1];
  await dadi.page.goto(link);
  await dadi.click(/^Come in as Dadi/);
  await expect(inside(dadi.page)).toBeVisible();
  await watch(dadi);

  // Laptop to phone.
  await rahul.click(/^Back$/);
  await rahul.click(/Watch tonight/);
  await rahul.click(/^Back/);
  await rahul.updates();
  await say(rahul, 'I finished my first marathon today.', store);
  await expect(onSet(dadi, /JUST IN\. From Rahul|first marathon/)).toBeVisible({ timeout: 6500 });
  await expect(onSet(dadi, /first marathon/)).toBeVisible({ timeout: 12_000 });
  await shot(dadi, info, 'phone-hears-rahul');
  await dadi.click(/^Love/);
  await expect.poll(() => reactions(rahul), { timeout: 12_000 }).toContain('dadi love');

  // Phone to laptop. One line is about Rahul, so it must never reach him.
  await rahul.click(/^Close/);
  await watch(rahul);
  await dadi.click(/^Back/);
  await dadi.updates();
  await say(dadi, 'Rahul sounded tired on the phone.', store);
  await say(dadi, 'I made besan laddoos this morning.', store);
  await expect(onSet(rahul, /besan laddoos/)).toBeVisible({ timeout: 45_000 });
  await shot(rahul, info, 'laptop-hears-dadi');
  await rahul.click(/^Laddoo/);
  await expect.poll(() => reactions(dadi), { timeout: 12_000 }).toContain('rahul proud');

  // Dadi just talks, and her voice arrives with the words.
  await dadi.click(/^Close/);
  await dadi.click(/^Tell family$/);
  await dadi.click(/^Start talking/);
  await dadi.page.waitForTimeout(1800);
  await dadi.click(/^Stop/);
  await dadi.click(/^Send to everyone/);
  await expect.poll(async () => (await rahul.kept()).shared.pictures.find(p => p.from === 'dadi' && p.words === 'The tulsi has new leaves today.')?.clip?.slice(0, 11), { timeout: 20_000 }).toBe('data:audio/');
  await expect.poll(async () => Object.values((await rahul.kept()).shared.read ?? {}).some(r => /tulsi/.test(r.story?.headline ?? '')), { timeout: 12_000 }).toBe(true);

  expect(rahul.answers.join('\n')).not.toContain('sounded tired');
  expect([...rahul.errors, ...dadi.errors]).toEqual([]);

  // "Add Dadi" has Tara talk her in, and she is still Dadi at the end of it.
  const elder = await phone(browser, info, handle, PHONE);
  const { keys } = (await rahul.kept()).homes.raichand;
  await elder.page.goto(inviteLink(info.project.use.baseURL, { family: 'raichand', as: 'dadi', talk: true, key: keys.dadi }));
  await elder.click(/^Come in as Dadi/);
  await expect(elder.page.getByRole('button', { name: 'Yes, that’s me' })).toBeVisible();
  await elder.click(/^Yes, that’s me/);
  await elder.click(/^They’re fine/);
  expect((await elder.kept()).homes.raichand.as).toBe('dadi');
  expect(elder.errors).toEqual([]);
  for (const p of [rahul, dadi, elder]) await p.context.close();
});

// News that arrives by itself: how long it takes to be on air, and that none is lost or told twice.
test('a new story breaks in within ten seconds, and waits politely when the news is off', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const rahul = await phone(browser, info, handle), dadi = await phone(browser, info, handle);
  const label = () => dadi.page.locator('.tvfull canvas.news').getAttribute('aria-label');
  await rahul.page.goto(info.project.use.baseURL);
  await rahul.click(/^Open this on another phone/);
  await rahul.click(/^Open this on another phone/);
  await rahul.click(/^Copy the link/);
  await dadi.page.goto((await rahul.page.evaluate(() => navigator.clipboard.readText())).split('\n')[1]);
  await dadi.click(/^Come in as Dadi/);
  await expect(inside(dadi.page)).toBeVisible();
  await rahul.click(/^Back$/);
  await rahul.click(/Watch tonight/);
  await rahul.click(/^Back/);
  await rahul.updates();

  // Dadi is watching.
  await dadi.menu(/^News$/);
  await expect(dadi.page.getByRole('group', { name: 'Answer this story' })).toBeVisible({ timeout: 45_000 });
  let from = Date.now();
  await say(rahul, 'I finished my first marathon today.', store);
  await expect.poll(label, { timeout: 10_000, intervals: [100] }).toMatch(/^JUST IN\. From Rahul\. Rahul wrote: I finished my first marathon today\./);
  console.log(`${info.project.name}: send to on air, watching: ${((Date.now() - from) / 1000).toFixed(1)} s`);
  await shot(dadi, info, 'breaks-in');
  await expect(dadi.page.getByRole('img', { name: /first marathon today.*Rahul wrote/ })).toBeVisible();

  // Dadi is in the room. The set shows it and asks; the screen is hers.
  await dadi.click(/^Back/);
  from = Date.now();
  await say(rahul, 'I made my own dal for dinner today.', store);
  await say(rahul, 'I watered every plant on the balcony.', store);
  const pill = dadi.page.locator('.justin');
  await expect(pill).toBeVisible({ timeout: 10_000 });
  console.log(`${info.project.name}: send to "Watch it", in the room: ${((Date.now() - from) / 1000).toFixed(1)} s`);
  await expect(pill).toContainText('From Rahul, and 1 more', { timeout: 12_000 });
  await expect(dadi.page.locator('.tvfull')).toHaveCount(0);
  await expect(dadi.page.getByRole('button', { name: 'Watch it' })).toHaveCount(1);
  await shot(dadi, info, 'waiting-in-the-room');
  // One message, one notice: nothing else says it again a few seconds later.
  await dadi.page.waitForTimeout(8000);
  await expect(dadi.page.getByText(/said something to everyone|put up a new picture|stories came in/)).toHaveCount(0);
  await pill.getByRole('button', { name: 'Watch it' }).click();
  const told = [];
  const ending = dadi.page.getByRole('button', { name: 'Watch again' });
  await expect(async () => {
    const said = await dadi.page.locator('.tvfull canvas.news').getAttribute('aria-label', { timeout: 500 }).catch(() => null);
    const which = /dal for dinner/.test(said) ? 'dal' : /every plant/.test(said) ? 'plants' : /marathon/.test(said) ? 'marathon' : null;
    if (which && !/^JUST IN\. From/.test(said) && told.at(-1) !== which) told.push(which);
    await expect(ending).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 90_000, intervals: [200] });
  expect(told, 'both, once each, and nothing that had already aired').toEqual(['dal', 'plants']);
  await expect(pill).toHaveCount(0);
  expect([...rahul.errors, ...dadi.errors]).toEqual([]);
  for (const p of [rahul, dadi]) await p.context.close();
});

// One person types their family in, and goes as far as the last step of the welcome.
async function typeFamily(a, info) {
  await a.page.goto(info.project.use.baseURL);
  await a.click(/^Choose a family/);
  await a.click(/^Your own family/);
  await a.page.getByRole('textbox', { name: 'Your name' }).fill('Asha');
  await a.click(/^Daughter/);
  for (const [name, is] of [['Meera', 'mother'], ['Suresh', 'father'], ['Kavya', 'sister']]) {
    await a.page.getByRole('textbox', { name: 'Their name' }).fill(name);
    await a.page.getByRole('combobox', { name: 'They are your' }).selectOption(is);
    await a.click(/^Add them/);
  }
  await a.page.getByRole('textbox', { name: 'Family name' }).fill('The Raos');
  await a.click(/^That’s us/);
  await a.click(/^Looks good/);
  await a.click(/^Nothing, I’m fine/);
}

// The home is shared first, and Nani is added afterwards.
test('someone added after the home is shared turns up on the other phone, and joins by the family link', async ({ browser }, info) => {
  test.setTimeout(240_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const [a, b, n] = [await phone(browser, info, handle), await phone(browser, info, handle), await phone(browser, info, handle)];
  await typeFamily(a, info);
  await a.click(/^Bring them in/);
  await a.click(/^Get the family link/);
  await a.click(/^Copy the family link/);
  const link = (await a.page.evaluate(() => navigator.clipboard.readText())).split('\n')[1];
  await b.page.goto(link);
  await b.page.locator('.board').getByRole('button', { name: 'Meera', exact: true }).click();
  await expect(inside(b.page)).toBeVisible();
  // Meera talks about Nani before she is there.
  await b.updates();
  await say(b, 'Calling Lakshmi tonight.', store);
  await expect.poll(() => store.things().length).toBeGreaterThan(0);

  // Meera is in the middle of Settings while Asha adds her.
  await b.click(/^Close/);
  await b.click(/^Settings/);
  const who = p => p.page.locator('.card').getByRole('option', { name: /^Lakshmi$/ });
  await expect(who(b)).toHaveCount(0);
  // Only Asha, who started the home, can add: Meera is told to ask her.
  const ask = b.page.getByText('To add someone, ask Asha.');
  await expect(ask).toBeVisible({ timeout: 12_000 });
  await expect(b.button(/^Add someone to/)).toHaveCount(0);
  await ask.scrollIntoViewIfNeeded();
  await shot(b, info, 'n1-settings-meera-ask');
  await accessible(b, '.card');
  await a.click(/^Close/);
  await a.click(/^Settings/);
  await a.click(/^Add someone to The Raos/);
  await expect(a.page.getByText('hear what is sent from now on', { exact: false })).toBeVisible();
  await a.page.getByRole('textbox', { name: 'Their name' }).fill('Meera');
  await a.page.getByRole('combobox', { name: 'They are your' }).selectOption('sister');
  await a.click(/^Add them/);
  await expect(a.page.getByRole('alert')).toContainText('There is already a Meera');
  await a.page.getByRole('textbox', { name: 'Their name' }).fill('Lakshmi');
  await a.page.getByRole('combobox', { name: 'They are your' }).selectOption('nani');
  await a.page.getByRole('textbox', { name: 'You call them' }).fill('Nani');
  await shot(a, info, 'n1-form');
  await accessible(a, '.card');
  await a.click(/^Add them/);
  await expect(a.page.getByText('Lakshmi is added. Send Lakshmi the family link or their own link', { exact: false })).toBeVisible();
  await a.page.getByText('Lakshmi is added.', { exact: false }).scrollIntoViewIfNeeded();
  await shot(a, info, 'n1-settings-asha');
  await accessible(a, '.card');
  await small(a, info, 'n1-settings-asha-small');

  // No reload: Meera's Settings, still open, has her.
  await expect(who(b)).toHaveCount(1, { timeout: 12_000 });
  await shot(b, info, 'n1-settings-meera');
  const fid = Object.keys((await b.kept()).homes)[0];
  expect((await b.page.evaluate(k => JSON.parse(localStorage.getItem(`ghar-darshan-v3:${k}`)), fid)).viewer).toBe('p1');

  // Asha has Lakshmi's own link too.
  await a.click(/^Bring your family in/);
  await a.click(/^Add Lakshmi/);
  await expect(a.page.getByRole('img', { name: 'A code that opens the home as Lakshmi' })).toBeVisible();

  // Lakshmi opens the family link and picks her own name. What was said before she came is not sent to her.
  await n.page.goto(link);
  await n.page.locator('.board').getByRole('button', { name: 'Lakshmi', exact: true }).click();
  await expect(inside(n.page)).toBeVisible();
  await b.click(/^Close/);
  await b.updates();
  await say(b, 'Dinner is at eight tonight.', store);
  await expect.poll(() => n.answers.join('\n'), { timeout: 15_000 }).toContain('Dinner is at eight');
  expect(n.answers.join('\n')).not.toContain('Calling Lakshmi');
  expect([...a.errors, ...b.errors, ...n.errors]).toEqual([]);
  for (const p of [a, b, n]) await p.context.close();
});

// A new family: one person types it in, sends one link to the group, and each of the others taps their own name.
test('a new family: one link for the group, each says who they are, and news still keeps its secret', async ({ browser }, info) => {
  test.setTimeout(240_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const [a, b, c, d] = [await phone(browser, info, handle), await phone(browser, info, handle), await phone(browser, info, handle), await phone(browser, info, handle)];
  const stored = p => p.page.evaluate(() => JSON.stringify(localStorage));

  await typeFamily(a, info);
  // Straight after, without being hurried along.
  await expect(a.button(/^Bring them in/)).toBeVisible();
  await expect(a.button(/^Later/)).toBeVisible();
  await a.page.waitForTimeout(3200);
  await shot(a, info, 'f1-after-making');
  await a.click(/^Bring them in/);
  await expect(a.button(/^Get the family link/)).toBeVisible();
  await a.page.waitForTimeout(800);
  expect(store.data.size).toBe(0);
  await shot(a, info, 'f1-before-link');
  await a.click(/^Get the family link/);
  await expect(a.page.getByRole('img', { name: 'A code the whole family can join with' })).toBeVisible();
  await expect(a.page.getByText('Anyone with the family link can come in as somebody who is not in yet.')).toBeVisible();
  const roster = a.page.getByRole('list', { name: 'Who is in' });
  await expect(roster).toContainText('Meera, not yet');
  await a.page.getByRole('heading', { name: 'One link for the family group' }).scrollIntoViewIfNeeded();
  await shot(a, info, 'f1-invite');
  await accessible(a, '.card');
  await small(a, info, 'f1-invite-small');
  await a.click(/^Copy the family link/);
  const link = (await a.page.evaluate(() => navigator.clipboard.readText())).split('\n')[1];
  expect(link).toMatch(/^https?:\/\/[^/]+\/#door=f\.[a-f0-9]{32}\.[\w-]{22}$/);
  const [, home, seal] = link.split('door=')[1].split('.');

  // Back another day with nobody else in yet, the quiet day offers to bring them in.
  await a.page.reload();
  await a.click(/^Come in as Asha/);
  await a.click(/^Bring Meera in/);
  await expect(roster).toContainText('Meera, not yet');

  // With no connection it says so, and can be tried again. A link that was never made is turned down.
  b.offline = true;
  await b.page.goto(link);
  await expect(b.page.getByRole('alert')).toContainText('Check your connection');
  b.offline = false;
  await b.click(/^Try again/);
  await expect(b.page.getByText('The Raos. Which one are you?')).toBeVisible();
  const e = await phone(browser, info, handle);
  await e.page.goto(link.slice(0, -4) + 'AAAA');
  await expect(e.page.getByRole('alert')).toContainText('That link didn’t work.');
  await e.context.close();
  await b.page.close();
  b.page = await b.context.newPage();
  b.page.on('pageerror', err => b.errors.push(err.message));

  // B and C open the same link and each say who they are.
  const join = async (p, name) => {
    await p.page.goto(link);
    await expect(p.page.getByText('The Raos. Which one are you?')).toBeVisible();
    expect(p.page.url()).not.toContain('#');
    await expect(p.page.locator('.board').getByRole('button', { name, exact: true })).toBeVisible();
  };
  await join(b, 'Meera');
  await join(c, 'Meera');
  // Their own house stands behind the question, with nobody from the sample one in it.
  await expect(b.page.locator('.spot.person .tag').filter({ hasText: /^(Asha|Meera|Suresh|Kavya)$/ }).first()).toBeAttached();
  await expect(b.page.locator('.spot.person .tag').filter({ hasText: /^(Yash|Anjali|Dadi)$/ })).toHaveCount(0);
  await shot(b, info, 'f1-who');
  await accessible(b, '.board');
  await small(b, info, 'f1-who-small');
  await b.page.locator('.board').getByRole('button', { name: 'Meera', exact: true }).click();
  await expect(inside(b.page)).toBeVisible();
  expect(b.page.url()).not.toContain('#');
  // C's screen still shows Meera as free; tapping her is turned down kindly, and they pick again.
  await c.page.locator('.board').getByRole('button', { name: 'Meera', exact: true }).click();
  await expect(c.page.getByRole('alert')).toContainText('Someone has just come in as Meera. Pick your own name, or ask Asha for your own link.');
  await expect(c.page.getByText('Meera is already in')).toBeVisible();
  await shot(c, info, 'f1-taken-late');
  await c.page.locator('.board').getByRole('button', { name: 'Suresh', exact: true }).click();
  await expect(inside(c.page)).toBeVisible();

  // D sees those two as taken, and takes the last seat.
  await join(d, 'Kavya');
  await expect(d.page.getByText('Meera is already in')).toBeVisible();
  await expect(d.page.getByText('Suresh is already in')).toBeVisible();
  await expect(d.page.locator('.board').getByRole('button', { name: /^(Asha|Meera|Suresh)/ })).toHaveCount(0);
  await shot(d, info, 'f1-taken');
  await accessible(d, '.board');
  await small(d, info, 'f1-taken-small');

  // A sees them come in, and once out of the card is told, once.
  await expect(roster).toContainText('Meera is in', { timeout: 12_000 });
  await expect(roster).toContainText('Suresh is in', { timeout: 12_000 });
  await expect(roster).toContainText('Kavya, not yet');
  await roster.scrollIntoViewIfNeeded();
  await shot(a, info, 'f1-is-in');
  await accessible(a, '.card');
  await a.click(/^Close/);
  await expect(a.page.getByText(/(Meera and Suresh have|Meera has|Suresh has) come home\./)).toBeVisible({ timeout: 8000 });
  await shot(a, info, 'f1-come-home');
  // Her first tap gets through, but the answer is lost: the seat is still hers, on this phone only.
  d.lose = 'claim';
  await d.page.locator('.board').getByRole('button', { name: 'Kavya', exact: true }).click();
  await expect(d.page.getByRole('alert')).toContainText('The home didn’t answer.');
  await d.page.reload();
  await d.page.locator('.board').getByRole('button', { name: 'Kavya', exact: true }).click();
  await expect(inside(d.page)).toBeVisible();
  await expect(a.page.getByText('Kavya has come home.')).toBeVisible({ timeout: 12_000 });

  // Meera's news about Kavya reaches Asha and Suresh, and never Kavya.
  await b.updates();
  await say(b, 'Kavya painted the old gate today.', store);
  for (const p of [a, c]) await expect.poll(() => stored(p), { timeout: 15_000 }).toContain('painted the old gate');
  const asked = d.asked.filter(x => x.body.op === 'since').length;
  await expect.poll(() => d.asked.filter(x => x.body.op === 'since').length, { timeout: 15_000 }).toBeGreaterThan(asked + 1);
  expect(d.answers.join('\n')).not.toContain('painted');
  expect(await stored(d)).not.toContain('painted');

  // The group link tapped again on a phone that is already in.
  const again = await b.context.newPage();
  again.on('pageerror', e => b.errors.push(e.message));
  await again.goto(link);
  await again.getByRole('button', { name: 'Come in as Meera' }).click();
  await expect(inside(again)).toBeVisible();

  // Neither half of the door was ever part of an address that reached the server.
  for (const x of [a, b, c, d].flatMap(p => p.asked)) { expect(x.url).not.toContain(home); expect(x.url).not.toContain(seal); }
  expect([...a.errors, ...b.errors, ...c.errors, ...d.errors]).toEqual([]);
  for (const p of [a, b, c, d]) await p.context.close();
});

test('a new family on a server with no shared home is offered nothing about one', async ({ browser }, info) => {
  const a = await phone(browser, info, homeApi({ env: {}, send: () => { throw new Error('no database'); } }));
  await typeFamily(a, info);
  await expect(a.button(/^Come in$/)).toBeVisible();
  await expect(a.button(/^Bring them in|^Later/)).toHaveCount(0);
  await a.click(/^Come in$/);
  await expect(a.button(/^Put on the TV/)).toBeVisible();
  await expect(a.button(/^Bring Meera in/)).toHaveCount(0);
  expect(a.errors).toEqual([]);
  await a.context.close();
});

// ---- living together
// Rahul on one device and Dadi on the other, in the Raichands' home: what a judge and a friend will try.
async function twoAtHome(browser, info, handle, screen = {}) {
  const rahul = await phone(browser, info, handle, screen), dadi = await phone(browser, info, handle);
  await rahul.page.goto(info.project.use.baseURL);
  await rahul.click(/^Open this on another phone/);
  await rahul.click(/^Open this on another phone/);
  await rahul.click(/^Copy the link/);
  const link = (await rahul.page.evaluate(() => navigator.clipboard.readText())).split('\n')[1];
  await rahul.click(/^Back$/);
  await rahul.click(/Watch tonight/);
  await rahul.click(/^Back/);
  // The first prank comes after the first news. It is laughed at and put away.
  await rahul.click(/What’s going on/);
  await rahul.click(/^Ha ha, okay/);
  return { rahul, dadi, link, join: async () => { await dadi.page.goto(link); await dadi.click(/^Come in as Dadi/); await expect(inside(dadi.page)).toBeVisible(); } };
}
const hidden = (p, on) => p.page.evaluate(on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on);

test('a video of one’s own opens on the other phone, just as it was sent', async ({ browser }, info) => {
  test.setTimeout(120_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const { rahul, dadi, join } = await twoAtHome(browser, info, handle);
  await join();
  await rahul.ask('send Dadi a video');
  await rahul.page.locator('.hello input[type=file]').setInputFiles('test/videos/live.webm');
  rahul.offline = true;
  await rahul.click(/^Send to Dadi/);
  await expect(rahul.page.getByText('Your video is still here, so try again')).toBeVisible();
  rahul.offline = false;
  await rahul.click(/^Send to Dadi/);
  await expect(rahul.page.getByText('Dadi will find it under “Left for you”.')).toBeVisible();
  await expect.poll(async () => (await dadi.kept()).shared.notes.filter(n => n.video).length, { timeout: 20_000 }).toBe(1);
  await dadi.ask('what is left for me');
  const video = dadi.page.getByLabel('A video from Rahul');
  await expect(video).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => video.evaluate(v => v.readyState), { timeout: 10_000 }).toBeGreaterThan(0);
  await shot(dadi, info, 'video-hello');
  expect([...rahul.errors, ...dadi.errors]).toEqual([]);
  for (const p of [rahul, dadi]) await p.context.close();
});
test('two at home see each other, and wave', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  // This one may move, so that walking in can be seen.
  const { rahul, dadi, join } = await twoAtHome(browser, info, handle, { reducedMotion: 'no-preference' });
  // Nobody else yet: nothing is said about nobody being here.
  await expect(rahul.button(/here now/)).toHaveCount(0);
  await expect(rahul.page.getByText(/just came home|nobody (is )?here/i)).toHaveCount(0);
  await join();
  await expect(rahul.button('Dadi, here now')).toBeVisible({ timeout: 12_000 });
  await expect(rahul.page.getByText('Dadi just came home.')).toBeVisible();
  await rahul.page.waitForTimeout(500);
  await shot(rahul, info, 'f2-arriving');
  await rahul.page.waitForTimeout(1600);
  await shot(rahul, info, 'f2-here');
  await accessible(rahul, '.stage');

  // She walks to the kitchen, and is found there.
  await dadi.click(/^Kitchen/);
  await expect(rahul.button('Dadi, here now')).toHaveCount(0, { timeout: 12_000 });
  await rahul.click(/^Kitchen/);
  await expect(rahul.button('Dadi, here now')).toBeVisible({ timeout: 12_000 });

  await rahul.button('Dadi, here now').dispatchEvent('click');
  await expect(rahul.page.getByText('Dadi is here now.')).toBeVisible();
  await rahul.page.getByText('Ask, send or tease').click();
  await expect(rahul.button(/^Play a prank/)).toBeVisible();
  await expect(rahul.button(/^Call Dadi/)).toBeVisible();
  await rahul.click(/^Wave$/);
  await expect(rahul.page.getByText('You waved to Dadi.')).toBeVisible();
  await expect(dadi.page.getByText('Rahul waved to you.')).toBeVisible({ timeout: 12_000 });
  await shot(dadi, info, 'f2-wave');
  await rahul.click(/^Wave$/);
  await expect(rahul.page.getByText('Give it a moment, then wave again.')).toBeVisible();
  await rahul.click(/^Close/);

  // A page put away is not at home; nor is one that asked not to be shown.
  await hidden(dadi, true);
  await expect(rahul.button('Dadi, here now')).toHaveCount(0, { timeout: 30_000 });
  await hidden(dadi, false);
  await expect(rahul.button('Dadi, here now')).toBeVisible({ timeout: 12_000 });
  await dadi.click(/^Settings/);
  await dadi.click(/^Show when I’m home/);
  await expect(rahul.button('Dadi, here now')).toHaveCount(0, { timeout: 30_000 });
  expect(rahul.answers.join('\n')).not.toContain('lastSeen');
  expect([...rahul.errors, ...dadi.errors]).toEqual([]);
  for (const p of [rahul, dadi]) await p.context.close();
});

test('news answered: a laddoo at once, a voice back, and a typed answer the other way', async ({ browser }, info) => {
  test.setTimeout(240_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const { rahul, dadi, join } = await twoAtHome(browser, info, handle);
  await join();
  const maa = await phone(browser, info, handle);
  const { keys } = (await rahul.kept()).homes.raichand;
  await maa.page.goto(inviteLink(info.project.use.baseURL, { family: 'raichand', as: 'nandini', key: keys.nandini }));
  await maa.click(/^Come in as/);
  await dadi.menu(/^News$/);
  await expect(dadi.page.getByRole('group', { name: 'Answer this story' })).toBeVisible({ timeout: 45_000 });
  // Nothing sample can be answered: there is nobody at another phone who told it.
  await expect(dadi.button('Answer them')).toHaveCount(0);

  await rahul.updates();
  await say(rahul, 'I finished my first marathon today.', store);
  await rahul.click(/^Close/);
  await expect(dadi.button('Answer them')).toBeVisible({ timeout: 20_000 });
  await dadi.click(/^Laddoo/);
  await expect(rahul.page.getByText(/Dadi sent you a laddoo for your news/)).toBeVisible({ timeout: 8000 });
  await expect(rahul.button(/^Call Dadi/)).toBeVisible();
  await shot(rahul, info, 'f2-laddoo');

  // Dadi answers over the news, in her own voice.
  await dadi.click('Answer them');
  await expect(dadi.page.getByRole('dialog', { name: 'Answer Rahul' })).toBeVisible();
  await dadi.page.waitForTimeout(1200);
  await shot(dadi, info, 'f2-answer-on-tv');
  await dadi.click(/^Say it/);
  await dadi.page.waitForTimeout(1600);
  await dadi.click(/^Stop \(/);
  await expect(dadi.page.getByRole('dialog', { name: 'Answer Rahul' }).locator('.answers .mine audio')).toHaveCount(1);
  await dadi.page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect(rahul.page.getByText('Dadi answered you.')).toBeVisible({ timeout: 12_000 });
  await rahul.click(/^Hear it/);
  const sheet = rahul.page.getByRole('dialog', { name: 'Answer Dadi' });
  await expect(sheet).toContainText('About this news');
  await expect(sheet.locator('audio')).toHaveAttribute('src', /^data:audio\//);
  await accessible(rahul, '.card');
  await shot(rahul, info, 'f2-voice-reply');

  // And may answer back, with the talk still open to both.
  await sheet.getByRole('textbox', { name: 'Your answer' }).fill('Thank you, Dadi.');
  await sheet.getByRole('button', { name: 'Send' }).click();
  await expect(sheet.locator('.answers .mine')).toContainText('Thank you, Dadi.');
  await expect(sheet.getByRole('textbox')).toHaveCount(1);
  await expect(dadi.page.getByText('Rahul answered you.').first()).toBeVisible({ timeout: 20_000 });
  await dadi.click(/^Read it/);
  await expect(dadi.page.getByRole('dialog', { name: 'Answer Rahul' })).toContainText('Thank you, Dadi.');
  await expect(dadi.page.getByRole('dialog', { name: 'Answer Rahul' }).locator('.answers li')).toHaveCount(2);

  // Maa was there all along and got neither answer.
  await expect.poll(() => maa.answers.join('\n').includes('marathon'), { timeout: 15_000 }).toBe(true);
  expect(maa.answers.join('\n')).not.toContain('"reply"');
  expect([...rahul.errors, ...dadi.errors, ...maa.errors]).toEqual([]);
  for (const p of [rahul, dadi, maa]) await p.context.close();
});

// On a phone the panel starts folded, so that whoever has just come in is not behind it.
const unfold = async (p, info) => {
  const panel = p.page.getByRole('region', { name: 'Today’s question' });
  await expect(panel).toBeVisible({ timeout: 12_000 });
  if (info.project.name === 'phone') await panel.getByRole('button', { name: 'Show' }).click();
  await expect(panel.getByRole('button', { name: 'Hide' })).toBeVisible();
};

test('the question of the day: sealed until you answer, then everybody’s, and on the news', async ({ browser }, info) => {
  test.setTimeout(300_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const { rahul, dadi, join } = await twoAtHome(browser, info, handle);
  await join();
  const maa = await phone(browser, info, handle);
  const { keys } = (await rahul.kept()).homes.raichand;
  await maa.page.goto(inviteLink(info.project.use.baseURL, { family: 'raichand', as: 'nandini', key: keys.nandini }));
  await maa.click(/^Come in as/);
  const panel = p => p.page.getByRole('region', { name: 'Today’s question' });
  const sheet = p => p.page.getByRole('dialog', { name: 'Today’s question' });

  await expect(panel(dadi)).toContainText('Nobody has answered yet.', { timeout: 12_000 });
  await unfold(dadi, info);
  await panel(dadi).getByRole('button', { name: 'Answer' }).click();
  await sheet(dadi).getByRole('textbox', { name: 'Your answer' }).fill('The radio songs on a Sunday morning.');
  await sheet(dadi).getByRole('button', { name: 'Send' }).click();
  await expect(sheet(dadi).getByText('Yours is in. The others hear it once they answer.')).toBeVisible();

  // Rahul is told she has, and his phone has not been sent a word of it.
  await expect(panel(rahul)).toContainText('Dadi has answered. Answer to hear hers.', { timeout: 20_000 });
  expect(rahul.answers.join('\n')).not.toContain('Sunday morning');
  expect(maa.answers.join('\n')).not.toContain('Sunday morning');
  await shot(rahul, info, 'f2-sealed-room');
  await unfold(rahul, info);
  await panel(rahul).getByRole('button', { name: 'Answer' }).click();
  await expect(sheet(rahul).getByRole('list', { name: 'Answers you can hear after yours' })).toContainText('Dadi');
  await accessible(rahul, '.card');
  await shot(rahul, info, 'f2-sealed-question');
  await small(rahul, info, 'f2-sealed-small');

  // Maa answers by voice; with no writer to hear it, her words cannot be got, and she is told to type.
  await unfold(maa, info);
  await panel(maa).getByRole('button', { name: 'Answer' }).click();
  await sheet(maa).getByRole('button', { name: 'Say it' }).click();
  await maa.page.waitForTimeout(1500);
  await sheet(maa).getByRole('button', { name: /^Stop \(/ }).click();
  await expect(sheet(maa).getByRole('alert')).toContainText('You can type your answer.');
  await sheet(maa).getByRole('textbox', { name: 'Your answer' }).fill('The pressure cooker, counting whistles.');
  await sheet(maa).getByRole('button', { name: 'Send' }).click();

  // And Rahul by voice, with the words written down for him.
  await rahul.context.route('**/api/hear', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ text: 'Old film songs.' }) }));
  await sheet(rahul).getByRole('button', { name: 'Say it' }).click();
  await rahul.page.waitForTimeout(1500);
  await sheet(rahul).getByRole('button', { name: /^Stop \(/ }).click();
  await expect(sheet(rahul).getByText('Sunday morning', { exact: false })).toBeVisible({ timeout: 20_000 });
  await expect(sheet(rahul).getByText('counting whistles', { exact: false })).toBeVisible({ timeout: 20_000 });
  await expect(sheet(rahul).locator('audio')).toHaveCount(1);
  await accessible(rahul, '.card');
  await shot(rahul, info, 'f2-answers-open');
  await sheet(rahul).getByRole('button', { name: 'Close' }).click();
  await expect(panel(rahul)).toContainText('answered too.');

  // Three have answered, so tonight's news has one more part.
  await rahul.menu(/^News$/);
  const on = rahul.page.getByRole('img', { name: /family answers/i });
  for (let i = 0; i < 20 && !(await on.isVisible()); i++) {
    await rahul.page.getByRole('button', { name: /^Next/ }).filter({ visible: true }).first().click({ timeout: 5000 }).catch(() => {});
    await rahul.page.waitForTimeout(900);
  }
  await expect(on).toBeVisible({ timeout: 30_000 });
  await expect(rahul.page.getByRole('group', { name: 'Answer this story' })).toHaveCount(0);
  // Each in turn: a typed one is read out, his own voice is played.
  await expect(rahul.page.getByText('Dadi says: The radio songs on a Sunday morning.').filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  await shot(rahul, info, 'f2-family-answers');
  await expect(rahul.page.getByText('Rahul: Old film songs.').filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  expect([...rahul.errors, ...dadi.errors, ...maa.errors]).toEqual([]);
  for (const p of [rahul, dadi, maa]) await p.context.close();
});

test('lamps together: one each, and the house glows when all are lit', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const { rahul, dadi, join } = await twoAtHome(browser, info, handle);
  const panel = p => p.page.getByRole('region', { name: 'Today’s question' });
  const shelf = p => p.page.getByRole('list', { name: 'Lamps today' });
  // Alone, there is no shelf to be empty.
  await unfold(rahul, info);
  await expect(shelf(rahul)).toHaveCount(0);
  await join();
  await unfold(dadi, info);
  await expect(shelf(rahul)).toBeVisible({ timeout: 15_000 });
  await expect(rahul.page.locator('.glow')).toHaveCount(0);
  await panel(dadi).getByRole('button', { name: 'Light your lamp' }).click();
  await expect(shelf(rahul)).toContainText('Dadi’s lamp is lit', { timeout: 15_000 });
  await expect(shelf(rahul)).toContainText('Your lamp is not lit yet');
  await accessible(rahul, '.room-notes');
  await shot(rahul, info, 'f2-lamps-half');
  await small(rahul, info, 'f2-lamps-small');
  await panel(rahul).getByRole('button', { name: 'Light your lamp' }).click();
  await expect(rahul.page.locator('.glow')).toBeVisible();
  await expect(rahul.page.getByText('Every lamp is lit tonight. The whole house is glowing.')).toBeVisible();
  await expect(dadi.page.locator('.glow')).toBeVisible({ timeout: 15_000 });
  await rahul.page.waitForTimeout(600);
  await shot(rahul, info, 'f2-glow');
  expect([...rahul.errors, ...dadi.errors]).toEqual([]);
  for (const p of [rahul, dadi]) await p.context.close();
});

// Voice first, with many phones: everybody talks at the same moment, and one of them then has no network.
test('three phones talking at once: every voice arrives once, in one order, and one made with no network goes by itself', async ({ browser }, info) => {
  test.setTimeout(240_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const [a, b, c] = [await phone(browser, info, handle), await phone(browser, info, handle), await phone(browser, info, handle)];
  const base = info.project.use.baseURL;
  // What each phone's voice is written down as, by a stand-in. It goes when the rest of the network does.
  const words = new Map([[a, 'The rain has started here.'], [b, 'The tulsi has new leaves today.'], [c, 'Dinner is nearly ready.']]);
  for (const p of [a, b, c]) await p.context.route('**/api/hear', route => (p.offline ? route.abort('internetdisconnected') : route.fulfill({ contentType: 'application/json', body: JSON.stringify({ text: words.get(p), by: 'Dictate' }) })));

  await a.page.goto(base);
  await a.click(/^Open this on another phone/);
  await a.click(/^Open this on another phone/);
  await expect(a.page.getByRole('img', { name: 'A code that opens the home as Dadi' })).toBeVisible();
  const { keys } = (await a.kept()).homes.raichand;
  for (const [p, as] of [[b, 'dadi'], [c, 'nandini']]) {
    await p.page.goto(inviteLink(base, { family: 'raichand', as, key: keys[as] }));
    await p.click(/^Come in as/);
    await expect(p.page.getByRole('button', { name: /^Tap to talk/ })).toBeVisible();
  }
  // Rahul comes in from the door.
  await a.click(/^Back$/);
  await a.click(/Watch tonight/);
  await a.click(/^Back/);

  const talk = async p => {
    await p.click(/^Tell family/);
    await p.click(/^Start talking/);
    await p.page.waitForTimeout(1500);
    await p.click(/^Stop/);
  };
  await Promise.all([a, b, c].map(talk));
  await Promise.all([a, b, c].map(p => p.click(/^Send to everyone/)));

  // Every phone's wall has all three, once each, in the same order.
  // In the order the wall shows them (picturesFor), which is by when each was said.
  const wall = async (p, among) => (await p.kept()).shared.pictures.sort(newestFirst).map(x => x.words).filter(w => among.includes(w));
  const three = [...words.values()];
  for (const p of [a, b, c]) await expect.poll(async () => (await wall(p, three)).length, { timeout: 20_000 }).toBe(3);
  const order = await wall(a, three);
  for (const p of [b, c]) expect(await wall(p, three)).toEqual(order);
  const voices = () => store.things().filter(t => t.kind === 'picture' && t.body.clip);
  expect(voices().map(t => t.body.words).sort()).toEqual([...three].sort());

  // With no network Maa's next voice waits, and says so, even after a reload.
  words.set(c, 'I will call after the news.');
  c.offline = true;
  await c.click(/^Say one more thing/);
  await c.click(/^Start talking/);
  await c.page.waitForTimeout(1500);
  await c.click(/^Stop/);
  await c.click(/^Everyone/);
  await c.click(/^Send to everyone/);
  await expect(c.page.getByText('Saved. It is waiting for the network, and will go by itself.')).toBeVisible({ timeout: 12_000 });
  await shot(c, info, 'voice-waiting');
  await c.page.reload();
  await expect(c.page.getByText('No network. What you said is waiting, and will go by itself.')).toBeVisible({ timeout: 12_000 });
  await shot(c, info, 'voice-waiting-after-reload');
  expect(voices()).toHaveLength(3);

  // The network is back, and it goes with nothing pressed.
  c.offline = false;
  await c.page.evaluate(() => dispatchEvent(new Event('online')));
  const later = () => voices().filter(t => t.body.words === 'I will call after the news.');
  await expect.poll(() => later().length, { timeout: 30_000 }).toBe(1);
  expect(later()[0].body.clip).toMatch(/^data:audio\//);
  for (const p of [a, b]) await expect.poll(async () => (await wall(p, ['I will call after the news.'])).length, { timeout: 12_000 }).toBe(1);
  await expect(c.page.getByText('No network.', { exact: false })).toHaveCount(0);
  await c.page.waitForTimeout(3000);
  expect(later()).toHaveLength(1);
  for (const p of [a, b]) expect(await wall(p, ['I will call after the news.'])).toHaveLength(1);

  expect([...a.errors, ...b.errors, ...c.errors]).toEqual([]);
  for (const p of [a, b, c]) await p.context.close();
});

// The whole idea in one go: said by voice on one phone, seen in the house and heard on the news on the other, which calls.
test('the dog tore the sofa: said by voice, the house shows it on both phones, Dadi hears it, and can call', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const store = redis(), handle = homeApi({ env: ENV, send: store.send });
  const [a, b] = [await phone(browser, info, handle), await phone(browser, info, handle)];
  const base = info.project.use.baseURL;
  await a.context.route('**/api/hear', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ text: 'The dog tore the sofa.', by: 'Dictate' }) }));
  await a.page.goto(base);
  await a.click(/^Open this on another phone/);
  await a.click(/^Open this on another phone/);
  await expect(a.page.getByRole('img', { name: 'A code that opens the home as Dadi' })).toBeVisible();
  const { keys } = (await a.kept()).homes.raichand;
  await b.page.goto(inviteLink(base, { family: 'raichand', as: 'dadi', key: keys.dadi }));
  await b.click(/^Come in as/);
  await expect(inside(b.page)).toBeVisible();
  await a.click(/^Back$/);
  await a.click(/Watch tonight/);
  await a.click(/^Back/);

  await a.click(/^Tell family/);
  await a.click(/^Start talking/);
  await a.page.waitForTimeout(1500);
  await a.click(/^Stop/);
  await a.click(/^Send to everyone/);
  await expect(a.page.getByText(/Your family can hear you now/)).toBeVisible({ timeout: 15_000 });
  await shot(a, info, 'sofa-1-sent');
  await a.click(/^Close/);
  for (const [p, name] of [[a, 'rahul'], [b, 'dadi']]) {
    await expect(p.page.getByText(/^Torn sofa, right here/)).toBeVisible({ timeout: 20_000 });
    await p.page.waitForTimeout(1200);
    await shot(p, info, `sofa-2-${name}`);
  }
  await b.click(/^Watch it$/);
  await expect(b.page.locator('.tvwords').getByText(/tore the sofa/i).first()).toBeVisible({ timeout: 40_000 });
  await shot(b, info, 'sofa-3-news');
  await b.click(/^Call Rahul/);
  await expect(b.page.locator('.card').getByRole('button', { name: /^Call Rahul/ })).toBeVisible();
  await shot(b, info, 'sofa-4-call');
  expect([...a.errors, ...b.errors]).toEqual([]);
  for (const p of [a, b]) await p.context.close();
});
