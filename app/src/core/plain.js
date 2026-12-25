// Would a person say this out loud? Catches lines that are too long or sound like a report.
const STIFF = [
  /\bhas (booked|done) it\b/i, /\basks for\b/i, /\bis to \w+/i, /\bstrictly\b/i, /\bnot permitted\b/i, /\bin their own words\b/i,
  /\bthe (lunch|message|story) (was|is) (at|about|from)\b/i, /\bit says\b/i, /\bregarding\b/i, /\bkindly\b/i, /\bhas been (informed|updated)\b/i,
];
const MAX_WORDS = 16;

// Returns what is wrong. An empty list means it passes.
export function stiff(text) {
  const problems = text.split(/(?<=[.!?]["”]?)\s+/).filter(s => s.split(/\s+/).length > MAX_WORDS).map(s => `too long: ${s}`);
  for (const rule of STIFF) { const hit = text.match(rule); if (hit) problems.push(`stiff: ${hit[0]}`); }
  if (/^(it|this|that|one)\b(?![’'])/i.test(text)) problems.push('starts before we know what it is about');
  return problems;
}
