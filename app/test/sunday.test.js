import test from 'node:test';
import assert from 'node:assert';
import { sundayShow } from '../src/core/sunday.js';
import { calendarFile } from '../src/core/reminder.js';
import { shortcut } from '../src/core/decide.js';

const ist = (iso) => Date.parse(`${iso}+05:30`);

test('the family show is on from 7 to 9 on Sunday evening, India time, and only then', () => {
  assert.strictEqual(sundayShow(ist('2026-12-27T19:30:00')).live, true);
  assert.strictEqual(sundayShow(ist('2026-12-27T18:59:00')).live, false);
  assert.strictEqual(sundayShow(ist('2026-12-27T21:00:00')).live, false);
  assert.strictEqual(sundayShow(ist('2026-12-28T19:30:00')).live, false);
});

test('it always says when the next one is', () => {
  assert.strictEqual(sundayShow(ist('2026-12-27T10:00:00')).words, 'Tonight at 7');
  assert.strictEqual(sundayShow(ist('2026-12-26T10:00:00')).words, 'Tomorrow at 7');
  assert.strictEqual(sundayShow(ist('2026-12-29T10:00:00')).words, 'Sunday 7 PM');
  assert.strictEqual(sundayShow(ist('2026-12-27T22:00:00')).at.toISOString(), new Date(ist('2027-01-03T19:00:00')).toISOString());
  assert.strictEqual(sundayShow(ist('2026-12-27T20:00:00')).at.toISOString(), new Date(ist('2026-12-27T19:00:00')).toISOString());
});

test('the calendar file repeats every week', () => {
  assert.match(calendarFile({ title: 'Family show', at: new Date(ist('2027-01-03T19:00:00')), weekly: true }), /RRULE:FREQ=WEEKLY/);
  assert.doesNotMatch(calendarFile({ title: 'Call Dadi', at: new Date() }), /RRULE/);
});

test('asking when the family show is opens its card', () => {
  assert.strictEqual(shortcut('when is the family show'), 'sunday');
  assert.strictEqual(shortcut('what is in the almirah'), 'almirah');
});

test('on Sunday evening the show looks back over the whole week and runs longer', async () => {
  const { familyOf } = await import('../src/core/families.js');
  const { episodeFor } = await import('../src/core/episode.js');
  const f = familyOf('raichand'), D = 86400_000, sun = ist('2026-12-27T19:30:00');
  const stories = f.stories.map((s, i) => ({ ...s, sent: true, at: sun - (i % 6) * D }));
  const show = now => episodeFor([f.you], stories, f.people, { yes: f.yes, off: [] }, now);
  const sunday = show(sun), monday = show(sun + D);
  assert.strictEqual(sunday.sunday, true);
  assert.strictEqual(sunday.items[0].why, 'This week at home');
  assert.ok(sunday.items.length > monday.items.length, `${sunday.items.length} vs ${monday.items.length}`);
});
