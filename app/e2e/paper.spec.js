// The family's morning paper: asked for by name, readable, printed on one sheet and sent as one picture.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { inside, typeIn } from './dock.js';

const button = (page, name) => page.getByRole('button', { name }).first();
const sheet = page => page.locator('.card .paper-sheet');
let errors;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-26T08:00:00+05:30'));
  // No share sheet here, so the picture is saved, and can be looked at.
  await page.addInitScript(() => { Navigator.prototype.canShare = undefined; localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', greeted: ['rahul'], visited: ['living', 'kitchen', 'chai', 'archive', 'pets'] })); });
  await page.goto('/');
});
test.afterEach(() => expect(errors).toEqual([]));

const comeIn = async page => { await button(page, /^Come in as/).click(); await expect(inside(page)).toBeVisible(); };
const open = async page => {
  await comeIn(page);
  await typeIn(page, 'newspaper');
  await page.keyboard.press('Enter');
  await expect(sheet(page)).toBeVisible();
};

test('typing newspaper opens the reader’s own copy, big enough to read, with calls to make', async ({ page }) => {
  await open(page);
  await expect(sheet(page)).toContainText('Rahul’s copy');
  await expect(sheet(page)).not.toContainText('Rahul burnt');
  await expect(sheet(page).getByRole('heading', { name: 'Call today' })).toBeVisible();
  const size = await sheet(page).locator('.paper-lead .paper-text').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThanOrEqual(18);
  // Nothing sticks out of the side, at the usual size or with the biggest words.
  const spills = () => sheet(page).evaluate(el => Math.max(...[el, el.querySelector('.masthead')].map(x => x.scrollWidth - x.clientWidth)));
  expect(await spills()).toBeLessThanOrEqual(1);
  await page.evaluate(() => { document.documentElement.dataset.big = '2'; });
  expect(await spills(), 'biggest words').toBeLessThanOrEqual(1);
  await page.evaluate(() => { document.documentElement.dataset.big = '0'; });
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).include('.card').analyze();
  expect(violations.map(v => `${v.id} ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([]);
  await sheet(page).getByRole('button', { name: /^Call / }).first().click();
  await expect(sheet(page)).toBeHidden();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('the picture says who it is about first, and is a real page 1080 wide', async ({ page }) => {
  await open(page);
  await button(page, 'Send as a picture').click();
  await expect(page.getByText(/There is news about .+ in here\. Send it to anyone but/)).toBeVisible();
  await expect(page.getByText(/news about .*Rahul/)).toHaveCount(0);
  await button(page, 'Yes, make the picture').click();
  await expect(page.locator('.paper-look')).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Share it').click()]);
  expect(download.suggestedFilename()).toBe('ghar-darshan-paper.png');
  const made = await page.evaluate(async data => {
    const image = await createImageBitmap(await (await fetch(data)).blob());
    const g = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d');
    g.drawImage(image, 0, 0);
    const px = g.getImageData(0, 0, image.width, image.height).data;
    let ink = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i] < 160) ink++;
    return { width: image.width, height: image.height, ink: ink / (px.length / 4) };
  }, `data:image/png;base64,${readFileSync(await download.path()).toString('base64')}`);
  expect(made.width).toBe(1080);
  expect(made.height).toBeGreaterThan(1350);
  // Neither blank nor a slab of colour.
  expect(made.ink).toBeGreaterThan(.05);
  expect(made.ink).toBeLessThan(.6);
});

test('printing gives one A4 sheet with the paper and nothing else of the app', async ({ page }) => {
  await open(page);
  await expect(page.locator('.paper-print img.waiting')).toHaveCount(0);
  const pdf = await page.pdf({ preferCSSPageSize: true });
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g)).toHaveLength(1);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#root')).toBeHidden();
  await expect(page.locator('.paper-print .masthead')).toBeVisible();
  // All of it is on the sheet, not cut off at the foot.
  expect(await page.locator('.paper-print').evaluate(el => el.firstElementChild.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(1);
});

test('the paper is one tap from the end of the news and from Settings', async ({ page }) => {
  await comeIn(page);
  await typeIn(page, 'what is the news');
  await page.keyboard.press('Enter');
  const again = page.getByRole('button', { name: 'Watch again' });
  await expect(async () => {
    if (!(await again.isVisible())) await button(page, /^Next/).click({ timeout: 1000 });
    await expect(again).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 60_000, intervals: [300] });
  await button(page, 'Read the paper').click();
  await expect(sheet(page)).toBeVisible();
  // A call from the paper closes to the paper, and the paper closes to the end of the news it was opened from.
  await sheet(page).getByRole('button', { name: /^Call / }).first().click();
  await expect(sheet(page)).toBeHidden();
  await button(page, /^Close/).click();
  await expect(sheet(page)).toBeVisible();
  await button(page, /^Close/).click();
  await expect(sheet(page)).toBeHidden();
  await expect(again).toBeVisible();
  await button(page, 'Read the paper').click();
  await page.keyboard.press('Escape');
  await expect(again).toBeVisible();
  await button(page, /^Back/).click();
  await button(page, /^Settings/).click();
  await button(page, 'Family newspaper').click();
  await expect(sheet(page)).toBeVisible();
});
