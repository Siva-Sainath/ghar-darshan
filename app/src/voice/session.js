// iPhones treat a page's sound as background noise: the ring switch silences it, and recording needs the other mode.
// Where the browser lets us say which we are doing (Safari 16.4 on), we say. Elsewhere this does nothing.
export function audioSession(type) {
  try { if (globalThis.navigator?.audioSession) navigator.audioSession.type = type; } catch { /* the browser keeps its own */ }
}
