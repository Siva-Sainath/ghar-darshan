import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POST, voiceFor } from '../api/speak.js';
import cast from '../src/voice/cast.json' with { type: 'json' };
import { TONGUES } from '../src/core/tongues.js';
import families from '../src/data/families.json' with { type: 'json' };

const sample = families.families.filter(f => f.people);

test('English keeps its named cast, and unknown roles fall back to Tara', () => {
  assert.equal(voiceFor('dadi', 'en'), 'chandrika_en_stories');
  assert.equal(voiceFor('rohan', undefined), 'dev_en_conversational');
  assert.equal(voiceFor('bunty'), 'ashwin_en_sports_energetic');
  assert.equal(voiceFor('station', 'en'), 'simran_en_customer');
  assert.equal(voiceFor('album'), 'girish_en_documentary');
  assert.equal(voiceFor('nobody'), cast.tara);
  assert.equal(voiceFor('model'), cast.tara);
});

test('roles that are not own keys never pick an object or a prototype value', () => {
  for (const role of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    assert.equal(voiceFor(role), cast.tara, role);
    assert.equal(voiceFor(role, 'hi'), TONGUES.hi.voice, role);
  }
  assert.equal(voiceFor('constructor', 'constructor'), cast.tara);
  assert.equal(voiceFor(undefined, 'hi'), TONGUES.hi.voice);
});

test('every language has a cast: men and women never share a voice, nor do elders and Tara where Sarvam has enough voices', () => {
  for (const id of Object.keys(TONGUES).filter(id => id !== 'en')) {
    const v = cast.tongues[id];
    assert.equal(v.tara, TONGUES[id].voice, `${id}: Tara keeps the voice already in use`);
    for (const slot of ['poo', 'older-f', 'older-m', 'younger-f', 'younger-m']) assert.ok(v[slot].includes(`_${id === 'od' ? 'or' : id}_`), `${id} ${slot}`);
    for (const m of ['older-m', 'younger-m']) for (const f of ['tara', 'poo', 'older-f', 'younger-f']) assert.notEqual(v[m], v[f], `${id} ${m} ${f}`);
    // Sarvam lists too few Gujarati, Punjabi and Bengali voices for more than that.
    if (!['gu', 'pa', 'bn'].includes(id)) assert.equal(new Set([v.tara, v.poo, v['older-m'], v['younger-m']]).size, 4, id);
  }
  const hi = id => voiceFor(id, 'hi');
  assert.equal(new Set(['tara', 'poo', 'dadi', 'yash', 'anjali', 'rohan'].map(hi)).size, 6);
  assert.equal(hi('nobody'), TONGUES.hi.voice);
});

test('a voice Sarvam refuses is read by Tara, and a fault on Sarvam’s side is asked again in the same voice', async () => {
  const real = globalThis.fetch, key = process.env.SARVAM_API_KEY, asked = [];
  process.env.SARVAM_API_KEY = 'test';
  const ask = async status => {
    asked.length = 0;
    globalThis.fetch = async (url, init) => { const { speaker } = JSON.parse(init.body); asked.push(speaker); return speaker === TONGUES.hi.voice ? Response.json({ audios: ['AAAA'] }) : new Response('{}', { status }); };
    return POST(new Request('http://localhost/api/speak', { method: 'POST', headers: { origin: 'http://localhost', host: 'localhost' }, body: JSON.stringify({ text: 'नमस्ते', role: 'dadi', tongue: 'hi' }) }));
  };
  try {
    assert.equal((await ask(400)).status, 200);
    assert.deepEqual(asked, [cast.tongues.hi['older-f'], TONGUES.hi.voice]);
    assert.equal((await ask(500)).status, 502);
    assert.deepEqual(new Set(asked), new Set([cast.tongues.hi['older-f']]));
  } finally { globalThis.fetch = real; if (key === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = key; }
});

test('every member of every sample family gets a voice slot that fits them', () => {
  for (const f of sample) {
    for (const p of f.people) {
      assert.ok(Object.hasOwn(cast.slots, p.id), `${f.id} ${p.id} has a slot`);
      assert.match(cast.slots[p.id], /^((older|younger)-[fm]|poo)$/);
    }
    assert.ok(f.people.some(p => f.tree?.[p.id]?.sex === 'f'));
  }
  for (const f of sample) for (const p of f.people) {
    const slot = cast.slots[p.id], sex = f.tree?.[p.id]?.sex;
    assert.equal(slot === 'poo' ? 'f' : slot.at(-1), sex, `${f.id} ${p.id} ${slot} matches sex ${sex}`);
  }
});
