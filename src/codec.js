import { THEMES, KINDS, COLORS, TRIMS, MAX_NAME, MAX_MSG } from './data.js';

// The whole gift travels in the link's #fragment, which browsers never send to a server.
// gift = { kind, theme, body, trim, drip, lang, opens, items: [[type, colour], ...], to, from, msg }
// bytes = [version, theme, kind, body, trim, flags, opens high, opens low, count, count × (type << 4 | colour), utf8("to\nfrom\nmsg")], then base64url.
// flags: bit 0 = one item appears per day, bit 1 = the gift speaks English.
const VERSION = 3, EPOCH = Date.UTC(2025, 11, 31);

// Days are calendar days in the visitor's own time zone: day 1 is 1 January 2026, and 0 means "no date".
export const dayOf = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5);
export const dateOf = day => { const d = new Date(EPOCH + day * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
const clip = (s, n) => Array.from(String(s ?? '')).slice(0, n).join('');
const oneLine = s => String(s ?? '').replace(/\s+/g, ' ').trim();

export function encode(gift) {
  const items = gift.items.slice(0, KINDS[gift.kind].max);
  const text = [clip(oneLine(gift.to), MAX_NAME), clip(oneLine(gift.from), MAX_NAME), clip(gift.msg, MAX_MSG)].join('\n');
  const opens = Number.isInteger(gift.opens) && gift.opens > 0 && gift.opens < 65536 ? gift.opens : 0;
  const flags = (gift.drip ? 1 : 0) | (gift.lang === 'en' ? 2 : 0);
  const bytes = [VERSION, gift.theme, gift.kind, gift.body, gift.trim, flags, opens >> 8, opens & 255, items.length, ...items.map(([t, c]) => t << 4 | c), ...new TextEncoder().encode(text)];
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Links are untrusted input: anything that does not check out returns null.
export function decode(str) {
  try {
    const b = Uint8Array.from(atob(String(str).replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0));
    const [version, theme, kind, body, trim, flags, hi, lo, n] = b, K = KINDS[kind];
    if (b.length < 9 || version !== VERSION || !THEMES[theme] || !K || !(body in TRIMS) || !(trim in TRIMS) || flags > 3 || n > K.max || b.length < 9 + n) return null;
    const items = Array.from(b.subarray(9, 9 + n), x => [x >> 4, x & 15]);
    if (!items.every(([t, c]) => K.items[t] && COLORS[c])) return null;
    const [to = '', from = '', ...msg] = new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(9 + n)).split('\n');
    return { kind, theme, body, trim, drip: !!(flags & 1), lang: flags & 2 ? 'en' : 'tr', opens: hi << 8 | lo, items, to: clip(to, MAX_NAME), from: clip(from, MAX_NAME), msg: clip(msg.join('\n'), MAX_MSG) };
  } catch { return null; }
}
