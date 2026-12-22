// A gift link stores indexes into these lists, so their order is part of the link format: only append.
// Everything a person reads (labels, meanings) lives in i18n.js, keyed by the ids here.
export const THEMES = [
  { id: 'ask', bg: ['#7a2340', '#1d0910'], ink: '#fff1ea', vase: '#f4e7dc', box: '#c2183d', ribbon: '#f3d59a', fx: 'heart', confetti: ['#ff5d7a', '#ffd1dc', '#ffffff'] },
  { id: 'anne', bg: ['#fdebdd', '#f0b79d'], ink: '#3a2218', vase: '#2f6f73', box: '#2f6f73', ribbon: '#ffe2b0', fx: 'petal', confetti: ['#ffffff', '#ffc9d4', '#ffe9a8'] },
  { id: 'dost', bg: ['#dff0ff', '#8fc0f2'], ink: '#12304f', vase: '#ff8552', box: '#ffc93c', ribbon: '#ff5a5f', fx: 'confetti', confetti: ['#ff5a5f', '#ffc93c', '#3fcf8e', '#ffffff'] },
  { id: 'yilbasi', bg: ['#1d5a45', '#06140f'], ink: '#f4efe6', vase: '#c9302c', box: '#b3202a', ribbon: '#e9c46a', fx: 'snow', confetti: ['#ffffff', '#e8f3ff'] },
  { id: 'dogumgunu', bg: ['#ffe3f0', '#c4a3ff'], ink: '#2d1b4e', vase: '#fffaf2', box: '#7b5cff', ribbon: '#ffd23f', fx: 'confetti', confetti: ['#ff5fb4', '#ffd23f', '#25c4e0', '#7b5cff'] },
];

// tall: rises above its slot, so its stem is cut shorter. plain: has one colour of its own. flame: a candle the receiver blows out.
const FLOWERS = [{ id: 'gul' }, { id: 'lale' }, { id: 'papatya' }, { id: 'aycicegi' }, { id: 'lavanta', tall: true }, { id: 'cipso', tall: true }, { id: 'okaliptus', tall: true, plain: true }];
const TOPPINGS = [{ id: 'mum', flame: true }, { id: 'cilek', plain: true }, { id: 'kiraz', plain: true }, { id: 'kalp' }, { id: 'yildiz' }, { id: 'krema' }, { id: 'makaron' }];
const MINIS = [{ id: 'cam', plain: true }, { id: 'kardanadam' }, { id: 'ev' }, { id: 'hediye' }, { id: 'kalp' }, { id: 'yildiz' }];

// The three gifts. Each is a stand (vase, cake, globe) plus up to max items picked from its own list.
export const KINDS = [
  { id: 'buket', items: FLOWERS, max: 24 },
  { id: 'pasta', items: TOPPINGS, max: 24 },
  { id: 'kure', items: MINIS, max: 12 },
];

export const COLORS = ['#d7263d', '#f58fb0', '#ffb088', '#ffd23f', '#fff6ea', '#b48ee0', '#6fa8ff', '#8e1b3a'];
// Colours for the stand and its ribbon. The first entry means "whatever the theme uses".
export const TRIMS = [null, '#f4e7dc', '#2f6f73', '#c9302c', '#ff8552', '#e9c46a', '#3d2b56', '#f58fb0'];

export const MAX_NAME = 30, MAX_MSG = 300;
