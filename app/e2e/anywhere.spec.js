// News from outside the app: Rahul on a laptop, and the small page his own phone gets by scanning the code.
// The real api/home.js, _news.js and agent.js run behind the pages' routes, with a Redis kept in memory.
// No Sarvam, no network: a stand-in writer reads each line as typed, and calls the ones about a doctor private.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { homeApi } from '../api/home.js';
import { newsApi } from '../api/_news.js';
import { agentApi } from '../api/agent.js';
import { inviteLink } from '../src/core/invite.js';
import { fakeRedis } from '../test/fake-redis.js';
import { sarvam } from '../test/raichand-server.js';
import { ask } from './dock.js';

const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };
const LAPTOP = { viewport: { width: 1366, height: 768 }, hasTouch: false, isMobile: false };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const PRIVATE = 'I have a doctor’s appointment, the blood report came';
const DAL = 'I made my own dal for dinner and ate it all.';

function server() {
  const open = sarvam(), private_ = sarvam({ private: true });
  const chat = (system, user) => (/doctor|blood/i.test(user) ? private_ : open)(system, user);
  const redis = fakeRedis(() => Date.now()), tools = { env: ENV, send: redis.fetch, chat };
  return { redis, home: homeApi({ env: ENV, send: redis.fetch }), news: newsApi(tools), agent: agentApi(tools) };
}

async function device(browser, info, api, screen) {
  const context = await browser.newContext({ ...info.project.use, ...screen, permissions: ['clipboard-read', 'clipboard-write', 'microphone'] });
  // Sending from anywhere is looked at on an ordinary evening, past the big show a device opens with.
  await context.addInitScript(() => { if (!localStorage.getItem('ghar-device-v1')) localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })); });
  const it = { context, answers: [], urls: [], logged: [], errors: [], ops: [] };
  const serve = handle => async route => {
    const request = route.request(), method = request.method();
    const res = await handle(new Request(request.url(), { method, headers: await request.allHeaders(), ...(method === 'POST' && { body: request.postData() }) }));
    const text = await res.text();
    it.answers.push(text);
    if (request.url().endsWith('/api/home')) it.ops.push(JSON.parse(request.postData()).op);
    await route.fulfill({ status: res.status, contentType: 'application/json', body: text });
  };
  await context.route('**/api/home', serve(api.home));
  await context.route('**/api/news', serve(api.news));
  await context.route('**/api/hear', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ text: 'The tulsi has new leaves today.', by: 'Dictate' }) }));
  it.page = await context.newPage();
  it.page.on('pageerror', e => it.errors.push(e.message));
  it.page.on('console', m => it.logged.push(m.text()));
  it.page.on('request', r => it.urls.push(r.url()));
  it.button = name => it.page.getByRole('button', { name }).first();
  it.click = name => it.button(name).click();
  it.kept = () => it.page.evaluate(() => ({ homes: JSON.parse(localStorage.getItem('ghar-home-v1')), shared: JSON.parse(localStorage.getItem('ghar-shared-v1')), mine: JSON.parse(localStorage.getItem('ghar-darshan-v3')) }));
  it.stored = () => it.page.evaluate(() => JSON.stringify({ ...localStorage }));
  return it;
}
const shot = async (d, info, name) => {
  await d.page.waitForTimeout(700);
  const path = process.env.FRAMES ? `${process.env.FRAMES}/${name}.png` : info.outputPath(`${name}.png`);
  await d.page.screenshot({ path });
};

// What axe can check of WCAG 2.1 AA, on the parts this card adds.
const accessible = async (d, part) => expect((await new AxeBuilder({ page: d.page }).include(part).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);

test.use({ launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } });

test('a phone that scanned the code sends news, and private news waits for a yes', async ({ browser }, info) => {
  test.skip(info.project.name !== 'laptop', 'it brings its own screens');
  test.setTimeout(240_000);
  const api = server(), base = info.project.use.baseURL;
  const rahul = await device(browser, info, api, LAPTOP), phone = await device(browser, info, api, PHONE);
  const card = () => rahul.page.getByRole('dialog');
  const toRoom = async () => { await rahul.click(/^Back/); };
  const openCard = async () => { await rahul.click(/^More/); await rahul.click(/^Bring your family in/); await rahul.click(/^Let my AI assistant send news/); };

  // The cousins' pranks would pop up over the room in the middle of this.
  await rahul.page.addInitScript(() => { if (!localStorage.getItem('ghar-shared-v1')) localStorage.setItem('ghar-shared-v1', JSON.stringify({ noPranks: ['rahul'] })); });
  await rahul.page.goto(base);
  await rahul.click(/Watch tonight/);
  await shot(rahul, info, 'laptop-tv');
  await toRoom();
  await openCard();
  // Nothing is shared and no key is asked for until a way is chosen.
  await expect(card().getByText('Choosing one opens a shared home.', { exact: false })).toBeVisible();
  expect(rahul.ops).not.toContain('open');
  await shot(rahul, info, 'laptop-anywhere');
  await rahul.click(/^From your phone’s camera/);
  await expect(card().getByRole('img', { name: 'A code that opens a page to send news as Rahul' })).toBeVisible();
  await shot(rahul, info, 'laptop-code');
  await accessible(rahul, '.anywhere');
  for (const [name, viewport] of [['app390', PHONE.viewport], ['app360', { width: 360, height: 740 }]]) {
    await rahul.page.setViewportSize(viewport);
    await shot(rahul, info, `${name}-code`);
    await rahul.click(/^Your assistant/);
    await shot(rahul, info, `${name}-assistant`);
    await card().getByText('Grok Bot', { exact: true }).scrollIntoViewIfNeeded();
    await card().getByText('Grok Bot', { exact: true }).click();
    await shot(rahul, info, `${name}-grok`);
    await rahul.click(/^Phone camera/);
  }
  await rahul.page.setViewportSize(LAPTOP.viewport);
  await rahul.click(/^Copy the link/);
  const link = await rahul.page.evaluate(() => navigator.clipboard.readText());
  const key = /#send=(a\.[a-f0-9]{32}\.rahul\.1\.[\w-]{22})&n=Rahul$/.exec(link)?.[1];
  expect(key).toBeTruthy();

  // His own assistant: the address is shown covered and copied whole.
  await rahul.click(/^Your assistant/);
  await expect(card().getByText('key=••••••••', { exact: false })).toBeVisible();
  await rahul.click(/^Copy the address/);
  expect(await rahul.page.evaluate(() => navigator.clipboard.readText())).toBe(`${base}/api/agent?key=${key}`);
  await shot(rahul, info, 'laptop-assistant');
  await card().getByText('Claude', { exact: true }).click();
  await expect(card().getByRole('link', { name: 'Claude’s help page' })).toBeVisible();
  await shot(rahul, info, 'laptop-assistant-claude');
  await card().getByText('Anything else', { exact: true }).click();
  await card().getByText('Then say').scrollIntoViewIfNeeded();
  await accessible(rahul, '.anywhere');
  await shot(rahul, info, 'laptop-assistant-else');
  await rahul.click(/^Close/);

  // The laptop watches the news.
  await rahul.click(/^More/);
  await rahul.click(/^News$/);
  await expect(rahul.page.getByRole('group', { name: 'Answer this story' })).toBeVisible({ timeout: 45_000 });

  // The phone page: the key leaves the address bar, stays in this tab only, and the house is not loaded.
  await phone.page.goto(link);
  await expect(phone.page.getByRole('heading', { name: 'You are Rahul' })).toBeVisible();
  expect(phone.page.url()).toBe(`${base}/`);
  await expect(phone.page.locator('canvas')).toHaveCount(0);
  expect(await phone.stored()).not.toContain(key);
  await phone.page.reload();
  await expect(phone.page.getByRole('heading', { name: 'You are Rahul' })).toBeVisible();
  await shot(phone, info, 'phone-390');
  await accessible(phone, '.send');
  await phone.page.setViewportSize({ width: 360, height: 740 });
  await shot(phone, info, 'phone-360');
  await phone.page.setViewportSize(PHONE.viewport);
  // By voice the words are written down first, to be read before they go.
  await phone.click(/^Say it instead/);
  await phone.page.waitForTimeout(1200);
  await phone.click(/^Stop/);
  await expect(phone.page.getByRole('textbox')).toHaveValue('The tulsi has new leaves today.');
  await expect(phone.page.getByText('Read it, then press Send.')).toBeVisible();
  await shot(phone, info, 'phone-heard');

  // A typed line breaks in on the laptop. It is Rahul's own news, so it is seen from Dadi's seat.
  await phone.page.getByRole('textbox').fill(DAL);
  // What was typed is still there after a reload, and nowhere but this tab.
  await phone.page.reload();
  await expect(phone.page.getByRole('textbox')).toHaveValue(DAL);
  expect(await phone.stored()).not.toContain(DAL);
  const from = Date.now();
  await phone.click(/^Send$/);
  await expect.poll(() => rahul.page.locator('.tvfull canvas.news').getAttribute('aria-label'), { timeout: 10_000, intervals: [100] }).toMatch(/^JUST IN\. From Rahul’s phone\. Rahul wrote: I made my own dal/);
  console.log(`send from the phone page to on air on the laptop: ${((Date.now() - from) / 1000).toFixed(1)} s`);
  await expect(rahul.page.getByText('Your own news, so this is Dadi’s TV.')).toBeVisible();
  await shot(rahul, info, 'laptop-breaks-in');
  await expect(phone.page.getByRole('heading', { name: 'On air' })).toBeVisible();
  await shot(phone, info, 'phone-on-air');
  await accessible(phone, '.send');
  await expect(rahul.page.getByRole('button', { name: 'Send from your phone' })).toBeVisible({ timeout: 45_000 });
  await expect(rahul.page.getByRole('button', { name: 'Call Rahul' })).toHaveCount(0);
  await shot(rahul, info, 'laptop-ending');
  await rahul.page.setViewportSize(PHONE.viewport);
  await shot(rahul, info, 'app390-ending');
  await rahul.page.setViewportSize({ width: 360, height: 740 });
  await shot(rahul, info, 'app360-ending');
  await rahul.page.setViewportSize(LAPTOP.viewport);
  await toRoom();

  // Private news waits, for Rahul only.
  await phone.click(/^Send another/);
  await phone.page.getByRole('textbox').fill(PRIVATE);
  await phone.click(/^Send$/);
  await expect(phone.page.getByRole('heading', { name: 'Waiting for your yes, in the app' })).toBeVisible();
  await shot(phone, info, 'phone-waiting');
  const waiting = rahul.page.getByRole('region', { name: 'Your phone wants to tell the family:' });
  await expect(waiting).toBeVisible({ timeout: 12_000 });
  await expect(waiting).toContainText(PRIVATE);
  await shot(rahul, info, 'laptop-waiting');
  await accessible(rahul, '.waiting');
  await rahul.page.setViewportSize(PHONE.viewport);
  await shot(rahul, info, 'app390-waiting');
  await rahul.page.setViewportSize({ width: 360, height: 740 });
  await shot(rahul, info, 'app360-waiting');
  await rahul.page.setViewportSize(LAPTOP.viewport);
  // From Dadi's seat it is not there, in the room or in Updates.
  await rahul.click(/^Settings/);
  await card().getByRole('combobox', { name: 'Who I am' }).selectOption('dadi');
  await rahul.click(/^Close/);
  await ask(rahul.page, 'show family updates');
  await expect(card().getByText(PRIVATE, { exact: false })).toHaveCount(0);
  await rahul.click(/^Close/);
  await expect(waiting).toHaveCount(0);
  await rahul.click(/^Settings/);
  await card().getByRole('combobox', { name: 'Who I am' }).selectOption('rahul');
  await rahul.click(/^Close/);
  await ask(rahul.page, 'show family updates');
  await expect(card().getByRole('region', { name: 'Your phone wants to tell the family:' })).toBeVisible();
  await expect(card().getByText('From Rahul’s phone').first()).toBeVisible();
  await shot(rahul, info, 'laptop-updates');
  // It is still there after a reload.
  await rahul.page.reload();
  await rahul.click(/^Come in as Rahul/);
  await expect(waiting).toBeVisible();

  // Dadi's own phone, and Maa's.
  const { keys } = (await rahul.kept()).homes.raichand;
  const dadi = await device(browser, info, api, PHONE), maa = await device(browser, info, api, PHONE);
  for (const [d, who] of [[dadi, 'dadi'], [maa, 'nandini']]) {
    await d.page.goto(inviteLink(base, { family: 'raichand', as: who, key: keys[who] }));
    await d.click(/^Come in as/);
  }

  // Send to one person: through the same screen as anything said, and only that person gets it.
  await waiting.getByRole('button', { name: 'Send to one person' }).click();
  await expect(card().getByRole('heading', { name: 'Who should hear this?' })).toBeVisible();
  await expect(card().getByText('This is about health.', { exact: false })).toBeVisible();
  await card().getByRole('group', { name: 'Which person' }).getByRole('button', { name: 'Dadi' }).click();
  await shot(rahul, info, 'laptop-choose');
  await card().getByRole('button', { name: 'Send to Dadi' }).click();
  await expect.poll(async () => (await dadi.kept()).shared?.notes?.map(n => n.text) ?? [], { timeout: 15_000 }).toContain(PRIVATE);
  await rahul.click(/^Close/);
  await expect(waiting).toHaveCount(0);
  await rahul.page.reload();
  await rahul.click(/^Come in as Rahul/);
  await rahul.page.waitForTimeout(6000);
  await expect(waiting).toHaveCount(0);
  expect((await rahul.kept()).mine.held).toEqual([]);
  expect(maa.answers.join('\n')).not.toContain('blood report');
  expect(await maa.stored()).not.toContain('blood report');

  // Don't send: gone for good, and nobody gets it.
  await phone.click(/^Send another/);
  await phone.page.getByRole('textbox').fill('Rahul has to see the doctor about his sugar.');
  await phone.click(/^Send$/);
  await expect(waiting).toBeVisible({ timeout: 12_000 });
  await waiting.getByRole('button', { name: 'Don’t send' }).click();
  await rahul.page.reload();
  await rahul.click(/^Come in as Rahul/);
  await rahul.page.waitForTimeout(6000);
  await expect(waiting).toHaveCount(0);
  expect(maa.answers.join('\n') + dadi.answers.join('\n')).not.toContain('sugar');

  // Send to everyone opens the same screen with that already picked, and still says what it noticed.
  await phone.click(/^Send another/);
  await phone.page.getByRole('textbox').fill('My blood test is on Friday at the hospital.');
  await phone.click(/^Send$/);
  await expect(waiting).toBeVisible({ timeout: 12_000 });
  await waiting.getByRole('button', { name: 'Send to everyone' }).click();
  await expect(card().getByRole('group', { name: 'Who should hear this?' }).getByRole('button', { name: /^Everyone/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(card().getByText('This is about health.', { exact: false })).toBeVisible();
  await card().getByRole('button', { name: 'Send to everyone', exact: true }).click();
  await rahul.click(/^Close/);
  await expect(waiting).toHaveCount(0);

  // His own news with the set off: the room says it is on, and shows it from Dadi's seat only when asked.
  await phone.click(/^Send another/);
  await phone.page.getByRole('textbox').fill('I planted marigolds by the door today.');
  await phone.click(/^Send$/);
  const came = rahul.page.getByText('Your news is on the family TV.');
  await expect(came).toBeVisible({ timeout: 12_000 });
  await expect(rahul.page.locator('.tvfull')).toHaveCount(0);
  await shot(rahul, info, 'laptop-came');
  await rahul.click(/^See it as Dadi/);
  await expect.poll(() => rahul.page.locator('.tvfull canvas.news').getAttribute('aria-label'), { timeout: 15_000 }).toMatch(/marigolds/);
  await rahul.click(/^Back/);
  await expect(came).toHaveCount(0);

  // Stopping the code: the phone page says so, when it sends and when it is opened again.
  // Also a quiet link under Tell family.
  await rahul.click(/^Tell family$/);
  await expect(card().getByRole('button', { name: 'Send news from anywhere' })).toBeVisible();
  await card().getByRole('button', { name: 'Send news from anywhere' }).scrollIntoViewIfNeeded();
  await shot(rahul, info, 'laptop-tell-link');
  await card().getByRole('button', { name: 'Send news from anywhere' }).click();
  await rahul.click(/^From your phone’s camera/);
  await rahul.click(/^Stop this code/);
  await shot(rahul, info, 'laptop-stop');
  await rahul.click(/^Yes, stop it/);
  await expect(card().getByText('The old one no longer works.', { exact: false })).toBeVisible();
  await phone.click(/^Send another/);
  await phone.page.getByRole('textbox').fill('I watered every plant today.');
  await phone.click(/^Send$/);
  await expect(phone.page.getByRole('heading', { name: 'This code has stopped' })).toBeVisible();
  await shot(phone, info, 'phone-stopped');
  await phone.page.reload();
  await expect(phone.page.getByRole('heading', { name: 'This code has stopped' })).toBeVisible();

  // The key went in headers and in the copied link, never in an address that was fetched, in storage or in a log.
  for (const d of [rahul, phone, dadi, maa]) {
    for (const url of d.urls) expect(url.split('#')[0]).not.toContain(key);
    expect(d.logged.join('\n')).not.toContain(key);
    expect(await d.stored()).not.toContain(key);
    expect(d.errors).toEqual([]);
    await d.context.close();
  }
});

test('a send link that lost its end says so, and never opens the house', async ({ page }) => {
  for (const end of ['#send=!!', '#send=', '#send', '#send=a.b!!&n=Rahul']) {
    await page.goto('about:blank');
    await page.goto(`/${end}`);
    await expect(page.getByRole('heading', { name: 'This code is not complete' }), end).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
  }
});
