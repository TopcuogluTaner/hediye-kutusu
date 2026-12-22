import test from 'node:test';
import assert from 'node:assert/strict';
import { encode, decode, dayOf, dateOf } from './codec.js';
import { KINDS, MAX_MSG } from './data.js';
import { strings } from './i18n.js';

const gift = { kind: 0, theme: 3, body: 2, trim: 5, drip: true, lang: 'en', opens: 410, items: [[0, 0], [6, 7], [4, 5]], to: 'Ayşegül', from: 'Çağrı', msg: 'İyi ki varsın.\nSeni çok seviyorum 🌷' };
const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_');

test('a gift survives the trip through a link', () => {
  const link = encode(gift);
  assert.match(link, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(decode(link), gift);
});

test('every kind of gift round-trips, empty or full', () => {
  KINDS.forEach((K, kind) => {
    const empty = { kind, theme: 0, body: 0, trim: 0, drip: false, lang: 'tr', opens: 0, items: [], to: '', from: '', msg: '' };
    assert.deepEqual(decode(encode(empty)), empty);
    const full = { ...empty, items: Array.from({ length: K.max }, (_, i) => [i % K.items.length, i % 8]) };
    assert.deepEqual(decode(encode(full)), full);
  });
});

test('names lose line breaks, long input is clipped, a nonsense date means no date', () => {
  const out = decode(encode({ ...gift, kind: 2, opens: -3, to: 'Ay\nşe', msg: 'x'.repeat(999), items: Array(40).fill([1, 1]) }));
  assert.equal(out.to, 'Ay şe');
  assert.equal(out.msg.length, MAX_MSG);
  assert.equal(out.items.length, KINDS[2].max);
  assert.equal(out.opens, 0);
});

test('day numbers are calendar days', () => {
  assert.equal(dayOf(new Date(2026, 0, 1)), 1);
  assert.equal(dayOf(new Date(2026, 0, 1, 23, 59)), 1);
  assert.equal(dayOf(new Date(2027, 1, 14)), 410);
  assert.deepEqual(dateOf(410), new Date(2027, 1, 14));
  assert.equal(dayOf(new Date(2027, 2, 28)) - dayOf(new Date(2027, 2, 27)), 1); // across a daylight-saving change
});

test('broken, hostile or outdated links decode to null', () => {
  const ok = [3, 0, 0, 0, 0, 0, 0, 0];
  const bad = ['', 'x', '%%%', 'not a link', b64([1, 0, 0]), b64([2, 0, 0, 0, 0]), b64(ok),
    b64([3, 99, 0, 0, 0, 0, 0, 0, 0]), b64([3, 0, 9, 0, 0, 0, 0, 0, 0]), b64([3, 0, 0, 99, 0, 0, 0, 0, 0]), b64([3, 0, 0, 0, 99, 0, 0, 0, 0]), b64([3, 0, 0, 0, 0, 4, 0, 0, 0]),
    b64([...ok, 5, 0]), b64([...ok, 1, 0xf0]), b64([...ok, 1, 0x0f]), b64([3, 0, 2, 0, 0, 0, 0, 0, 13, ...Array(13).fill(0)]), b64([3, 0, 2, 0, 0, 0, 0, 0, 1, 0x60]), b64([...ok, 0, 0xff, 0xfe])];
  for (const link of bad) assert.equal(decode(link), null, JSON.stringify(link));
});

test('both languages have the same words', () => {
  const shape = o => Object.entries(o).map(([k, v]) => [k, typeof v === 'function' ? 'fn' : Array.isArray(v) ? v.length : typeof v === 'object' ? shape(v) : typeof v]);
  assert.deepEqual(shape(strings('en')), shape(strings('tr')));
});
