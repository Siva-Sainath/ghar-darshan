// The real message behind a story: who sent it, how it came in, and their own words. Pure.

const APPS = { claude: 'Claude', chatgpt: 'ChatGPT', grok: 'Grok', muse: 'Muse' };
const CHATS = { whatsapp: 'WhatsApp', telegram: 'Telegram' };

// The way it came in, as it is said after "JUST IN".
export function viaWords(story, name) {
  if (APPS[story.via]) return `from ${name}’s ${APPS[story.via]}`;
  if (CHATS[story.via]) return `from ${name}, on ${CHATS[story.via]}`;
  if (story.via === 'shortcut' || story.via === 'other') return `from ${name}’s phone`;
  return story.clip ? `${name} said it` : `from ${name}`;
}
export const capital = text => text.charAt(0).toUpperCase() + text.slice(1);

// When it was sent: the clock for something that just came, or the time it has in the family chat.
function timeOf(story, chat) {
  if (typeof story.at === 'number') return new Date(story.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  return chat.find(m => m.story === story.id)?.at ?? '';
}

// What goes in the bubble, or null when there are no words of theirs to show. Only for a story that may be on air.
export function messageOf(story, { name, chat = [] }) {
  const words = story?.source?.trim().replace(/\s+/g, ' ');
  if (!words || story.prank || !story.by || story.by === 'desk') return null;
  const who = name(story.by);
  return { by: story.by, name: who, words, time: timeOf(story, chat), from: capital(viaWords(story, who)) };
}
