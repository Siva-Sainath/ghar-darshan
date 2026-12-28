// What the family gets is only ever what was chosen, and every screen fits and speaks plainly.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { inviteLink } from '../src/core/invite.js';
import { ask, inside } from './dock.js';

const button = (page, name) => page.getByRole('button', { name }).first();
const BLOOD = 'my blood test came back and the doctor says I have diabetes';
const AT = '2026-12-26T19:00:00+05:30';
let errors;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date(AT));
});
test.afterEach(() => expect(errors).toEqual([]));
test.use({ launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } });
// The preview has no server, so what Sarvam Prism would answer is stood in for.
const prism = (page, action) => page.route('**/api/route', r => r.fulfill({ json: { action, sure: .99 } }));

const comeHome = async (page, extra = {}) => {
  await page.addInitScript(x => { if (!localStorage.getItem('ghar-darshan-v3')) localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', greeted: ['rahul'], visited: ['living', 'kitchen', 'chai', 'archive', 'pets'], ...x })); }, extra);
  await page.goto('/');
  await button(page, /^(Come in as|अंदर आइए)/).click();
  await expect(inside(page)).toBeVisible();
};
const type = ask;
// Everything this device has sent to the family: chat lines, and pictures or voices that were not samples.
const sent = page => page.evaluate(() => {
  const read = key => JSON.parse(localStorage.getItem(key) ?? '{}');
  return [...(read('ghar-darshan-v3').sent ?? []).filter(m => !m.received).map(m => m.text), ...(read('ghar-shared-v1').pictures ?? []).filter(p => !p.sample && p.from === 'rahul').map(p => p.words)];
});
const asks = async (page, words) => {
  await expect(page.getByRole('heading', { name: 'Who should hear this?' })).toBeVisible();
  if (words) await expect(page.locator('.say .huge-text')).toContainText(words);
  expect(await sent(page), 'nothing goes before a choice').toEqual([]);
};
const updates = async page => { await type(page, 'show family updates'); await expect(page.locator('#line')).toBeVisible(); };
const png = { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpO3AAAAABJRU5ErkJggg==', 'base64') };

test('private words typed in the main box ask who should hear them', async ({ page }) => {
  await prism(page, 'share');
  await comeHome(page);
  await type(page, BLOOD);
  await asks(page, BLOOD);
  await expect(button(page, /^One person/)).toHaveAttribute('aria-pressed', 'true');
  // The same words a second time ask again.
  await button(page, /^Start again/).click();
  await type(page, BLOOD);
  await asks(page, BLOOD);
});

test('a quarrel that nothing understood is offered to one person', async ({ page }) => {
  await prism(page, 'unclear');
  await comeHome(page);
  await type(page, 'I had a big fight with Anjali');
  await button(page, 'Tell one person').click();
  await asks(page, 'I had a big fight with Anjali');
});

test('a line or a picture from family updates asks first; several pictures with private words wait', async ({ page }) => {
  await comeHome(page);
  await updates(page);
  await page.locator('#line').fill(BLOOD);
  await button(page, /^Send$/).click();
  await asks(page, BLOOD);

  await button(page, /^Close/).click();
  await updates(page);
  await page.locator('input[type=file][multiple]').setInputFiles(png);
  await button(page, /^Send$/).click();
  await asks(page);
  await expect(page.locator('.say img.picked')).toBeVisible();

  await button(page, /^Close/).click();
  await updates(page);
  await page.locator('#line').fill(BLOOD);
  await page.locator('input[type=file][multiple]').setInputFiles([png, { ...png, name: 'b.png' }]);
  await button(page, /^Send$/).click();
  await expect(page.getByText(/one picture or none/)).toBeVisible();
  expect(await sent(page)).toEqual([]);
});

test('a line told to everyone is in family updates, once, and not for the person it is about', async ({ page }) => {
  const LINE = 'Rohan burnt the dal again and ate it anyway';
  await comeHome(page);
  await updates(page);
  await page.locator('#line').fill(LINE);
  await button(page, /^Send$/).click();
  await asks(page, LINE);
  await button(page, /^Everyone/).click();
  await page.locator('.say').getByRole('button', { name: /^(Send|Tell)/ }).last().click();
  await expect.poll(() => sent(page)).toEqual([LINE]);
  await button(page, /^Close/).click();
  await updates(page);
  await expect(page.locator('.updates li.mine', { hasText: LINE })).toHaveCount(1);
  await button(page, /^Close/).click();
  await button(page, /^Settings/).click();
  await page.getByRole('combobox', { name: 'Who I am' }).selectOption('rohan');
  await button(page, /^Close/).click();
  await updates(page);
  await expect(page.locator('.updates li').first()).toBeVisible();
  await expect(page.locator('.updates li', { hasText: LINE })).toHaveCount(0);
});

test('a voice note from family updates asks first, with the words written down', async ({ page, context }) => {
  await context.grantPermissions(['microphone']);
  await page.route('**/api/hear', r => r.fulfill({ json: { text: 'I had a fever all night', by: 'Dictate' } }));
  await comeHome(page);
  await updates(page);
  await button(page, /^Voice note/).click();
  await page.waitForTimeout(1500);
  await button(page, /^Stop \(/).click();
  await asks(page, 'I had a fever all night');
});

test('a ready line changed into something private asks first', async ({ page }) => {
  await comeHome(page);
  await type(page, 'tell them something');
  await button(page, 'What I ate today').or(button(page, 'A small win')).first().waitFor();
  await button(page, 'A small win').click();
  await page.locator('#words').fill('A small win today: the doctor says my diabetes is better');
  await page.locator('.composer > .choices .btn.primary').click();
  await asks(page, 'diabetes is better');
});

// Press Next until the bulletin is over.
const toTheEnd = async page => {
  const again = page.getByRole('button', { name: /^(Watch again|फिर से देखें)$/ });
  await expect(async () => {
    if (!(await again.isVisible())) await button(page, /^(Next|आगे)/).click({ timeout: 1000 });
    await expect(again).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 60_000, intervals: [300] });
};

test('notices are offered back in the room, never over the ending, which is in the language listened in', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'default' }));
  await comeHome(page, { prefs: { rahul: { tongue: 'hi' } } });
  await type(page, 'what is the news');
  await expect(page.locator('.tvfull canvas.news')).toBeVisible();
  await toTheEnd(page);
  await expect(page.locator('.tvfull canvas.news')).toHaveAttribute('aria-label', /आज रात घर पर\. अभी के लिए बस इतना/, { timeout: 20_000 }); // once Tara has said goodbye
  await page.waitForTimeout(500);
  await expect(page.getByText(/Shall I tell you/)).toHaveCount(0);
  await button(page, /^वापस/).click();
  await expect(page.getByText(/Shall I tell you/)).toBeVisible();
});

test('the prank button sits right under the prank chosen, in view', async ({ page }) => {
  await comeHome(page);
  await type(page, 'play a prank on Rohan');
  // All but the homemade one, which has its own things to choose in between.
  const rows = page.locator('.composer .people > .btn.row').filter({ hasNotText: 'Make your own' });
  for (const n of [0, 3, (await rows.count()) - 1]) {
    await rows.nth(n).click();
    const set = button(page, 'Set it up');
    await expect(set).toBeInViewport({ ratio: 1 });
    const row = await rows.nth(n).boundingBox(), at = await set.boundingBox();
    expect(at.y).toBeGreaterThan(row.y + row.height - 1);
    expect(at.y - (row.y + row.height), 'right under it').toBeLessThan(160);
  }
});

test('no label in any room is cut off at the side', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'it brings its own sizes');
  await page.addInitScript(() => localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', greeted: ['rahul'], visited: [] })));
  for (const [width, height] of [[360, 640], [390, 844], [768, 1024]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    // A room's things are named the first time you are in it.
    await page.evaluate(() => localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', greeted: ['rahul'], visited: [] })));
    await page.reload();
    await button(page, /^(Come in as|अंदर आइए)/).click();
    for (const room of ['living room', 'kitchen', 'evening chai', 'memories', 'courtyard']) {
      await type(page, `go to the ${room}`);
      await page.waitForTimeout(700);
      const cut = await page.evaluate(() => [...document.querySelectorAll('.spot.named .tag')].map(t => ({ text: t.textContent, r: t.getBoundingClientRect() })).filter(({ r }) => r.right > 0 && r.left < innerWidth && (r.left < 0 || r.right > innerWidth)).map(x => x.text));
      expect(cut, `${width} ${room}`).toEqual([]);
    }
  }
});

test('asked to remind, it says it can’t, and offers a call or a calendar file', async ({ page }) => {
  await comeHome(page);
  await type(page, 'Remind me to call Dadi');
  const card = page.locator('.card');
  await expect(card).toContainText('This app can’t remind you.');
  await expect(card.getByRole('button', { name: 'Call Dadi now' })).toBeVisible();
  await card.getByRole('button', { name: 'Tomorrow 11 AM' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), card.getByRole('link', { name: 'Add to my calendar' }).click()]);
  expect(download.suggestedFilename()).toBe('call-dadi.ics');
  expect(readFileSync(await download.path(), 'utf8')).toContain('SUMMARY:Call Dadi');
});

test('somebody invited sees their own family’s house behind the welcome, not the Raichands’', async ({ page }) => {
  const told = { name: 'The Sharmas', home: 'mumbai', city: 'Pune', you: { name: 'Asha', sex: 'f', city: 'Pune' }, people: [{ id: 'p1', name: 'Ramesh', is: 'father', sex: 'm', city: 'Delhi' }, { id: 'p2', name: 'Sunita', is: 'mother', sex: 'f', city: 'Delhi' }] };
  await page.goto('/' + inviteLink('', { family: 'own', own: { fid: 'abc', told }, as: 'p1' }).slice(1));
  await expect(page.getByText('Ramesh, your family is here. The Sharmas.')).toBeVisible();
  await expect(page.locator('.spot.person .tag').filter({ hasText: 'Sunita' })).toHaveCount(1);
  await expect(page.locator('.spot.person .tag').filter({ hasText: /^(Yash|Anjali|Dadi)$/ })).toHaveCount(0);
});

test('on a phone the radio’s Pause and Again show without scrolling', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone sizes');
  await comeHome(page);
  await type(page, 'radio');
  await expect(page.locator('.radio')).toBeVisible();
  for (const [width, height] of [[390, 844], [360, 640]]) {
    await page.setViewportSize({ width, height });
    for (const name of ['Pause', 'Again']) await expect(page.locator('.card').getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  }
});

test('a new family starts with two, says the rest can come later, and they can', async ({ page }) => {
  await page.goto('/');
  await button(page, /^Choose a family/).click();
  await button(page, /^Your own family/).click();
  await expect(page.getByText('You and one other person is enough to start. You can add the rest later in Settings')).toBeVisible();
  const add = async (name, is) => {
    await page.getByRole('textbox', { name: 'Their name' }).fill(name);
    await page.getByRole('combobox', { name: 'They are your' }).selectOption(is);
  };
  await page.getByRole('textbox', { name: 'Your name' }).fill('Asha');
  await button(page, /^Daughter/).click();
  await add('Meera', 'mother');
  for (const name of [/^That’s us/, /^Looks good/, /^Nothing, I’m fine/]) await button(page, name).click();
  await button(page, /^Settings/).click();
  await button(page, 'Add someone to Our family').click();
  await add('Suresh', 'father');
  await button(page, 'Save').click();
  const names = () => page.evaluate(() => { const own = JSON.parse(localStorage.getItem('ghar-device-v1')).own; return [own.fid, own.people.map(p => `${p.id} ${p.name}`)]; });
  const [, people] = await names();
  expect(people).toEqual(['own-me Asha', 'p1 Meera', 'p2 Suresh']);
  await expect(page.getByRole('combobox', { name: 'Who I am' }).getByRole('option', { name: 'Suresh', exact: true })).toHaveCount(1);
});

test('with one phone, the pretend family’s news can be answered, and the answer back is called a sample and leads to a call', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })));
  await comeHome(page);
  await type(page, 'what is the news');
  await button(page, 'Answer them').click({ timeout: 45_000 });
  const sheet = page.getByRole('dialog', { name: /^Answer / });
  await sheet.getByRole('textbox', { name: 'Your answer' }).fill('Did you check the dog?');
  await sheet.getByRole('button', { name: 'Send' }).click();
  await expect(sheet.locator('.answers .mine')).toContainText('Did you check the dog?');
  await expect(sheet.getByText('A sample answer from the pretend family')).toBeVisible({ timeout: 8000 });
  if (process.env.FRAMES) await page.screenshot({ path: `${process.env.FRAMES}/answer-${page.viewportSize().width}.png` });
  await sheet.getByRole('button', { name: /^Call / }).click();
  await expect(page.locator('.card').getByRole('button', { name: /^Call / }).first()).toBeVisible();
});

test('the newest screens fit: the memories room’s buttons, the album’s words and every face in the guessing game', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })));
  await comeHome(page);
  const whole = async (box, name) => {
    const size = page.viewportSize(), dock = await page.locator('.dock').boundingBox();
    await expect.poll(async () => { const b = await box.boundingBox(); return Boolean(b) && b.x >= 0 && b.x + b.width <= size.width && b.y >= 0 && b.y + b.height <= dock.y; }, { message: `${name} is on the screen` }).toBe(true);
  };
  const frame = name => process.env.FRAMES && page.screenshot({ path: `${process.env.FRAMES}/${name}-${page.viewportSize().width}.png` });
  await type(page, 'go to the memories room');
  await whole(button(page, 'Sit with the album'), 'Sit with the album');
  await whole(button(page, /^On this day/), 'On this day');
  await frame('memories');
  await type(page, 'show me the album');
  await whole(page.locator('.slide-line'), 'the words being read');
  await frame('album');
  await type(page, 'guess who');
  for (const face of await page.locator('.guess-face').all()) await face.scrollIntoViewIfNeeded().then(() => whole(face, 'a face'));
  await frame('guess');
});
