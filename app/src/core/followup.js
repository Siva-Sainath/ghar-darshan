// A follow-up question is used only if it is short, is a question, and stays off the things nobody should be asked.
const OFF_LIMITS = /\b(health|doctor|medicine|hospital|pain|sick|ill|disease|money|salary|loan|rent|pension|bank|divorce|fight|quarrel|weight|die|death)\b/i;

export function followUp(question) {
  const q = (question ?? '').trim();
  return q.endsWith('?') && q.split(/\s+/).length <= 14 && !OFF_LIMITS.test(q) ? q : '';
}
