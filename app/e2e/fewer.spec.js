// Fewer things on the screen, and nothing lost: pranks get out of the way, and what left a menu is still
// there in its room and by voice.
import { test, expect } from '@playwright/test';
import { ask, inside } from './dock.js';

const button = (page, name) => page.getByRole('button', { name }).first();
let errors;

test.use({ launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }, permissions: ['microphone'] });
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-26T19:00:00+05:30'));
});
test.afterEach(() => expect(errors).toEqual([]));

async function comeHome(page, pranks = []) {
  await page.addInitScript(list => {
    if (localStorage.getItem('ghar-darshan-v3')) return;
    localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', greeted: ['rahul'], visited: ['living', 'kitchen', 'chai', 'archive', 'pets', 'bedroom'] }));
    localStorage.setItem('ghar-shared-v1', JSON.stringify({ pranks: list.map((p, i) => ({ id: `seed-${i}`, to: 'rahul', words: '', at: Date.now() - 1000, found: null, laughed: false, told: false, ...p })) }));
  }, pranks);
  await page.goto('/');
  await button(page, /^Come in as/).click();
  await expect(inside(page)).toBeVisible();
}

test('a prank that fills the screen ends by itself, and does not come back', async ({ page }) => {
  await comeHome(page, [{ from: 'anjali', kind: 'motis' }]);
  await expect(page.locator('.prank')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.prank')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('.feedback')).toContainText('played a prank on you');
  await ask(page, 'go to the kitchen');
  await ask(page, 'go to the living room');
  await page.waitForTimeout(3500);
  await expect(page.locator('.prank')).toHaveCount(0);
});

for (const [how, act] of [['typing a request', page => ask(page, 'give me a hint')], ['speaking', page => button(page, /^Tap to talk$/).click()], ['opening something', page => button(page, /^Settings/).click()]]) {
  test(`a prank ends at once on ${how}`, async ({ page }) => {
    await comeHome(page, [{ from: 'anjali', kind: 'motis' }]);
    await expect(page.locator('.prank')).toBeVisible({ timeout: 10_000 });
    await act(page);
    await expect(page.locator('.prank')).toHaveCount(0, { timeout: 2000 });
  });
}

// What Dictate would have heard.
async function say(page, text) {
  await page.unroute('**/api/hear');
  await page.route('**/api/hear', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ text, by: 'Dictate' }) }));
  await button(page, /^Tap to talk$/).click();
  await page.waitForTimeout(1200);
  await button(page, /Tap to send$/).click();
}
const close = page => button(page, /^Close/).click();
const card = (page, name) => expect(page.getByRole('dialog', { name })).toBeVisible();
// The arrows at the sides of the house, as many times as it takes.
async function walk(page, side, room) {
  await page.locator(side === 'right' ? '.way.right' : '.way:not(.right)').filter({ hasText: room }).click();
}

test('memories, recipes, chai and the radio are each in their room and a word away', async ({ page }) => {
  test.setTimeout(150_000);
  await page.route('**/api/route', route => route.fulfill({ status: 503, body: '{}' }));
  await comeHome(page);

  // By tapping: the radio in the living room, then round the house.
  await button(page, 'Listen to the news').dispatchEvent('click');
  await card(page, 'Radio');
  await close(page);
  await walk(page, 'left', 'Kitchen');
  await button(page, 'Cook something together').click();
  await card(page, 'Help me cook');
  await close(page);
  await walk(page, 'right', 'Living room');
  await walk(page, 'right', 'Evening chai');
  await button(page, 'Pour chai').dispatchEvent('click');
  await card(page, 'Evening chai');
  await close(page);
  await walk(page, 'right', 'Memories');
  await page.getByRole('button', { name: /, (19|20)\d\d$/ }).first().dispatchEvent('click');
  await expect(page.getByRole('dialog')).toContainText(/\d{4}/);
  await close(page);

  // By voice, from the living room.
  await ask(page, 'go to the living room');
  await say(page, 'radio');
  await card(page, 'Radio');
  await close(page);
  await say(page, 'help me cook');
  await card(page, 'Help me cook');
  await close(page);
  await say(page, 'evening chai');
  await expect(page.locator('.feedback')).toContainText('Evening chai');
  await say(page, 'memories');
  await expect(page.locator('.feedback')).toContainText('Memories. Tap a year');
});

test('walking to another room while it records closes the mic and sends nothing; sent words are waited for, not recorded', async ({ page }) => {
  let heard = 0, answer;
  const slow = new Promise(done => { answer = done; });
  await page.route('**/api/route', route => route.fulfill({ status: 503, body: '{}' }));
  await page.route('**/api/hear', async route => { heard += 1; await slow; await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ text: 'go to the kitchen', by: 'Dictate' }) }); });
  await comeHome(page);
  await button(page, /^Tap to talk$/).click();
  await expect(button(page, /Tap to send$/)).toBeVisible();
  await page.waitForTimeout(600);
  await walk(page, 'right', 'Evening chai');
  await expect(button(page, /^Tap to talk$/)).toBeVisible({ timeout: 2000 });
  await page.waitForTimeout(3000);
  expect(heard, 'nothing was sent').toBe(0);
  // And a recording that was sent stops asking to be sent while the answer is on its way.
  await button(page, /^Tap to talk$/).click();
  await page.waitForTimeout(1200);
  await button(page, /Tap to send$/).click();
  await expect(button(page, /^Tap to talk$/)).toBeVisible({ timeout: 2000 });
  await expect(page.locator('.feedback')).toContainText('One moment');
  answer();
  await expect(page.locator('.feedback')).toContainText('go to the kitchen', { timeout: 8000 });
  expect(heard).toBe(1);
});

test('an answer stays long enough to be read before a new picture is mentioned, and the prank card fits', async ({ page }) => {
  await page.route('**/api/route', route => route.fulfill({ json: { action: 'unclear', sure: .2 } }));
  await comeHome(page);
  await page.waitForTimeout(3000);
  await ask(page, 'hmm');
  const line = page.locator('.feedback');
  await expect(line).toContainText('Heard: “hmm”');
  await page.waitForTimeout(5500);
  await expect(line).toContainText('Heard: “hmm”');
  await ask(page, 'play a prank on Poo');
  const box = page.getByRole('dialog', { name: 'Play a prank' });
  const ok = box.locator('.describe-prank').getByRole('button', { name: 'OK' });
  await ok.scrollIntoViewIfNeeded();
  const [a, b] = [await box.boundingBox(), await ok.boundingBox()];
  expect(b.x + b.width, 'OK is inside the card').toBeLessThanOrEqual(a.x + a.width - 8);
  expect(await box.locator('.card-body').evaluate(e => e.scrollWidth <= e.clientWidth), 'nothing runs off its side').toBe(true);
});
