// The big show in another language: a Hindi viewer from door to ending, switching in the middle, a language that is
// not ready, and lists and captions that leave the buttons where they are. No Sarvam: Hindi stands in as the second
// language (some of its recordings are still to be made, and those lines are read in silence).
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import special from '../src/data/special.json' with { type: 'json' };
import hindi from '../src/data/special.hi.json' with { type: 'json' };

test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } });

const button = (page, name) => page.getByRole('button', { name }).first();
const tv = page => page.locator('.tvfull canvas.news');
const dot = (page, title) => page.getByRole('button', { name: new RegExp(`^Part \\d+ of \\d+: ${title}$`) });
const words = page => page.locator('.tvwords .caption-words');
const panel = page => page.getByRole('dialog', { name: 'What happened today?' });
const english = (id, n) => special.parts.flatMap(p => [p, p.instead]).find(p => p?.id === id).beats[n - 1].text;
const line = (id, n) => hindi[id][n - 1].text;
let errors, asked;

test.beforeEach(async ({ page }) => {
  errors = []; asked = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => asked.push(r.url().split('/').pop()));
  await offered(page, ['en', 'hi']);
  await page.clock.setFixedTime(new Date('2026-12-26T19:00:00+05:30'));
});
test.afterEach(() => expect(errors).toEqual([]));

// The languages the show is offered in, as if their recordings were made.
async function offered(page, list) {
  await page.addInitScript(l => { globalThis.GHAR_READY_TONGUES = l; }, list);
}
async function speaking(page, tongue, device) {
  await page.addInitScript(([t, d]) => {
    if (sessionStorage.getItem('set')) return;
    sessionStorage.setItem('set', '1');
    localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', prefs: { rahul: { tongue: t } } }));
    if (d) localStorage.setItem('ghar-device-v1', JSON.stringify(d));
  }, [tongue, device]);
  await page.goto('/');
}
const inHindi = (page, device) => speaking(page, 'hi', device);
const prefs = page => page.evaluate(() => JSON.parse(localStorage.getItem('ghar-darshan-v3')).prefs);
const pick = page => page.getByRole('button', { name: /, language of the show$/ });
const list = page => page.getByRole('list', { name: 'Language of the show' });
const enter = page => button(page, /Watch tonight|Come in|आज की ख़बरें|अंदर आइए/).click();
// Frames for a person to look at.
async function frame(page, info, name) {
  if (!process.env.FRAMES) return;
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${process.env.FRAMES}/${name}-${page.viewportSize().width}.png` });
}
const hindiWords = () => asked.filter(n => /^special\.[a-z]+-/.test(n));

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
  await button(page, /Watch tonight|Come in|आज की ख़बरें|अंदर आइए/).waitFor();
  expect(hindiWords(), 'the front door stays light').toEqual([]);
  await button(page, /Watch tonight|Come in|आज की ख़बरें|अंदर आइए/).click();
  await expect(page.locator('.cold-words')).toHaveText(line('cold', 1));
  await expect(page.locator('.cold-line')).toHaveText('आपके परिवार के संदेश, शाम की ख़बरों की तरह।');
  // The buttons around it are read in Hindi too.
  for (const name of ['वापस', 'टैप करके बोलें', 'आगे', 'जवाब दें या भेजें']) await expect(page.locator('.tvfull').getByRole('button', { name, exact: true })).toBeVisible();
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
  await expect(ending.getByRole('button')).toContainText(['Papa को फ़ोन करें', 'देखें, Dadi ने क्या देखा', 'फिर से देखें']);
  await frame(page, info, '6-ending');
  const { violations } = await new AxeBuilder({ page }).include('.tvfull').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.map(v => v.id)).toEqual([]);
  // Every line heard was a Hindi recording.
  expect(asked.filter(n => /^(big|engaged)-.*\.mp3$/.test(n) && !n.startsWith('big-hi-'))).toEqual([]);
  await ending.getByRole('button', { name: 'फिर से देखें' }).click();
  await expect(page.locator('.cold-words')).toHaveText(line('cold', 1));
});

test('the longest lines of every language, in the largest text, leave every button on the screen', async ({ page }, info) => {
  await inHindi(page, { big: 2 });
  await button(page, /Watch tonight|Come in|आज की ख़बरें|अंदर आइए/).click();
  await dot(page, 'CASE FILE').click();
  await expect(words(page)).toContainText(line('case', 1), { timeout: 15_000 });
  const sizes = info.project.name === 'phone' ? [[390, 844], [360, 640]] : [[1366, 768]];
  const all = ['hi', 'ta', 'te', 'bn', 'mr'].flatMap(t => Object.entries(JSON.parse(readFileSync(`src/data/special.${t}.json`))).filter(([id]) => id !== 'cold').flatMap(([, lines]) => lines.map(l => l.text)));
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

test('switched on the show’s own screen, the same line is said again in that language, and back by asking', async ({ page }, info) => {
  await speaking(page, 'en');
  await enter(page);
  await dot(page, 'CASE FILE').click();
  await expect(words(page)).toContainText(english('case', 1), { timeout: 15_000 });
  await expect(pick(page)).toHaveText('English');
  expect(hindiWords(), 'none before it is chosen').toEqual([]);
  await pick(page).click();
  await expect(list(page).getByRole('button')).toHaveText(['English', 'हिन्दी']);
  await expect(list(page).getByRole('button', { name: 'English' })).toBeFocused();
  await frame(page, info, 'list');
  await page.keyboard.press('Escape');
  await expect(list(page)).toHaveCount(0);
  await expect(pick(page)).toBeFocused();
  await expect(tv(page), 'Escape put the list away and not the TV').toBeVisible();
  await pick(page).click();
  await list(page).getByRole('button', { name: 'हिन्दी, Hindi' }).click();
  await expect(words(page)).toContainText(line('case', 1), { timeout: 10_000 });
  await expect(dot(page, 'CASE FILE')).toHaveAttribute('aria-current', /.+/);
  expect(asked.filter(n => n.startsWith('big-hi-case-1-')).length).toBeGreaterThan(0);
  expect((await prefs(page)).rahul.tongue).toBe('hi');
  await expect(pick(page)).toHaveText('हिन्दी');
  await frame(page, info, 'switched');
  // By asking, the same way the home's language has always been changed.
  await ask(page, 'speak in English');
  await expect(pick(page)).toHaveText('English', { timeout: 15_000 });
  await expect(words(page)).toContainText(/laddoo|newspaper|Krish/, { timeout: 15_000 });
  expect((await prefs(page)).rahul.tongue).toBe('en');
});

test('from Dadi’s seat the language chosen is your own, not hers', async ({ page }) => {
  await speaking(page, 'en');
  await enter(page);
  await dot(page, 'Goodnight').click();
  await button(page, 'See what Dadi saw').click({ timeout: 20_000 });
  await expect(words(page)).toContainText(english('secret', 1), { timeout: 15_000 });
  await pick(page).click();
  await list(page).getByRole('button', { name: 'हिन्दी, Hindi' }).click();
  await expect(words(page)).toContainText(line('secret', 1), { timeout: 10_000 });
  const chosen = await prefs(page);
  expect([chosen.rahul.tongue, chosen.dadi?.tongue]).toEqual(['hi', undefined]);
});

// What Dictate would have heard, said over the show.
async function ask(page, text) {
  await page.route('**/api/hear', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ text, by: 'Dictate' }) }));
  await page.route('**/api/route', route => route.fulfill({ status: 503, body: '{}' }));
  await page.locator('.tvfull header').getByRole('button', { name: /^(Tap to talk|टैप करके बोलें)$/ }).click();
  await page.waitForTimeout(1200);
  await page.locator('.tvfull header').getByRole('button', { name: /^(Tap to send|टैप करके भेजें)$/ }).click();
}

test('a language the big show is not ready in: the first evening is the short news instead, told in that language', async ({ page }) => {
  await speaking(page, 'te');
  await enter(page);
  await expect(tv(page)).toBeVisible();
  await page.waitForTimeout(3000);
  await expect(dot(page, 'CASE FILE')).toHaveCount(0);
  await expect(pick(page)).toHaveCount(0);
  await expect(words(page)).not.toContainText('big show');
});

test('asked in the middle for a language that is not ready, the big show stays in English, says so, and none of it is spoken live', async ({ page }, info) => {
  test.setTimeout(150_000);
  const calls = [];
  page.on('request', r => r.url().includes('/api/speak') && calls.push(r.postData()));
  await speaking(page, 'en');
  await enter(page);
  await dot(page, 'CASE FILE').click();
  await expect(words(page)).toContainText(english('case', 1), { timeout: 15_000 });
  await ask(page, 'speak in Telugu');
  await expect(words(page)).toContainText('The big show isn’t in తెలుగు yet, so this one is in English.', { timeout: 15_000 });
  await expect(pick(page)).toHaveText('English');
  await frame(page, info, 'unready');
  for (const title of ['ON THE LINE', 'FAMILY WEATHER', 'SPORT', 'PICTURE ROUND', 'FROM HOME', 'CASE CLOSED', 'Goodnight']) {
    await dot(page, title).click();
    await page.waitForTimeout(2500);
  }
  expect(calls.filter(c => c.includes('"te"'))).toEqual([]);
  expect(hindiWords()).toEqual([]);
  await expect(page.locator('.ending')).toBeVisible();
});

test('with every language listed, the button and its list fit, in the largest text', async ({ page }, info) => {
  await offered(page, ['en', 'hi', 'te', 'ta', 'ml', 'kn', 'mr', 'gu', 'pa', 'bn', 'od']);
  await speaking(page, 'ml', { big: 2 });
  await enter(page);
  await dot(page, 'CASE FILE').click();
  await expect(pick(page)).toHaveText('മലയാളം', { timeout: 15_000 });
  const sizes = info.project.name === 'phone' ? [[390, 844], [360, 640]] : [[1366, 768]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(500);
    const header = await page.locator('.tvfull header > *:not(h1)').evaluateAll(all => all.map(e => e.getBoundingClientRect().toJSON()));
    for (const [i, a] of header.entries()) {
      expect(a.right, `${width}: header`).toBeLessThanOrEqual(width);
      for (const b of header.slice(i + 1)) expect(a.right <= b.left + 1 || b.right <= a.left + 1, `${width}: header buttons apart`).toBe(true);
    }
    await frame(page, info, 'button');
    await pick(page).click();
    await expect(list(page).getByRole('button')).toHaveCount(11);
    const box = await list(page).boundingBox(), bar = await page.locator('.tvwords').boundingBox();
    expect(box.x >= 0 && box.x + box.width <= width && box.y >= 0, JSON.stringify(box)).toBe(true);
    expect(box.y + box.height, `${width}: the list ends above the words`).toBeLessThanOrEqual(bar.y);
    expect(await list(page).evaluate(e => e.scrollHeight <= e.clientHeight + 1), `${width}: all eleven without scrolling`).toBe(true);
    await frame(page, info, 'all-languages');
    const { violations } = await new AxeBuilder({ page }).include('.tvfull header').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(violations.map(v => v.id)).toEqual([]);
    await page.keyboard.press('Escape');
  }
});
