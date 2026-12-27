// A Redis in memory for the tests of the server.
import { ADD, SINCE, AGENT, COUNT, CLAIM, WAVE, ANSWER, GROW, LEAVE } from '../api/_store.js';
import { SWAP } from '../api/_spend.js';

// A Redis in memory behind a stand-in for fetch, speaking the REST shape. Each script is played here in
// JavaScript, one command at a time and never two at once, as the real database runs them.
export function fakeRedis(clock = () => 0) {
  const data = new Map(), ends = new Map();
  const live = k => { if (ends.has(k) && ends.get(k) <= clock()) { data.delete(k); ends.delete(k); } return data.get(k); };
  const make = (k, empty) => live(k) ?? (data.set(k, empty()), data.get(k));
  const expire = (k, s) => { if (live(k) !== undefined) ends.set(k, clock() + s * 1000); };
  const changed = k => { const kept = make(k, () => new Map()), v = Number(kept.get('v') ?? 0) + 1; kept.set('v', String(v)); return v; };
  const run = {
    GET: k => live(k) ?? null,
    SET(k, v, ...opts) {
      if (opts.includes('NX') && live(k) !== undefined) return null;
      data.set(k, String(v)); ends.delete(k);
      if (opts.includes('EX')) expire(k, Number(opts[opts.indexOf('EX') + 1]));
      return 'OK';
    },
    DEL: k => (ends.delete(k), data.delete(k) ? 1 : 0),
    INCR(k) { const n = Number(live(k) ?? 0) + 1; data.set(k, String(n)); return n; },
    HGET: (k, f) => live(k)?.get(f) ?? null,
    HKEYS: k => [...(live(k)?.keys() ?? [])],
    EVAL(script, count, ...rest) {
      const keys = rest.slice(0, count), args = rest.slice(count).map(String);
      if (script === GROW) {
        const [family, meta, ...dayKeys] = keys, [was, next, who, people, ...days] = args;
        if (live(family) === undefined) return -1;
        if (data.get(family) !== was) return 0;
        data.set(family, next);
        const kept = make(meta, () => new Map());
        kept.set(`from:${who}`, kept.get('n') ?? '0').set('people', people);
        changed(meta);
        dayKeys.forEach((k, i) => { for (const f of live(k)?.keys() ?? []) if (f.startsWith('a:')) kept.set(`old:${who}:${days[i]}:${f.slice(2)}`, '1'); });
        if (ends.has(family)) ends.set(meta, ends.get(family));
        return 1;
      }
      if (script === AGENT) {
        const [family, meta] = keys, [field, renew] = args;
        if (live(family) === undefined) return -1;
        const kept = make(meta, () => new Map());
        if (!kept.has(field)) kept.set(field, '1');
        if (renew === '1') kept.set(field, String(Number(kept.get(field)) + 1));
        if (ends.has(family)) ends.set(meta, ends.get(family));
        return Number(kept.get(field));
      }
      if (script === CLAIM) {
        const [family, meta] = keys, [field, mark] = args;
        if (live(family) === undefined) return -1;
        const kept = make(meta, () => new Map()), had = kept.has(field);
        if (!had) { kept.set(field, mark); changed(meta); }
        if (ends.has(family)) ends.set(meta, ends.get(family));
        return !had || (mark !== '1' && kept.get(field) === mark) ? 1 : 0;
      }
      if (script === WAVE) {
        const [family, waves, last, meta] = keys, [pair, now] = args;
        if (live(family) === undefined) return -1;
        if (live(last) !== undefined) return 0;
        data.set(last, '1'); expire(last, 10);
        make(waves, () => new Map()).set(pair, String(Number(now) + 60000));
        expire(waves, 60);
        changed(meta);
        return 1;
      }
      if (script === LEAVE) {
        if (live(keys[0])?.delete(args[0])) changed(keys[1]);
        return 1;
      }
      if (script === ANSWER) {
        const [family, log, meta, ids, day] = keys, [who, thing, about, keep, dayKeep, many] = args;
        if (live(family) === undefined) return -1;
        if (live(meta)?.has('people') && live(meta).get('people') !== many) return -2;
        const kept = make(day, () => new Map());
        if (!kept.has(`a:${who}`)) { kept.set(`a:${who}`, thing); kept.set(`n:${who}`, about); changed(meta); }
        for (const k of [family, log, meta, ids]) expire(k, Number(keep));
        expire(day, Number(dayKeep));
        return 1;
      }
      if (script === COUNT) {
        const [hour, day] = keys, [perHour, perDay] = args.map(Number);
        if (Number(live(hour) ?? 0) >= perHour || Number(live(day) ?? 0) >= perDay) return 0;
        if (run.INCR(hour) === 1) expire(hour, 3600);
        if (run.INCR(day) === 1) expire(day, 86400);
        return 1;
      }
      if (script === SWAP) return (live(keys[0]) ?? '') === args[0] ? (data.set(keys[0], args[1]), 1) : 0;
      if (script === ADD) {
        const [family, log, meta, ids] = keys, [sent, thing, most, bytes, seconds, many, ...refs] = args;
        if (live(family) === undefined) return -1;
        const known = make(ids, () => new Map());
        if (known.has(sent)) return Number(known.get(sent));
        if (live(meta)?.has('people') && live(meta).get('people') !== many) return -2;
        const count_ = make(meta, () => new Map()), list = make(log, () => []), n = Number(count_.get('n') ?? 0) + 1;
        let size = Number(count_.get('bytes') ?? 0) + Buffer.byteLength(thing);
        list.push(thing);
        known.set(sent, String(n));
        changed(meta);
        for (let i = 0; i < refs.length; i += 2) if (!known.has(refs[i])) known.set(refs[i], refs[i + 1]);
        while (list.length > Number(most) || (size > Number(bytes) && list.length > 1)) size -= Buffer.byteLength(list.shift());
        count_.set('n', String(n)); count_.set('bytes', String(size));
        for (const k of keys) expire(k, Number(seconds));
        return n;
      }
      if (script === SINCE) {
        const [family, log, meta, hereKey, waveKey, today, yesterday, lampKey] = keys, [after, budget] = args.map(Number), [, , person, who, room, now, have, day, before, lit] = args;
        if (live(family) === undefined) return null;
        let news = false;
        if (person && !live(meta)?.has(`seat:${person}`)) {
          news = true;
          make(meta, () => new Map()).set(`seat:${person}`, '1');
          if (ends.has(family)) ends.set(meta, ends.get(family));
        }
        const ins = who === '1' ? run.HKEYS(meta).filter(f => f.startsWith('seat:')).map(f => f.slice(5)) : [];
        const n = Number(live(meta)?.get('n') ?? 0), list = live(log) ?? [], first = n - list.length + 1, out = [];
        const joined = Number(live(meta)?.get(`from:${person}`) ?? 0);
        let at = Math.max(Math.min(Math.max(after, joined), n) + 1, first), size = 0;
        for (; at <= n; at++) {
          const thing = list[at - first];
          if (out.length && size + Buffer.byteLength(thing) > budget) break;
          out.push(thing); size += Buffer.byteLength(thing);
        }
        const here = [], waves = [];
        if (who === '1' && person) {
          if (room) {
            const [was, till] = (live(hereKey)?.get(person) ?? '').split('|');
            if (was !== room || !(Number(till) > Number(now))) news = true;
            make(hereKey, () => new Map()).set(person, `${room}|${Number(now) + 45000}`); expire(hereKey, 45);
          }
          for (const [other, value] of live(hereKey) ?? []) { const [r, till] = value.split('|'); if (other !== person && Number(till) > Number(now)) here.push(other, r); }
          for (const [pair, till] of live(waveKey) ?? []) {
            const [to, from] = pair.split('|');
            if (to !== person) continue;
            if (Number(till) > Number(now)) waves.push(from);
            live(waveKey).delete(pair);
          }
        }
        const answered = [], answers = [];
        let more = at <= n;
        if (who === '1' && person) {
          let held = 0;
          for (const [key, name] of [[today, day], [yesterday, before]]) {
            const kept = live(key) ?? new Map(), mine = kept.has(`a:${person}`);
            for (const [field, thing] of kept) {
              const other = /^a:(.+)$/.exec(field)?.[1];
              if (!other || live(meta)?.has(`old:${person}:${name}:${other}`) || (other !== person && kept.get(`n:${other}`).includes(`,${person},`))) continue;
              if (key === today) answered.push(other);
              if (mine && !have.includes(`,${name}:${other},`)) {
                if (!answers.length || held + Buffer.byteLength(thing) <= budget) { answers.push(thing); held += Buffer.byteLength(thing); } else more = true;
              }
            }
          }
        }
        let lamps = [];
        if (who === '1' && person) {
          if (lit === '1' && !live(lampKey)?.has(person)) { make(lampKey, () => new Set()).add(person); news = true; expire(lampKey, Math.min(172800, ends.has(family) ? (ends.get(family) - clock()) / 1000 : 172800)); }
          lamps = [...(live(lampKey) ?? [])];
        }
        const v = news || !live(meta)?.has('v') ? changed(meta) : Number(live(meta).get('v'));
        return [at - 1, out, ins, here, waves, answered, answers, lamps, live(meta)?.get('people') ?? null, more ? null : v];
      }
      throw new Error('a script this fake does not know');
    },
  };
  const fake = {
    data, ends, calls: [], down: () => false,
    async fetch(url, init) {
      const [name, ...args] = JSON.parse(init.body);
      fake.calls.push([name, ...args]);
      await null;
      if (fake.down(name, args)) throw new Error('down');
      return new Response(JSON.stringify({ result: run[name](...args) }), { status: 200 });
    },
  };
  return fake;
}
