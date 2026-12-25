// A link that carries a family and who it is for. Everything sits after the #, which browsers never send to a server.
import { customFamily, FAMILIES } from './families.js';

const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));

export function inviteLink(origin, { family, own, as, talk }) {
  const what = family === 'own' ? { own: own.told, f: own.fid } : { family };
  return `${origin}/#join=${pack({ ...what, as, talk: talk ? 1 : 0 })}`;
}
// { family, own?, as, talk } from a link, or null when there is none or it is broken. Nothing in it is trusted.
export function readInvite(hash) {
  const code = /^#join=([\w-]{8,8000})$/.exec(hash ?? '')?.[1];
  if (!code) return null;
  try {
    const x = unpack(code), talk = x.talk === 1, as = String(x.as ?? '');
    if (x.own) {
      const o = x.own, text = v => (typeof v === 'string' ? v.slice(0, 40) : '');
      if (!text(o.you?.name).trim() || !Array.isArray(o.people)) return null;
      const own = customFamily({ fid: text(x.f).replace(/\W/g, ''), name: text(o.name), home: text(o.home), city: text(o.city), you: { name: text(o.you.name), sex: o.you.sex === 'f' ? 'f' : 'm', city: text(o.you.city) },
        people: o.people.slice(0, 12).map((p, i) => ({ id: /^p\d+$/.test(p.id) ? p.id : `p${i}`, name: text(p.name), is: text(p.is), of: /^(p\d+|~[a-z]+)$/.test(p.of) ? p.of : undefined, sex: p.sex === 'f' ? 'f' : p.sex === 'm' ? 'm' : undefined, city: text(p.city), call: text(p.call) })) });
      return { family: 'own', own, as: own.people.some(p => p.id === as) ? as : own.you, talk };
    }
    const f = FAMILIES.find(q => q.id === x.family);
    return f ? { family: f.id, as, talk } : null;
  } catch { return null; }
}
export const yesOrNo = t => (/\b(no|nahi|nahin|na|not|nope|don'?t|illa|venda)\b/i.test(t) ? 'no' : /\b(yes|yeah|yep|haan|han|haa|ha|ji|ok|okay|sure|please|correct|right|aam|athe)\b/i.test(t) ? 'yes' : null);
