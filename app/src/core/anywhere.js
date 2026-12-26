// The words for sending news from outside the app: each assistant's steps, and why something is waiting. Pure.
// The steps were read on each linked page on 26 December 2026. None of these apps has been tried with Ghar Darshan.
export const EXAMPLE = 'Tell my family I reached home and ate Maa’s dal.';

export const ASSISTANTS = [
  {
    id: 'claude', name: 'Claude', where: 'Web, desktop and Cowork',
    steps: ['Open claude.ai/customize/connectors, or Customize, then Connectors.', 'Press Add, hover over Custom, then pick Web.', 'Type the name Ghar Darshan, paste the address, and press Continue.', 'For Authentication, pick No sign in. Then press Add.'],
    status: 'Works, by Claude’s own help page. A free plan allows one custom connector.',
    link: { href: 'https://support.claude.com/en/articles/11176164', label: 'Claude’s help page' },
  },
  {
    id: 'grok', name: 'Grok Bot', where: 'Desktop app',
    steps: ['Open Connect apps.', 'Choose Add a custom connector, at the bottom.', 'Type the name Ghar Darshan. For Type, pick Remote HTTPS.', 'Paste the address into Server URL, then choose Add plugin.'],
    status: 'Works, by Grok’s own help page. Grok Bot needs a paid plan or a trial.',
    link: { href: 'https://docs.grok.com/grok-bot/computer-and-apps', label: 'Grok’s help page' },
  },
  {
    id: 'chatgpt', name: 'ChatGPT', where: 'On the web',
    steps: ['Go to chatgpt.com/plugins, press the plus button, then Add custom MCP server.', 'Type the name Ghar Darshan and paste the address into Server URL.', 'For authentication, pick No authentication.', 'Tick I understand and want to continue, then Create as a plugin.', 'Install it. No plus button choice? Turn on Developer mode in Settings first.'],
    status: 'Works on the web, by OpenAI’s guide. Not confirmed for Dots.',
    link: { href: 'https://developers.openai.com/api/docs/guides/developer-mode', label: 'OpenAI’s guide' },
  },
  {
    id: 'muse', name: 'Muse', where: 'By asking it',
    steps: ['In a Muse chat, ask it to build a custom connection called Ghar Darshan.', 'Paste the address. It is an HTTP server and needs no sign in.', 'Ask it to try the tools and save the connection.'],
    status: 'Others report it works, where Muse is offered. We have not tried it.',
    link: { href: 'https://parallel.ai/articles/meta-muse-custom-integrations', label: 'A guide by Parallel, not by Meta' },
  },
  {
    id: 'duet', name: 'Claude Duet', where: 'Through your Claude',
    steps: ['It uses the connectors in your Claude. Add Ghar Darshan under Claude above.'],
    status: 'Nobody confirms custom ones work in Duet yet.',
    link: { href: 'https://support.claude.com/en/articles/11176164', label: 'Claude’s connector page' },
  },
  {
    id: 'instinct', name: 'Instinct', where: 'No way in yet',
    steps: ['If your phone has shortcuts, make one that uses the web address under Anything else.'],
    status: 'No published way in yet.',
    link: { href: 'https://docs.bland.ai/integrations/mcp/instinct', label: 'What Bland found, not by Instinct' },
  },
];

// The plain API, for shortcuts and scripts. The key is never in the example: it is copied on its own.
export const PLACEHOLDER = 'YOUR_KEY';
export const curlFor = origin => `curl -X POST ${origin}/api/news \\\n  -H "Authorization: Bearer ${PLACEHOLDER}" \\\n  -H "content-type: application/json" \\\n  -d '{"text": "I reached home safely."}'`;
// The address holds the key, so it is shown with the key covered. Copy gives the whole thing.
export const covered = url => url.replace(/key=[^&]+/, 'key=••••••••');

const APPS = { claude: 'Claude', chatgpt: 'ChatGPT', grok: 'Grok', muse: 'Muse' };
const CHATS = { whatsapp: 'WhatsApp', telegram: 'Telegram' };
export const waitingTitle = via => (APPS[via] ? `Your ${APPS[via]} wants to tell the family:` : CHATS[via] ? `From your ${CHATS[via]}, waiting for you:` : 'Your phone wants to tell the family:');
export const WAITED = {
  sensitive: 'It waited because it is private or big news.',
  unsure: 'It waited because I’m not sure who or what you meant.',
  unread: 'It waited because I couldn’t read it just now.',
};
// What this phone keeps as waiting, after one more thing from the server: only the sender's own, once, and
// never again after a choice.
export function keepWaiting(held, settled, thing, me) {
  const { id, by, at, body: b } = thing;
  if (thing.kind !== 'held' || by !== me || settled.includes(id) || held.some(h => h.id === id)) return held;
  return [...held, { id, from: by, text: b.text, via: b.via, why: b.why, at }];
}
export const chosen = (held, settled, id) => ({ held: held.filter(h => h.id !== id), settled: [...new Set([...settled, id])].slice(-200) });
// Only the one who sent it, and only from their own seat.
export const waitingFor = (held, viewer) => held.filter(h => h.from === viewer);
