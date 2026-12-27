// How often a phone asks for news, and what it may leave out. The server numbers every change in a home; a phone that
// sends the last number it heard is told `same` for one command, unless there is something it has to say.

export const TOGETHER = 2500, ALONE = 5000, SLOW = 60_000, QUIET = 10 * 60_000;
// A room is believed for 45 seconds, so it is said again well before that.
export const RENEW = 30_000;

export const gap = ({ quiet, company, onAir }) => (quiet ? SLOW : company || onAir ? TOGETHER : ALONE);

// What to send at `now`: { body, said, at, full }. `said` is everything but how far it has read, so that any change in
// what the phone says of itself is asked in full.
export function asking({ after, ...about }, heard, now) {
  const said = JSON.stringify(about), full = !(heard && heard.said === said && now - heard.at < RENEW);
  return { body: { ...about, after, ...(!full && { v: heard.v }) }, said, at: full ? now : heard.at, full };
}
// What to remember of the answer. No number means there is more to come.
export const heardFrom = ({ said, at }, answer) => (Number.isSafeInteger(answer.v) ? { said, at, v: answer.v } : null);
