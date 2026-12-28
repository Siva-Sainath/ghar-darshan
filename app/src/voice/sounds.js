// Original little sounds, made with Web Audio. No recordings, no borrowed tunes.
export function createSounds(getContext) {
  const tone = (f, at, len, type = 'sine', vol = .2, to = f) => {
    const c = getContext(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + .05);
  };
  const noise = (at, len, vol = .15, freq = 1800) => {
    const c = getContext(), b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + at);
  };
  const cooker = at => { noise(at, .42, .2, 5200); tone(2350, at, .42, 'square', .025, 2900); };
  const all = {
    open: () => { [294, 370, 440, 587, 554].forEach((f, i) => tone(f, i * .16, .5, 'triangle', .14)); tone(147, .64, 1.2, 'triangle', .16); cooker(1.2); },
    whistle: () => { cooker(0); cooker(.55); cooker(1.1); },
    wipe: () => noise(0, .35, .08, 900),
    // Static, then the set finds the station.
    tune: () => { noise(0, .9, .1, 2400); tone(400, .1, .7, 'sine', .04, 1400); tone(880, .9, .35, 'sine', .12); },
    rewind: () => { noise(0, .5, .12, 700); tone(900, 0, .5, 'sawtooth', .03, 180); },
    board: () => [0, .08, .16, .24, .32, .4].forEach(t => noise(t, .05, .25, 2600)),
    card: () => [659, 523, 587, 392].forEach((f, i) => tone(f, i * .22, .6, 'sine', .16)),
    cricket: () => { noise(0, 1.2, .14, 1100); tone(2100, .05, .25, 'square', .025, 2300); },
    // The crowd again: Bunty calls the six outfits a six.
    style: () => all.cricket(),
    // Two taps on a microphone, then it squeaks.
    hello: () => { noise(0, .05, .3, 900); noise(.22, .05, .3, 900); tone(1800, .45, .3, 'sine', .05, 2600); },
    truck: () => { tone(415, 0, .18, 'square', .06); tone(330, .22, .35, 'square', .06); },
    matchbox: () => [0, .18, .27, .45].forEach((t, i) => i % 2 ? noise(t, .07, .3, 2600) : tone(150, t, .17, 'sine', .4, 60)),
    topper: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .3, 'triangle', .14)),
    missing: () => { tone(120, 0, .5, 'sine', .4, 40); tone(330, .1, .5, 'sawtooth', .04, 311); },
    ping: () => { tone(880, 0, .14, 'sine', .1); tone(1175, .09, .2, 'sine', .1); },
    thump: () => { tone(90, 0, .25, 'sine', .5, 40); noise(.05, .3, .2, 3000); },
    // For the pranks: sudden, but never louder than the news.
    boo: () => { tone(900, 0, .9, 'sawtooth', .16, 260); tone(1240, 0, .7, 'square', .06, 420); noise(0, .6, .3, 1500); tone(70, 0, .6, 'sine', .5, 40); },
    crack: () => { tone(110, 0, .2, 'sine', .5, 45); noise(0, .09, .5, 3200); [.1, .17, .22, .31].forEach(t => noise(t, .06, .22, 6000)); },
    boing: () => { tone(180, 0, .28, 'triangle', .3, 520); tone(520, .2, .25, 'triangle', .16, 240); },
    scuttle: () => [0, .06, .12, .18, .24, .3].forEach(t => noise(t, .03, .22, 4200)),
    // Reactions, about a second each.
    scold: () => [0, .16, .32].forEach(t => tone(300, t, .1, 'square', .05, 240)),
    tease: () => [660, 520, 660, 520].forEach((f, i) => tone(f, i * .12, .1, 'triangle', .12)),
    proud: () => [392, 494, 587, 784].forEach((f, i) => tone(f, i * .12, .4, 'triangle', .12)),
    fuss: () => [520, 620, 540].forEach((f, i) => tone(f, i * .18, .16, 'sine', .14, f * 1.1)),
    laugh: () => [0, .14, .28, .42].forEach((t, i) => tone(620 - i * 40, t, .11, 'triangle', .14, 520 - i * 40)),
    love: () => { tone(523, 0, .35, 'sine', .14); tone(659, .2, .5, 'sine', .14); },
    clap: () => [0, .17, .34, .51, .68].forEach(t => noise(t, .06, .3, 1500)),
    hug: () => { tone(330, 0, .7, 'sine', .14); tone(415, .1, .7, 'sine', .1); },
  };
  return name => all[name]?.();
}
