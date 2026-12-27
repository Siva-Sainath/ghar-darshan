// Every server test once more, against a real Redis running the real scripts. Skipped where there is no redis-server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { HAS_REDIS, realRedis } from './redis.js';

const here = new URL('.', import.meta.url);
const files = readdirSync(here).filter(f => f.endsWith('.test.js') && /from '\.\/(redis|raichand-server)\.js'/.test(readFileSync(new URL(f, here), 'utf8')) && f !== 'real-redis.test.js');

test('the server tests pass on a real Redis', { skip: !HAS_REDIS && 'redis-server is not installed here' }, async () => {
  const env = { ...process.env, REDIS: 'real' };
  delete env.NODE_TEST_CONTEXT;
  const [failed, out] = await new Promise(done => execFile(process.execPath, ['--test', '--test-reporter=spec', ...files.map(f => new URL(f, here).pathname)], { env, maxBuffer: 16 << 20 }, (error, stdout, stderr) => done([Boolean(error), stdout + stderr])));
  assert.ok(!failed, out.slice(-12_000));
});

test('the real one counts what a script calls, and its time passes only with the test’s clock', { skip: !HAS_REDIS && 'redis-server is not installed here' }, async () => {
  let now = 0;
  const redis = realRedis(() => now), ask = async (...c) => (await (await redis.fetch('', { body: JSON.stringify(c) })).json()).result;
  assert.equal(await ask('SET', 'k', 'v', 'EX', 10), 'OK');
  assert.equal(await ask('GET', 'gone'), null);
  redis.billed = 0;
  assert.equal(await ask('EVAL', "redis.call('GET', KEYS[1]) return redis.call('INCR', KEYS[2])", 2, 'k', 'n'), 1);
  assert.equal(redis.billed, 3);
  now = 9000;
  assert.equal(await ask('GET', 'k'), 'v');
  now = 10_001;
  assert.equal(await ask('GET', 'k'), null);
});
