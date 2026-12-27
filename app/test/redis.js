// The server tests' Redis: the stand-in in memory, or with REDIS=real a redis-server of this machine's own, behind
// the same REST shape and with the same hands: fetch, data, ends, calls, down, and `billed`, what Upstash would charge.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fakeRedis } from './fake-redis.js';

export const HAS_REDIS = spawnSync('redis-server', ['--version']).status === 0;
export const redisFor = clock => (process.env.REDIS === 'real' ? realRedis(clock) : fakeRedis(clock));

let socketPath = '', databases = 0;
const cli = (db, ...args) => {
  const got = spawnSync('redis-cli', ['-s', socketPath, '-n', String(db), '--json', ...args.map(String)], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (got.status !== 0) throw new Error(`redis-cli: ${got.stderr || got.stdout}`);
  return JSON.parse(got.stdout);
};
function start() {
  if (socketPath) return;
  const dir = mkdtempSync(join(tmpdir(), 'redis-'));
  socketPath = join(dir, 's');
  // A shell stands between, and stops the server when this process's end of the pipe closes, however it ends.
  const args = ['--port', '0', '--unixsocket', socketPath, '--save', '', '--appendonly', 'no', '--dir', dir, '--databases', '2000'];
  const keeper = spawn('sh', ['-c', 'redis-server "$@" >/dev/null 2>&1 & server=$!; cat >/dev/null; kill $server; wait; rm -rf "$0"', dir, ...args], { stdio: ['pipe', 'ignore', 'ignore'] });
  keeper.unref();
  keeper.stdin.unref();
  for (let go = 0; go < 500; go++) if (spawnSync('redis-cli', ['-s', socketPath, 'ping'], { encoding: 'utf8' }).stdout?.startsWith('PONG')) return;
  throw new Error('redis-server did not start');
}

// One connection that speaks to Redis itself. An error comes back as { error }.
function wire(db) {
  const socket = connect(socketPath), waiting = [];
  let left = Buffer.alloc(0);
  const parse = at => {
    const end = left.indexOf('\r\n', at);
    if (end < 0) return null;
    const kind = String.fromCharCode(left[at]), text = left.toString('utf8', at + 1, end), next = end + 2;
    if (kind === '+') return [text, next];
    if (kind === '-') return [{ error: text }, next];
    if (kind === ':') return [Number(text), next];
    const n = Number(text);
    if (n < 0) return [null, next];
    if (kind === '$') return left.length < next + n + 2 ? null : [left.toString('utf8', next, next + n), next + n + 2];
    const list = [];
    for (let i = 0, p = next; ; i++) { if (i === n) return [list, p]; const one = parse(p); if (!one) return null; list.push(one[0]); p = one[1]; }
  };
  socket.on('data', more => {
    left = Buffer.concat([left, more]);
    for (let one = left.length && parse(0); one; one = left.length ? parse(0) : null) { left = left.subarray(one[1]); waiting.shift()(one[0]); }
    if (!waiting.length) socket.unref();
  });
  const send = (...words) => new Promise(done => {
    socket.ref();
    waiting.push(done);
    const all = words.map(String);
    socket.write(`*${all.length}\r\n${all.map(w => `$${Buffer.byteLength(w)}\r\n${w}\r\n`).join('')}`);
  });
  send('SELECT', db);
  return send;
}

// Every expiry moved by ARGV[1] milliseconds, so that time passes only when the test's clock does.
const SHIFT = `
for _, k in ipairs(redis.call('KEYS', '*')) do
  local e = redis.call('PEXPIRETIME', k)
  if e >= 0 then redis.call('PEXPIREAT', k, e + tonumber(ARGV[1])) end
end`;

// One command at a time in this process, so that what Redis counted belongs to the command just sent. Redis counts
// what a script calls too, which is how Upstash bills it.
let turn = Promise.resolve();

export function realRedis(clock = () => 0) {
  start();
  const db = databases++;
  // When the clock moves, expiries move a little further than it did (`slack`), so that a few milliseconds of real
  // running never keep alive what the test's clock has outlived.
  let send = null, real = Date.now(), then = clock(), slack = 0;
  const read = key => {
    const type = cli(db, 'TYPE', key);
    if (type === 'none') return undefined;
    if (type === 'string') return cli(db, 'GET', key);
    if (type === 'list') return cli(db, 'LRANGE', key, 0, -1);
    if (type === 'set') return new Set(cli(db, 'SMEMBERS', key));
    const flat = cli(db, 'HGETALL', key);
    const pairs = Array.isArray(flat) ? flat.flatMap((x, i) => (i % 2 ? [] : [[x, flat[i + 1]]])) : Object.entries(flat);
    return new Map(pairs);
  };
  const keys = () => cli(db, 'KEYS', '*');
  const data = {
    get: read,
    set: (key, value) => cli(db, 'SET', key, value),
    has: key => cli(db, 'EXISTS', key) === 1,
    keys,
    clear: () => cli(db, 'FLUSHDB'),
    get size() { return keys().length; },
    [Symbol.iterator]: () => keys().map(k => [k, read(k)])[Symbol.iterator](),
  };
  const ends = {
    get(key) { const e = cli(db, 'PEXPIRETIME', key); return e < 0 ? undefined : e - real + then + slack; },
  };
  async function run(words) {
    send ??= wire(db);
    const now = Date.now(), at = clock(), more = at === then ? 0 : 100, by = (now - real) - (at - then) - more;
    slack += more;
    real = now; then = at;
    if (by) await send('EVAL', SHIFT, 0, by);
    await send('CONFIG', 'RESETSTAT');
    const got = await send(...words);
    for (const [, name, calls] of (await send('INFO', 'commandstats')).matchAll(/^cmdstat_([^:]+):calls=(\d+)/gm)) if (!['info', 'config|resetstat'].includes(name)) redis.billed += Number(calls);
    return got;
  }
  const redis = {
    data, ends, calls: [], billed: 0, down: () => false,
    async fetch(url, init) {
      const [name, ...args] = JSON.parse(init.body);
      redis.calls.push([name, ...args]);
      await null;
      if (redis.down(name, args)) throw new Error('down');
      const got = await (turn = turn.then(() => run([name, ...args])));
      return got?.error ? new Response(JSON.stringify({ error: got.error }), { status: 400 }) : new Response(JSON.stringify({ result: got }), { status: 200 });
    },
  };
  return redis;
}
