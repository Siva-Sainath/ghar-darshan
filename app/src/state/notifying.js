// The browser's side of notifications. They only go while the app is open or in a background tab: there is no
// server to push them once it is closed, and nothing here claims otherwise.
import together from '../data/together.json' with { type: 'json' };
import { notice } from '../core/notify.js';
import { get, set, membersOf } from './store.js';

export const kindsOn = s => ({ ...Object.fromEntries(Object.entries(together.notify.kinds).map(([id, k]) => [id, k.on])), ...s.notify[s.viewer] });

export const permission = () => globalThis.Notification?.permission ?? 'unsupported';
// Android shows notifications only through a service worker.
const worker = () => navigator.serviceWorker?.register('/sw.js').then(() => navigator.serviceWorker.ready).catch(() => null);
// Only ever called from a tap.
export async function ask() {
  if (permission() === 'default') await Notification.requestPermission().catch(() => {});
  if (permission() === 'granted') worker();
  return permission();
}

// Shown only when you are looking elsewhere; while you are here, the home says it itself.
export async function announce(kind, data) {
  if (!document.hidden || permission() !== 'granted') return;
  const s = get();
  const out = notice({ kind, data, on: kindsOn(s), sent: s.noticed, member: membersOf(s).find(m => m.id === s.viewer) });
  if (!out) return;
  set({ noticed: [...s.noticed.slice(-5), Date.now()] });
  const options = { body: out.body, tag: out.tag };
  const reg = await worker();
  if (reg) reg.showNotification(out.title, options).catch(() => {});
  else try { new Notification(out.title, options); } catch { /* this browser only allows them through a worker */ }
}
