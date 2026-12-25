import test from 'node:test';
import assert from 'node:assert/strict';
import { guard } from '../api/_guard.js';
import { telLink, whatsappLink } from '../src/core/dial.js';
import { PROGRAMMES, programmeFor } from '../src/core/programmes.js';
import raichand from '../src/data/raichand.json' with { type: 'json' };
import families from '../src/data/families.json' with { type: 'json' };

const ask = (origin, ip = '1.1.1.1') => new Request('https://ghar.example/api/own', { method: 'POST', headers: { ...(origin && { origin }), host: 'ghar.example', 'x-real-ip': ip } });
const online = fn => { process.env.VERCEL = '1'; try { fn(); } finally { delete process.env.VERCEL; } };

test('online, only this site may call, and only so often', () => online(() => {
  assert.equal(guard(ask(null), 'a', 5).status, 403);
  assert.equal(guard(ask('https://other.example'), 'a', 5).status, 403);
  assert.equal(guard(ask('https://ghar.example'), 'b', 2, 0), null);
  assert.equal(guard(ask('https://ghar.example'), 'b', 2, 1), null);
  assert.equal(guard(ask('https://ghar.example'), 'b', 2, 2).status, 429);
  assert.equal(guard(ask('https://ghar.example', '2.2.2.2'), 'b', 2, 3), null);
  assert.equal(guard(ask('https://ghar.example'), 'b', 2, 3_600_002), null);
}));
test('a number becomes a call link only when it is a number', () => {
  assert.equal(telLink('+91 98765 43210'), 'tel:+919876543210');
  assert.equal(whatsappLink('+91 98765 43210'), 'https://wa.me/919876543210');
  assert.equal(whatsappLink('98765 43210'), null);
  for (const bad of ['', '123', 'javascript:alert(1)', '98765abc43210']) assert.equal(telLink(bad), null);
});
test('every kind of story in the made-up families has a programme', () => {
  const stories = [...raichand.stories, ...families.families.flatMap(f => f.stories ?? [])];
  for (const s of stories) if (s.show) assert.ok(programmeFor(s.show), s.show);
  assert.equal(new Set(Object.values(PROGRAMMES).map(p => p.accent)).size, Object.keys(PROGRAMMES).length);
});
