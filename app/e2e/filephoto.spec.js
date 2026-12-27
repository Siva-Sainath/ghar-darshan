// A new line brings its own picture: theirs from Your turn, or else a file photo, on air and in the paper.
// The library here is the stand-in in test/, whose pictures are ones the app already has.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { typeIn } from './dock.js';

const fixture = JSON.parse(readFileSync(new URL('../test/filephotos.fixture.json', import.meta.url)));
const at = name => new URL(`../public/photos/${name}`, import.meta.url).pathname;
const WORDS = 'I finally passed my driving test.';
const button = (page, name) => page.getByRole('button', { name }).first();
const panel = page => page.getByRole('dialog', { name: 'What happened today?' });
const tv = page => page.locator('.tvfull canvas.news');
const sent = page => page.evaluate(() => (JSON.parse(localStorage.getItem('ghar-shared-v1') ?? '{}').pictures ?? []).filter(p => !p.sample && !p.id.startsWith('s')));
let errors;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-26T19:00:00+05:30'));
  await page.route(/\/assets\/filephotos-[\w-]+\.js$/, route => route.fulfill({ contentType: 'text/javascript', body: `export default ${JSON.stringify(fixture)};` }));
  await page.route(/\/photos\/file\//, route => route.fulfill({ path: at(fixture.find(p => route.request().url().endsWith(`/${p.id}.jpg`)).from) }));
});
test.afterEach(() => expect(errors).toEqual([]));

async function frame(page, info, name) {
  if (!process.env.FRAMES) return;
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${process.env.FRAMES}/${name}-${info.project.name}.png` });
}
async function myTurn(page) {
  await page.goto('/');
  await button(page, /Watch tonight/).click();
  await page.getByRole('button', { name: /^Part \d+ of \d+: YOUR TURN$/ }).click();
  await expect(panel(page)).toBeVisible();
}
async function type(page, text) {
  await panel(page).getByRole('button', { name: 'Type it' }).click();
  await page.getByRole('textbox', { name: 'Type what happened' }).fill(text);
  await panel(page).getByRole('button', { name: 'Next', exact: true }).click();
}
async function toEveryone(page) {
  await panel(page).getByRole('button', { name: /^Everyone/ }).click();
  await panel(page).getByRole('button', { name: 'Send to everyone' }).click();
  await expect(tv(page)).toHaveAttribute('aria-label', /^JUST IN\. From Rahul/, { timeout: 15_000 });
}
// Tara telling it, when the picture has filled the set.
async function told(page, info, name) {
  await expect(page.locator('.tvwords .caption-words')).toContainText('A message from Rahul', { timeout: 20_000 });
  await frame(page, info, name);
}
// Somebody else's copy of the paper: nobody's own news is in theirs.
async function paper(page, info, name) {
  await page.evaluate(() => {
    const mine = JSON.parse(localStorage.getItem('ghar-darshan-v3'));
    localStorage.setItem('ghar-darshan-v3', JSON.stringify({ ...mine, viewer: 'anjali', seat: null, watched: true, greeted: ['anjali'], visited: ['living', 'kitchen', 'chai', 'archive', 'pets'] }));
  });
  await page.reload();
  await button(page, /^Come in as/).click();
  await typeIn(page, 'newspaper');
  await page.keyboard.press('Enter');
  // A story told in parts keeps the top of the page, so theirs may be further down.
  const theirs = page.locator('.card .paper-sheet section').filter({ has: page.locator('.paper-byline', { hasText: 'From Rahul' }) });
  await expect(theirs.locator('figure img:not(.waiting)')).toBeVisible();
  await theirs.locator('figure').scrollIntoViewIfNeeded();
  await frame(page, info, name);
  return theirs;
}

test('a line with no photo is shown with a file photo, and says so on air and in the paper', async ({ page }, info) => {
  await myTurn(page);
  await type(page, WORDS);
  await toEveryone(page);
  await expect(tv(page)).toHaveAttribute('aria-label', /\. File photo$/, { timeout: 15_000 });
  await expect.poll(async () => JSON.parse(await tv(page).getAttribute('data-boxes') ?? '{}').sample, 'the label is drawn').toBeTruthy();
  await told(page, info, 'file-on-air');
  const item = await paper(page, info, 'file-paper');
  await expect(item.locator('figcaption')).toHaveText('File photo');
  await expect(item.getByRole('img', { name: 'File photo for this story' })).toBeVisible();
});

test('a photo added at Your turn fills the picture and the paper, and no file photo takes its place', async ({ page }, info) => {
  await myTurn(page);
  const ways = panel(page);
  await frame(page, info, 'turn-choice');
  await ways.locator('input[type=file]').setInputFiles(at('mangoes.jpg'));
  await expect(ways.getByRole('img', { name: 'The picture that goes with your news' })).toBeVisible();
  await frame(page, info, 'turn-photo');
  const { violations } = await new AxeBuilder({ page }).include('.yourturn').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map(v => `${v.id} ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([]);
  await type(page, WORDS);
  await expect(ways.getByRole('img', { name: 'The picture that goes with your news' })).toBeVisible();
  expect(await sent(page), 'nothing goes before a choice').toEqual([]);
  await frame(page, info, 'turn-photo-who');
  await toEveryone(page);
  await told(page, info, 'own-on-air');
  await expect(tv(page)).not.toHaveAttribute('aria-label', /(File|Sample) photo/);
  expect((await sent(page))[0].photo).toMatch(/^data:image\/jpeg/);
  const item = await paper(page, info, 'own-paper');
  await expect(item.getByRole('img', { name: 'Photo from the sender' })).toBeVisible();
  await expect(item.locator('figcaption')).toHaveCount(0);
});

test('a photo can go with no words at all', async ({ page }) => {
  await myTurn(page);
  await panel(page).locator('input[type=file]').setInputFiles(at('mangoes.jpg'));
  await panel(page).getByRole('button', { name: 'Send just the photo' }).click();
  await expect(panel(page).getByRole('heading', { name: 'Who should hear this?' })).toBeVisible();
  await toEveryone(page);
  expect(await sent(page)).toHaveLength(1);
});

// The real library, not the stand-in: the file it names is there, and it is the one on air.
test('a marathon is shown with the running shoes from the library', async ({ page }, info) => {
  await page.unrouteAll({ behavior: 'wait' });
  const got = page.waitForResponse(r => r.url().endsWith('/photos/file/run-laces.jpg'));
  await myTurn(page);
  await type(page, 'I finished my first marathon today, and now my legs will not take me up the stairs at all.');
  await toEveryone(page);
  expect((await got).ok()).toBe(true);
  await expect(tv(page)).toHaveAttribute('aria-label', /\. File photo$/, { timeout: 15_000 });
  await told(page, info, 'marathon-on-air');
});
