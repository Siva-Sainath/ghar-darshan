// Every colour in the house lives here once. The same names become CSS variables.
export const C = {
  ink: '#3b2418',
  lime: '#f8edd2', lime2: '#ead7ad', lime3: '#d2b684',
  terracotta: '#c4623a', terracottaDark: '#97432a', terracottaLight: '#de8a5e',
  oxide: '#a34a35', oxide2: '#934030',
  teak: '#8a5430', teakDark: '#5e3720', teakLight: '#b57c47',
  brass: '#d9a02e', brassDark: '#9b6a18', brassLight: '#f7d470',
  indigo: '#34407f', indigoDark: '#232b5c', indigoLight: '#6f7fc4',
  marigold: '#f0961e', marigoldLight: '#ffc648',
  neem: '#4f7d3a', neemDark: '#33592b', neemLight: '#86ab5a',
  steel: '#bcc6ca', steelDark: '#7f8d94', steelLight: '#eef3f1',
  rani: '#b8315f', raniDark: '#862145',
  // Art only: skins, hair and garden.
  skinA: '#e8ab7d', skinAs: '#c9885f', skinB: '#d3926a', skinBs: '#b0714c', skinC: '#f0bd94', skinCs: '#d49a72',
  hair: '#2f1d1a', hairLight: '#5a3a30', grey: '#a7a3a6', greyLight: '#cfcacb', white: '#f4efe8', whiteShade: '#cfc6bd',
  grass: '#8fb256', grass2: '#7fa34c', grass3: '#a3c266', soil: '#c99a63', soil2: '#b3824f',
  stone: '#cdb795', stone2: '#b9a07e', stone3: '#dccaa8',
  flame: '#ffd23f', water: '#86c4cf',
};

export const cssVars = () => Object.entries(C)
  .map(([k, v]) => `--${k.replace(/[A-Z]|\d/g, m => `-${m.toLowerCase()}`)}: ${v};`).join('');
