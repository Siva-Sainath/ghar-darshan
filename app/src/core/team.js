// The newsroom behind the TV: who does what, with which Sarvam product, and what happens when one of them fails.
// Each one has a single job, takes one plain object and gives one back. Only the Editor decides what goes on air,
// and the Editor is ordinary tested code, never a model.
export const TEAM = {
  listener: { name: 'Listener', runs: 'Dictate', job: 'Writes down what the person meant to say, without the ums, with the family’s names spelled right', fails: 'Saaras writes down every word instead' },
  ear: { name: 'Ear', runs: 'Saaras', job: 'Hears what you ask the home to do, in any language', fails: 'You can type it' },
  voice: { name: 'Voice', runs: 'Voice cloning', job: 'Says the sender’s own message in your language, in the sender’s own voice, if they ticked yes', fails: 'You hear the original recording' },
  phrasebook: { name: 'Phrasebook', runs: 'Mayura', job: 'Gives you one line to say in their language before you call, and the grand Hindi for the railway prank', fails: 'You are told, and can still call' },
  reader: { name: 'Reader', runs: 'Sarvam 105B', job: 'Says what it means, and whether it is news, unkind, private or about someone famous', fails: 'It waits, and is read again a minute later' },
  writer: { name: 'Writer', runs: 'Sarvam 105B', job: 'Writes the headline and two or three spoken sentences', fails: 'The plain meaning is read out instead' },
  checker: { name: 'Checker', runs: 'Sarvam 105B', job: 'Compares the news with the message and throws out anything added', fails: 'The plain meaning is read out instead' },
  interpreter: { name: 'Interpreter', runs: 'Sarvam 105B', job: 'Puts it in each person’s language, with the word they use for that relative, then translates it back to check', fails: 'That person hears it in English' },
  presenter: { name: 'Presenter', runs: 'Bulbul', job: 'Reads it out in that language', fails: 'The words stay on screen for as long as they take to read' },
  archivist: { name: 'Archivist', runs: 'Document AI', job: 'Reads a photo of an old letter or recipe, handwriting too, for the memory room', fails: 'The photo is kept, and you can write a line yourself' },
  doorkeeper: { name: 'Doorkeeper', runs: 'Sarvam Prism', job: 'Turns what you say to the home into one action', fails: 'Word matching on the device takes over' },
  editor: { name: 'Editor', runs: 'House rules', job: 'Hides news from the people in it, waits for a yes on big news, and checks names and numbers', fails: 'It stays off TV' },
};
const STEP = { 'News check': 'reader', 'Kindness check': 'reader', 'Who is it about': 'editor', Writer: 'writer', 'Fact check': 'editor', Consent: 'editor', Picture: 'editor' };

// How one thing became news, in order: [{ who, runs, did }]. Only steps that really happened are listed.
export function stepsFor({ trace = [], story } = {}, { spoken, words, wrote = 'Dictate' } = {}) {
  const heard = spoken && words ? [{ ...TEAM.listener, runs: wrote, did: `Heard: “${words}”` }] : [];
  const read = story?.means ? [{ ...TEAM.reader, did: `Understood: ${story.means}` }] : [];
  const rest = trace.filter(t => !(story?.means && t.name === 'News check')).map(t => ({ ...TEAM[STEP[t.name] ?? 'editor'], did: t.result }));
  // With no writer, those checks were done on the device.
  const model = Boolean(story?.means);
  return [...heard, ...read, ...rest.map(s => (s.runs === 'Sarvam 105B' && !model ? { ...s, runs: 'House rules' } : s))].map(({ name, runs, did }) => ({ who: name, runs, did }));
}
