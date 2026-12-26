// What the small sending page says about the server's answer. Pure.
export const STOPPED = { title: 'This code has stopped', why: 'Nothing was sent. Open “Send news from anywhere” in Ghar Darshan and scan the new code.' };
export const BROKEN = { title: 'This code is not complete', why: 'Part of the link is missing, so nothing can be sent. Open “Send news from anywhere” in Ghar Darshan and scan the code again.' };

export function answerWords({ status, headline, why }) {
  if (status === 'on air') return { tone: 'yes', title: 'On air', // A headline that only quotes them back adds nothing under their own words.
    why: headline && !/: “/.test(headline) ? `The family TV says: ${headline}` : why };
  if (status === 'waiting') return { tone: 'wait', title: 'Waiting for your yes, in the app', why: 'Nobody else has seen it. Open Ghar Darshan to send it or drop it.' };
  if (status === 'sent') return { tone: 'yes', title: headline?.replace(/^A note for /, 'Sent to ') || 'Sent', why };
  return { tone: 'no', title: 'Not sent', why };
}
export function failureWords(status) {
  if (!status) return 'No internet just now. Your words are still here. Try again.';
  if (status === 429) return 'Too many tries just now. Your words are still here. Try again later.';
  return 'Ghar Darshan is resting. Your words are still here. Try again in a minute.';
}
