// The big show in another language. The script stays the one owner of its structure, pictures, people, privacy,
// stamps and timing; the other file gives only words and recordings, by part id and line number. Pure.
export function inTongue(script, words, tongue) {
  const line = (was, said) => ({
    ...was, text: said.text, audio: said.audio, tongue,
    // A stamp lands on its word, which comes at another moment in another recording.
    ...(was.stamp && { stamp: { ...was.stamp, after: was.stamp.afterIn?.[tongue] ?? was.stamp.after } }),
  });
  const part = ({ instead, ...p }) => ({ ...p, beats: p.beats.map((b, i) => line(b, words[p.id][i])), ...(instead && { instead: part(instead) }) });
  return { ...script, parts: script.parts.map(part), end: line(script.end, words.end[0]) };
}
