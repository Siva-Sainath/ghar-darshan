// The prank workshop: traps you make, try on yourself, and set for somebody.
import { test, expect } from '@playwright/test';
import { ask, inside } from './dock.js';

const button = (page, name) => page.getByRole('button', { name }).first();
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
// Two seconds of nothing, as a recording.
const CLIP = `data:audio/wav;base64,${(() => { const n = 16000, b = Buffer.alloc(44 + n); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); b.fill(128, 44); return b.toString('base64'); })()}`;
let errors;

test.setTimeout(40_000);
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/**', r => r.fulfill({ status: 503, json: { error: 'off' } }));
});
test.afterEach(() => expect(errors).toEqual([]));

async function comeHome(page, { pranks = [], ...shared } = {}) {
  await page.addInitScript(([list, more]) => {
    if (localStorage.getItem('ghar-darshan-v3')) return;
    localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', greeted: ['rahul'], visited: ['living', 'kitchen', 'chai', 'archive', 'pets', 'bedroom'] }));
    localStorage.setItem('ghar-shared-v1', JSON.stringify({ ...more, pranks: list.map((p, i) => ({ id: `seed-${i}`, to: 'rahul', words: '', at: Date.now() - 1000, found: null, laughed: false, told: false, ...p })) }));
  }, [pranks, shared]);
  await page.goto('/');
  await button(page, /^Come in as/).click();
  await expect(inside(page)).toBeVisible();
}
const kept = page => page.evaluate(() => JSON.parse(localStorage.getItem('ghar-shared-v1')).pranks);

test('make your own trap, try it on yourself over the card, then set it', async ({ page }) => {
  // With motion on: with it off, one touch ends a trap.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await comeHome(page);
  await ask(page, 'play a prank on Rohan');
  await button(page, /^Make your own/).click();
  const card = page.locator('.composer').first();
  for (const name of [/^Laddoo$/, /^Bounces everywhere/, /^Boing$/]) await card.getByRole('button', { name }).click();
  await button(page, 'Try it on me').click();
  const loose = page.locator('.loose');
  await expect(loose).toHaveCount(6);
  await page.screenshot({ path: `test-results/trap-${test.info().project.name}.png` });
  // Touching one makes two.
  await loose.first().dispatchEvent('pointerdown');
  await expect(loose).toHaveCount(7);
  await button(page, 'Make it stop!').click();
  await expect(page.locator('.trap')).toHaveCount(0);
  await button(page, 'Set it up').click();
  await expect(page.getByText(/waiting for Rohan/)).toBeVisible();
  const [prank] = (await kept(page)).filter(p => p.kind === 'own');
  expect(prank.scene).toMatchObject({ act: 'bounce', thing: 'laddoo', noise: 'boing' });
});

test('a trap with somebody’s own scream plays to its end, then lets its photo and sound go', async ({ page }) => {
  await comeHome(page, { pranks: [{ from: 'rohan', kind: 'own', scene: { act: 'crack', thing: 'me', noise: 'boo', bait: '', photo: PHOTO, clip: CLIP, seconds: 2 } }] });
  const trap = page.locator('.trap');
  await expect(trap).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1500);
  await expect(trap).toBeVisible();
  await button(page, 'My screen!').click();
  await expect(page.getByText('Rohan got you!')).toBeVisible();
  await page.locator('.gotcha button').last().click();
  await expect(page.locator('.gotcha')).toHaveCount(0);
  const [prank] = await kept(page);
  expect(prank.scene.photo ?? prank.scene.clip ?? null).toBeNull();
});

test('nothing sudden is offered for, or reaches, somebody who said no', async ({ page }) => {
  await comeHome(page, { noJumps: ['rohan', 'rahul'], pranks: [{ from: 'rohan', kind: 'jump', scene: { act: 'jump', thing: 'ghost', noise: 'boo', bait: 'Look.' } }] });
  await page.waitForTimeout(4000);
  await expect(page.locator('.trap')).toHaveCount(0);
  await ask(page, 'play a prank on Rohan');
  await expect(button(page, /^Bouncing laddoos/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Look very closely|Flying chappal)/ })).toHaveCount(0);
  await button(page, /^Make your own/).click();
  await expect(page.getByRole('button', { name: /^(Jumps at them|Hits the screen)/ })).toHaveCount(0);
});
