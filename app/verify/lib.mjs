// Starts the app, opens a browser and gives journeys a few plain helpers.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { installSarvam } from './fake-sarvam.mjs';

export const APP = fileURLToPath(new URL('..', import.meta.url));
export const VIEWPORTS = {
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  small: { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true },
  desktop: { viewport: { width: 1440, height: 900 } },
};

// The dev server runs app/api/*.js in this process, which is why the stand-in can sit between them and Sarvam.
export async function startApp({ live = false, fail } = {}) {
  const log = [];
  if (!live) process.env.SARVAM_API_KEY = 'stand-in-key';
  delete process.env.VERCEL;
  const restore = installSarvam(log, { live, fail });
  process.chdir(APP);
  const server = await createServer({ root: APP, logLevel: 'error', server: { port: 0, strictPort: false }, ...(!live && { mode: 'verify' }) });
  await server.listen();
  if (live && !process.env.SARVAM_API_KEY) { await server.close(); restore(); throw new Error('--live needs SARVAM_API_KEY in the environment or app/.env.local'); }
  // vite.config.js loads .env.local over what we set, so put the stand-in key back.
  if (!live) process.env.SARVAM_API_KEY = 'stand-in-key';
  const url = server.resolvedUrls.local[0];
  return { url, log, close: async () => { restore(); await server.close(); } };
}

export async function openBrowser() {
  return chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
}

// What a designer would flag without looking: sideways scroll, small targets, controls off screen, unnamed controls.
export const audit = page => page.evaluate(() => {
  const issues = [];
  const w = innerWidth;
  if (document.documentElement.scrollWidth > w + 1) issues.push(`page scrolls sideways (${document.documentElement.scrollWidth}px on ${w}px)`);
  for (const el of document.querySelectorAll('button, a[href], input, select, textarea, summary, label.btn')) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    if (!r.width || !r.height || s.visibility === 'hidden' || s.opacity === '0' || el.closest('.sr-only, [inert]') || el.matches('input[type=file], input[type=checkbox]')) continue;
    const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.labels?.[0]?.textContent || '').trim().slice(0, 40);
    if (!name) issues.push(`control with no name: <${el.tagName.toLowerCase()} class="${el.className}">`);
    if (r.width < 44 || r.height < 44) issues.push(`small target "${name}" ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return [...new Set(issues)];
});

export function makeContext(page, { app, dir, id, viewport }) {
  const steps = [], failures = [];
  let n = 0;
  mkdirSync(dir, { recursive: true });
  const t = {
    page, app, steps, failures, viewport,
    // Only calls Sarvam answered count.
    calls: product => app.log.filter(c => c.product === product && c.status === 200),
    async shot(label) {
      await page.waitForTimeout(350);
      const file = `${id}-${viewport}-${String(++n).padStart(2, '0')}-${label.replace(/\W+/g, '-')}.png`;
      await page.screenshot({ path: `${dir}/${file}` });
      steps.push({ label, file, issues: await audit(page), calls: app.log.map(c => c.product) });
    },
    check(ok, what) { if (!ok) failures.push(what); },
    button: name => page.getByRole('button', { name }).first(),
    click: async name => t.button(name).click({ timeout: 8000 }),
    // Waits for a Sarvam product to be reached, which is how a journey knows the feature is wired to it.
    // `since` is how many calls there already were, so an earlier step's call can't stand in for this one.
    async reached(product, ms = 15000, since = 0) {
      for (const until = Date.now() + ms; Date.now() < until; await page.waitForTimeout(150)) if (t.calls(product).length > since) return true;
      failures.push(`${product} was never called`);
      return false;
    },
    async sees(textOrRegex, ms = 12000) {
      try { await page.getByText(textOrRegex).first().waitFor({ state: 'visible', timeout: ms }); return true; }
      catch { failures.push(`never saw ${textOrRegex}`); return false; }
    },
    async arrive() { await page.goto(app.url); await page.getByRole('heading', { name: /^(Ghar Darshan|घर दर्शन)/ }).waitFor(); },
    // Setup, not the thing under test: skip the four welcome steps for a returning person.
    async comeHome(extra = {}) {
      await page.addInitScript(x => { if (!localStorage.getItem('ghar-darshan-v3')) localStorage.setItem('ghar-darshan-v3', JSON.stringify({ viewer: 'rahul', greeted: ['rahul'], visited: ['living', 'kitchen', 'chai', 'archive', 'pets'], ...x })); }, extra);
      await t.arrive();
      await t.click(/^(Come in as|अंदर आइए)/);
      await page.locator('.dock .bar').first().waitFor();
    },
    async ask(words) {
      const keys = page.getByRole('button', { name: 'Type instead' });
      if (await keys.isVisible()) await keys.click();
      await page.fill('#prompt', words); await page.keyboard.press('Enter');
    },
    async menu(name) { await t.click(/^More$/); await t.click(name); },
  };
  return t;
}
