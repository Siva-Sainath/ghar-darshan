// Every kind of show has its own presenter, voice and sound.
// For now voices are the browser's own, shifted in pitch and pace. Each host becomes a different Bulbul voice.
const HOSTS = {
  tara: { name: 'Tara', hi: 'तारा', pitch: 1.05, rate: 1, pick: 0 },
  bunty: { name: 'Bunty Bhai, commentary', hi: 'बंटी भाई, कमेंट्री', pitch: 1.3, rate: 1.28, pick: 1, sound: 'crowd' },
  drama: { name: 'Drama Didi, serial narrator', hi: 'ड्रामा दीदी, सीरियल वाली', pitch: .75, rate: .78, pick: 2, sound: 'dhoom' },
  filmi: { name: 'Trailer Uncle', hi: 'ट्रेलर अंकल', pitch: .35, rate: .8, pick: 1, sound: 'boom' },
  station: { name: 'Station Didi', hi: 'स्टेशन दीदी', pitch: 1.2, rate: .82, pick: 0, sound: 'chime' },
  pappu: { name: 'Loudspeaker Pappu', hi: 'लाउडस्पीकर पप्पू', pitch: 1.6, rate: 1.15, pick: 3, sound: 'dhol' },
};
const SHOW_HOST = { cricket: 'bunty', serial: 'drama', poster: 'filmi', board: 'station', missing: 'drama', matchbox: 'pappu', truck: 'pappu', card: 'station', tape: 'tara', topper: 'pappu', tender: 'tara' };

// Original little sounds, made with Web Audio. No recordings, no borrowed tunes.
const Sound = {
  ctx: null, on: false,
  tone(f, at, len, type = 'sine', vol = .2, to = f) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + .05);
  },
  noise(at, len, vol = .15, freq = 1800) {
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0), t = c.currentTime + at;
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(c.destination); s.start(t);
  },
  play(k) {
    if (!this.on) return 0;
    this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume();
    const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a);
    return ({
      title: () => { [294, 370, 440, 587, 554].forEach((f, i) => T(f, i * .16, .5, 'triangle', .16)); T(147, .64, 1.2, 'triangle', .2); return 900; },
      flash: () => { T(110, 0, .5, 'sawtooth', .12, 55); N(0, .5, .2, 900); T(880, .1, .18, 'square', .05); T(880, .4, .18, 'square', .05); return 0; },
      chime: () => { [659, 523, 587, 392].forEach((f, i) => T(f, i * .32, .7, 'sine', .22)); return 1350; },
      dhoom: () => { [0, .55, 1.1].forEach(t => { T(120, t, .5, 'sine', .5, 40); N(t, .35, .25, 3200); T(330, t, .4, 'sawtooth', .05, 311); }); return 1650; },
      boom: () => { T(90, 0, 1.4, 'sine', .55, 30); N(0, .8, .12, 400); return 700; },
      dhol: () => { [0, .18, .27, .45, .54, .72].forEach((t, i) => i % 2 ? N(t, .07, .4, 2600) : T(150, t, .17, 'sine', .5, 60)); return 850; },
      crowd: () => { N(0, 1.6, .22, 1100); T(2100, .05, .25, 'square', .03, 2300); return 350; },
      ping: () => { T(880, 0, .14, 'sine', .12); T(1175, .09, .2, 'sine', .12); return 0; },
      tape: () => { N(0, .12, .4, 500); T(70, .15, .5, 'square', .04, 110); return 500; },
    }[k] || (() => 0))();
  },
  speak(text, hostId, hindi, done) {
    const h = HOSTS[hostId], u = new SpeechSynthesisUtterance(text), lang = hindi ? 'hi' : 'en';
    const all = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith(lang)), indian = all.filter(v => /in$/i.test(v.lang)), vs = indian.length ? indian : all;
    u.voice = vs[h.pick % (vs.length || 1)] || null; u.lang = lang + '-IN'; u.pitch = h.pitch; u.rate = h.rate; u.onend = u.onerror = done;
    speechSynthesis.speak(u);
  },
};
