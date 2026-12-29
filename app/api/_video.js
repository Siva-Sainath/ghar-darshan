// How long a video really is, read from its own bytes, so a small file can't hide a long one: dubbing is charged by the
// second. Seconds, or null when it can't be told, and then it is refused.
const MOST_BOXES = 20_000;

// The boxes of an MP4 between two places: [name, where its insides start, where it ends].
function* boxes(b, from, to) {
  for (let at = from, n = 0; at + 8 <= to && n < MOST_BOXES; n++) {
    let size = b.readUInt32BE(at), head = 8;
    if (size === 1 && at + 16 <= to) { size = Number(b.readBigUInt64BE(at + 8)); head = 16; } else if (size === 0) size = to - at;
    if (size < head || at + size > to) return;
    yield [b.toString('latin1', at + 4, at + 8), at + head, at + size];
    at += size;
  }
}
const inside = (b, [, from, to], name) => [...boxes(b, from, to)].filter(x => x[0] === name);

function mp4Seconds(b) {
  const top = [...boxes(b, 0, b.length)], moov = top.find(x => x[0] === 'moov');
  if (!moov) return null;
  const long = [];
  const head = inside(b, moov, 'mvhd')[0];
  if (head) { const v1 = b[head[1]] === 1, at = head[1] + (v1 ? 20 : 12); long.push((v1 ? Number(b.readBigUInt64BE(at + 4)) : b.readUInt32BE(at + 4)) / b.readUInt32BE(at)); }
  // A recording made in the browser comes in pieces, each with its own times.
  const scale = {}, usual = {};
  for (const trak of inside(b, moov, 'trak')) {
    const tkhd = inside(b, trak, 'tkhd')[0], mdia = inside(b, trak, 'mdia')[0], mdhd = mdia && inside(b, mdia, 'mdhd')[0];
    if (!tkhd || !mdhd) continue;
    const id = b.readUInt32BE(tkhd[1] + (b[tkhd[1]] === 1 ? 20 : 12)), v1 = b[mdhd[1]] === 1, at = mdhd[1] + (v1 ? 20 : 12);
    scale[id] = b.readUInt32BE(at);
    long.push((v1 ? Number(b.readBigUInt64BE(at + 4)) : b.readUInt32BE(at + 4)) / scale[id]);
  }
  for (const mvex of inside(b, moov, 'mvex')) for (const x of inside(b, mvex, 'trex')) usual[b.readUInt32BE(x[1] + 4)] = b.readUInt32BE(x[1] + 12);
  const end = {};
  for (const moof of top.filter(x => x[0] === 'moof')) for (const traf of inside(b, moof, 'traf')) {
    const tfhd = inside(b, traf, 'tfhd')[0];
    if (!tfhd) return null;
    const flags = b.readUInt32BE(tfhd[1]) & 0xffffff, id = b.readUInt32BE(tfhd[1] + 4);
    const each = flags & 8 ? b.readUInt32BE(tfhd[1] + 8 + (flags & 1 ? 8 : 0) + (flags & 2 ? 4 : 0)) : usual[id] ?? 0;
    const tfdt = inside(b, traf, 'tfdt')[0];
    let t = tfdt ? (b[tfdt[1]] === 1 ? Number(b.readBigUInt64BE(tfdt[1] + 4)) : b.readUInt32BE(tfdt[1] + 4)) : end[id] ?? 0;
    for (const trun of inside(b, traf, 'trun')) {
      const f = b.readUInt32BE(trun[1]) & 0xffffff, count = b.readUInt32BE(trun[1] + 4), size = [0x100, 0x200, 0x400, 0x800].filter(x => f & x).length * 4;
      if (!(f & 0x100)) { t += count * each; continue; }
      let at = trun[1] + 8 + (f & 1 ? 4 : 0) + (f & 4 ? 4 : 0);
      for (let i = 0; i < count && at + 4 <= trun[2]; i++, at += size) t += b.readUInt32BE(at);
    }
    end[id] = Math.max(end[id] ?? 0, t);
  }
  for (const id of Object.keys(end)) if (scale[id]) long.push(end[id] / scale[id]);
  return Math.max(0, ...long.filter(Number.isFinite)) || null;
}

// WebM is written as numbered elements. Only the clock of the last piece matters.
function webmSeconds(b) {
  const size = at => {
    const first = b[at];
    if (!first) return null;
    const len = Math.clz32(first) - 23;
    let v = first & ((1 << (8 - len)) - 1), unknown = v === (1 << (8 - len)) - 1;
    for (let i = 1; i < len; i++) { v = v * 256 + b[at + i]; unknown &&= b[at + i] === 255; }
    return { v: unknown ? null : v, len };
  };
  let at = 0, clock = 0, last = null, tick = 1e6;
  const number = (from, n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + b[from + i]; return v; };
  for (let n = 0; at < b.length - 2 && n < 200_000; n++) {
    const idLen = Math.clz32(b[at]) - 23;
    if (!b[at] || idLen > 4) return null;
    const id = number(at, idLen), s = size(at + idLen);
    if (!s) return null;
    const from = at + idLen + s.len;
    // Step into the whole file, its facts, a piece and a group; read the clock; step over the rest.
    if ([0x18538067, 0x1549a966, 0x1f43b675, 0xa0].includes(id)) { at = from; continue; }
    if (s.v === null) return null;
    if (id === 0x2ad7b1) tick = number(from, s.v);
    if (id === 0xe7) { clock = number(from, s.v); last = Math.max(last ?? 0, clock); }
    if (id === 0xa3 || id === 0xa1) { const track = size(from); if (track && from + track.len + 2 <= b.length) last = Math.max(last ?? 0, clock + b.readInt16BE(from + track.len)); }
    at = from + s.v;
  }
  return last === null ? null : last * tick / 1e9;
}

export function videoSeconds(bytes) {
  const b = Buffer.from(bytes);
  try {
    if (b.length > 12 && b.toString('latin1', 4, 8) === 'ftyp') return mp4Seconds(b);
    if (b.length > 12 && b.readUInt32BE(0) === 0x1a45dfa3) return webmSeconds(b);
  } catch { /* cut short or not what it says */ }
  return null;
}

// A WebM recorded in the browser never says how long it is, and Sarvam then reads it as 0 seconds and refuses it.
// This writes the length into the file's facts. Anything else comes back as it was.
export function withLength(bytes, seconds) {
  const b = Buffer.from(bytes);
  if (b.length < 12 || b.readUInt32BE(0) !== 0x1a45dfa3) return b;
  // Step through the file's opening elements to its facts. Their number also appears in the index, so a search won't do.
  const sized = at => { const len = Math.clz32(b[at]) - 23; let v = b[at] & ((1 << (8 - len)) - 1); for (let i = 1; i < len; i++) v = v * 256 + b[at + i]; return { len, v }; };
  let info = 0, found = false;
  for (let n = 0; n < 40 && info + 12 < b.length && b[info]; n++) {
    const idLen = Math.clz32(b[info]) - 23, id = b.readUIntBE(info, Math.min(idLen, 4)), s = sized(info + idLen);
    if (!b[info + idLen]) return b;
    if (id === 0x1549a966) { found = true; break; }
    info += idLen + s.len + (id === 0x18538067 ? 0 : s.v);
  }
  if (!found) return b;
  const { len, v: size } = sized(info + 4), from = info + 4 + len;
  if (from + size > b.length) return b;
  const facts = b.subarray(from, from + size);
  if (facts.includes(Buffer.from([0x44, 0x89, 0x88])) || facts.includes(Buffer.from([0x44, 0x89, 0x84]))) return b;
  const tick = facts.indexOf(Buffer.from([0x2a, 0xd7, 0xb1]));
  const each = tick < 0 ? 1e6 : facts.readUIntBE(tick + 4, facts[tick + 3] & 0x7f);
  const long = Buffer.alloc(11), room = Buffer.alloc(8);
  long.set([0x44, 0x89, 0x88]); long.writeDoubleBE(seconds * 1e9 / each, 3);
  room.writeBigUInt64BE(0x0100000000000000n | BigInt(size + long.length));
  return Buffer.concat([b.subarray(0, info + 4), room, facts, long, b.subarray(from + size)]);
}
