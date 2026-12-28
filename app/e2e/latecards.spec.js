import { test, expect } from '@playwright/test';

// The help corner and memory rooms: reached by typing, and the box beside the mic shows its whole prompt.
for (const [say, title, box] of [['help corner', 'Help each other', 'Type what is hard'], ['memory rooms', 'Memory rooms', 'Name the room']]) {
  test(`${title}: opens in words, with room to type`, async ({ page }) => {
    await page.route('**/api/**', r => r.fulfill({ status: 503, body: '{}' }));
    await page.addInitScript(() => localStorage.setItem('ghar-device-v1', JSON.stringify({ watched: true })));
    await page.goto('/?at=2026-12-27T20:30');
    await page.getByRole('button', { name: /Watch tonight/ }).click();
    const back = page.getByRole('button', { name: /^Back/ });
    await back.click();
    if (!await page.locator('.dock input').isVisible()) await page.getByRole('button', { name: /^Type/ }).click();
    await page.locator('.dock input').fill(say);
    await page.locator('.dock input').press('Enter');
    const card = page.locator('.card').filter({ hasText: title });
    await expect(card).toBeVisible();
    const input = card.getByLabel(box);
    expect((await input.boundingBox()).width).toBeGreaterThan(140);
    await input.fill('Gully cricket club'); await input.press('Enter');
    await expect(card).toContainText('Gully cricket club');
  });
}
