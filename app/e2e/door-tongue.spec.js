import { test, expect } from '@playwright/test';

test('a parent can read the front door in Hindi, and it is still Hindi next time', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'हिन्दी में' }).click();
  await expect(page.getByRole('button', { name: 'आज की ख़बरें देखें' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'घर दर्शन' })).toBeVisible();
  await page.getByRole('button', { name: 'In English' }).click();
  await expect(page.getByRole('button', { name: 'Watch tonight’s news' })).toBeVisible();
});

test('the evening news follows the door’s language', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'हिन्दी में' }).click();
  await page.getByRole('button', { name: 'आज की ख़बरें देखें' }).click();
  await expect(page.locator('[lang="hi"]').filter({ hasText: /[\u0900-\u097F]{3}/ }).first()).toBeVisible({ timeout: 30_000 });
});

test('the English door does not fetch the Hindi letters', async ({ page }) => {
  const asked = [];
  page.on('request', r => asked.push(r.url()));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'हिन्दी में' })).toBeVisible();
  await page.waitForTimeout(1500);
  expect(asked.filter(u => /devanagari/.test(u))).toEqual([]);
});
