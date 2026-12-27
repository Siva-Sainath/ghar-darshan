// What to load: the whole home, or the one small page a scanned code opens. Each comes in its own piece,
// so the small page never waits for the house.
const scanned = /^#send=([\w.-]+)(?:&n=([^&]*))?$/.exec(location.hash);
// A code that was cut short still opens the small page, which says so.
const sending = location.hash.startsWith('#send');
let sent = null;
if (sending) {
  // The key leaves the address bar at once. It is kept for this tab only.
  let name = '';
  try { name = decodeURIComponent(scanned?.[2] ?? '').slice(0, 40); } catch { /* a name cut short */ }
  sent = { key: scanned?.[1] ?? '', name };
  try { sessionStorage.setItem('ghar-send', JSON.stringify(sent)); } catch { /* private mode: it lasts until a reload */ }
  history.replaceState({ send: true }, '', location.pathname);
}
// A code scanned into a tab that is already open.
addEventListener('hashchange', () => location.hash.startsWith('#send') && location.reload());

if (sending || history.state?.send) {
  try { sent ??= JSON.parse(sessionStorage.getItem('ghar-send')); } catch { /* private mode */ }
  import('./send/SendPage.jsx').then(page => page.default(sent), () => dispatchEvent(new Event('ghar-failed')));
} else import('./root.jsx').catch(() => dispatchEvent(new Event('ghar-failed')));
