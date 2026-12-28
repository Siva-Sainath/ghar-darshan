import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ask } from './dock.js';

const button = (page, name) => page.getByRole('button', { name }).first();
let errors;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-26T19:00:00+05:30'));
  await page.goto('/');
});
test.afterEach(() => expect(errors).toEqual([]));

async function accessible(page, where) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(violations.map(v => `${where}: ${v.id} ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

// The first evening on a device is the big show (broadcast.spec.js). These are about the short one, told after it.
async function pastTheFirst(page) {
  await page.evaluate(() => localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })));
  await page.reload();
}

// Press Next until the bulletin is over.
async function toTheEnd(page) {
  const again = page.getByRole('button', { name: 'Watch again' });
  await expect(async () => {
    if (!(await again.isVisible())) await button(page, /^Next/).click({ timeout: 1000 });
    await expect(again).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 60_000, intervals: [300] });
}

test('door, news, the ending and the first prank', async ({ page }) => {
  await expect(button(page, /Watch tonight/)).toBeVisible();
  await expect(page.getByText('Not connected with the film')).toBeVisible();
  await page.waitForTimeout(2500);
  await expect(page).toHaveScreenshot('door.png');
  await accessible(page, 'door');
  await pastTheFirst(page);

  await button(page, /Watch tonight/).click();
  await button(page, /^Next/).click();
  await page.waitForTimeout(2500);
  // The ticker never stops and the reactions arrive on their own time.
  await expect(page).toHaveScreenshot('news.png', { maxDiffPixelRatio: 0.06 });
  await accessible(page, 'news');

  await toTheEnd(page);
  await expect(button(page, /Now you say something/)).toBeVisible();
  const tell = await button(page, /Now you say something/).boundingBox();
  expect(tell.height, 'the main button stays on one or two lines').toBeLessThan(64);
  await accessible(page, 'ending');

  await button(page, /^Back/).click();
  await expect(button(page, /What’s going on/)).toBeVisible({ timeout: 10_000 });
});

test('calling a made-up family member is never a dead end', async ({ page }) => {
  await button(page, /Watch tonight/).click();
  await button(page, /^Back/).click();
  await button(page, /^More/).click();
  await expect(page.locator('.card .tile')).toHaveText(['News', 'Call', /^Pictures/, 'Family newspaper', 'Prank', 'Help each other', 'Memory rooms', 'Bring your family in']);
  await accessible(page, 'more');
  await button(page, 'Family newspaper').click();
  await expect(page.locator('.card .paper-sheet')).toBeVisible();
  await button(page, /^Close/).click();
  await button(page, /^More/).click();
  await button(page, 'Bring your family in').click();
  await expect(page.getByRole('dialog', { name: 'Bring your family in' })).toBeVisible();
  await button(page, /^Close/).click();
  await button(page, /^More/).click();
  await button(page, /^Call$/).click();
  // Who is free comes first, and the ringing phone after them.
  await expect(page.locator('.card .people button').first()).toContainText('Dadi');
  await expect(page.locator('.card .people button').first()).not.toHaveText('Someone is ringing');
  await button(page, /^Dadi/).click();
  await button(page, /^Call Dadi/).click();
  await expect(page.getByText('A practice call')).toBeVisible({ timeout: 10_000 });
  await accessible(page, 'call');
  await button(page, /Hang up/).click();
  await expect(page.getByText('A practice call')).toBeHidden();
});

test('one tap plays three stories to the end, Settings is short, and everything else can still be asked for', async ({ page }) => {
  test.setTimeout(180_000);
  await pastTheFirst(page);
  await button(page, /Watch tonight/).click();
  const label = page.locator('.tvfull canvas.news'), headlines = new Set();
  await expect(async () => {
    const said = await label.getAttribute('aria-label');
    if (!/^TONIGHT AT HOME|^undefined/.test(said)) headlines.add(said);
    await expect(button(page, /Now you say something/)).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 150_000, intervals: [500] });
  expect(headlines.size, [...headlines].join(' | ')).toBe(3);
  await expect(page.locator('.ending .btn.primary')).toHaveCount(1);
  await button(page, /Now you say something/).click();
  await expect(button(page, /Start talking/)).toBeVisible();
  // Closing goes back to the ending it was opened from, and Back goes to the room.
  await button(page, /^Close/).click();
  await expect(button(page, /Now you say something/)).toBeVisible();
  await button(page, /^Back/).click();
  await button(page, /^Settings/).click();
  const settings = page.getByRole('dialog');
  for (const name of ['Tara tells me the news in', 'Who I am']) await expect(settings.getByRole('combobox', { name })).toBeVisible();
  for (const name of [/^Sound:/, 'Normal words', 'Bigger words', 'Biggest words', /^Speak slowly/, 'Bring your family in']) await expect(settings.getByRole('button', { name })).toBeVisible();
  const sections = settings.locator('details.section');
  await expect(sections.locator('summary')).toHaveText(['How I look', 'The house', 'Family', 'Tell me when', 'Easier to see and hear', 'Start again']);
  await expect(sections.locator('button:visible')).toHaveCount(0);
  expect(await settings.locator('button:visible, select:visible, input:visible, summary:visible').count()).toBeLessThanOrEqual(15);
  // One open at a time.
  await sections.getByText('The house').click();
  await expect(settings.getByRole('button', { name: 'Move the furniture' })).toBeVisible();
  await sections.getByText('Easier to see and hear').click();
  await expect(settings.getByRole('button', { name: /^Stay still/ })).toBeVisible();
  await expect(settings.getByRole('button', { name: 'Move the furniture' })).toBeHidden();
  await accessible(page, 'settings');
  await button(page, /^Close/).click();
  for (const [words, title] of [['show family updates', 'Family updates'], ['share a picture', 'Share a picture'], ['what did they leave for me', 'Left for you'], ['tell them something', 'Tell them something'], ['what do you miss', 'What do you miss?']]) {
    await ask(page, words);
    await expect(page.getByRole('dialog', { name: title })).toBeVisible();
    await button(page, /^Close/).click();
  }
});
