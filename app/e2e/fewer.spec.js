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

for (const [how, act] of [['typing a request', page => ask(page, 'give me a hint')], ['speaking', page => button(page, /^Speak$/).click()], ['opening something', page => button(page, /^Settings/).click()]]) {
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
  await button(page, /^Speak$/).click();
  await page.waitForTimeout(1200);
  await button(page, /^Stop$/).click();
}
const close = page => button(page, /^Close/).click();
const card = (page, name) => expect(page.getByRole('dialog', { name })).toBeVisible();
// The arrows at the sides of the house, as many times as it takes.
async function walk(page, side, room) {
  await page.locator(`.way.${side}`).filter({ hasText: room }).click();
}

test('memories, recipes, chai and the radio are each in their room and a word away', async ({ page }) => {
  test.setTimeout(150_000);
  await page.route('**/api/route', route => route.fulfill({ status: 503, body: '{}' }));
  await comeHome(page);

  // By tapping: the radio in the living room, then round the house.
  await page.getByRole('button', { name: /radio/i }).first().dispatchEvent('click');
  await card(page, 'Radio');
  await close(page);
  await walk(page, 'left', 'Kitchen');
  await button(page, 'Cook something together').click();
  await card(page, 'Help me cook');
  await close(page);
  await walk(page, 'right', 'Living room');
  await walk(page, 'right', 'Evening chai');
  await page.locator('.spot').and(page.getByRole('button', { name: /cup|chai/i })).first().dispatchEvent('click');
  await card(page, 'Evening chai');
  await close(page);
  await walk(page, 'right', 'Memories');
  await page.locator('.spot:not(.door):not(.person)').first().dispatchEvent('click');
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
