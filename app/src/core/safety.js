// Checked before the writer sees a message: nothing abusive, nothing about real public people.
// This list catches the obvious cases on the phone; on the server, Sarvam 105B is asked too (api/write.js).
const ABUSE = /\b(idiot|stupid|moron|loser|bastard|bitch|slut|whore|fuck\w*|shit|chutiya|harami|kamina|kutta|kutti|saala|saali|randi|bhosdi\w*|madarchod|behenchod|kill (him|her|them|you)|hate (him|her|you))\b/i;
const PUBLIC = /\b(prime minister|chief minister|president|minister|MP|MLA|PM|CM|politician|party leader|bollywood|actor|actress|film star|superstar|cricketer|celebrity|election rally)\b/i;

export const REFUSAL = {
  abuse: 'I will leave that one in the chat. I do not read unkind words on the family TV.',
  public: 'I will leave that one in the chat. I only read news about our own family.',
};

export function refusalFor(text) {
  if (ABUSE.test(text)) return 'abuse';
  if (PUBLIC.test(text)) return 'public';
  return null;
}
