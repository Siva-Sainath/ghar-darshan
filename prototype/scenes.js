// The shows. Each story is told in the style of something everyone grew up watching, passing or being handed.
// pic = picture markup, who = portrait markup, d = the story's words for this scene. All text is escaped by the caller.
const rays = (n, c) => `<svg class="rays" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<path d="M0 0L${200 * Math.cos(i * 6.2832 / n)} ${200 * Math.sin(i * 6.2832 / n)}L${200 * Math.cos((i + .5) * 6.2832 / n)} ${200 * Math.sin((i + .5) * 6.2832 / n)}Z" fill="${c}"/>`).join('')}</svg>`;
const lotus = c => `<svg class="lotus" viewBox="0 0 80 56" aria-hidden="true"><g fill="${c}"><path d="M40 52Q22 30 40 2q18 28 0 50Z"/><path d="M38 52Q8 44 14 14q24 12 24 38ZM42 52q30-8 24-38-24 12-24 38Z" opacity=".85"/><path d="M34 53Q4 56 0 32q26 0 34 21ZM46 53q30 3 34-21-26 0-34 21Z" opacity=".7"/></g></svg>`;
const SCENES = {
  cricket: (d, pic, who) => `<div class="sc cricket"><div class="pitch">${pic}</div><div class="score"><div class="big"><span>${who}<b>${d.a}</b></span><strong>${d.score}</strong><b>${d.b}</b></div><ul>${d.rows.map(r => `<li><span>${r[0]}</span><b>${r[1]}</b></li>`).join('')}</ul><p>${d.tag}</p></div></div>`,
  serial: (d, pic, who) => `<div class="sc serial"><div class="zoom z1">${who}</div><div class="zoom z2">${who}</div><div class="zoom z3">${who}</div><div class="last"><div class="pic">${pic}</div><h2>${d.title}</h2><p>${d.sub}</p></div></div>`,
  poster: (d, pic, who) => `<div class="sc poster">${rays(22, '#ffffff26')}<div class="hero">${who}</div><div class="pic">${pic}</div><div class="words"><h2>${d.title}</h2><p>${d.sub}</p><small>${d.credits}</small></div></div>`,
  board: (d, pic) => `<div class="sc board"><div class="sign"><b>${d.title}</b><i></i></div><div class="flaps">${d.rows.map((r, i) => `<div style="--i:${i}"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div><div class="pic">${pic}</div></div>`,
  truck: (d, pic) => `<div class="sc truck"><div class="tail"><div class="top">${lotus('#ff5c8a')}<b>${d.sub}</b>${lotus('#ff5c8a')}</div><div class="mid"><div class="pic">${pic}</div><h2>${d.title}</h2></div><p>${d.tag}</p><div class="bump"><i></i><b>Horn OK Please</b><i></i></div></div></div>`,
  matchbox: (d, pic) => `<div class="sc matchbox"><div class="label">${rays(28, '#ffffff33')}<h2>${d.title}</h2><div class="pic">${pic}</div><p>${d.sub}</p><em>${d.corner}</em></div></div>`,
  missing: (d, pic, who) => `<div class="sc missing"><div class="paper"><h2>${d.title}</h2>${who}<b>${d.sub}</b><ul>${d.rows.map(r => `<li>${r}</li>`).join('')}</ul></div><div class="torch"></div></div>`,
  card: (d, pic) => `<div class="sc card"><div class="invite">${lotus('#c2185b')}<h2>${d.title}</h2><p>${d.sub}</p><div class="pic">${pic}</div>${d.rows.map(r => `<small>${r}</small>`).join('')}</div></div>`,
  topper: (d, pic, who) => `<div class="sc topper"><div class="ad"><h2>${d.title}</h2><div class="hero">${who}<i></i></div><p>${d.sub}</p><b>${d.tag}</b></div></div>`,
  tender: (d, pic) => `<div class="sc tender"><div class="pic">${pic}</div><h2>${d.title}</h2><p>${d.sub}</p></div>`,
  tape: (d, pic) => `<div class="sc tape"><div class="pic">${pic}</div><span class="vcr">PLAY ▶</span><span class="stamp">${d.year}</span></div>`,
};
