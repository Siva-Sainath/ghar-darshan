// A viewer whose news is in Hindi: the first evening, their turn and the ending, and captions that leave the buttons
// where they are. No Sarvam: the recordings are the app's own.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import hindi from '../src/data/special.hi.json' with { type: 'json' };

test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } });

const button = (page, name) => page.getByRole('button', { name }).first();
const tv = page => page.locator('.tvfull canvas.news');
const dot = (page, title) => page.getByRole('button', { name: new RegExp(`^Part \\d+ of \\d+: ${title}$`) });
const words = page => page.locator('.tvwords .caption-words');
const panel = page => page.getByRole('dialog', { name: 'What happened today?' });
const line = (id, n) => hindi[id][n - 1].text;
let errors, asked;

test.beforeEach(async ({ page }) => {
  errors = []; asked = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => asked.push(r.url().split('/').pop()));
  await page.clock.setFixedTime(new Date('2026-12-26T19:00:00+05:30'));
});
test.afterEach(() => expect(errors).toEqual([]));

async function inHindi(page, device) {
  await page.addInitScript(d => {
    localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', prefs: { rahul: { tongue: 'hi' } } }));
    if (d) localStorage.setItem('ghar-device-v1', JSON.stringify(d));
  }, device);
  await page.goto('/');
}
// Frames for a person to look at.
async function frame(page, info, name) {
  if (!process.env.FRAMES) return;
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${process.env.FRAMES}/${name}-${page.viewportSize().width}.png` });
}
const hindiWords = () => asked.filter(n => n.startsWith('special.hi'));

test('an English viewer downloads none of the Hindi', async ({ page }) => {
  await page.goto('/');
  await button(page, /Watch tonight/).click();
  await expect(dot(page, 'YOUR TURN')).toBeVisible();
  expect(hindiWords()).toEqual([]);
  expect(asked.filter(n => n.startsWith('big-hi-'))).toEqual([]);
});

test('the first evening is in Hindi, through their turn to the ending', async ({ page }, info) => {
  test.setTimeout(150_000);
  await inHindi(page);
  await button(page, /Watch tonight|Come in/).waitFor();
  expect(hindiWords(), 'the front door stays light').toEqual([]);
  await button(page, /Watch tonight|Come in/).click();
  await expect(page.locator('.cold-words')).toHaveText(line('cold', 1));
  await frame(page, info, '1-message');
  await expect(words(page)).toContainText(line('teases', 1), { timeout: 15_000 });
  await expect(words(page).locator('p[lang=hi]')).toHaveCount(1);
  await expect(tv(page)).toHaveAttribute('aria-label', /^Ghar Darshan\. TONIGHT\./);
  await frame(page, info, '2-tonight');
  await dot(page, 'CASE FILE').click();
  await expect(words(page)).toContainText(line('case', 1), { timeout: 15_000 });
  await frame(page, info, '3-case');
  await dot(page, 'YOUR TURN').click();
  await expect(panel(page)).toBeVisible({ timeout: 15_000 });
  await expect(words(page)).toContainText(line('turn', 1));
  await frame(page, info, '4-turn');
  await panel(page).getByRole('button', { name: 'Type it' }).click();
  await page.getByRole('textbox', { name: 'Type what happened' }).fill('I planted tulsi by the window this morning.');
  await panel(page).getByRole('button', { name: 'Next', exact: true }).click();
  await panel(page).getByRole('button', { name: /^Everyone/ }).click();
  await panel(page).getByRole('button', { name: 'Send to everyone' }).click();
  await expect(tv(page)).toHaveAttribute('aria-label', /^JUST IN\. From Rahul/, { timeout: 15_000 });
  await expect(panel(page)).toHaveCount(0);
  await expect(words(page)).toContainText(line('weather', 1), { timeout: 60_000 });
  await dot(page, 'FROM HOME').click();
  await expect(tv(page)).toHaveAttribute('aria-label', /On the line: Dadi|FROM HOME/i, { timeout: 15_000 });
  await frame(page, info, '5-letters');
  await dot(page, 'Goodnight').click();
  const ending = page.locator('.ending');
  await expect(ending.getByRole('status')).toHaveText(hindi.end[0].text, { timeout: 20_000 });
  await expect(ending.getByRole('button')).toContainText(['Call Papa', 'See what Dadi saw', 'Watch again']);
  await frame(page, info, '6-ending');
  const { violations } = await new AxeBuilder({ page }).include('.tvfull').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map(v => v.id)).toEqual([]);
  // Every line heard was a Hindi recording.
  expect(asked.filter(n => /^(big|engaged)-.*\.mp3$/.test(n) && !n.startsWith('big-hi-'))).toEqual([]);
  await ending.getByRole('button', { name: 'Watch again' }).click();
  await expect(page.locator('.cold-words')).toHaveText(line('cold', 1));
});

test('the longest Hindi lines in the largest text leave every button on the screen', async ({ page }, info) => {
  await inHindi(page, { big: 2 });
  await button(page, /Watch tonight|Come in/).click();
  await dot(page, 'CASE FILE').click();
  await expect(words(page)).toContainText(line('case', 1), { timeout: 15_000 });
  const sizes = info.project.name === 'phone' ? [[390, 844], [360, 640]] : [[1366, 768]];
  const all = Object.entries(hindi).filter(([id]) => id !== 'cold').flatMap(([, lines]) => lines.map(l => l.text));
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(500);
    const bad = await page.evaluate(lines => {
      const p = document.querySelector('.tvwords .caption-words p[lang]'), was = p.textContent, out = [];
      for (const text of lines) {
        p.textContent = text;
        const head = document.querySelector('.tvfull header').getBoundingClientRect(), bar = document.querySelector('.tvwords').getBoundingClientRect();
        const off = [...document.querySelectorAll('.tvwords .choices .btn')].some(b => { const r = b.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < 0; });
        if (off || bar.top < head.bottom || p.scrollWidth > p.clientWidth + 1) out.push([text, Math.round(bar.top)]);
      }
      p.textContent = was;
      return out;
    }, all);
    expect(bad, `${width}x${height}`).toEqual([]);
    await frame(page, info, 'largest');
  }
});
