// One entry per thing a person does. `products` are the Sarvam products that must be reached for it to pass.
// Each has a file in .claude/skills/verify-ghar-darshan/features/.
import { HEARD } from './fake-sarvam.mjs';

// Setup, not the thing under test: someone has already sent Rahul a prank.
const seedPrank = (t, from, kind) => t.page.addInitScript(p => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('ghar-shared-v1', JSON.stringify({ pranks: [{ id: 'seeded-prank', from: p.from, to: 'rahul', kind: p.kind, words: '', at: Date.now() - 1000, found: null, laughed: false, told: false }] })); } }, { from, kind });
// The memory room is two rooms to the right. It is not in the menu.
const toMemories = async t => { for (let i = 0; i < 2; i++) await t.page.locator('.way.right').click(); await t.page.waitForTimeout(800); };

// The question is up, with these words, and nothing has gone to the family yet.
const asksWho = async (t, words) => {
  await t.sees('Who should hear this?');
  t.check((await t.page.locator('.say .huge-text').first().textContent()).includes(words), 'the words did not reach the screen that asks who hears them');
  const sent = await t.page.evaluate(() => [...(JSON.parse(localStorage.getItem('ghar-darshan-v3') ?? '{}').sent ?? []).filter(m => !m.received), ...(JSON.parse(localStorage.getItem('ghar-shared-v1') ?? '{}').pictures ?? []).filter(p => !p.sample && p.from === 'rahul')].length);
  t.check(sent === 0, 'something was sent before a choice');
  t.check(!(await t.page.getByText('This is on tonight’s TV').count()), 'it was on TV before a choice');
};

export const JOURNEYS = [
  {
    id: 'first-visit', feature: 'Choose a family and come in', products: [],
    async run(t) {
      await t.arrive(); await t.shot('door');
      await t.click('Choose a family'); await t.shot('families');
      await t.page.locator('.btn.family').first().click(); await t.shot('who');
      await t.click(/^I’m /); await t.click('This one'); await t.shot('colour');
      await t.click('Looks good'); await t.shot('hard');
      await t.click('Nothing, I’m fine'); await t.click('Come in');
      await t.page.locator('.dock .bar').first().waitFor(); await t.shot('home');
    },
  },
  {
    id: 'just-talk', feature: 'Just talk to me: the person coming in is Rahul, in one tap', products: [],
    async run(t) {
      await t.arrive(); await t.click('Just talk to me'); await t.shot('asked the name');
      await t.click('I’m Rahul'); await t.sees('So you are Rahul. Is that right?'); await t.shot('rahul');
    },
  },
  {
    id: 'watch-news', feature: 'Watch tonight’s news from the door', products: [],
    async run(t) {
      const audio = [];
      t.page.on('response', r => r.url().includes('/audio/') && r.status() < 400 && audio.push(r.url()));
      await t.arrive(); await t.click('Watch tonight’s news');
      await t.page.locator('.tvwords').waitFor(); await t.shot('opening');
      for (let i = 1; i <= 3; i++) { await t.click(/^(Next|आगे)/); await t.page.waitForTimeout(1500); await t.shot(`story ${i}`); }
      t.check(audio.length >= 2, 'the recorded Bulbul lines were not played');
      await t.click(/Back/); await t.shot('back in the room');
    },
  },
  {
    id: 'ask-home', feature: 'Type what you want (the Token Factory brain picks the action)', products: ['DeepSeek'],
    async run(t) {
      await t.comeHome(); await t.shot('room');
      await t.ask('who is free'); await t.reached('DeepSeek'); await t.sees('Call your family'); await t.shot('answered');
    },
  },
  {
    id: 'ask-home-voice', feature: 'Say what you want (Saaras, then the Token Factory brain)', products: ['Saaras', 'DeepSeek'],
    async run(t) {
      await t.comeHome();
      await t.click(/^Tap to talk$/); await t.page.waitForTimeout(1800); await t.shot('listening'); await t.click(/Tap to send/);
      await t.reached('Saaras'); await t.reached('DeepSeek'); await asksWho(t, HEARD); await t.shot('heard');
    },
  },
  {
    id: 'walk-by-asking', feature: 'Say where to go, and ask for a hint', products: [],
    async run(t) {
      await t.comeHome();
      for (const [words, shows] of [['Go to the archive.', 'Memories. Tap a year'], ['Take me to the kitchen.', 'Kitchen. Look in the jars'], ['show me Bruno', 'courtyard. He'], ['go to the living room', 'Living room. Tap the TV']]) {
        await t.ask(words); await t.sees(shows); await t.shot(words);
      }
      await t.ask('give me a hint'); await t.sees(/secrets found/); await t.shot('hint');
    },
  },
  {
    id: 'brain', feature: 'Any way of saying it is understood by the Token Factory brain', products: ['DeepSeek'],
    async run(t) {
      await t.comeHome();
      // No name and no button word: only the brain can tell that this means ringing Dadi.
      await t.ask('I want to hear my grandmother, ring her'); await t.reached('DeepSeek');
      const asked = t.calls('DeepSeek').at(-1)?.request;
      t.check(/dadi: Dadi, grandmother/.test(JSON.stringify(asked)), 'the family did not go with the question');
      await t.sees('Here’s Dadi'); await t.shot('rang dadi');
    },
  },
  {
    id: 'change-home', feature: 'Change the house and its settings by asking', products: [],
    async run(t) {
      await t.comeHome();
      const style = () => t.page.evaluate(() => JSON.parse(localStorage.getItem('ghar-device-v1') ?? '{}').style ?? null);
      await t.ask('make it a village house'); await t.sees('Here’s the village house'); t.check(await style() === 'village', 'the house did not change'); await t.shot('village house');
      await t.click('Undo'); await t.sees('Put back the way it was'); t.check(await style() === null, 'undo did not put the house back');
      await t.ask('make the words bigger'); await t.sees('The words are bigger now'); await t.shot('bigger words');
      await t.ask('corner view'); await t.sees('Seen from the corner'); await t.shot('corner view');
      await t.ask('wear green'); await t.sees('You’re in green now'); await t.shot('in green');
      await t.ask('show me the Menons'); await t.sees('Here are The Menons'); await t.shot('menons');
      await t.click('Undo'); await t.sees('Put back the way it was');
    },
  },
  {
    id: 'hands-free', feature: 'Keep listening without tapping Speak', products: [],
    async run(t) {
      await t.page.route('**/api/hear', r => r.fulfill({ json: { text: 'Stop listening.', tongue: 'en' } }));
      await t.comeHome();
      await t.ask('keep listening'); await t.sees('I’m listening');
      // The mic opens again by itself. Nobody taps Speak.
      await t.page.getByRole('button', { name: /Tap to send$/ }).waitFor({ timeout: 8000 }); await t.shot('listening by itself');
      await t.click(/Tap to send/); await t.sees('when you want me'); await t.page.waitForTimeout(2000);
      t.check(await t.page.getByRole('button', { name: /^Tap to talk$/ }).count() > 0, 'the mic opened again after stop listening');
    },
  },
  {
    id: 'honest-in-hindi', feature: 'Spoken in Hindi, answered with the app’s own line, never the model’s claim', products: ['Mayura'],
    async run(t) {
      await t.page.route('**/api/hear', r => r.fulfill({ json: { text: 'रसोई दिखाओ', tongue: 'hi', english: 'Go to the kitchen.' } }));
      await t.comeHome();
      await t.click(/^Tap to talk$/); await t.page.waitForTimeout(1500); await t.click(/Tap to send/);
      await t.reached('Mayura'); await t.sees('रसोई दिखाओ'); await t.shot('answered in hindi');
    },
  },
  {
    id: 'mic-iphone', feature: 'A phone that records MP4 is sent to Sarvam as WAV', products: [],
    async run(t) {
      await t.page.addInitScript(() => { const Real = window.MediaRecorder; window.MediaRecorder = class extends Real { constructor(stream) { super(stream, { mimeType: 'audio/mp4' }); } }; });
      let sent;
      await t.page.route('**/api/hear', r => { sent = r.request().headers()['content-type']; return r.fulfill({ json: { text: 'Go to the kitchen.', tongue: 'en' } }); });
      await t.comeHome();
      await t.click(/^Tap to talk$/); await t.page.waitForTimeout(1500); await t.click(/Tap to send/);
      await t.sees('Kitchen. Look in the jars'); t.check(sent === 'audio/wav', `the recording went as ${sent}`); await t.shot('heard from mp4');
    },
  },
  {
    id: 'mic-blocked', feature: 'A blocked mic says how to allow it', products: [],
    async run(t) {
      await t.page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
      await t.comeHome();
      await t.click(/^Tap to talk$/); await t.sees('The mic is blocked for this site'); await t.shot('mic blocked');
    },
  },
  {
    id: 'simple-radio', feature: 'The simple radio: big buttons, hear the news, talk, choose who hears, hear it as news', products: ['Saaras'],
    async run(t) {
      await t.arrive(); await t.click('Family radio, big buttons');
      const radio = t.page.locator('.easy-radio'); await radio.waitFor(); await t.shot('radio');
      await radio.getByRole('button', { name: 'Play' }).click(); await radio.getByRole('button', { name: 'Stop' }).waitFor();
      await radio.getByRole('button', { name: 'Next' }).click(); await t.shot('next story');
      await radio.getByRole('button', { name: 'Talk to family' }).click(); await t.page.waitForTimeout(1500); await t.click(/^Stop \(/);
      await t.sees('Who should hear this?'); await t.shot('who hears');
      const before = await t.page.evaluate(() => (JSON.parse(localStorage.getItem('ghar-shared-v1') ?? '{}').pictures ?? []).filter(p => !p.sample && p.from === 'rahul').length);
      t.check(before === 0, 'it was sent before a choice');
      await radio.getByRole('button', { name: /^Everyone/ }).click(); await radio.getByRole('button', { name: 'Send to everyone' }).click();
      await t.sees('Thank you.'); await t.page.waitForTimeout(3000); await t.shot('sent');
      await radio.getByRole('button', { name: 'Back to the radio' }).click(); await radio.getByRole('button', { name: /^Call / }).click();
      await radio.waitFor({ state: 'detached' }); await t.page.waitForTimeout(800); await t.shot('call from the radio');
      const seat = await t.page.evaluate(() => JSON.parse(localStorage.getItem('ghar-darshan-v3') ?? '{}'));
      t.check(seat.viewer === 'rahul' && !seat.seat, `after the radio this phone is ${seat.viewer}, seat ${seat.seat}`);
    },
  },
  {
    id: 'radio-by-voice', feature: 'The simple radio worked by speaking: a command, a message, who hears it, send', products: [],
    async run(t) {
      const said = ['Next.', 'We planted tulsi today.', 'Everyone', 'Send it'];
      await t.page.route('**/api/hear', r => r.fulfill({ json: { text: said.shift(), tongue: 'en' } }));
      await t.arrive(); await t.click('Family radio, big buttons');
      const radio = t.page.locator('.easy-radio'); await radio.waitFor();
      const speak = async name => { await radio.getByRole('button', { name }).click(); await t.page.waitForTimeout(1200); await t.click(/^Stop \(/); await t.page.waitForTimeout(700); };
      await speak('Talk to family'); t.check(!(await radio.getByText('Who should hear this?').count()), 'the word "next" was taken as news for the family'); await t.shot('next by voice');
      await speak('Talk to family'); await t.sees('Who should hear this?');
      await speak('Answer by talking'); await t.shot('everyone by voice');
      await speak('Answer by talking'); await t.sees('Thank you.'); await t.shot('sent by voice');
    },
  },
  {
    id: 'not-understood', feature: 'Asking for what the home can’t do suggests what works, and lists what can be said', products: [],
    async run(t) {
      await t.page.route('**/api/route', r => r.fulfill({ json: { action: 'cannot', sure: 1 } }));
      await t.comeHome();
      await t.ask('order me a pizza'); await t.sees('I can’t order anything'); await t.shot('suggested');
      await t.click('Try “go to the kitchen”'); await t.sees('Kitchen. Look in the jars'); await t.shot('the suggestion done');
      await t.ask('order me a pizza'); await t.click('What can I say?'); await t.sees('News and family'); await t.shot('what can be said');
      await t.click('“give me a hint”'); await t.sees(/secrets found/); await t.shot('tapped a line');
      await t.click('Close'); await t.ask('order me a pizza'); await t.click('What can I say?');
      await t.page.getByRole('button', { name: 'फोटो दिखाओ, in Hindi' }).click(); await t.sees('Family pictures'); await t.shot('tapped in Hindi');
    },
  },
  {
    id: 'many-things', feature: 'Several things asked in one breath, with a named prank and a named day', products: [],
    async run(t) {
      await t.comeHome();
      await t.ask('play the monkey prank on Rohan and then show me the train memory');
      await t.sees('Ready for Rohan'); await t.shot('monkey chosen for Rohan');
      await t.ask('do it'); await t.sees('waiting for Rohan'); await t.shot('prank set');
      await t.click('Next'); await t.sees('Dadi feeds the whole coach'); await t.shot('train memory');
    },
  },
  {
    id: 'tv-voice', feature: 'Speak to the home while the news is on (Saaras)', products: [],
    async run(t) {
      // The stand-in always hears one sentence, so the words are set here.
      await t.page.route('**/api/hear', r => r.fulfill({ json: { text: 'Go to the kitchen.', tongue: 'en' } }));
      await t.arrive(); await t.click('Watch tonight’s news'); await t.page.locator('.tvwords').waitFor();
      await t.click(/^Tap to talk$/); await t.page.waitForTimeout(1500); await t.shot('listening on tv'); await t.click(/Tap to send/);
      await t.sees('Kitchen. Look in the jars'); await t.shot('walked from the tv');
    },
  },
  {
    id: 'tell-typed', feature: 'Write to the family and it becomes news (105B)', products: ['Sarvam 105B'],
    async run(t) {
      await t.comeHome();
      await t.ask(HEARD); await t.reached('Sarvam 105B'); await asksWho(t, HEARD); await t.shot('asked who hears it');
      await t.click('Send to everyone');
      await t.reached('Sarvam 105B', 15000, 1); await t.sees('This is on tonight’s TV', 20000); await t.shot('became news');
      await t.click('See it on TV'); await t.page.locator('.tvwords, .tvfull').getByText(/made mango pickle/i).first().waitFor({ timeout: 12000 }); await t.shot('on tv');
    },
  },
  {
    id: 'tell-voice', feature: 'Tell family by voice, in your own voice in their language', products: ['Dictate', 'Sarvam 105B', 'Voice cloning'],
    async run(t) {
      await t.comeHome();
      await t.click('Tell family'); await t.page.getByRole('checkbox').check(); await t.shot('ready');
      await t.click('Start talking'); await t.page.waitForTimeout(2200); await t.shot('recording'); await t.click(/^Stop \(/);
      await t.reached('Dictate'); await t.reached('Sarvam 105B'); await t.sees('Who should hear this?'); await t.button('Send to everyone').waitFor(); await t.shot('who hears it');
      t.check(!(await t.page.getByText('This is on tonight’s TV').count()), 'something was sent before a choice');
      await t.click('Send to everyone'); await t.sees('This is on tonight’s TV', 20000); await t.sees('Told in Hindi'); await t.sees(/Ready in Hindi/, 20000); await t.shot('on tonight');
      await t.page.getByRole('combobox').selectOption('hi'); await t.reached('Voice cloning'); await t.sees(/“घर पर/);
      t.check(t.calls('Voice cloning')[0]?.request.language_code === 'hi-IN', 'the voice was not asked for in Hindi'); await t.shot('in my voice in hindi');
      await t.page.locator('summary', { hasText: 'How this became news' }).click(); await t.shot('how it became news');
    },
  },
  {
    id: 'video-hello', feature: 'A short video for Dadi, just as you said it, or in Hindi in your own voice', products: ['Content Studio'],
    async run(t) {
      await t.page.route('https://files.example/**', r => r.fulfill({ path: 'test/videos/plain.mp4', contentType: 'video/mp4' }));
      const film = async () => { await t.click('Record a video'); await t.button(/^Stop \(/).waitFor({ timeout: 15000 }); await t.page.waitForTimeout(2500); await t.click(/^Stop \(/); };
      await t.comeHome();
      await t.ask('send Dadi a video'); await t.sees('Up to 20 seconds'); await t.shot('who it is for');
      await film(); await t.button('Send to Dadi').waitFor(); await t.shot('your own video');
      await t.click('Send to Dadi'); await t.sees('Left for you'); await t.shot('sent as you said it');
      t.check(!t.calls('Content Studio').length, 'your own video went to be translated without being asked');
      await film(); await t.page.getByText('doesn’t know this language').click();
      const go = t.button('Put it in Hindi'); await go.waitFor(); t.check(await go.isDisabled(), 'a voice could be copied without a yes');
      await t.page.getByRole('checkbox').check(); await t.shot('yes to hindi'); await go.click();
      await t.reached('Content Studio'); await t.sees('You can close this'); await t.shot('being made');
      await t.click(/^Close/); await t.ask('video hello'); await t.sees('Watch it first', 30000); await t.shot('watch it first');
      await t.click('Send to Dadi'); await t.sees('Left for you');
      await t.page.evaluate(() => { const k = 'ghar-darshan-v3', s = JSON.parse(localStorage.getItem(k)); s.viewer = 'dadi'; s.greeted = ['rahul', 'dadi']; localStorage.setItem(k, JSON.stringify(s)); });
      await t.page.reload(); await t.click(/^(Come in as|अंदर आइए)/); await t.ask('what is left for me');
      const videos = t.page.getByLabel('A video from Rahul'); await videos.nth(1).waitFor({ timeout: 15000 });
      t.check(await videos.nth(1).evaluate(v => v.src.startsWith('blob:') && new Promise(ok => { if (v.readyState) ok(true); v.onloadedmetadata = () => ok(true); v.onerror = () => ok(false); setTimeout(() => ok(false), 5000); })), 'the recorded video does not play');
      await t.shot('dadi opens them');
    },
  },
  {
    id: 'friends-home', feature: 'Friends make a home of their own, tell it news, and open a room for their hostel days', products: ['Sarvam 105B'],
    async run(t) {
      await t.arrive(); await t.click('Choose a family'); await t.click(/^Your own family or friends/);
      const field = name => t.page.locator('label.field', { has: t.page.getByText(name, { exact: true }) }).locator('input, select');
      await field('Your name').fill('Asha'); await t.click('Daughter');
      for (const [name, city, sex] of [['Meera', 'London', 'f'], ['Kabir', 'Mumbai', 'm']]) {
        await field('Their name').fill(name); await field('They are your').selectOption('friend'); await field('They are a').selectOption(sex);
        await field('They live in').selectOption(city); await t.click('Add them');
      }
      await t.sees('Kabir'); await field('Family name').fill('Room 214'); await field('Looks like').selectOption({ index: 2 }); await t.shot('friends added');
      await t.click('That’s us'); await t.button('Looks good').waitFor(); await t.shot('choose how you look');
      await t.click(/^Skip/);
      await t.page.locator('.dock .bar').first().waitFor(); await t.shot('their home');
      await t.ask('memory rooms'); await t.sees('Rooms for a past you share');
      const words = async said => { await t.page.fill('#talk-row', said); await t.page.locator('.spaces form').getByRole('button', { name: 'OK' }).click(); };
      await words('Hostel room 214'); await t.click(/^\S* ?Hostel room 214/); await words('Maggi at two in the morning before every exam'); await t.sees('Maggi at two'); await t.shot('their hostel room');
      await t.click(/^Close/); await t.ask('I got the guitar out after ten years'); await t.sees('Send to everyone'); await t.shot('news for friends');
      await t.click('Send to everyone'); await t.reached('Sarvam 105B'); await t.click(/^See it on TV|^Watch it/); await t.page.waitForTimeout(6000); await t.shot('on their tv');
    },
  },
  {
    id: 'poo-calls', feature: 'Poo rings Dadi and what Dadi says becomes news', products: ['Saaras', 'Sarvam 105B', 'Bulbul'],
    async run(t) {
      await t.comeHome();
      await t.ask('who is free'); await t.click('Someone is ringing'); await t.shot('who is ringing'); await t.click(/Poo is ringing Dadi/); await t.shot('ringing');
      await t.click('Answer as Dadi'); await t.sees(/what happened at home today/); await t.shot('asking');
      await t.reached('Saaras', 30000); await t.sees(/mango or lime/, 30000); await t.shot('follow up');
      await t.button(/^Everyone$/).waitFor({ timeout: 30000 }); await t.shot('who hears');
      await t.click(/^Everyone$/); await t.sees(/You were fabulous/); await t.reached('Bulbul'); t.check(await t.page.locator('.say .slip').count() === 2, 'no piece of family news came back'); await t.shot('done');
    },
  },
  {
    id: 'hear-as-dadi', feature: 'Your own news, then heard as Dadi in her language', products: ['Sarvam 105B', 'Bulbul'],
    async run(t) {
      await t.comeHome();
      await t.ask(HEARD); await asksWho(t, HEARD);
      await t.click('Send to everyone'); await t.sees('This is on tonight’s TV', 20000);
      await t.click('See it on TV');
      // The ending follows their own story: one main button.
      await t.button('Hear it as Dadi').waitFor({ timeout: 45000 }); await t.shot('ending');
      const spoken = t.calls('Bulbul').length;
      await t.click('Hear it as Dadi'); await t.reached('Bulbul', 20000, spoken);
      await t.page.locator('[aria-label*="घर पर आम का अचार बना"]').first().waitFor({ timeout: 20000 }); await t.shot('as dadi');
      await t.button(/Now you say something/).waitFor({ timeout: 45000 });
      t.check(!(await t.button('Hear it as Dadi').count()), 'it still offers Dadi after she heard it'); await t.shot('ending as dadi');
      // Hearing it as Dadi ends with the news: what is said next is Rahul's own.
      await t.click(/Now you say something/); await t.button('Start talking').waitFor();
      t.check(await t.page.evaluate(() => JSON.parse(localStorage.getItem('ghar-darshan-v3')).viewer) === 'rahul', 'the visitor was left in Dadi’s seat');
    },
  },
  {
    id: 'hindi-tv', feature: 'Watch the news in your own language', products: ['Sarvam 105B', 'Bulbul'],
    async run(t) {
      // The short news, put into Hindi as it goes out. The big show has its own recordings in Hindi.
      await t.page.addInitScript(() => { globalThis.GHAR_READY_TONGUES = ['en']; });
      await t.comeHome({ prefs: { rahul: { tongue: 'hi' } } });
      await t.menu(/^News$/); await t.page.locator('.tvwords').waitFor();
      await t.reached('Sarvam 105B'); await t.shot('opening in hindi');
      // Story voices are fetched as the show opens, so look for the story's line among all Bulbul calls, not only new ones.
      await t.click(/^(Next|आगे)/); // The headline is painted on the TV's canvas, so it is read from the canvas's label.
      // A story with a number in it stays in English with the stand-in, which writes no numbers, so go on to one without.
      const hindi = t.page.locator('[aria-label*="घर पर आम का अचार बना"]').first();
      for (let i = 0; i < 2 && !(await hindi.waitFor({ timeout: 6000 }).then(() => true, () => false)); i++) await t.click(/^(Next|आगे)/);
      await hindi.waitFor({ timeout: 15000 }); await t.shot('story in hindi');
      await t.page.waitForTimeout(1500);
      t.check(t.calls('Bulbul').some(c => c.request.language_code === 'hi-IN' && c.request.text.includes('अचार')), 'Bulbul was not asked to read the story in Hindi');
    },
  },
  {
    id: 'before-call', feature: 'One line in their language before you call (Mayura, Bulbul)', products: ['Mayura', 'Bulbul'],
    async run(t) {
      await t.comeHome();
      await t.menu(/^Call$/); await t.shot('everyone');
      await t.click(/Dadi/); await t.shot('dadi');
      await t.click('Did you eat?'); await t.reached('Mayura'); await t.reached('Bulbul'); await t.sees('Hear it slowly'); await t.shot('line to say');
      await t.click(/^Call /); await t.sees(/practice call/i); await t.shot('call'); await t.click(/Hang up/);
    },
  },
  {
    id: 'memory-read', feature: 'Photo of a letter read aloud (Document AI, 105B, Bulbul)', products: ['Document AI', 'Sarvam 105B', 'Bulbul'],
    async run(t) {
      await t.comeHome();
      await t.page.locator('.way.right').click(); await t.page.locator('.way.right').click(); await t.page.waitForTimeout(800); await t.shot('memory room');
      await t.click(/Yash and the sea/); await t.shot('a memory');
      await t.click(/Hang a new memory/);
      await t.page.locator('input[type=file]').first().setInputFiles(new URL('../public/share.jpg', import.meta.url).pathname);
      await t.click('Yes, read it'); await t.reached('Document AI'); await t.reached('Sarvam 105B'); await t.sees('What the page says'); await t.shot('letter read');
      const spoken = t.calls('Bulbul').length; await t.click('Read it to me'); await t.reached('Bulbul', 15000, spoken); await t.shot('read aloud');
    },
  },
  {
    id: 'cook', feature: 'Cook together and ask a question (105B)', products: ['Sarvam 105B'],
    async run(t) {
      await t.comeHome();
      await t.ask('I am cooking dal'); await t.sees(/Step 1 of/); await t.shot('step one');
      const box = t.page.locator('#talk-row');
      if (!(await box.count())) t.failures.push('no way to type a cooking question');
      else { const asked = t.calls('Sarvam 105B').length; await box.fill('it is too salty'); await box.press('Enter'); await t.reached('Sarvam 105B', 15000, asked); await t.sees(/From a computer/);
        t.check(JSON.stringify(t.calls('Sarvam 105B').at(-1)?.request).includes('too salty'), 'the question was not sent to 105B'); await t.shot('answer'); }
    },
  },
  {
    id: 'radio', feature: 'Radio and quiet TV', products: [],
    async run(t) {
      await t.comeHome();
      await t.ask('radio'); await t.page.getByRole('heading', { name: 'Radio' }).waitFor(); await t.shot('radio');
      await t.ask('quiet TV'); await t.page.getByRole('heading', { name: 'Family TV, no sound' }).waitFor({ timeout: 10000 }); await t.shot('quiet tv');
    },
  },
  {
    // Checks the sizes of card B7 itself, whatever screen the runner picked: nothing covers a control, and every card reaches its last one.
    id: 'fit-every-size', feature: 'No control covered and every card reaches its last button at 360x640, 390x844 and 1366x768', products: [],
    async run(t) {
      const SIZES = [[360, 640], [390, 844], [1366, 768]];
      // The room's own hotspots sit under the dock, the side chips or an open card by design, so they are not counted.
      const covered = () => t.page.evaluate(() => {
        const out = [];
        // What a shut drawer holds is not on the screen.
        const shown = el => { const s = getComputedStyle(el); return el.checkVisibility() && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0' && !el.closest('.sr-only, [inert]'); };
        const clipped = (el, pt) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { if (/(auto|hidden|scroll)/.test(getComputedStyle(p).overflowY + getComputedStyle(p).overflowX)) { const r = p.getBoundingClientRect(); if (pt.x < r.left || pt.x > r.right || pt.y < r.top || pt.y > r.bottom) return true; } } return false; };
        const name = el => (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        for (const el of document.querySelectorAll('button, a[href], input:not([type=file]):not([type=checkbox]), select, textarea, summary')) {
          if (el.closest('.spot') || !shown(el)) continue;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          const pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          if (pt.x < 0 || pt.y < 0 || pt.x > innerWidth || pt.y > innerHeight || clipped(el, pt)) continue;
          const hit = document.elementFromPoint(pt.x, pt.y);
          if (!hit || !(el === hit || el.contains(hit))) out.push(`"${name(el)}" is covered by "${(hit?.textContent || hit?.tagName || '').trim().slice(0, 30)}"`);
        }
        for (const card of document.querySelectorAll('.card')) {
          const r = card.getBoundingClientRect();
          if (r.top < 0 || r.bottom > innerHeight || r.right > innerWidth + 1) out.push(`a card sits outside the window (${Math.round(r.top)} to ${Math.round(r.bottom)})`);
          const body = card.querySelector('.card-body');
          const last = body && [...body.querySelectorAll('button, a[href], input, select, textarea, summary, label.btn')].filter(shown).at(-1);
          if (!body || !last) continue;
          const before = body.scrollTop;
          body.scrollTop = body.scrollHeight;
          const lr = last.getBoundingClientRect(), pt = { x: lr.left + lr.width / 2, y: lr.top + lr.height / 2 };
          const hit = document.elementFromPoint(pt.x, pt.y);
          if (pt.y > innerHeight || pt.y < 0 || !(last === hit || last.contains(hit))) out.push(`the last button "${name(last)}" of a card cannot be reached by scrolling`);
          body.scrollTop = before;
        }
        return [...new Set(out)];
      });
      const states = {
        home: async () => {},
        more: async () => t.click(/^More$/),
        settings: async () => t.page.getByRole('button', { name: /^Settings$/ }).first().click(),
        say: async () => t.page.getByRole('button', { name: /^Tell family$/ }).first().click(),
        'settings drawer': async () => { await states.settings(); await t.page.locator('summary', { hasText: 'Start again' }).click(); },
        memories: async () => { await toMemories(t); },
        album: async () => { await toMemories(t); await t.click(/Yash and the sea/); },
        hang: async () => { await toMemories(t); await t.click(/Yash and the sea/); await t.page.locator('article.album > button.btn', { hasText: 'Hang a new memory' }).click(); },
      };
      // The bedroom's own cards, opened while a prank is going on there. The prank's button must not lie over theirs.
      const pranked = async () => {
        await t.page.evaluate(() => localStorage.setItem('ghar-shared-v1', JSON.stringify({ pranks: [{ id: 'seeded-prank', from: 'anjali', to: 'rahul', kind: 'chappal', words: '', at: Date.now() - 1000, found: null, laughed: false, told: false }] })));
        await t.page.reload(); await t.click(/^Come in as/);
        await t.ask('go to the bedroom'); await t.page.locator('.huh').waitFor({ timeout: 10000 });
      };
      states['bedroom call'] = async () => { await pranked(); await t.click(/^More$/); await t.click(/^Call$/); };
      states['bedroom pictures'] = async () => { await pranked(); await t.click(/^More$/); await t.click(/^Pictures/); };
      states['bedroom left for you'] = async () => { await pranked(); await t.ask('left for me'); };
      for (const [w, h] of SIZES) {
        const size = `${w}x${h}`;
        for (const [id, go] of Object.entries(states)) {
          await t.page.setViewportSize({ width: w, height: h });
          // A prank seeded for one screen is not left over the next.
          await t.page.evaluate(() => localStorage.removeItem('ghar-shared-v1')).catch(() => {});
          await t.comeHome();
          await t.page.waitForTimeout(300);
          try { await go(); } catch (e) { t.failures.push(`${size} ${id}: could not open (${e.message.split('\n')[0]})`); continue; }
          await t.page.waitForTimeout(900);
          const problems = await covered();
          for (const p of problems) t.failures.push(`${size} ${id}: ${p}`);
          if (w === 360 && id === 'album') await t.shot(`album ${size}`);
        }
      }
    },
  },
  {
    id: 'sarvam-down', feature: 'Sarvam fails and the home still works', products: [], fail: true,
    async run(t) {
      await t.comeHome();
      await t.ask('who is free'); await t.sees('Call your family'); await t.shot('router down');
      await t.click('Tell family'); await t.click('Start talking'); await t.page.waitForTimeout(1500); await t.click(/^Stop \(/);
      await t.sees('Who should hear this?', 30000); t.check(await t.button('Choose who hears it').isDisabled(), 'a choice was made for words nobody read'); await t.shot('choose without words');
      await t.click(/^Everyone/); await t.click('Send to everyone');
      await t.sees(/off TV/, 30000); await t.shot('could not write it down');
    },
  },
  {
    id: 'thump', feature: 'Five thumps on the top left corner find a secret', products: [],
    async run(t) {
      await t.comeHome();
      const corner = t.page.locator(t.viewport === 'desktop' ? '.top .sign' : '.top .clocks');
      for (let i = 0; i < 5; i++) await corner.click();
      await t.sees(/adjusting the antenna/); await t.shot('antenna');
    },
  },
  {
    id: 'monkey-still', feature: 'The monkey prank can be seen and tapped with motion reduced', products: [],
    async run(t) {
      await t.page.emulateMedia({ reducedMotion: 'reduce' });
      await seedPrank(t, 'anjali', 'monkey'); await t.comeHome();
      const monkey = t.page.locator('.monkey');
      await monkey.waitFor({ timeout: 15000 }); await t.page.waitForTimeout(500);
      const box = await monkey.boundingBox(), width = t.page.viewportSize().width;
      t.check(box && box.x >= 0 && box.x + box.width <= width, `the monkey is off screen at x=${box?.x}`); await t.shot('monkey');
      await monkey.click(); await t.sees(/got you/); await t.shot('found');
    },
  },
  {
    id: 'prank-reload', feature: 'A found prank is still there after a reload, until it is closed', products: [],
    async run(t) {
      await seedPrank(t, 'nandini', 'chappal'); await t.comeHome();
      const chappal = t.page.getByRole('button', { name: 'A flying chappal' });
      await t.page.getByRole('button', { name: /What’s going on/ }).click({ timeout: 15000 });
      await t.sees(/got you/); await t.page.reload(); await t.click(/^Come in as/);
      await t.sees(/got you/); await t.shot('still there');
      await t.click('Ha ha, okay'); await t.page.reload(); await t.click(/^Come in as/); await t.page.waitForTimeout(4000);
      t.check(!(await t.page.getByText(/got you/).count()) && !(await chappal.count()), 'a closed prank came back'); await t.shot('gone');
    },
  },
];
