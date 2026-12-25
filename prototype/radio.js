// The push-button radio. A shared radio skips news about everyone who is listening.
const RD = { listeners: [], last: null, tape: 0, letter: 0, gen: 0, audio: null };
const KEYS = [['news', 'News', 'ख़बर', '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 2M7 9h7M7 12h7M7 15h4"/>'], ['again', 'Again', 'फिर से', '<path d="M5 12a7 7 0 1 0 2-5M5 4v5h5"/>'], ['old', 'Old Times', 'पुरानी यादें', '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8.5" cy="12" r="2"/><circle cx="15.5" cy="12" r="2"/>'], ['letter', 'Letters', 'चिट्ठी', '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>'], ['callk', 'Call', 'फ़ोन', '<path d="M6 3l4 5-2 3c1 2 3 4 5 5l3-2 5 4-2 3c-9 1-17-7-16-16z"/>'], ['talkk', 'Talk', 'बोलिए', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>']];
const cities = () => [...new Set([...family().FAMILY.map(p => p.city), 'Shimla', 'Mumbai', 'Chennai', 'Dubai', 'Nagpur'])].slice(0, 6);
function resetPeople() { RD.listeners = S.viewer === 'guest' ? [] : [S.viewer]; RD.last = null; window.resetReaders?.(); }
function stopRadio() { RD.gen++; RD.audio?.pause(); window.speechSynthesis?.cancel(); $$('.keys button').forEach(b => b.setAttribute('aria-pressed', false)); }
function drawRadio() {
  stopRadio();
  $('#listeners').innerHTML = family().FAMILY.filter(p => p.id !== 'krish').map(p => `<button data-listen="${p.id}" aria-pressed="${RD.listeners.includes(p.id)}">${p.name}</button>`).join('');
  $('#radio').innerHTML = `<div class="spk"><b>Ghar Darshan<br>Radio</b></div><div class="dial"><ol>${cities().map(c => `<li data-city="${c}">${c}</li>`).join('')}</ol><div class="ticks"></div><p aria-live="polite">Press a button. Nothing plays until you do.</p><i></i></div>
    <div class="keys">${KEYS.map(k => `<button class="${k[0]}" data-key="${k[0]}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true">${k[3]}</svg>${k[1]}<small lang="hi">${k[2]}</small></button>`).join('')}</div>`;
}
function clunk() { Sound.on = true; Sound.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); Sound.noise(0, .07, .5, 700); Sound.tone(120, 0, .09, 'square', .12, 60); Sound.on = S.sound; }
function tune(city, text) {
  const li = $(`.dial li[data-city="${city}"]`), dial = $('.dial');
  if (li) $('.dial i').style.left = (li.offsetLeft + li.offsetWidth / 2) / dial.clientWidth * 100 + '%';
  $('.dial p').textContent = text;
}
async function read(items, g) {
  for (const [file, text] of items) {
    if (g !== RD.gen) return;
    await new Promise(done => { if (/^r\d/.test(file)) { Sound.on = true; Sound.speak(text, 'tara', S.lang === 'hi', done); Sound.on = S.sound; return; } const a = RD.audio = new Audio(`assets/audio/${S.lang}-${file}.mp3`); a.onended = a.onpause = done; a.onerror = () => { Sound.on = true; Sound.speak(text, 'tara', S.lang === 'hi', done); Sound.on = S.sound; }; a.play().catch(done); });
  }
  if (g === RD.gen) $$('.keys button').forEach(b => b.setAttribute('aria-pressed', false));
}
function press(key) {
  const btn = $(`[data-key="${key}"]`), was = btn.getAttribute('aria-pressed') === 'true';
  clunk(); stopRadio(); $('#talk').hidden = true; if (was) return tune('', 'Stopped.');
  btn.setAttribute('aria-pressed', true);
  if (key === 'talkk') { $('#talk').hidden = false; $('#talk input').focus(); return tune('', 'Type your news here. Tara will put it on the family TV.'); }
  if (key === 'callk') { $('#dlg p').textContent = 'Demo family, so there is no real number. On a real radio this calls the person in the last story.'; return $('#dlg').showModal(); }
  const L = RD.listeners;
  let item;
  if (key === 'news') { const list = visibleToAll(L); item = list.length && { s: list[0], parts: list.flatMap(s => s[S.lang].lines.map((t, i) => [`${s.id}-${i + 1}`, t])), text: list[0][S.lang].head, city: person(who(list[0])).city }; }
  if (key === 'old') { const list = visibleToAll(L, family().TAPES), s = list[RD.tape++ % (list.length || 1)]; item = s && { parts: [[`${s.id}-1`, s[S.lang].lines[0]]], text: `${s.en.set.year}: ${s[S.lang].head}`, city: person(who(s)).city }; }
  if (key === 'letter') { const list = family().LETTERS.filter(l => !L.includes(l.by) && (l.to === 'all' || L.includes(l.to))), l = list[RD.letter++ % (list.length || 1)]; item = l && { parts: [[l.id, l[S.lang]]], text: `${person(l.by).city}: a voice letter from ${person(l.by).name}${l.to === 'all' ? '' : ', just for you'}.`, city: person(l.by).city }; }
  if (key === 'again') item = RD.last;
  // "Again" must obey the rule for whoever is listening now.
  if (!item) return tune('', key === 'again' ? 'Nothing to repeat yet.' : 'Nothing here for everyone listening. Ring someone instead.');
  RD.last = item; tune(item.city, item.text); read(item.parts, RD.gen);
}
$('#radio').onclick = e => { const b = e.target.closest('[data-key]'); if (b) press(b.dataset.key); };
$('#listeners').onclick = e => { const b = e.target.closest('[data-listen]'); if (!b) return; const id = b.dataset.listen; RD.listeners = RD.listeners.includes(id) ? RD.listeners.filter(x => x !== id) : [...RD.listeners, id]; RD.last = null; drawRadio(); };
$('#talk').onsubmit = e => { e.preventDefault(); const i = $('#talk input'), t = i.value; i.value = ''; $('#talk').hidden = true; tell(t); };
