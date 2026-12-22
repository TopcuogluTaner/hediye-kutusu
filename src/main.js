import './style.css';
import { THEMES, KINDS, COLORS, TRIMS, MAX_MSG } from './data.js';
import { encode, decode, dayOf, dateOf } from './codec.js';
import { strings } from './i18n.js';
import { createScene } from './scene.js';

const $ = id => document.getElementById(id);
const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const DRAFT = 'hediye-kutusu-draft', REPLY = 'hediye-kutusu-reply';
const today = () => dayOf(new Date());
const hash = location.hash.slice(1), got = hash && decode(hash);

/* ---------- the maker's gift: the saved draft, or a starter ---------- */
// What each kind of gift holds, so switching between them loses nothing. gift.items is always shelf[gift.kind] itself.
const shelf = [
  [[0, 0], [0, 1], [1, 1], [2, 4], [0, 7], [5, 4], [1, 2], [6, 0], [2, 4], [4, 5], [0, 1], [5, 4]],
  [[0, 1], [0, 3], [0, 6], [0, 1], [0, 3], [0, 6], [0, 1], [1, 0], [5, 4], [1, 0], [6, 1], [1, 0], [5, 4], [1, 0], [6, 5], [1, 0], [5, 4]],
  [[0, 0], [1, 0], [2, 0], [0, 0], [3, 3], [0, 0], [5, 3], [0, 0]],
];
let gift = { kind: 0, theme: 0, body: 0, trim: 0, drip: false, lang: navigator.language?.startsWith('tr') ? 'tr' : 'en', opens: 0, items: shelf[0], to: '', from: '', msg: '' }, color = 0;
try { gift = decode(localStorage.getItem(DRAFT) ?? '') ?? gift; } catch {}
shelf[gift.kind] = gift.items;
if (gift.opens <= today()) gift.opens = 0; // a draft whose day has passed opens right away
try { // arriving from someone's gift through "send a thank-you": their name and language are already filled in
  const r = JSON.parse(sessionStorage.getItem(REPLY)); sessionStorage.removeItem(REPLY);
  if (r) gift = { ...gift, to: String(r.to ?? ''), from: String(r.from ?? ''), lang: r.lang === 'en' ? 'en' : 'tr' };
} catch {}
const save = () => { try { localStorage.setItem(DRAFT, encode(gift)); } catch {} };

/* ---------- words: a received gift speaks its sender's language, the maker speaks the draft's ---------- */
const lang = got ? got.lang : gift.lang, L = strings(lang);
document.documentElement.lang = lang;
for (const n of document.querySelectorAll('[data-t]')) n.textContent = L[n.dataset.t];
for (const n of document.querySelectorAll('[data-ta]')) n.ariaLabel = L[n.dataset.ta];
for (const n of document.querySelectorAll('[data-tp]')) n.placeholder = L[n.dataset.tp];
$('lang').lang = lang === 'en' ? 'tr' : 'en';
$('lang').onclick = () => { gift.lang = $('lang').lang; save(); location.reload(); }; // the draft carries the language across the reload

let scene = null; // stays null without WebGL: the page still makes and shows gifts, just without the 3D
try { scene = createScene($('gl'), { box: openGift, note: openNote, wish, item: t => (shown ?? gift).kind || say(meaning(t)) }); }
catch { document.body.classList.add('flat'); $('gl').hidden = true; $('flat-msg').hidden = false; }

function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 3200); }
// The hint line has a resting text; the language of flowers borrows it for a moment to say what a flower means.
let rest = '';
const meaning = t => L.items[KINDS[0].items[t].id].join(': ');
function hint(text) { rest = $('hint').textContent = text; clearTimeout(say.h); }
function say(text) { $('hint').textContent = text; clearTimeout(say.h); say.h = setTimeout(() => $('hint').textContent = rest, 3500); }
function press(group, i) { [...group.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }
// Dress the stage for a gift: backdrop, stand, colours. A stand or ribbon colour of 0 follows the theme.
function look(g) {
  const t = THEMES[g.theme], s = $('stage').style;
  s.setProperty('--bg1', t.bg[0]); s.setProperty('--bg2', t.bg[1]); s.setProperty('--stage-ink', t.ink);
  scene?.setKind(g.kind); scene?.setTheme(g.theme); scene?.setColors(TRIMS[g.body] ?? t.vase, TRIMS[g.trim] ?? t.ribbon);
}

/* ---------- maker ---------- */
const dot = c => { const i = el('i'); i.style.setProperty('--c', COLORS[c]); return i; };
function sync(bloomFrom) {
  const K = KINDS[gift.kind];
  scene?.setItems(gift.items, bloomFrom);
  $('count').textContent = L.count(gift.items.length, K.max);
  $('undo').disabled = !gift.items.length;
  $('picked').replaceChildren(...gift.items.map(([t, c], i) => {
    const plain = K.items[t].plain, name = L.items[K.items[t].id][0];
    return el('li', {}, el('button', {
      type: 'button', ariaLabel: L.remove(plain ? name : `${L.colors[c]} ${name}`),
      onclick() { gift.items.splice(i, 1); sync(); ($('picked').children[Math.min(i, gift.items.length - 1)]?.firstChild ?? $('lucky')).focus(); },
    }, ...plain ? [] : [dot(c)], name, ' ×'));
  }));
  save();
}
function add(t) {
  const K = KINDS[gift.kind];
  if (gift.items.length >= K.max) return toast(L.maxed(K.max));
  gift.items.push([t, K.items[t].plain ? 0 : color]); sync(gift.items.length - 1);
  if (!gift.kind) say(meaning(t));
}
// A random gift: flowers with a few tall stems among them, a cake with candles on top, a globe with a tree in the middle.
function lucky() {
  const K = KINDS[gift.kind], rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], tones = [pick([0, 1, 7]), pick([2, 3, 4]), pick([1, 4, 5, 6])];
  const type = [i => i % 4 === 3 ? pick([4, 5, 6]) : pick([0, 0, 1, 2, 3]), i => i < 7 ? 0 : pick([1, 1, 2, 3, 4, 5, 6]), i => i ? pick([0, 1, 1, 2, 3, 3, 4, 5]) : 0][gift.kind];
  gift.items = shelf[gift.kind] = Array.from({ length: [12, 13, 6][gift.kind] + rnd(6) }, (_, i) => { const t = type(i); return [t, K.items[t].plain ? 0 : pick(tones)]; });
  sync(0);
}

let trayImgs = [];
function paintTray() { if (scene) KINDS[gift.kind].items.forEach((it, t) => trayImgs[t].src = scene.thumb(gift.kind, t, it.plain ? 0 : color)); }
function paintIdeas() {
  $('ideas').hidden = !!gift.msg; // offered only while the message is empty, so they never overwrite what someone typed
  $('ideas').replaceChildren(...L.ideas[THEMES[gift.theme].id].map(text => el('button', { type: 'button', className: 'idea', textContent: text, onclick() { $('f-msg').value = gift.msg = text; paintMsg(); save(); $('f-msg').focus(); } })));
}
function paintMsg() { $('f-count').textContent = L.count(gift.msg.length, MAX_MSG); $('ideas').hidden = !!gift.msg; }
// Everything in the maker that depends on the kind of gift or its theme.
function paintMaker() {
  const k = gift.kind, K = KINDS[k], t = THEMES[gift.theme];
  press($('kinds'), k); press($('themes'), gift.theme); press($('bodies'), gift.body); press($('trims'), gift.trim);
  $('build').textContent = L.build[k]; $('body-label').textContent = L.bodyLabel[k]; $('trim-label').textContent = L.trimLabel[k];
  $('bodies').firstChild.style.setProperty('--c', t.vase); $('trims').firstChild.style.setProperty('--c', t.ribbon);
  trayImgs = K.items.map(() => el('img', { alt: '', width: 62, height: 62 }));
  $('tray').replaceChildren(...K.items.map((it, i) => el('button', { type: 'button', className: 'fl', title: L.items[it.id][1], onclick: () => add(i) }, trayImgs[i], L.items[it.id][0])));
  paintTray(); paintIdeas();
  $('drip-row').hidden = k !== 0; $('f-drip').checked = gift.drip;
}

const chips = (box, labels, pick) => labels.forEach((text, i) => box.append(el('button', { type: 'button', className: 'chip', textContent: text, onclick: () => pick(i) })));
chips($('kinds'), KINDS.map(K => L.kinds[K.id]), i => { gift.kind = i; gift.items = shelf[i]; if (i) gift.drip = false; paintMaker(); look(gift); sync(0); });
chips($('themes'), THEMES.map(t => L.themes[t.id]), i => { gift.theme = i; paintMaker(); look(gift); save(); });
const swatches = (box, hexes, pick) => hexes.forEach((hex, i) => {
  const name = (hexes === COLORS ? L.colors : L.trims)[i], b = el('button', { type: 'button', className: hex ? 'sw' : 'sw auto', ariaLabel: name, title: name, onclick() { press(box, i); pick(i); } });
  b.style.setProperty('--c', hex); box.append(b);
});
swatches($('colors'), COLORS, i => { color = i; paintTray(); });
swatches($('bodies'), TRIMS, i => { gift.body = i; look(gift); save(); });
swatches($('trims'), TRIMS, i => { gift.trim = i; look(gift); save(); });

$('lucky').onclick = lucky;
$('undo').onclick = () => { gift.items.pop(); sync(); };
for (const k of ['to', 'msg', 'from']) {
  $('f-' + k).value = gift[k];
  $('f-' + k).oninput = ev => { gift[k] = ev.target.value; if (k === 'msg') paintMsg(); save(); };
}

const iso = day => { const d = dateOf(day); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
function paintWhen() { const on = gift.opens > 0; press($('when'), +on); $('f-date-row').hidden = !on; if (on) $('f-date').value = iso(gift.opens); }
$('when').children[0].onclick = () => { gift.opens = 0; paintWhen(); save(); };
$('when').children[1].onclick = () => { gift.opens ||= today() + 1; paintWhen(); save(); $('f-date').focus(); };
$('f-date').min = iso(today() + 1);
$('f-date').oninput = ev => { const [y, m, d] = ev.target.value.split('-').map(Number); if (y) { gift.opens = dayOf(new Date(y, m - 1, d)); save(); } };
$('f-drip').onchange = ev => { gift.drip = ev.target.checked; save(); };

// One flower a day is counted from the opening day, so a gift with no date gets today's.
const link = () => location.origin + location.pathname + '#' + encode({ ...gift, opens: gift.opens || (gift.drip ? today() : 0) });
const ready = () => gift.items.length > 0 || (toast(L.needItem), false);
$('preview').onclick = () => ready() && showRecv(decode(encode(gift)), true); // through the codec: the preview is exactly what the link carries
$('copy').onclick = async () => {
  if (!ready()) return;
  $('link').value = link(); $('link').hidden = false;
  try { await navigator.clipboard.writeText(link()); toast(L.copied); }
  catch { $('link').select(); toast(L.copyManual); }
};
$('share').hidden = !navigator.share;
$('share').onclick = () => ready() && navigator.share({ title: L.recvTitle, text: L.giftFor(gift.to), url: link() }).catch(() => {});
$('link').onfocus = ev => ev.target.select();
$('p-back').onclick = showMaker;

function showMaker() {
  run++; shown = null;
  document.body.dataset.mode = 'maker'; document.body.classList.remove('opened'); $('pbar').hidden = true;
  document.title = L.title;
  look(gift); scene?.unwrap(); sync(0); hint(L.hint);
}

/* ---------- the receiver's view ---------- */
const fmtDay = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long' }), hasNote = g => !!(g.msg || g.to || g.from);
const AFTER = ['r-note', 'r-blow', 'r-shake', 'r-again', 'r-save', 'r-make']; // buttons that appear once the gift is open
let shown = null, isPreview = false, wait = 0, run = 0; // wait: days until a dated gift may be opened; run: bumps on every view change, so a finished animation knows it is stale
function showRecv(g, preview = false) {
  shown = g; isPreview = preview; run++;
  document.body.dataset.mode = 'recv'; document.body.classList.remove('opened'); $('pbar').hidden = !preview;
  document.title = L.recvTitle;
  $('r-title').textContent = L.giftFor(g.to);
  const left = g.opens - today(), n = g.items.length, drip = g.drip && !g.kind;
  wait = preview ? 0 : Math.max(0, left); // the sender's preview is never locked, and shows the whole bouquet
  const grown = drip && !preview ? Math.min(n, Math.max(1, 1 - left)) : n; // one flower on the opening day, one more each day after
  $('r-from').textContent = [g.from && L.sentBy(g.from), left > 0 && L.opensOn(fmtDay.format(dateOf(g.opens))), drip && (preview || grown < n) && L.dripSub].filter(Boolean).join(' · ');
  for (const id of AFTER) $(id).hidden = true;
  $('r-open').hidden = false; $('r-open').classList.toggle('pri', !wait);
  $('r-open').textContent = wait > 1 ? L.daysLeft(wait) : wait ? L.tomorrow : L.open;
  look(g); scene?.setItems(g.items.slice(0, grown)); scene?.wrap();
  hint(grown < n ? L.dripStatus(grown, n) : [L.hint, scene?.candles() ? L.hintCake : L.hint, L.hintGlobe][g.kind]);
}
async function openGift() {
  if (document.body.dataset.mode !== 'recv' || $('r-open').hidden) return;
  if (wait) { scene?.nudge(); return toast(L.waitToast(wait)); }
  const mine = run;
  $('r-open').hidden = true; document.body.classList.add('opened'); scene?.askMotion();
  await scene?.open();
  if (mine !== run) return;
  const candles = !!scene?.candles(); // a cake keeps its note until the candles are out
  $('r-note').hidden = !hasNote(shown) || candles; $('r-blow').hidden = !candles; $('r-shake').hidden = !scene || shown.kind !== 2;
  $('r-again').hidden = false; $('r-save').hidden = !scene; $('r-make').hidden = isPreview;
  $('r-make').textContent = shown.from ? L.thanks : L.makeOwn;
  if (hasNote(shown) && !candles) setTimeout(() => mine === run && openNote(), scene ? 900 : 0);
}
function wish() { // the last candle went out
  if (!shown) return;
  const mine = run;
  $('r-blow').hidden = true; $('r-note').hidden = !hasNote(shown); hint(L.hint);
  if (hasNote(shown)) setTimeout(() => mine === run && openNote(), 1400);
}
function openNote() {
  if (!shown || !$('r-open').hidden || $('note').open) return;
  $('n-to').textContent = shown.to ? L.dear(shown.to) : '';
  $('n-msg').textContent = shown.msg;
  $('n-from').textContent = shown.from;
  $('note').showModal();
}
$('r-open').onclick = openGift;
$('r-note').onclick = openNote;
$('r-blow').onclick = () => scene.blow();
$('r-shake').onclick = () => scene.swirl(1.5);
$('r-again').onclick = () => showRecv(shown, isPreview);
$('r-save').onclick = () => scene.snapshot(THEMES[shown.theme].bg).toBlob(blob => {
  if (!blob) return;
  const file = new File([blob], 'hediye.png', { type: 'image/png' });
  // On a phone the share sheet is the way into the photo library; anywhere else a plain download does it.
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = el('a', { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(L.saved);
});
$('r-make').onclick = () => { try { sessionStorage.setItem(REPLY, JSON.stringify({ to: shown.from, from: shown.to, lang })); } catch {} }; // names ride along in this tab only, never in the address
$('mute').onclick = ev => {
  const off = ev.currentTarget.getAttribute('aria-pressed') !== 'true';
  ev.currentTarget.setAttribute('aria-pressed', off); ev.currentTarget.ariaLabel = off ? L.soundOn : L.soundOff; scene?.mute(off);
};

/* ---------- boot: a link with a gift in it opens the gift, anything else opens the maker ---------- */
press($('colors'), color); paintMaker(); paintMsg(); paintWhen();
if (got) showRecv(got);
else { showMaker(); if (hash) toast(L.badLink); }
addEventListener('hashchange', () => location.reload());
