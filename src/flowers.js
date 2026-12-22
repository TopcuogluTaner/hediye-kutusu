import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Paper flowers: every head is cut petals merged into one geometry, coloured per vertex.
const TAU = Math.PI * 2;
export const hex = h => new THREE.Color(h);
const WHITE = hex('#ffffff'), LEAF = hex('#62a35c'), LEAF_D = hex('#2c6639');
const A = new THREE.Matrix4(), B = new THREE.Matrix4(), tmp = new THREE.Color();

// One petal: base at the origin, grows along +Y, hollow side faces +Z.
// pow < 1 puts the widest point near the base (pointed tip), pow > 1 near the tip (round tip).
function petal(len, wid, cup, curl, pow) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = p.getY(i) + .5;
    const prof = Math.max(.06, Math.sin(Math.PI * t ** pow) ** .7);
    p.setXYZ(i, u * wid / 2 * prof, t * len, cup * u * u * wid * prof - curl * t * t * len);
  }
  g.computeVertexNormals();
  return g;
}
// Vertex colours, blended bottom to top along the part's own uv.
export function tint(g, from, to = from) {
  const uv = g.attributes.uv, col = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) { tmp.copy(from).lerp(to, uv.getY(i)); col.set([tmp.r, tmp.g, tmp.b], i * 3); }
  return g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
// n copies of g around the Y axis, r from it, each leaning outward by tilt with its hollow side inward.
function ring(out, g, n, r, tilt, a0 = 0, y = 0) {
  for (let i = 0; i < n; i++) {
    A.makeRotationY(a0 + i / n * TAU).multiply(B.makeTranslation(0, y, r)).multiply(B.makeRotationX(tilt)).multiply(B.makeRotationY(Math.PI));
    out.push(g.clone().applyMatrix4(A));
  }
  return out;
}
export const ball = (r, sy = 1, seg = 12) => new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)).scale(1, sy, 1);
const stalk = len => tint(new THREE.CylinderGeometry(.011, .014, len, 6), LEAF_D, LEAF).translate(0, len / 2, 0);
const calyx = () => tint(ball(.065, .7), LEAF_D, LEAF).translate(0, -.012, 0);
export const shade = (c, k) => c.clone().multiplyScalar(k);

export const HEADS = {
  gul(c) {
    const out = [calyx()];
    // a tight bud in the middle, each ring a little wider, lower and brighter than the last
    [[3, .006, .06, .15], [3, .02, .2, .18], [4, .034, .36, .21], [5, .05, .52, .235], [5, .064, .68, .255], [6, .076, .84, .27]].forEach(([n, r, tilt, len], k) =>
      ring(out, tint(petal(len, len * 1.15, .6, .1 + k * .045, 1.5), shade(c, .34), shade(c, .74 + k * .052)), n, r, tilt, k * 1.9));
    return out;
  },
  lale(c) {
    const g = tint(petal(.36, .27, .55, -.04, .8), shade(c, .55), c);
    return ring(ring([calyx()], g, 3, .03, .17), g, 3, .05, .28, TAU / 6);
  },
  papatya(c) {
    const g = tint(petal(.23, .075, .2, -.04, 1.25), shade(c, .78), c), out = [calyx()];
    ring(out, g, 15, .05, 1.42); ring(out, g, 11, .045, 1.24, .2, .01);
    out.push(tint(ball(.08, .55), hex('#d98a0b'), hex('#ffd23f')).translate(0, .025, 0));
    return out;
  },
  aycicegi(c) {
    const g = tint(petal(.24, .095, .25, .04, .8), shade(c, .68), c), out = [calyx()];
    ring(out, g, 17, .12, 1.45); ring(out, g, 17, .11, 1.22, .18, .012);
    out.push(tint(ball(.15, .4), hex('#2b170c'), hex('#70472a')).translate(0, .03, 0));
    return out;
  },
  lavanta(c) {
    const out = [stalk(.66)], bud = tint(ball(.034, 1.5, 7), shade(c, .6), c);
    for (let k = 0; k < 10; k++) ring(out, bud, 5, .046 * (1 - k / 13), .5, k * .7, .14 + k * .055);
    return out;
  },
  cipso(c) {
    const out = [], dot = tint(ball(.038, 1, 7), c.clone().lerp(WHITE, .25), c.clone().lerp(WHITE, .7));
    for (let i = 0; i < 9; i++) {
      const len = .28 + (i * .29) % .26;
      A.makeRotationY(i * 2.4).multiply(B.makeRotationX(.18 + (i * .37) % .55));
      out.push(tint(new THREE.CylinderGeometry(.006, .008, len, 5), LEAF_D, LEAF).translate(0, len / 2, 0).applyMatrix4(A));
      for (const [x, y, z] of [[0, 0, 0], [.05, -.05, .02], [-.04, -.09, -.03]]) out.push(dot.clone().translate(x, len + y, z).applyMatrix4(A));
    }
    return out;
  },
  okaliptus() {
    const out = [stalk(.78)], g = tint(petal(.17, .19, .12, 0, 1), hex('#4f7d6b'), hex('#a8c9b8'));
    for (let k = 0; k < 6; k++) { const s = 1 - k * .09; ring(out, g.clone().scale(s, s, s), 2, .008, 1.15, k * TAU / 4, .12 + k * .125); }
    return out;
  },
};

// Leaves that sit around the vase's neck under every bouquet.
export const collarGeo = () => {
  const g = tint(petal(.6, .23, .25, .3, .8), LEAF_D, LEAF);
  return mergeGeometries(ring(ring([], g, 7, .08, 1.05), g, 5, .06, .72, .5));
};

// Where the i-th flower of a bouquet goes: a sunflower-seed spiral over a dome, so any count looks arranged
// and adding a flower never moves the others. Positions are relative to BASE, deep inside the vase.
export const BASE = new THREE.Vector3(0, .5, 0);
const UP = new THREE.Vector3(0, 1, 0);
export function slot(i, tall) {
  const tilt = .27 * Math.sqrt(i), az = i * 2.39996;
  const reach = (tall ? .5 : .78) - .08 * tilt * tilt + (i * 7 % 5) * .03;
  const dir = new THREE.Vector3(Math.sin(tilt) * Math.sin(az), Math.cos(tilt), Math.sin(tilt) * Math.cos(az));
  // straight up through the neck, then fanning out
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(0, .9, 0).addScaledVector(dir, .12), new THREE.Vector3(0, 1, 0).addScaledVector(dir, reach));
  return { curve, quat: new THREE.Quaternion().setFromUnitVectors(UP, curve.getTangent(1)) };
}
export const stemGeo = curve => tint(new THREE.TubeGeometry(curve, 12, .02, 6), LEAF_D.clone().lerp(LEAF, .4));
