// The first 14 seconds of a recording as a small WAV, which is what voice cloning listens to.
const RATE = 16_000, LONGEST = 14;
export async function asWav(clip, longest = LONGEST) {
  const ctx = new OfflineAudioContext(1, RATE, RATE);
  const heard = await ctx.decodeAudioData(await (await fetch(clip)).arrayBuffer());
  const length = Math.floor(Math.min(heard.duration, longest) * RATE);
  const out = new OfflineAudioContext(1, length, RATE), from = out.createBufferSource();
  from.buffer = heard; from.connect(out.destination); from.start();
  const sound = (await out.startRendering()).getChannelData(0);
  const bytes = new DataView(new ArrayBuffer(44 + length * 2));
  const word = (at, text) => [...text].forEach((c, i) => bytes.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF'); bytes.setUint32(4, 36 + length * 2, true); word(8, 'WAVEfmt ');
  bytes.setUint32(16, 16, true); bytes.setUint16(20, 1, true); bytes.setUint16(22, 1, true);
  bytes.setUint32(24, RATE, true); bytes.setUint32(28, RATE * 2, true); bytes.setUint16(32, 2, true); bytes.setUint16(34, 16, true);
  word(36, 'data'); bytes.setUint32(40, length * 2, true);
  for (let i = 0; i < length; i++) bytes.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sound[i])) * 32767, true);
  return new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(new Blob([bytes.buffer], { type: 'audio/wav' })); });
}
