// Two phones in one home. Each browser context is a phone; all of them reach the real api/home.js, run here with
// a Redis kept in memory. No Sarvam, no network: the writer is off, so lines are quoted as they were typed.
import { test, expect } from '@playwright/test';
import { homeApi } from '../api/home.js';
import { ADD, SINCE } from '../api/_store.js';
import { inviteLink } from '../src/core/invite.js';

function redis() {
  const data = new Map();
  const make = (k, empty) => data.get(k) ?? (data.set(k, empty()), data.get(k));
  const run = {
    GET: k => data.get(k) ?? null,
    SET(k, v, ...opts) { if (opts.includes('NX') && data.has(k)) return null; data.set(k, String(v)); return 'OK'; },
    INCR(k) { const n = Number(data.get(k) ?? 0) + 1; data.set(k, String(n)); return n; },
    HGET: (k, f) => data.get(k)?.get(f) ?? null,
    EVAL(script, count, ...rest) {
      const keys = rest.slice(0, count), args = rest.slice(count).map(String);
      const [family, log, meta, ids] = keys;
      if (!data.has(family)) return script === ADD ? -1 : null;
      const list = make(log, () => []);
      if (script === ADD) {
        const [sent, thing, , , , ...refs] = args, known = make(ids, () => new Map()), counted = make(meta, () => new Map());
        if (known.has(sent)) return Number(known.get(sent));
        const n = list.push(thing);
        counted.set('n', String(n));
        known.set(sent, String(n));
        for (let i = 0; i < refs.length; i += 2) if (!known.has(refs[i])) known.set(refs[i], refs[i + 1]);
        return n;
      }
      if (script === SINCE) return [list.length, list.slice(Math.min(Number(args[0]), list.length))];
      throw new Error('a script this fake does not know');
    },
  };
  return {
    data,
    things: () => [...data].filter(([k]) => k.endsWith(':log')).flatMap(([, v]) => v.map(t => JSON.parse(t))),
    async send(url, init) { const [name, ...args] = JSON.parse(init.body); return new Response(JSON.stringify({ result: run[name](...args) })); },
  };
}
const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };

async function phone(browser, info, handle) {
  const context = await browser.newContext({ ...info.project.use, permissions: ['clipboard-read', 'clipboard-write'] });
  const it = { context, offline: false, refuse: null, answers: [], asked: [], errors: [], polls: 0 };
  await context.route('**/api/home', async route => {
    if (it.offline) return route.abort('internetdisconnected');
    const request = route.request(), body = request.postData();
    it.asked.push({ url: request.url(), body: JSON.parse(body) });
    // Once, the server says no for good, as it would for news that is somebody else's to tell.
    if (it.refuse && JSON.parse(body).op === 'add') {
      const error = it.refuse;
      it.refuse = null;
      return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error }) });
    }
    const res = await handle(new Request(request.url(), { method: 'POST', headers: await request.allHeaders(), body }));
    const text = await res.text();
    it.answers.push(text);
    await route.fulfill({ status: res.status, contentType: 'application/json', body: text });
  });
  it.page = await context.newPage();
  it.page.on('pageerror', e => it.errors.push(e.message));
  it.button = name => it.page.getByRole('button', { name }).first();
  it.click = name => it.button(name).click();
  it.menu = async name => { await it.click(/^More/); await it.click(name); };
  it.kept = () => it.page.evaluate(() => ({ homes: JSON.parse(localStorage.getItem('ghar-home-v1')), shared: JSON.parse(localStorage.getItem('ghar-shared-v1')), mine: JSON.parse(localStorage.getItem('ghar-darshan-v3')) }));
  return it;
}
const say = async (p, words) => {
  await p.page.locator('#line').fill(words);
  await p.click(/^Send$/);
};
const shot = (p, info, name) => p.page.screenshot({ path: info.outputPath(`${name}.png`) }).then(() => info.attach(name, { path: info.outputPath(`${name}.png`), contentType: 'image/png' }));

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
  await a.page.getByText('Tara talks them in').click();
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
  await expect(b.page.locator('#prompt')).toBeVisible();
  expect(b.page.url()).not.toContain('#');
  expect((await b.kept()).homes.raichand.as).toBe('dadi');
  await b.menu(/^Family news/);
  // Past Tara's opening, so a story is on.
  await expect(b.page.getByRole('group', { name: 'Answer this story' })).toBeVisible({ timeout: 40_000 });

  // C is Maa, whom the line is about.
  await c.page.goto(inviteLink(base, { family: 'raichand', as: 'nandini', key: keys.nandini }));
  await c.click(/^Come in as/);
  await expect(c.page.locator('#prompt')).toBeVisible();

  // A says a line. B has it on TV within six seconds.
  await a.click(/^Back$/);
  await a.click(/Watch tonight/);
  await a.click(/^Back/);
  await a.menu(/^Updates/);
  await say(a, 'Maa made mango halwa today.');
  // The set says JUST IN first, then the line itself.
  await expect(b.page.getByRole('img', { name: /JUST IN\. Something from Rahul|mango halwa/ })).toBeVisible({ timeout: 6500 });
  await expect(b.page.getByText(/mango halwa/).or(b.page.getByRole('img', { name: /mango halwa/ })).filter({ visible: true }).first()).toBeVisible({ timeout: 12_000 });
  await shot(b, info, 'dadi-hears');

  // A laddoo from B reaches A.
  await b.click(/^Laddoo/);
  await expect.poll(async () => (await a.kept()).shared.reactions.map(r => `${r.from} ${r.kind}`), { timeout: 12_000 }).toContain('dadi proud');

  // Something for Dadi alone.
  await a.click(/^Close/);
  await a.menu(/^Tell one person something/);
  await a.click(/^Thank you for something/);
  await a.page.getByRole('dialog').getByRole('button', { name: 'Dadi' }).click();
  await a.page.locator('#words').fill('Thank you for the secret recipe.');
  await a.page.locator('.composer').getByRole('button').last().click();
  await expect.poll(async () => (await b.kept()).shared.notes.map(n => n.text), { timeout: 12_000 }).toContain('Thank you for the secret recipe.');

  // A big photo is made small enough to travel, and reaches B's wall.
  await a.click(/^Close/);
  await a.menu(/^Share a picture/);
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
  await a.menu(/^Play a prank/);
  await a.page.getByRole('dialog').getByRole('button', { name: 'Dadi' }).click();
  await a.click(/^Rubber lizard/);
  await a.click(/^Set it up/);
  await expect.poll(async () => (await b.kept()).shared.pranks.filter(p => p.from === 'rahul' && p.kind === 'lizard' && p.to === 'dadi').length, { timeout: 12_000 }).toBe(1);

  // A refusal is said kindly, leaves the list, and does not hold up what follows.
  a.refuse = 'sensitive';
  await a.click(/^Close/);
  await a.menu(/^Updates/);
  await say(a, 'Rahul painted the old gate today.');
  await expect(a.page.getByText('This is theirs to tell. Send it to one person?')).toBeVisible({ timeout: 8000 });
  await say(a, 'Rahul watered every plant today.');
  await expect.poll(() => store.things().filter(t => t.body.source === 'Rahul watered every plant today.').length, { timeout: 12_000 }).toBe(1);
  expect(store.things().filter(t => t.body.source === 'Rahul painted the old gate today.')).toHaveLength(0);
  expect((await a.kept()).homes.raichand.out).toHaveLength(0);

  // With no connection A keeps it, through a reload, and sends it once when the line is back.
  a.offline = true;
  await a.click(/^Close/);
  await a.menu(/^Updates/);
  await say(a, 'Rahul finished the marathon today.');
  await expect.poll(async () => (await a.kept()).homes.raichand.out.length).toBe(1);
  await a.page.reload();
  expect((await a.kept()).homes.raichand.out.length).toBe(1);
  a.offline = false;
  await a.page.evaluate(() => dispatchEvent(new Event('online')));
  const marathons = () => store.things().filter(t => t.body.source === 'Rahul finished the marathon today.');
  await expect.poll(() => marathons().length, { timeout: 15_000 }).toBe(1);
  await expect.poll(async () => (await a.kept()).homes.raichand.out.length).toBe(0);
  const heard = async () => Object.values((await b.kept()).mine.results).filter(r => r.story?.source === 'Rahul finished the marathon today.').length;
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
  await a.click(/^Open this on another phone/);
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
  await a.menu(/^Bring family in/);
  await expect(a.button(/^Invite/)).toBeVisible();
  await expect(a.button(/another phone/)).toHaveCount(0);
  expect(a.errors).toEqual([]);
  await a.context.close();
});
