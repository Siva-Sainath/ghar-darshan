// Words to a room. Pure, so it can be tested; anything it cannot place gets an honest "did not catch that".
import { peopleIn } from './feed.js';
import { needsIn } from './needs.js';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
export const REACTIONS = { scold: /\bscold\b/i, tease: /\btease\b/i, proud: /\bso proud\b/i, fuss: /\bfuss\b/i, laugh: /\b(laugh|haha)\b/i, love: /\blove (that|this|it)\b/i, clap: /\b(clap|well played)\b/i, whistle: /\bwhistle\b/i, hug: /^(send (a )?)?hug\b/i };
const DECOR = { rangoli: /rangoli/i, diya: /\bput (a |the )?diya/i, plant: /\bplant\b/i, cushion: /cushion/i, frame: /photo frame/i, garland: /garland|toran/i, lantern: /lantern|kandeel/i, kite: /\bput (a |the )?kite/i };
export const DISHES = ['dal', 'kheer', 'roti', 'paratha', 'pickle', 'chai', 'biryani', 'tadka'];

const PLACES = { radio: 'the radio', see: 'the TV, without sound', tv: 'the Living Room', cook: 'the Kitchen', study: 'the Study', court: 'the Courtyard', chat: 'the family chat', paper: 'the newspaper', year: 'the TV', gift: 'the gift shelf', decorate: 'Decorate' };

export function route(text, members, viewer = 'rahul') {
  const said = (text ?? '').trim();
  const t = said.toLowerCase().replace(/[’]/g, "'");
  const who = peopleIn(said, members, viewer).filter(id => id !== viewer)[0] ?? null;
  const nameOf = id => members.find(m => m.id === id)?.name;
  const to = (card, room, extra = {}, going) => ({ card, room, person: who, ...extra, say: `Heard: “${said}”. ${going ?? `Going to ${PLACES[card] ?? 'Home'}.`}` });
  if (!t) return { card: null, room: null, say: 'Tell me what you’d like, or tap a button.', miss: true };

  const reaction = Object.keys(REACTIONS).find(k => REACTIONS[k].test(t) && t.split(/\s+/).length <= 4);
  if (reaction) return to('react', null, { kind: reaction }, 'Sending that to the TV.');
  if (/\b(quiet|silent) (tv|television)\b|\bno sound\b|\bwithout sound\b/.test(t)) return to('see', 'living');
  if (/\bradio\b|\bjust tell me\b/.test(t)) return to('radio', 'living');
  if (/\bquiet\b/.test(t)) return to('quiet', null, {}, 'I will stay quiet.');
  if (/\b(gift|present|surprise)\b/.test(t)) return to('gift', 'living', { mode: 'gift' });
  if (/\bhide\b/.test(t)) return to('gift', 'court', { mode: 'hide' }, 'Let us hide something.');
  if (who && /\b(well done|proud of|with you|hug|congrats|congratulat\w*|shabash)\b/.test(t)) return to('gift', 'living', { mode: 'support' }, `Sending that to ${nameOf(who)}.`);
  const share = said.match(/^\s*(?:please\s+)?(?:tell|message)\s+(?:everyone|everybody|the family|all)(?:\s+that)?\b[:,]?\s*(.*)$/i);
  if (share) return to('chat', 'living', { words: share[1], person: null });
  if (/\b(our|my|the) (year|month)\b|\b(year|month) at home\b/.test(t)) return to('year', 'living', { span: /month/.test(t) ? 'month' : 'year' });
  const month = MONTHS.findIndex(m => new RegExp(`\\b(show me|read|open) ${m}\\b|\\b${m}('s)? (paper|news)\\b`).test(t));
  if (month >= 0 || /\b(newspaper|samachar|paper|when did|trips?)\b/.test(t)) {
    const find = /\btrips?\b/.test(t) ? 'trip' : /when did .*\b(run|ran)\b/.test(t) ? 'ran' : '';
    return to('paper', 'living', { month: month >= 0 ? month + 1 : null, find });
  }
  if (who && /\b(call|talk|phone|ring|where is|where's|how is|how's)\b/.test(t)) return to('person', null, {}, `Here is ${nameOf(who)}.`);
  if (/who('s| is| all is)? (free|awake|home|around)|where('s| is) every\w+|\beveryone\b/.test(t)) return to('everyone', null, {}, 'Here is everyone.');
  const item = Object.keys(DECOR).find(k => DECOR[k].test(t));
  if (item || /\bdecorat/.test(t)) return to('decorate', null, { item }, 'Time to decorate.');
  if (/\b(cook\w*|making|recipe|burnt|food|khana)\b/.test(t) || DISHES.some(d => new RegExp(`\\b${d}\\b`).test(t))) {
    const topic = DISHES.find(d => new RegExp(`\\b${d}\\b`).test(t)) ?? null;
    return to('cook', 'kitchen', { topic: topic === 'tadka' ? 'dal' : topic, person: null });
  }
  if (/\b(career|job|interview|exam|study|studies|money|advice|salary|college)\b/.test(t)) {
    const topic = /\b(money|salary|sav\w+)\b/.test(t) ? 'Money' : /\b(exam|study|studies|college)\b/.test(t) ? 'Studies' : 'Career';
    return to('study', 'study', { topic });
  }
  if (/\b(carrom|diya|play|bored|courtyard)\b/.test(t)) return to('court', 'court');
  // "It's too fast", "I can't see this": said any time, and the house changes.
  if (needsIn(t).length) return to('needs', null, {}, 'I’m on it.');
  if (/\b(chat|messages?|whatsapp)\b/.test(t)) return to('chat', 'living');
  if (/\b(tv|television|news|put on|what happened|broadcast|bulletin)\b/.test(t)) return to('tv', 'living');
  if (/\b(home|back|close|stop)\b/.test(t)) return to(null, 'home', {}, 'Going Home.');
  if (who) return to('person', null, {}, `Here is ${nameOf(who)}.`);
  return { card: null, room: null, miss: true, say: 'Sorry, I didn’t get that. You can say TV, cooking, advice or home.' };
}
