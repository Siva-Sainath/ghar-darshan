import test from 'node:test';
import assert from 'node:assert/strict';
import { callTimes, calendarFile } from '../src/core/reminder.js';
import { decide, shortcut } from '../src/core/decide.js';
import { homePeople } from '../src/core/homelog.js';

const members = homePeople({ family: 'raichand' });

test('asking to be reminded is answered on this phone, honestly, with the person named', () => {
  for (const words of ['Remind me to call Dadi', 'Please remind me to ring Dadi tomorrow', 'Set a reminder to call Dadi', 'Dadi ko call karna yaad dilana']) {
    assert.equal(shortcut(words), 'remind', words);
    const out = decide({ words, members, viewer: 'rahul' });
    assert.deepEqual([out.open, out.params.person], ['remind', 'dadi'], words);
    assert.match(out.say, /can’t remind you/);
  }
  assert.notEqual(shortcut('Tell mum to remind me about the keys'), 'remind');
});

test('the three times are in the family’s own zone, and a time gone is not offered', () => {
  // Saturday 26 December 2026, 7 pm in India.
  const times = callTimes(new Date('2026-12-26T19:00:00+05:30'), 330);
  assert.deepEqual(times.map(t => [t.label, t.at.toISOString()]), [
    ['Tonight 8 PM', '2026-12-26T14:30:00.000Z'], ['Tomorrow 11 AM', '2026-12-27T05:30:00.000Z']]);
  // Sunday evening: next Sunday is a week on.
  assert.deepEqual(callTimes(new Date('2026-12-27T21:00:00+05:30'), 330).map(t => [t.id, t.at.toISOString()]), [
    ['tomorrow', '2026-12-28T05:30:00.000Z'], ['sunday', '2027-01-03T05:30:00.000Z']]);
});

test('the calendar file rings at the time picked', () => {
  const file = calendarFile({ title: 'Call Dadi', at: new Date('2026-12-26T14:30:00Z'), now: new Date('2026-12-26T13:30:00Z') });
  for (const line of ['BEGIN:VCALENDAR', 'DTSTART:20261226T143000Z', 'DTEND:20261226T150000Z', 'SUMMARY:Call Dadi', 'TRIGGER:PT0M', 'END:VCALENDAR']) assert.ok(file.split('\r\n').includes(line), line);
});
