// Reads a WhatsApp "Export chat" text file on the phone. Nothing is uploaded here.
const LINE = /^\[?(\d{1,2}[/.]\d{1,2}[/.]\d{2,4}),?\s+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s?[ap]\.?\s?m\.?)?)\]?\s*(?:-\s+)?([^:]{1,40}):\s(.*)$/i;
const SYSTEM_DATE = /^\[?\d{1,2}[/.]\d{1,2}[/.]\d{2,4},/;
const SKIP = /^(<media omitted>|this message was deleted|you deleted this message|.*(image|video|audio|sticker|document) omitted|missed (voice|video) call)$/i;

export function parseExport(file) {
  const out = [];
  let open = false;
  for (const raw of file.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/[  ]/g, ' ').split(/\r?\n/)) {
    const m = raw.match(LINE);
    if (m) { open = true; out.push({ date: m[1], at: m[2].replace(/(\d:\d\d):\d\d/, '$1'), sender: m[3].trim(), text: m[4].trim() }); }
    else if (SYSTEM_DATE.test(raw)) open = false;
    else if (open && raw.trim()) out.at(-1).text += ` ${raw.trim()}`;
  }
  return out.filter(m => m.text && !SKIP.test(m.text));
}

// Matches the names saved in the phone to family members. Unknown senders are left out.
export function memberFor(sender, members) {
  const words = sender.toLowerCase().split(/[^\p{L}\p{M}]+/u);
  return members.find(m => m.find.some(f => words.includes(f)))?.id ?? null;
}
