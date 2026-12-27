// node scripts/show-speed.mjs: how long frames take on each of the big show's screens, on a phone with the processor
// slowed four times, measured the way verify/perf.mjs measures the news. Read it as better or worse, not as a phone.
import { startApp, openBrowser, VIEWPORTS } from '../verify/lib.mjs';

const app = await startApp(), browser = await openBrowser();
try {
  const context = await browser.newContext(VIEWPORTS.phone), page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem('ghar-darshan-v3', JSON.stringify({ muted: true })));
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Watch tonight’s news' }).click({ timeout: 60_000 });
  const on = () => page.evaluate(async () => { const s = (await import('/src/state/store.js')).director.get(); return s.at === 'part' ? s.part.id : s.at; });
  const skip = () => page.evaluate(async () => (await import('/src/state/store.js')).director.skip());
  const cdp = await context.newCDPSession(page);
  for (const want of ['teases', 'case', 'yash', 'wardrobe', 'turn', 'weather', 'sport', 'round', 'letters', 'kicker']) {
    for (let i = 0; i < 200 && await on() !== want; i++) {
      // On through the parts before it; a title card on the way in is left to finish.
      if (await on() !== 'between') await skip();
      await page.waitForTimeout(700);
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.waitForTimeout(1500);
    const gaps = await page.evaluate(() => new Promise(done => { const gaps = []; let last = performance.now(); const end = last + 4000; const f = now => { gaps.push(now - last); last = now; now < end ? requestAnimationFrame(f) : done(gaps.sort((a, b) => a - b)); }; requestAnimationFrame(f); }));
    console.log(`${want.padEnd(9)} still on ${(await on()).padEnd(8)} median ${Math.round(gaps[gaps.length >> 1])} ms, slow ${Math.round(gaps[Math.floor(gaps.length * .95)])} ms`);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
} finally {
  await browser.close();
  await app.close();
}
