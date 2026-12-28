import { test, expect } from '@playwright/test';
import { ask } from './dock.js';

// The voice budget can run out, or Sarvam can be away. The main thing must still happen, in the sender's own words.
test('with Sarvam resting, “The dog tore the sofa” still reaches the TV and tears the sofa', async ({ page }) => {
  test.setTimeout(90_000);
  await page.route('**/api/**', r => r.fulfill({ status: 429, json: { error: 'resting' } }));
  await page.addInitScript(() => localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })));
  await page.goto('/');
  await page.getByRole('button', { name: /Watch tonight/ }).click();
  await page.getByRole('button', { name: /^Back/ }).click();
  await ask(page, 'The dog tore the sofa');
  await page.getByRole('button', { name: /^Everyone/ }).click();
  await page.getByRole('button', { name: 'Send to everyone' }).click();
  const filmed = page.waitForRequest(r => /living-sofa\.webp$/.test(r.url()));
  await page.getByRole('button', { name: 'See it on TV' }).click();
  await filmed;
  await expect(page.getByRole('button', { name: /^Call Rahul/ })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: /^Back/ }).first().click();
  await expect(page.getByText('Torn sofa').first()).toBeVisible({ timeout: 15_000 });
});

test('asking for help keeps the words, and one tap shares them', async ({ page }) => {
  await page.route('**/api/**', r => r.fulfill({ status: 429, json: { error: 'resting' } }));
  await page.addInitScript(() => localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })));
  await page.goto('/');
  await page.getByRole('button', { name: /Watch tonight/ }).click();
  await page.getByRole('button', { name: /^Back/ }).click();
  await ask(page, 'I need help with my laptop');
  const card = page.locator('.card');
  await expect(card).toContainText('“I need help with my laptop”');
  await card.getByRole('button', { name: 'Ask the family' }).click();
  await expect(card).toContainText('Shared with the family');
  await expect(card.locator('.help')).toContainText('I need help with my laptop');
});
