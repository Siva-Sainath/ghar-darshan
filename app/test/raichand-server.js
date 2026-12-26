// The Raichands on a server made of fakes, for the tests of the ways in from outside.
import { homeApi } from '../api/home.js';
import { newsApi } from '../api/_news.js';
import { fakeRedis } from './fake-redis.js';

export const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };
export const HOUR = 3600_000;
// Sarvam is down unless a test says what it answers.
export const down = async () => null;
// A stand-in for Sarvam 105B: it understands the message as written, and tells it plainly.
export const sarvam = (read = {}) => {
  const asked = [];
  const chat = async (system, user) => {
    asked.push(user);
    if (system.startsWith('You read one message')) return { means: user.split('They said: ')[1], news: true, unkind: false, famous: 'none', private: false, ...read };
    if (system.startsWith('You write one item')) { const means = user.split('Message: ')[1].split('\n')[0]; return { headline: 'News at home', anchor: means, ask: 'Call and ask.' }; }
    return { extra: 'none', wrong: false };
  };
  return Object.assign(chat, { asked });
};

export async function raichands({ chat = down, env = ENV } = {}) {
  let now = Date.parse('2026-01-05T10:00:00Z');
  const redis = fakeRedis(() => now), tools = { env, send: redis.fetch, chat, now: () => now, pause: () => new Promise(go => setImmediate(go)) };
  const home = homeApi({ env: ENV, send: redis.fetch }), news = newsApi(tools);
  const homeCall = async body => { const res = await home(new Request('https://ghar.example/api/home', { method: 'POST', body: JSON.stringify(body) })); return { status: res.status, ...(await res.json()) }; };
  const { keys } = await homeCall({ op: 'open', family: 'raichand', as: 'rahul' });
  const made = {};
  for (const who of Object.keys(keys)) made[who] = (await homeCall({ op: 'agent', key: keys[who] })).key;
  const call = async (key, body, headers = {}) => {
    const res = await news(new Request('https://ghar.example/api/news', body === undefined ? { headers: { authorization: `Bearer ${key}`, ...headers } } : { method: 'POST', headers: { authorization: `Bearer ${key}`, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
    return { code: res.status, ...(await res.json()) };
  };
  const say = (who, text, more = {}) => call(made[who], { text, ...more });
  const read = async who => (await call(made[who])).news;
  const log = async who => (await homeCall({ op: 'since', key: keys[who], after: 0 })).things;
  return { redis, tools, keys, agents: made, call, say, read, log, homeCall, wait: ms => { now += ms; } };
}
export const ALL = ['dadi', 'yash', 'nandini', 'rahul', 'anjali', 'rohan', 'poo', 'krish'];
