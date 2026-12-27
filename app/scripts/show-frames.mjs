// node scripts/show-frames.mjs [outDir] [viewer] [sizes] [parts]: the big show, one frozen picture for every line.
// The clock is the test's own, so each shot is taken a set time into its line, the same every run.
import { mkdirSync } from 'node:fs';
import { startApp, openBrowser } from '../verify/lib.mjs';

const [out = 'show-frames', viewer = 'rahul', sizes = '390x844,768x1024,1366x768', only = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const app = await startApp(), browser = await openBrowser();
const wanted = only ? only.split(',') : null;
try {
  for (const size of sizes.split(',')) {
    const [width, height] = size.split('x').map(Number), phone = width < 500;
    const context = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1, timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
    const page = await context.newPage();
    page.on('pageerror', e => console.log('page error:', e.message));
    await page.clock.install({ time: new Date('2026-12-27T21:00:00+05:30') });
    await page.addInitScript(() => localStorage.setItem('ghar-darshan-v3', JSON.stringify({ muted: true })));
    await page.goto(app.url);
    await page.getByRole('button', { name: 'Watch tonight’s news' }).click({ timeout: 60_000 });
    if (viewer !== 'rahul') await page.evaluate(async v => { const store = await import('/src/state/store.js'); store.set({ viewer: v }); store.watchBigShow(); }, viewer);
    // From here the clock moves only when this script moves it.
    await page.clock.pauseAt(new Date('2026-12-27T21:05:00+05:30'));
    const state = () => page.evaluate(async () => {
      const { director } = await import('/src/state/store.js'), s = director.get();
      return { at: s.at, part: s.part?.id, beat: s.beat, speaker: s.speaker, stamp: Boolean(s.part?.beats[s.beat]?.stamp) };
    });
    let key = '', since = 0, shot = true, n = 0, clock = 0;
    for (let i = 0; i < 3000; i++) {
      const s = await state();
      if (s.at === 'idle') break;
      const now = `${s.at}-${s.part ?? ''}-${s.beat ?? ''}`;
      if (now !== key) {
        key = now; since = clock; shot = false;
        // Real time for the pictures of the new part to arrive.
        if (s.at === 'between') await page.waitForTimeout(500);
      }
      const after = s.at === 'between' ? 900 : s.stamp ? 5000 : 1500;
      if (!shot && clock - since >= after) {
        shot = true; n++;
        if (!wanted || wanted.includes(s.part ?? s.at)) {
          await page.waitForTimeout(250);
          await page.clock.runFor(64);
          await page.screenshot({ path: `${out}/${width}-${String(n).padStart(2, '0')}-${now}.png` });
        }
      }
      await page.clock.runFor(250);
      clock += 250;
    }
    await context.close();
    console.log(size, 'done,', n, 'pictures');
  }
} finally {
  await browser.close();
  await app.close();
}
