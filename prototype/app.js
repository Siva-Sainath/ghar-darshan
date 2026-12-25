// The channel: the TV, the family chat and the rule. Radio and newspaper are in radio.js and paper.js.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clean = o => typeof o === 'string' ? esc(o) : Array.isArray(o) ? o.map(clean) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, clean(v)])) : o;
const GUEST = { id: 'guest', name: 'Meera', hi: 'मीरा', city: 'Pune', cityHi: 'पुणे', find: ['meera', 'मीरा'] };
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = { fam: 'raichand', viewer: 'guest', lang: 'hi', sound: false, gen: 0, arrived: [], drafts: [], off: new Set(), msgs: [], seen: [], current: null, pending: [], audio: null };

const family = () => FAMILIES[S.fam];
const person = id => family().FAMILY.find(p => p.id === id) || GUEST;
const pname = id => S.lang === 'hi' ? person(id).hi : person(id).name;
// Everything on air, newest first. Live stories join only once their message has arrived.
const allStories = () => [...S.drafts, ...S.arrived, ...family().STORIES.filter(s => !s.live)].filter(s => !S.off.has(s.id));
// The one gate. Every surface asks here.
const visible = (viewer = S.viewer) => feedFor(viewer, allStories());
const visibleToAll = (ids, list = allStories()) => ids.length ? ids.reduce((l, id) => feedFor(id, l), list) : feedFor('guest', list);
const hostOf = s => HOSTS[s.host || SHOW_HOST[s.show] || 'tara'];
const hostId = s => s.host || SHOW_HOST[s.show] || 'tara';
const portrait = id => person(id).photo ? `<img src="assets/faces/${id}.webp" alt="">` : face(id);
const picture = (s, cls = '') => s.photo ? `<img class="${cls}" src="${esc(s.photo)}" alt="">` : `<svg class="${cls}" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[s.art] || ART.quote}</svg>`;
const who = s => s.people[0] && s.people[0] !== 'guest' ? s.people[0] : s.by;

/* ---------- time and sound ---------- */
const STOP = Symbol('stop');
const wait = (ms, g) => new Promise((ok, no) => setTimeout(() => g === S.gen ? ok() : no(STOP), ms));
function hush() { S.audio?.pause(); S.audio = null; window.speechSynthesis?.cancel(); $$('.flying').forEach(b => b.remove()); const v = $('#face video'); v.pause(); $('#face').classList.remove('talking'); }
const readTime = t => Math.max(3200, t.length * 62);
// Plays one recorded line. Falls back to the browser's voice, and to reading time when sound is off.
function say(file, text, host, g) {
  $('#caption').textContent = text;
  const video = VIDEOS.includes(`${S.lang}-${file}`);
  if (!S.sound && !video) return wait(readTime(text), g);
  return new Promise((ok, no) => {
    let done = false; const end = () => { if (done) return; done = true; clearTimeout(cap); $('#face').classList.remove('talking'); g === S.gen ? ok() : no(STOP); };
    const fallback = () => { if (!S.sound || !window.speechSynthesis) return setTimeout(end, readTime(text)); Sound.speak(text, host, S.lang === 'hi', end); };
    const cap = setTimeout(end, readTime(text) * 2.5 + 4000);
    if (/^r\d/.test(file)) return fallback(); // typed just now, so there is no recording
    let m;
    if (video) { m = $('#face video'); m.src = `assets/video/${S.lang}-${file}.mp4`; m.muted = !S.sound; $('#face').classList.add('talking'); }
    else m = new Audio(`assets/audio/${S.lang}-${file}.mp3`);
    S.audio = m; m.onended = end; m.onerror = () => { $('#face').classList.remove('talking'); fallback(); };
    m.play().catch(() => { $('#face').classList.remove('talking'); setTimeout(end, readTime(text)); });
  });
}

/* ---------- the six moves ---------- */
const g$ = (el, from, to) => CALM ? gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: .4 }) : gsap.fromTo(el, from, { overwrite: true, ...to });
const slam = () => g$('#head', { xPercent: -105, opacity: 1 }, { xPercent: 0, duration: .45, ease: 'expo.out', onComplete: () => { $('#head').classList.remove('shine'); void $('#head').offsetWidth; $('#head').classList.add('shine'); } });
const snap = els => g$(els, { scale: .2, opacity: 0 }, { scale: 1, opacity: 1, duration: .35, stagger: .18, ease: 'back.out(1.6)' });
const wipe = () => CALM ? null : gsap.fromTo('#wipe', { xPercent: -100, display: 'grid' }, { xPercent: 100, duration: .8, ease: 'power2.inOut', display: 'none' });
function flash(g) { if (S.sound) Sound.play('dhol'); gsap.fromTo('#flash', { display: 'grid', opacity: 1 }, { opacity: 0, delay: .9, duration: .25, display: 'none' }); g$('#flash b', { scale: 2 }, { scale: 1, duration: .3, ease: 'expo.out' }); return wait(1100, g); }
// The signature move: the chat bubble lifts out of the chat and flies to the headline.
function fly(msgId, g) {
  const b = document.querySelector(`[data-msg="${msgId}"] .bubble`);
  if (!b || CALM || b.offsetParent === null) return Promise.resolve();
  const from = b.getBoundingClientRect(), to = $('#head').getBoundingClientRect(), c = b.cloneNode(true);
  c.className = 'bubble flying'; c.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px`; document.body.append(c);
  gsap.to(c, { left: to.left, top: to.top, width: to.width * .7, scale: 1.25, duration: .9, ease: 'power3.in', onComplete: () => c.remove() });
  return wait(900, g);
}

/* ---------- what is on screen ---------- */
function setHead(hi, en) { $('#head b').textContent = hi; $('#head small').textContent = en; fit(); }
function fit() { const b = $('#head b'); b.style.fontSize = ''; let n = 0; while (b.scrollWidth > b.clientWidth && n++ < 30) b.style.fontSize = parseFloat(getComputedStyle(b).fontSize) * .93 + 'px'; }
function reacts(s) { return (s.react || []).filter(r => r[0] !== S.viewer).map(r => `<figure>${portrait(r[0])}<figcaption>${esc(S.lang === 'hi' ? r[2] : r[1])}</figcaption></figure>`).join(''); }
function idle() {
  S.current = null; $('#scene').innerHTML = ''; $('#prev').classList.remove('on'); $('#tv').classList.remove('hush');
  $('#box').innerHTML = `<svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice">${ART.morning}</svg><span class="tag">${S.lang === 'hi' ? 'घर से, सीधा' : 'Straight from home'}</span>`;
  $('#reacts').innerHTML = ''; $('#where').textContent = family()[S.lang === 'hi' ? 'hi' : 'name']; $('#live').textContent = 'LIVE';
  setHead('आज रात घर दर्शन पर', 'Tonight on Ghar Darshan'); $('#ask').textContent = ''; $('#callwho').textContent = 'Call home'; $('#call').dataset.id = '';
}
function frame(s) {
  const p = person(who(s)), hi = S.lang === 'hi';
  $('#scene').innerHTML = ''; $('#tv').classList.toggle('hush', s.show === 'tender');
  $('#live').textContent = s.tape ? 'REPLAY' : 'LIVE';
  $('#box').innerHTML = `${picture(s)}<span class="tag">${esc(s.update ? (hi ? 'अपडेट' : 'Update') : s.tape ? s[S.lang].set.year : (hi ? 'एक्सक्लूसिव तस्वीर' : 'Exclusive picture'))}</span>`;
  $('#reacts').innerHTML = ''; $('#where').textContent = `${hi ? p.cityHi : p.city} · ${hi ? p.hi : p.name}`;
  setHead(s.hi.head, s.en.head); $('#ask').textContent = s[S.lang].ask;
  $('#call').dataset.id = p.id; $('#callwho').textContent = (hi ? 'फ़ोन करें: ' : 'Call ') + (hi ? p.hi : p.name);
}
function scene(s) {
  const d = clean(s[S.lang].set || {}); if (!SCENES[s.show]) return;
  $('#scene').innerHTML = SCENES[s.show](d, picture(s), portrait(who(s))) + `<span class="host">${esc(S.lang === 'hi' ? hostOf(s).hi : hostOf(s).name)}</span>`;
  g$('#scene', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .4, ease: 'power2.out' });
  const stamp = $('#scene .sc h2, #scene .sc strong, #scene .sc .sign'); if (stamp) g$(stamp, { scale: 2.2, opacity: 0 }, { scale: 1, opacity: 1, delay: .45, duration: .25, ease: 'power4.in' });
}
async function playStory(s, g, { breaking, msg, preview } = {}) {
  S.current = s; hush(); if (!S.seen.includes(s.id) && !preview) S.seen.push(s.id);
  if (msg) await fly(msg, g);
  if (breaking && s.show !== 'tender') await flash(g); else { wipe(); await wait(350, g); }
  frame(s); $('#prev').classList.toggle('on', !!preview); slam(); snap('#box');
  await wait(650, g);
  $('#reacts').innerHTML = reacts(s); if ($('#reacts').children.length) snap('#reacts figure');
  await say(`${s.id}-1`, s[S.lang].lines[0], 'tara', g);
  if (s[S.lang].lines[1]) {
    if (s.show && SCENES[s.show]) { if (S.sound) await wait(Sound.play(hostOf(s).sound) || 0, g); scene(s); }
    await say(`${s.id}-2`, s[S.lang].lines[1], hostId(s), g);
  }
  await wait(1400, g);
}

/* ---------- the running order ---------- */
function ticker() {
  const items = [...visible().map(s => s[S.lang].head), ...HOUSE[S.lang]];
  const one = items.map(t => `<em>${esc(t)}</em><i>✦</i>`).join('');
  $('#run span').innerHTML = one + one; $('#run span').style.animationDuration = `${items.join('').length / 7}s`;
}
// Plays from the given story, then whatever else is new or unseen, then signs off and starts again.
async function show(first) {
  const g = ++S.gen; hush();
  try {
    if (first) await playStory(first.story, g, first);
    for (;;) {
      let s, opts = {};
      if (S.pending.length) { const n = S.pending.shift(); s = n.story; opts = n; }
      else s = visible().find(x => !S.seen.includes(x.id));
      if (s) { if (!opts.preview && !visible().includes(s)) continue; await playStory(s, g, opts); continue; }
      idle(); const k = visible().length ? 'end' : 'none'; await say(k, DESK[k][S.lang], 'tara', g);
      await wait(6000, g); S.seen = [];
      if (!visible().length) return;
    }
  } catch (e) { if (e !== STOP) throw e; }
}
function playNow(story, opts = {}) { openTab('tv'); $('#prev').classList.remove('on'); show({ story, ...opts }); }

/* ---------- the family chat ---------- */
function drawChat() {
  const hi = S.lang === 'hi';
  $('#group').textContent = hi ? family().hi : family().name;
  $('#msgs').innerHTML = S.msgs.map(m => {
    const mine = m.by === S.viewer, s = m.story && allStories().concat(family().STORIES).find(x => x.id === m.story);
    let note = '';
    if (s && mine && !S.off.has(s.id)) {
      const named = s.people.filter(p => p !== S.viewer).map(pname), other = family().FAMILY.find(p => !s.people.includes(p.id) && p.id !== S.viewer);
      note = `<p class="note">${hi ? 'तारा यह खबर चला रही है। आपको नहीं दिखेगी।' : 'Tara is covering this. It never shows on your TV.'}${named.length ? (hi ? ` ${named.join(', ')} को भी नहीं।` : ` Hidden from ${esc(named.join(', '))} too.`) : ''}
        <button data-off="${s.id}">Keep off air</button>${m.draft ? `<button data-preview="${s.id}">Preview</button>` : ''}${other ? `<button data-as="${other.id}">Watch as ${esc(other.name)}</button>` : ''}</p>`;
    } else if (s && mine) note = `<p class="note">Kept off air.</p>`;
    else if (s && visible().includes(s)) note = `<button class="watch" data-watch="${s.id}">▶ ${hi ? 'खबर देखें' : 'Watch the story'}</button>`;
    if (m.ask) note = `<p class="note">This is big or private. Shall Tara air it? <button data-air="${m.ask}">Air it</button><button data-off="${m.ask}">Keep it in chat</button></p>`;
    const body = m.voice ? `<span class="voice">▶ <i></i> 0:0${m.voice}</span><span>${esc(m.text)}</span>` : m.art === 'morning' ? `<svg viewBox="0 0 320 240">${ART.morning}</svg><span>Good morning 🌸</span>` : `${m.art ? `<svg viewBox="0 0 320 240">${ART[m.art] || ''}</svg>` : ''}<span>${esc(m.text)}</span>`;
    return `<li class="${mine ? 'mine' : ''}" data-msg="${m.id}"><div class="bubble">${mine ? '' : `<b>${esc(pname(m.by))}</b>`}${body}<small>${m.at}${mine ? ' ✓✓' : ''}</small></div>${note}</li>`;
  }).join('');
  const l = $('#msgs'); l.scrollTop = l.scrollHeight;
}
const clock = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
let msgN = 0;
const addMsg = m => { const msg = { id: 'm' + msgN++, at: clock(), ...m }; S.msgs.push(msg); drawChat(); return msg; };
function refresh() { ticker(); drawChat(); drawShelf(); window.drawRadio?.(); window.drawPaper?.(); }

// Relatives' messages arrive one at a time while you watch.
let feeder = [];
function arrivals() {
  feeder.forEach(clearTimeout); feeder = [];
  const list = family().INCOMING;
  list.forEach((m, i) => {
    const at = i ? 11000 + i * 16000 : 9000; // the lead story finishes before the first break-in
    feeder.push(setTimeout(() => { $('#typing').textContent = `${pname(m.by)} ${S.lang === 'hi' ? 'लिख रहे हैं…' : 'is typing…'}`; }, at - 1300));
    feeder.push(setTimeout(() => {
      $('#typing').textContent = '';
      const story = m.story && family().STORIES.find(s => s.id === m.story);
      if (story && !S.arrived.includes(story)) S.arrived.unshift(story);
      const msg = addMsg(m); ticker(); drawShelf(); window.drawPaper?.();
      if (!story || !visible().includes(story)) return;
      const item = { story, breaking: true, msg: msg.id };
      // Only break in while the TV is on screen, so it never talks over the radio or an old clip.
      if (i === 0) feeder.push(setTimeout(() => { if (!$('#tab-tv').hidden && !S.current?.tape) show(item); else S.pending.push(item); }, 1600)); else S.pending.push(item);
    }, at));
  });
}

function tell(text) {
  text = text.trim(); if (!text) return;
  const id = 'r' + Date.now(), me = person(S.viewer);
  if (!isNews(text)) return addMsg({ by: S.viewer, text });
  $('#tv').scrollIntoView({ block: 'nearest', behavior: CALM ? 'auto' : 'smooth' });
  const draft = draftStory({ id, viewerId: S.viewer, name: me.name, text, family: [...family().FAMILY, GUEST] });
  const big = /engag|married|marriage|wedding|pregnan|rishta|शादी|सगाई/i.test(text);
  if (big || !draft.show && draft.mood === 'tender') { S.off.add(id); S.drafts.unshift(draft); return addMsg({ by: S.viewer, text, story: id, draft: true, ask: id }); }
  S.drafts.unshift(draft);
  const msg = addMsg({ by: S.viewer, text, story: id, draft: true }); ticker();
  playNow(draft, { breaking: true, msg: msg.id, preview: true });
}

/* ---------- wiring ---------- */
function drawShelf() {
  const tapes = visibleToAll(S.viewer === 'guest' ? [] : [S.viewer], [...family().TAPES, ...allStories()]);
  $('#shelf').innerHTML = tapes.map(t => `<button class="cassette" data-watch="${t.id}"><svg viewBox="0 0 320 240">${ART[t.art] || ART.quote}</svg><span><b lang="hi">${esc(t.hi.head)}</b>${esc(t.en.head)}<small>${esc(t.tape ? t.en.set?.year || t.year : 'Today')}</small></span></button>`).join('') || '<p>Picture not yet started.</p>';
}
const findStory = id => [...allStories(), ...family().TAPES].find(s => s.id === id);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const { watch, off, as, preview, air, tab } = b.dataset;
  if (tab) openTab(tab);
  if (watch) { const s = findStory(watch); if (s && visibleToAll(S.viewer === 'guest' ? [] : [S.viewer], [s]).length) playNow(s); }
  if (preview) playNow(findStory(preview) || S.drafts.find(d => d.id === preview), { preview: true });
  if (off) { S.off.add(off); S.msgs.forEach(m => { if (m.ask === off) delete m.ask; }); S.pending = []; refresh(); if (S.current?.id === off) { idle(); show(); } }
  if (air) { S.off.delete(air); S.msgs.forEach(m => { if (m.ask === air) delete m.ask; }); refresh(); playNow(S.drafts.find(d => d.id === air), { preview: true }); }
  if (as) setViewer(as);
});
function openTab(name) {
  if ($(`#tab-${name}`).hidden === false) return;
  $$('.tab').forEach(t => t.hidden = t.id !== 'tab-' + name);
  $$('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
  if (name !== 'tv') { S.gen++; hush(); }
  window.stopRadio?.();
  if (name === 'tv') { fit(); show(); }
  if (name === 'paper') window.drawPaper();
}
function setSound(on) {
  S.sound = Sound.on = on; $('#snd').textContent = on ? 'Sound on' : 'Sound off'; $('#snd').setAttribute('aria-pressed', on);
  $('#bigsound').hidden = true; if (!on) hush();
}
function fillWho() {
  $('#who').innerHTML = `<option value="guest">Meera (you, visiting)</option>` + family().FAMILY.filter(p => p.id !== 'krish').map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  $('#who').value = S.viewer;
}
// A new viewer starts from a clean screen, so nothing drawn for the last one can linger.
function setViewer(id) {
  S.viewer = id; S.gen++; hush(); S.seen = []; S.pending = [];
  $('#who').value = id; idle(); $('#caption').textContent = ''; window.resetPeople?.(); refresh(); openTab('tv'); show();
}
function setFamily(id) {
  S.fam = id; S.viewer = 'guest'; S.gen++; hush();
  Object.assign(S, { arrived: [], drafts: [], off: new Set(), msgs: [], seen: [], pending: [] });
  family().CHAT.forEach(m => S.msgs.push({ id: 'm' + msgN++, ...m }));
  $('#tribute').textContent = family().tribute ? 'The Raichand names are a fan tribute with made-up stories. Not connected with the film or its makers.' : '';
  fillWho(); idle(); window.resetPeople?.(); refresh(); arrivals(); show();
}
$('#fam').innerHTML = Object.values(FAMILIES).map(f => `<option value="${f.id}">${f.name}</option>`).join('');
$('#fam').onchange = e => setFamily(e.target.value);
$('#who').onchange = e => setViewer(e.target.value);
$('#lang').onchange = e => { S.lang = e.target.value; refresh(); idle(); S.seen = []; if (!$('#tab-tv').hidden) show(); };
$('#snd').onclick = $('#bigsound').onclick = () => { setSound(!S.sound); if (S.sound) { Sound.play('title'); const s = S.current || visible()[0]; if (s && !$('#tab-tv').hidden) show({ story: s }); } };
$('#say').onsubmit = e => { e.preventDefault(); tell($('#text').value); $('#text').value = ''; };
$('#chips').innerHTML = ['Made my first roti, it looks like Australia', 'Missed my train by one minute', 'Who finished the mango pickle… it was me'].map(t => `<button>${t}</button>`).join('');
$('#chips').onclick = e => { if (e.target.tagName === 'BUTTON') tell(e.target.textContent); };
$('#call').onclick = () => { const id = $('#call').dataset.id; $('#dlg p').textContent = `This is a demo family, so there is no real number. In a real family this rings ${id ? person(id).name + '’s' : 'their'} phone.`; $('#dlg').showModal(); };
addEventListener('offline', () => $('#offline').hidden = false); addEventListener('online', () => $('#offline').hidden = true);
addEventListener('resize', fit);

// The set: a dark blue and red studio, Tara's blazer, her desk and a steel tumbler.
$('.studio').innerHTML = `<defs><filter id="blur"><feGaussianBlur stdDeviation="12"/></filter><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0e1c44"/><stop offset="1" stop-color="#3b0c1c"/></linearGradient></defs><rect width="1600" height="900" fill="url(#sky)"/><g filter="url(#blur)">
<g fill="#2f63c9"><path d="M0 90h230v210H0zM620 70h240v230H620z"/></g><path d="M0 330h230v170H0zM620 330h240v150H620z" fill="#c92336"/><g fill="#ffd48a"><circle cx="90" cy="40" r="24"/><circle cx="560" cy="30" r="26"/><circle cx="900" cy="28" r="24"/><circle cx="1180" cy="40" r="18"/></g><path d="M0 520h1600v26H0z" fill="#ff5a48"/></g>
<g class="blink" fill="none" stroke="#9fd0ff" stroke-width="10" opacity=".55"><path d="M30 200l50-40 50 46 60-70M650 190l50-60 55 40 70-70"/></g>`;
$('.deskart').innerHTML = `<defs><linearGradient id="bz" x2="1" y2="1"><stop stop-color="#e8303f"/><stop offset="1" stop-color="#8b0a18"/></linearGradient><linearGradient id="wood" x2="0" y2="1"><stop stop-color="#2a3350"/><stop offset="1" stop-color="#0b0e18"/></linearGradient></defs>
<path d="M120 640Q132 500 250 466L352 430 421 556 490 430 592 466Q712 500 724 640Z" fill="url(#bz)"/><path d="M352 430L421 556 388 640H330L292 462ZM490 430L421 556 454 640h58l38-178Z" fill="#a80f20"/><path d="M360 436l61 112 61-112-14 4-47 66-47-66Z" fill="#fff6df"/>
<circle cx="560" cy="540" r="11" fill="#ffd21f"/><path d="M20 590H880l40 40H0Z" fill="#48547e"/><path d="M0 630h920v270H0Z" fill="url(#wood)"/><path d="M0 634h920" stroke="#ffd21f" stroke-width="5"/>
<g><path d="M244 606q40-30 96-14l60 8q14 16-6 22l-132 6q-30-2-18-22ZM600 606q-40-30-96-14l-60 8q-14 16 6 22l132 6q30-2 18-22Z" fill="#a97455"/><path d="M180 560l90 26-12 40-104-18ZM664 560l-90 26 12 40 104-18Z" fill="#8b0a18"/></g>
<g transform="translate(806 500)"><path d="M0 0h62l-9 108H9Z" fill="#c9d1d9"/><path d="M0 0h62l-1 12H1Z" fill="#eef2f5"/><path d="M12 14l6 88" stroke="#fff" stroke-width="7"/><path d="M5 62h52" stroke="#8d98a3" stroke-width="3"/></g>`;
// The opening: analog snow, someone on the roof turning the dish, then the broadcast.
const snow = $('#snow').getContext('2d'), grain = snow.createImageData(240, 135);
let snowing = true, lock = 0;
(function draw() {
  if (!snowing) return;
  for (let i = 0; i < grain.data.length; i += 4) { const y = (i / 960 | 0) % 135, v = Math.random() * 255 * (1 - lock * .7) * ((y + performance.now() / 12 | 0) % 40 < 6 ? 1.3 : .8); grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = v; grain.data[i + 3] = 255; }
  snow.putImageData(grain, 0, 0);
  CALM ? setTimeout(draw, 500) : requestAnimationFrame(draw);
})();
function dishSound() {
  Sound.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); Sound.ctx.resume();
  for (let i = 0; i < 9; i++) Sound.noise(i * .2, .18, .16 - i * .012, 900 + Math.random() * 3000);
  Sound.tone(240, 0, 1.6, 'sawtooth', .035, 1900);
  [0, .28, .52, .72, .88, 1.02, 1.14].forEach(t => Sound.tone(1568, .2 + t, .07, 'square', .05));
  Sound.tone(880, 1.9, .14, 'sine', .2); Sound.tone(1175, 2.04, .14, 'sine', .2); Sound.tone(1760, 2.18, .5, 'sine', .22);
}
let tuned = false, auto = null;
async function tuneIn(withSound) {
  if (tuned) return; tuned = true; clearTimeout(auto);
  if (withSound) { setSound(true); dishSound(); }
  $('#tunebtn').disabled = true; $('#tune').classList.add('locking');
  const lines = ['थोड़ा बाएँ… और थोड़ा…', 'हाँ हाँ, आ गया! मत हिलाना!'], dur = CALM ? 400 : 2300, t0 = performance.now();
  await new Promise(done => { const step = () => { lock = Math.min(1, (performance.now() - t0) / dur); $('#sig').style.width = lock * 100 + '%'; $('#dishsay').textContent = lines[lock > .55 ? 1 : 0]; lock < 1 ? setTimeout(step, 60) : done(); }; step(); });
  if (withSound) Sound.play('title');
  snowing = false;
  await gsap.to('#tune', CALM ? { opacity: 0, duration: .3 } : { keyframes: [{ scaleY: .006, duration: .22, ease: 'power3.in' }, { scaleX: 0, opacity: 0, duration: .2 }] });
  $('#tune').remove(); $('#interval')?.remove(); setFamily('raichand');
  setTimeout(() => { if (!S.sound) $('#bigsound').hidden = false; }, 7000);
}
$('#tunebtn').onclick = () => tuneIn(true);
$('#skip').onclick = () => tuneIn(false);
addEventListener('load', () => { $$('nav button')[0].setAttribute('aria-selected', true); if (location.hash === '#skip') return tuneIn(false); auto = setTimeout(() => tuneIn(false), 9000); });
