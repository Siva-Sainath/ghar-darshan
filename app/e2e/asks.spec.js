// What the family gets is only ever what was chosen, and every screen fits and speaks plainly.
import { test, expect } from '@playwright/test';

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
  await button(page, /^Come in as/).click();
  await expect(page.locator('#prompt')).toBeVisible();
};
const type = async (page, words) => { await page.fill('#prompt', words); await page.keyboard.press('Enter'); };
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
const updates = async page => { await button(page, /^Settings/).click(); await button(page, /^Updates/).click(); };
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
  await button(page, /^Settings/).click();
  await button(page, 'Tell one person something').click();
  await button(page, 'What I ate today').or(button(page, 'A small win')).first().waitFor();
  await button(page, 'A small win').click();
  await page.locator('#words').fill('A small win today: the doctor says my diabetes is better');
  await page.locator('.composer > .choices .btn.primary').click();
  await asks(page, 'diabetes is better');
});
