// Pictures of every empty room, for the news to be filmed in. Run with the dev server up:
//   npx vite --port 5188   then   node scripts/bake-rooms.mjs
// Run it again after the drawing of the house changes.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('@playwright/test');

const out = new URL('../public/rooms/', import.meta.url);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
await page.goto(process.env.URL ?? 'http://localhost:5188');
const pictures = await page.evaluate(async () => {
  const { createHome } = await import('/src/iso/home.js'), { HOMES } = await import('/src/iso/homes.js'), { ROOMS } = await import('/src/iso/rooms.js'), { UP_PX } = await import('/src/core/stage.js');
  const all = {};
  for (const home of Object.keys(HOMES)) for (const room of Object.keys(ROOMS)) {
    const host = document.createElement('div'), canvas = document.createElement('canvas');
    host.style.cssText = 'position:fixed;left:0;top:0;width:1400px;height:900px;overflow:hidden';
    host.append(canvas); document.body.append(host);
    const house = createHome(canvas, { still: true });
    house.set({ room, home, cast: [] });
    await new Promise(r => setTimeout(r, 120));
    const scale = canvas.getBoundingClientRect().width / canvas.width;
    const crop = document.createElement('canvas');
    crop.width = 680; crop.height = 530;
    crop.getContext('2d').drawImage(canvas, Math.round(canvas.width / 2) - 340, Math.round(UP_PX + 10 / scale) - 190, 680, 530, 0, 0, 680, 530);
    all[`${home}-${room}`] = crop.toDataURL('image/webp', .8);
    house.destroy(); host.remove();
  }
  return all;
});
let bytes = 0;
for (const [name, url] of Object.entries(pictures)) { const file = Buffer.from(url.split(',')[1], 'base64'); bytes += file.length; writeFileSync(new URL(`${name}.webp`, out), file); }
console.log(`${Object.keys(pictures).length} rooms, ${Math.round(bytes / 1024)} KB`);
await browser.close();
