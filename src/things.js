import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { KINDS, COLORS } from './data.js';
import { HEADS, tint, ball, shade, hex } from './flowers.js';

// Cake toppings and snow-globe miniatures, made the same way as the flowers: parts merged into one
// vertex-coloured geometry. Each stands on the origin and grows along +Y.
const WHITE = hex('#ffffff'), CREAM = hex('#fff3df'), WOOD = hex('#6b4a2f'), DARK = hex('#2a2a33'), PINE = hex('#1d5637'), FROST = hex('#d5ebdc'), BRICK = hex('#7a2030');
const cyl = (r1, r2, h, y = 0, seg = 12) => new THREE.CylinderGeometry(r1, r2, h, seg).translate(0, y + h / 2, 0);
const cone = (r, h, y, seg = 10) => new THREE.ConeGeometry(r, h, seg).translate(0, y + h / 2, 0);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

const HEART = new THREE.Shape().moveTo(0, -.1).bezierCurveTo(-.17, .02, -.1, .15, 0, .06).bezierCurveTo(.1, .15, .17, .02, 0, -.1);
const STAR = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, r = i % 2 ? .05 : .115; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r); }));
// A flat cut-out on a little stick, like a cake pick.
function pick(shape, c) {
  const g = mergeVertices(new THREE.ExtrudeGeometry(shape, { depth: .04, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 10 }));
  return [tint(cyl(.008, .008, .14, 0, 5), CREAM), tint(g.translate(0, .23, -.02), c)];
}

const CAKE = {
  mum: c => [tint(cyl(.028, .028, .3), shade(c, .7), c), tint(cyl(.004, .004, .03, .3, 4), DARK)],
  cilek: () => [tint(new THREE.LatheGeometry([[0, 0], [.075, .015], [.098, .07], [.08, .14], [.035, .19], [0, .2]].map(([r, y]) => new THREE.Vector2(r, y)), 14), hex('#a3122a'), hex('#f0364f')), tint(cone(.055, .03, .185, 6), PINE)],
  kiraz: () => [tint(ball(.075).translate(0, .075, 0), hex('#6d0f24'), hex('#c81e3c')), tint(cyl(.006, .006, .16, 0, 4).rotateZ(.3).translate(0, .13, 0), WOOD)],
  kalp: c => pick(HEART, c),
  yildiz: c => pick(STAR, c),
  krema: c => [[.1, .05], [.075, .115], [.045, .165]].map(([r, y]) => tint(ball(r, .65).translate(0, y, 0), c.clone().lerp(WHITE, .25), c.clone().lerp(WHITE, .7))),
  makaron: c => [tint(ball(.1, .36).translate(0, .036, 0), shade(c, .8), c), tint(cyl(.09, .09, .022, .06, 16), CREAM), tint(ball(.1, .36).translate(0, .106, 0), shade(c, .8), c)],
};

const GLOBE = {
  cam: () => [tint(cyl(.03, .035, .1), WOOD), ...[[.2, .26, .08], [.16, .22, .24], [.11, .2, .38]].map(([r, h, y]) => tint(cone(r, h, y), PINE, FROST))],
  kardanadam: c => [
    ...[[.13, .12], [.095, .31], [.07, .45]].map(([r, y]) => tint(ball(r).translate(0, y, 0), hex('#d5dfec'), WHITE)),
    tint(new THREE.TorusGeometry(.078, .024, 6, 14).rotateX(Math.PI / 2).translate(0, .385, 0), c), // scarf
    tint(new THREE.ConeGeometry(.014, .07, 6).rotateX(Math.PI / 2).translate(0, .45, .095), hex('#ff8a2a')),
    ...[-1, 1].map(s => tint(ball(.011, 1, 6).translate(s * .028, .475, .06), DARK)),
    tint(cyl(.085, .085, .012, .505), DARK), tint(cyl(.052, .052, .09, .515), DARK),
  ],
  ev: c => [
    tint(box(.3, .2, .24, 0, .1, 0), shade(c, .7), c),
    tint(new THREE.ConeGeometry(.25, .15, 4).rotateY(Math.PI / 4).translate(0, .275, 0), BRICK, WHITE), // snow on the roof
    tint(box(.06, .1, .01, 0, .05, .121), WOOD), tint(box(.06, .06, .01, .09, .12, .121), hex('#ffd866')), tint(box(.04, .1, .04, .08, .3, 0), BRICK),
  ],
  hediye: c => [tint(box(.2, .17, .2, 0, .085, 0), shade(c, .75), c), tint(box(.205, .172, .045, 0, .086, 0), CREAM), tint(box(.045, .172, .205, 0, .086, 0), CREAM), tint(ball(.03).translate(0, .19, 0), CREAM)],
  kalp: c => pick(HEART, c),
  yildiz: c => pick(STAR, c),
};

const MAKERS = [HEADS, CAKE, GLOBE], cache = new Map();
export function geoFor(kind, t, c) {
  const key = kind * 256 + t * 16 + c;
  if (!cache.has(key)) cache.set(key, mergeGeometries(MAKERS[kind][KINDS[kind].items[t].id](hex(COLORS[c]))));
  return cache.get(key);
}
