// Two people talking about one piece of news. Pure.
// A real back and forth, but not a chat app: after this many lines the screen asks you to ring instead.
export const MOST_LINES = 12;

// Each line has its own id, so a second answer is a new line and sending the same one again is not.
export const replyId = (storyId, from, to, n) => (n ? `re:${storyId}:${from}:${to}:${n}` : `re:${storyId}:${from}:${to}`);

// The pretend family answers back in their own way, and every answer leans towards a call.
const SAMPLE = {
  dadi: ['Arre beta, all this on the phone? Call me, I want to hear it properly.', 'Enough typing. Ring me after dinner.'],
  yash: ['Hmm. Good. Call your mother also, she has been asking.', 'We will talk on Sunday. Call.'],
  nandini: ['Did you eat first? Then call me and tell me everything.', 'I am waiting for your call, beta.'],
  anjali: ['Ha! Tell me the rest tonight, I am calling you after dinner.', 'Okay okay, call me now.'],
  rohan: ['Bhaiya, a message is not enough. Call me in ten minutes.', 'Calling you. Pick up this time.'],
  poo: ['Whatever. But call me, I have gossip also.', 'Fine. Call me, it is faster.'],
  krish: ['Can I tell everyone at school? Call me!', 'Call me, call me, call me.'],
  rahul: ['Got it. Calling you this weekend, promise.', 'Will call tonight.'],
};
export const sampleAnswer = (person, n = 0) => { const lines = SAMPLE[person]; return lines ? lines[Math.min(n, lines.length - 1)] : null; };
