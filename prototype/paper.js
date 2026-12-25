// The family newspaper. One copy is made for named readers and leaves out news about every one of them.
const N = { readers: [], shape: 'a4' };
const KICKER = { cricket: ['Sport', 'खेल'], board: ['Travel', 'सफ़र'], topper: ['Achievements', 'उपलब्धि'], missing: ['Crime', 'अपराध'], truck: ['Market', 'बाज़ार'], poster: ['Entertainment', 'मनोरंजन'], serial: ['City', 'शहर'], card: ['Society', 'समाज'], matchbox: ['Food', 'खान-पान'] };
function resetReaders() { N.readers = S.viewer !== 'guest' ? [S.viewer] : S.fam === 'raichand' ? ['nandini', 'yash'] : [family().FAMILY[0].id]; }
// Forwarded pictures cannot be called back, so private and serious news is never printed.
const printable = () => visibleToAll(N.readers).filter(s => s.show !== 'tender' && s.mood !== 'tender' || (s.show && s.show !== 'tender'));
function paperHTML() {
  const hi = S.lang === 'hi', T = (en, h) => hi ? h : en, list = printable(), lead = list.find(s => s.id === 'auto') || list[0], rest = list.filter(s => s !== lead).slice(0, 4);
  const names = N.readers.map(pname).join(T(' and ', ' और '));
  const date = new Date().toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const body = s => `${s[S.lang].lines[0]} ${s[S.lang].more || ''}`;
  const top = `<header class="mast"><div><span>${T('Late City Edition', 'रात का संस्करण')}</span><span>${date}</span><span>${T('Price: one phone call', 'क़ीमत: एक फ़ोन कॉल')}</span></div><h1>घर दर्शन</h1><p>${T('“All the news that fits the fridge”', '“वही खबरें, जो फ़्रिज पर चिपक सकें”')}</p></header>`;
  if (!lead) return `${top}<div class="quiet"><h2>${T('No news. Everyone is fine.', 'कोई खबर नहीं। सब ठीक हैं।')}</h2><p>${T('Ring anyway.', 'फिर भी फ़ोन करें।')}</p></div>`;
  return `${top}<h2 class="lead">${esc(lead[S.lang].head)}</h2><div class="main"><figure>${picture(lead)}<figcaption>${esc(lead[S.lang].set?.sub || '')}</figcaption></figure><div><b class="by">${T('From our correspondent', 'हमारे संवाददाता से')}</b><p>${esc(body(lead))}</p></div></div>
    <div class="cols">${rest.map(s => `<article><i>${(KICKER[s.show] || ['Home', 'घर'])[hi ? 1 : 0]}</i><h3>${esc(s[S.lang].head)}</h3><p>${esc(s[S.lang].lines[0])}</p></article>`).join('')}</div>
    <div class="foot"><div><i>${T('Classifieds', 'वर्गीकृत')}</i><p>${T('WANTED: one steel dabba. Mother is asking.', 'चाहिए: एक स्टील का डिब्बा। मम्मी पूछ रही हैं।')}</p><p>${T('Weather: pickle jars are out, so no rain is permitted.', 'मौसम: अचार धूप में है, इसलिए बारिश मना है।')}</p></div>
    <div><i>${T('Ring today', 'आज फ़ोन करें')}</i>${[...new Set(list.map(who))].slice(0, 4).map(id => `<p class="tick">${esc(pname(id))}</p>`).join('')}</div></div>
    <div class="small">${T('Printed for', 'इनके लिए छपा')}: ${esc(names)} · ${T('Wrap no samosas in this edition.', 'इस अख़बार में समोसे न लपेटें।')}</div>`;
}
function drawPaper() {
  if (!N.readers.length) resetReaders();
  $('#readers').innerHTML = family().FAMILY.filter(p => p.id !== 'krish').map(p => `<button data-reader="${p.id}" aria-pressed="${N.readers.includes(p.id)}">${p.name}</button>`).join('');
  const folded = S.viewer !== 'guest' && !N.readers.includes(S.viewer);
  $('#paperscale').innerHTML = folded ? `<div class="np folded"><h1>घर दर्शन</h1><p>This copy is for ${esc(N.readers.map(pname).join(', ') || 'someone else')}. It stays folded for you, because the inside may be about you.</p></div>` : `<article class="np ${N.shape}" lang="${S.lang}">${paperHTML()}</article>`;
  scalePaper();
}
function scalePaper() { const np = $('.np'), w = $('#paperwrap'); if (!np || !w.clientWidth) return; const k = Math.min(1, w.clientWidth / np.offsetWidth); $('#paperscale').style.transform = `scale(${k})`; w.style.height = np.offsetHeight * k + 'px'; }
// Claude's viewer saves files through its own capability; elsewhere the phone's share menu or a plain download.
async function deliver(blob, filename) {
  const d = window.claude?.use ? await window.claude.use('downloads') : null;
  if (d) return d.save({ filename, data: blob });
  const file = new File([blob], filename, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file], title: 'Ghar Darshan' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function picturePaper(shape) {
  const note = $('#papernote'); note.textContent = 'Making the picture…';
  const was = N.shape; N.shape = shape; drawPaper();
  try {
    const el = $('.np'); if (el.classList.contains('folded')) { note.textContent = 'Add yourself as a reader to save this copy.'; return; }
    await document.fonts.ready;
    const canvas = await (await snapdom(el, { scale: 2, embedFonts: true })).toCanvas();
    const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
    S.lastPicture = canvas; await deliver(blob, `ghar-darshan-${shape}.png`); note.textContent = 'Picture ready.';
  } catch (e) { note.textContent = 'Could not save here. Print still works, or take a screenshot.'; console.warn(e); }
  finally { N.shape = was; drawPaper(); }
}
$('#readers').onclick = e => { const b = e.target.closest('[data-reader]'); if (!b) return; const id = b.dataset.reader; N.readers = N.readers.includes(id) ? N.readers.filter(x => x !== id) : [...N.readers, id]; if (!N.readers.length) N.readers = [id]; drawPaper(); };
$('#print').onclick = () => { N.shape = 'a4'; drawPaper(); print(); };
$('#pic').onclick = () => picturePaper('a4');
$('#picphone').onclick = () => picturePaper('tall');
addEventListener('resize', scalePaper);
