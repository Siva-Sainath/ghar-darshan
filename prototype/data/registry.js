// Families register themselves here. Add a family by adding one file to data/.
const FAMILIES = {};
const registerFamily = f => {
  for (const t of f.TAPES) { t.en.set ||= { year: t.year }; t.hi.set ||= { year: t.yearHi || t.year }; }
  FAMILIES[f.id] = f;
};
if (typeof module !== 'undefined') {
  globalThis.registerFamily = registerFamily;
  require('./raichand.js'); require('./iyer-sharma.js');
  module.exports = { FAMILIES };
}
