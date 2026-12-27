// A link that carries a family and who it is for. Everything sits after the #, which browsers never send to a server.
import { customFamily, FAMILIES } from './families.js';

const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));

// A shared home adds the person's door key. It stays after the #, and is taken out of the address bar once read.
export function inviteLink(origin, { family, own, as, talk, key }) {
  const what = family === 'own' ? { own: own.told, f: own.fid } : { family };
  return `${origin}/#join=${pack({ ...what, as, talk: talk ? 1 : 0 })}${key ? `&key=${key}` : ''}`;
}
// { family, own?, as, talk, key? } from a link, or null when there is none or it is broken. Nothing in it is trusted.
export function readInvite(hash) {
  const [, code, key, person] = /^#join=([\w-]{8,8000})(?:&key=([a-f0-9]{32}\.([\w-]{1,40})\.[\w-]{22}))?$/.exec(hash ?? '') ?? [];
  if (!code) return null;
  try {
    const x = unpack(code), talk = x.talk === 1, as = person ?? String(x.as ?? ''), door = key ? { key } : {};
    if (x.own) {
      const o = x.own, text = v => (typeof v === 'string' ? v.slice(0, 40) : '');
      if (!text(o.you?.name).trim() || !Array.isArray(o.people)) return null;
      const own = customFamily({ fid: text(x.f).replace(/\W/g, ''), name: text(o.name), home: text(o.home), city: text(o.city), you: { name: text(o.you.name), sex: o.you.sex === 'f' ? 'f' : 'm', city: text(o.you.city) }, base: [-2, -1, 0].includes(o.base) ? o.base : undefined,
        people: o.people.slice(0, 12).map((p, i) => ({ id: /^p\d+$/.test(p.id) ? p.id : `p${i}`, name: text(p.name), is: text(p.is), of: /^(p\d+|~[a-z]+)$/.test(p.of) ? p.of : undefined, sex: p.sex === 'f' ? 'f' : p.sex === 'm' ? 'm' : undefined, city: text(p.city), call: text(p.call) })) });
      return { family: 'own', own, as: own.people.some(p => p.id === as) ? as : own.you, talk, ...door };
    }
    const f = FAMILIES.find(q => q.id === x.family);
    return f ? { family: f.id, as, talk, ...door } : null;
  } catch { return null; }
}
// What the server says about a home, as an invitation: made into one and read back, so it is cleaned by the same rules.
export function inviteFrom({ family, own, from }, fid) {
  return readInvite(inviteLink('', { family: family ?? 'own', own: own && { told: own, fid }, as: from }).slice(1));
}
export const yesOrNo = t => (/\b(no|nahi|nahin|na|not|nope|don'?t|illa|venda)\b/i.test(t) ? 'no' : /\b(yes|yeah|yep|haan|han|haa|ha|ji|ok|okay|sure|please|correct|right|aam|athe)\b/i.test(t) ? 'yes' : null);
