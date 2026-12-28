// "The almirah answers in her voice": whoever keeps a thing tells its story once, in her own voice, and it stays
// with the thing. Nothing rewrites it; the words under it are only what was heard. Pure.
export const isAlmirahVoice = n => Boolean(n?.clip && n.room === 'almirah' && !n.ask);

// The stories told about this thing, oldest first. Mine, and those sent to everyone or to me.
export const voicesFor = (notes, thingId, viewer) =>
  notes.filter(n => isAlmirahVoice(n) && n.about === thingId && (n.from === viewer || n.to === 'all' || n.to === viewer)).sort((a, b) => a.at - b.at);

// Whether someone has already been asked about it, so the button says so instead of asking twice.
export const askedAbout = (notes, thingId, viewer, keeper) => notes.some(n => n.room === 'almirah' && n.ask && n.about === thingId && n.from === viewer && n.to === keeper);

export const askWords = name => `Will you tell the story of the ${name.toLowerCase()} in your own voice? Open the almirah, choose it, and press Tell its story.`;
