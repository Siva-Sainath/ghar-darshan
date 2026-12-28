// The words on a page someone photographed: { text, tongue, english }, or null. Kept larger, so small writing can be read.
export async function readPage(file, tongue) {
  try {
    const res = await fetch('/api/read', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ photo: await shrink(file, 1800), tongue }), signal: AbortSignal.timeout(55_000) });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

// A photo from this phone, made small enough to keep on it.
export async function shrink(file, most = 900) {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, most / Math.max(image.width, image.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * k), height: Math.round(image.height * k) });
  c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8);
}
export const photoSrc = photo => (/^(data|blob):/.test(photo) ? photo : `/photos/${photo}`);
// Photos large enough to fill the news have a small copy beside them, for the walls and the living room set,
// so the door page does not fetch the large one.
export const SMALL_COPIES = new Set(['dal', 'voice-mic', 'outfits', 'homework', 'letters', 'marathon', 'sunday', 'sweet-hands', 'kheer', 'station', 'dhaniya', 'laddoo-box', 'laddoo-clue', 'laddoo-last', 'lehenga', 'pickle', 'dabba', 'newspaper', 'fan', 'london-rain', 'kite-stuck', 'spelling-letters', 'salary-notes', 'walk-path', 'resolutions', 'on-the-phone', 'mehndi', 'scooter-key', 'driving-hands', 'puppies', 'dance-feet', 'mishti'].map(name => `${name}.jpg`));
// Every file photo has one, in a folder of its own.
export const smallSrc = photo => photoSrc(photo.startsWith('file/') ? photo.replace('file/', 'file/small/') : SMALL_COPIES.has(photo) ? `small/${photo}` : photo);

// Hands a file to the phone's own share sheet (WhatsApp and the rest), or saves it where there is none.
// Answers 'shared', 'saved' or 'stopped'.
export async function shareFile(file, text) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'stopped'; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
  return 'saved';
}
