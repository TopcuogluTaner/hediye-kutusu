import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { THEMES, KINDS } from './data.js';
import { stemGeo, collarGeo, slot, BASE } from './flowers.js';
import { geoFor } from './things.js';

const TAU = Math.PI * 2;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = v => Math.min(1, Math.max(0, v));
const backOut = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const cubicOut = k => 1 - (1 - k) ** 3;
function bounceOut(k) {
  const n = 7.5625, d = 2.75;
  return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375;
}

// A white cut-out for confetti and the tag; the material's colour tints it.
function shape(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath();
  if (kind === 'heart') { x.moveTo(32, 57); x.bezierCurveTo(2, 36, 6, 9, 21, 9); x.bezierCurveTo(27, 9, 32, 14, 32, 20); x.bezierCurveTo(32, 14, 37, 9, 43, 9); x.bezierCurveTo(58, 9, 62, 36, 32, 57); }
  else if (kind === 'petal') x.ellipse(32, 32, 14, 27, .5, 0, TAU);
  else if (kind === 'snow') x.arc(32, 32, 15, 0, TAU);
  else x.rect(12, 22, 40, 20);
  x.fill();
  return new THREE.CanvasTexture(c);
}
function dots() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff';
  for (const [a, b] of [[32, 32], [96, 96]]) { x.beginPath(); x.arc(a, b, 13, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Per kind of gift: the height the camera looks at, then half the height and half the width it must fit.
const FRAME = [[1.45, 2.25, 1.3], [1.05, 1.75, 1.55], [1.3, 1.95, 1.45]];
const GLOBE_Y = 1.42, snowLine = r => .8 + .228 * Math.sqrt(Math.max(0, 1 - (r / .76) ** 2)); // the globe's centre, and the height of its snowy floor r from the middle

// Throws when WebGL is unavailable; the caller falls back to a plain page.
export function createScene(canvas, on = {}) {
  const stage = canvas.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps petal colours saturated where ACES would wash them out
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .45;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 60);

  const key = new THREE.DirectionalLight(0xfff0dc, 1.9); key.position.set(-3.5, 7, 4.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .04;
  Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 4.5, bottom: -2.5, near: 1, far: 20 }).updateProjectionMatrix();
  const rim = new THREE.DirectionalLight(0xffc4a3, 1.1); rim.position.set(4, 3, -5);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0xcbb8a8, .45));

  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.ShadowMaterial({ opacity: .3 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const rig = new THREE.Group(); scene.add(rig); // everything the visitor can spin
  const mesh = (g, m, parent = rig) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const v3 = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), M = new THREE.Matrix4();
  let T = 0, kind = 0, hidden = false, play = false; // hidden: the gift is still inside its box; play: a receiver is watching, so candles can be blown out

  /* ---------- the three stands: vase, cake, snow globe ---------- */
  const paper = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 });
  const bodyMat = new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .6, clearcoatRoughness: .25, side: THREE.DoubleSide });
  const trimMat = new THREE.MeshStandardMaterial({ roughness: .5 });
  const cream = new THREE.MeshStandardMaterial({ color: '#fbf3e4', roughness: .6 });
  const shapes = { heart: shape('heart'), petal: shape('petal'), snow: shape('snow'), confetti: shape('confetti') };
  const stands = KINDS.map(() => { const g = new THREE.Group(); rig.add(g); return g; });
  const flat = o => { o.rotation.x = Math.PI / 2; return o; };

  const PROFILE = [[0, 0], [.33, 0], [.39, .03], [.5, .3], [.52, .5], [.46, .78], [.3, 1.02], [.22, 1.14], [.21, 1.22], [.27, 1.3], [.29, 1.31]];
  mesh(new THREE.LatheGeometry(new THREE.SplineCurve(PROFILE.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(48), 64), bodyMat, stands[0]);
  flat(mesh(new THREE.TorusGeometry(.225, .016, 8, 40), trimMat, stands[0])).position.y = 1.13;
  const tag = mesh(new THREE.BoxGeometry(.25, .34, .012), cream, stands[0]);
  tag.position.set(.17, .84, .47); tag.rotation.set(-.14, .3, -.13);
  const tagHeart = new THREE.Mesh(new THREE.PlaneGeometry(.13, .13), new THREE.MeshBasicMaterial({ map: shapes.heart, transparent: true }));
  tagHeart.position.z = .008; tag.add(tagHeart);
  mesh(collarGeo(), paper, stands[0]).position.y = 1.24;

  // cake: a plate, two tiers, and piping (a rope on each top edge, dollops round each foot)
  mesh(new THREE.CylinderGeometry(1.05, .98, .06, 56), cream, stands[1]).position.y = .03;
  mesh(new THREE.CylinderGeometry(.92, .92, .6, 56), bodyMat, stands[1]).position.y = .36;
  mesh(new THREE.CylinderGeometry(.56, .56, .5, 56), bodyMat, stands[1]).position.y = .91;
  const piping = [[.9, .66], [.54, 1.16]].map(([r, y]) => new THREE.TorusGeometry(r, .04, 8, 56).rotateX(Math.PI / 2).translate(0, y, 0));
  for (const [r, y, n] of [[.95, .1, 24], [.59, .7, 15]]) for (let i = 0; i < n; i++) piping.push(new THREE.SphereGeometry(.06, 10, 8).translate(Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r));
  mesh(mergeGeometries(piping.map(g => g.toNonIndexed())), trimMat, stands[1]);

  // globe: a base with a band, a snowy floor, snow that swirls, and glass over it all
  mesh(new THREE.CylinderGeometry(.74, .9, .46, 56), bodyMat, stands[2]).position.y = .23;
  flat(mesh(new THREE.TorusGeometry(.75, .04, 8, 56), trimMat, stands[2])).position.y = .46;
  mesh(new THREE.SphereGeometry(.76, 40, 16).scale(1, .3, 1), new THREE.MeshStandardMaterial({ color: '#f6fbff', roughness: .95 }), stands[2]).position.y = .8;
  const SN = 170, snowP = new Float32Array(SN * 3), snowV = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { const r = Math.sqrt(Math.random()) * .7, a = Math.random() * TAU; snowP.set([Math.cos(a) * r, snowLine(r) + .01, Math.sin(a) * r], i * 3); }
  const snowGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(snowP, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#ffffff', size: .085, map: shapes.snow, alphaTest: .4, toneMapped: false }));
  snow.frustumCulled = false; stands[2].add(snow);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 36), new THREE.MeshPhysicalMaterial({ transparent: true, opacity: .2, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.8, depthWrite: false }));
  glass.position.y = GLOBE_Y; glass.renderOrder = 2; stands[2].add(glass); // drawn after what it holds

  let lastSwirl = -9;
  function swirl(power = 1) {
    if (T - lastSwirl < .25) return; lastSwirl = T;
    for (let i = 0; i < SN * 3; i += 3) {
      snowV[i] += (-snowP[i + 2] * 2.2 + Math.random() - .5) * power; snowV[i + 2] += (snowP[i] * 2.2 + Math.random() - .5) * power;
      snowV[i + 1] += (1 + Math.random() * 1.8) * power;
    }
  }
  function stepSnow(dt) {
    for (let i = 0; i < SN * 3; i += 3) {
      if (!snowV[i] && !snowV[i + 1] && !snowV[i + 2]) continue; // lying on the floor
      snowV[i + 1] -= .45 * dt;
      for (let k = 0; k < 3; k++) { snowV[i + k] *= 1 - 1.3 * dt; snowP[i + k] += snowV[i + k] * dt; }
      const dy = snowP[i + 1] - GLOBE_Y, d = Math.hypot(snowP[i], dy, snowP[i + 2]);
      if (d > .93) { const k = .93 / d; snowP[i] *= k; snowP[i + 1] = GLOBE_Y + dy * k; snowP[i + 2] *= k; for (let j = 0; j < 3; j++) snowV[i + j] *= -.2; } // keep it inside the glass
      const ground = snowLine(Math.hypot(snowP[i], snowP[i + 2])) + .01;
      if (snowP[i + 1] < ground) { snowP[i + 1] = ground; snowV[i] = snowV[i + 1] = snowV[i + 2] = 0; }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  /* ---------- the items: flowers in the vase, toppings on the cake, miniatures in the globe ---------- */
  const items = new THREE.Group(); rig.add(items);
  const flameGeo = new THREE.SphereGeometry(.03, 10, 10).scale(1, 1.9, 1), flameMat = new THREE.MeshBasicMaterial({ color: '#ffb02e', toneMapped: false });
  // Where the i-th item stands. Cake: one in the middle of the top tier, six around it, the rest on the lower ledge.
  // Globe: one in the middle, four around it, the rest in an outer ring. Steps of 7/17 and 3/7 of a turn spread a half-filled ring evenly.
  function spot(i) {
    if (kind === 1) return i === 0 ? [0, 1.16, 0] : i < 7 ? [.34, 1.16, i / 6 * TAU] : [.74, .66, (i - 7) * 7 / 17 * TAU];
    const [r, a] = i === 0 ? [0, 0] : i < 5 ? [.42, (i - 1) / 4 * TAU + .6] : [.66, (i - 5) * 3 / 7 * TAU];
    return [r, snowLine(r) - .012, a];
  }
  function setItems(list, bloomFrom = Infinity) {
    for (const f of [...items.children]) { f.userData.stem?.geometry.dispose(); items.remove(f); }
    list.forEach(([t, c], i) => {
      const info = KINDS[kind].items[t], f = new THREE.Group(), body = mesh(geoFor(kind, t, c), paper, f);
      // born: when the item starts to grow; -1 once grown, Infinity while still in the box
      f.userData = { i, t, born: hidden ? Infinity : i >= bloomFrom && !reduce ? T + (i - bloomFrom) * .07 : -1, poke: 9, rang: false };
      if (kind === 0) {
        const { curve, quat } = slot(i, info.tall);
        f.position.copy(BASE); f.userData.stem = mesh(stemGeo(curve), paper, f);
        body.position.copy(curve.v2); body.quaternion.copy(quat); body.rotateY(i * 1.7); body.scale.setScalar(1.25);
      } else {
        const [r, y, a] = spot(i);
        f.position.set(Math.sin(a) * r, y, Math.cos(a) * r); body.rotation.y = a; // facing outward
        if (info.flame) { f.userData.flame = new THREE.Mesh(flameGeo, flameMat); f.userData.flame.position.y = .37; f.add(f.userData.flame); }
      }
      items.add(f);
    });
  }
  const lit = () => items.children.filter(f => f.userData.flame?.visible);
  function blow(f) {
    f.userData.flame.visible = false; f.userData.blowAt = 0; note(f.userData.i + 5, .05);
    if (!lit().length) { emit(v3.set(0, 1.7, 0), 80, 3.4); note(4, .1); on.wish?.(); } // the last candle: the wish is made
  }
  function poke(f) {
    if (play && f.userData.flame?.visible) return blow(f);
    f.userData.poke = 0; note(f.userData.i); f.children[0].getWorldPosition(v3); emit(v3, 5, .9); on.item?.(f.userData.t);
  }

  /* ---------- gift box: four hinged walls, a lid and a bow ---------- */
  const S = 1.5, H = 1.5;
  const boxMat = new THREE.MeshStandardMaterial({ map: dots(), roughness: .7 }), boxRibbon = new THREE.MeshStandardMaterial({ roughness: .45 });
  const box = new THREE.Group(); box.visible = false; rig.add(box);
  mesh(new THREE.BoxGeometry(S, .03, S), boxMat, box).position.y = .015;
  const walls = [0, 1, 2, 3].map(k => {
    const side = new THREE.Group(), hinge = new THREE.Group();
    side.rotation.y = k * Math.PI / 2; hinge.position.z = S / 2; side.add(hinge); box.add(side);
    mesh(new THREE.BoxGeometry(S, H, .03), boxMat, hinge).position.y = H / 2;
    mesh(new THREE.BoxGeometry(.22, H, .036), boxRibbon, hinge).position.y = H / 2;
    return hinge;
  });
  const lid = new THREE.Group(); box.add(lid);
  mesh(new THREE.BoxGeometry(S + .1, .26, S + .1), boxMat, lid).position.y = -.1;
  for (const r of [0, Math.PI / 2]) { const band = mesh(new THREE.BoxGeometry(.22, .266, S + .106), boxRibbon, lid); band.position.y = -.1; band.rotation.y = r; }
  for (const s of [-1, 1]) {
    const loop = mesh(new THREE.TorusGeometry(.19, .02, 8, 28), boxRibbon, lid); loop.scale.set(1, .6, 5); loop.position.set(s * .2, .16, 0); loop.rotation.z = s * -.5; // squashed into a flat band
    const tail = mesh(new THREE.BoxGeometry(.5, .02, .2), boxRibbon, lid); tail.position.set(s * .3, .05, .16 * s); tail.rotation.set(0, s * .5, s * -.12);
  }
  mesh(new THREE.SphereGeometry(.08, 16, 12), boxRibbon, lid).position.y = .1;

  // opening: seconds since the tap; opened: resolves open()'s promise; shake: seconds since a tap on a locked box
  let opening = null, opened = null, spin = false, shake = 9;
  function setBox(k) { // k = 0 closed, 1 open and gone
    box.visible = k < 1; box.position.y = 0; lid.visible = k === 0; lid.position.set(0, H, 0); lid.rotation.set(0, 0, 0); box.rotation.z = 0;
    walls.forEach(w => w.rotation.x = 0); boxMat.opacity = boxRibbon.opacity = 1;
    hidden = k === 0; stands[kind].scale.setScalar(hidden ? .0001 : 1); opening = null; spin = false; // the cake and the globe are wider than the box, so the gift waits inside it shrunk to nothing
  }
  function wrap() { setBox(0); play = true; yaw = yawV = 0; for (const f of items.children) { Object.assign(f.userData, { born: Infinity, rang: false, blowAt: 0 }); if (f.userData.flame) f.userData.flame.visible = true; } }
  function unwrap() { setBox(1); play = false; }
  function open() {
    if (!hidden || opening !== null) return Promise.resolve();
    if (reduce) { setBox(1); for (const f of items.children) f.userData.born = -1; return Promise.resolve(); }
    opening = 0; boxMat.transparent = boxRibbon.transparent = true; note(0, .12);
    return new Promise(r => opened = r);
  }
  function stepOpening(dt) {
    const t = opening += dt, n = items.children.length;
    box.rotation.z = t < .45 ? Math.sin(t * 42) * .04 * (1 - t / .45) : 0;
    const l = clamp((t - .42) / .9);
    lid.visible = l < 1; lid.position.set(l * 1.2, H + cubicOut(l) * 4.2, -l); lid.rotation.set(l * 1.6, 0, l * 1.1);
    walls.forEach(w => w.rotation.x = bounceOut(clamp((t - .55) / .85)) * (Math.PI / 2 - .012));
    boxMat.opacity = boxRibbon.opacity = 1 - clamp((t - 1.7) / .5);
    if (hidden && t > .45) {
      hidden = false; emit(v3.set(0, H, 0), 70, 3.2);
      for (const f of items.children) f.userData.born = T + .95 + f.userData.i * .085;
    }
    stands[kind].scale.setScalar(Math.max(.0001, backOut(clamp((t - .75) / .65)))); // the gift grows out of the fallen box
    if (kind === 2 && t > 1.4) swirl(.8);
    if (t > 2.2) box.visible = false;
    if (t > Math.max(2.2, 2.1 + n * .085)) { opening = null; spin = true; opened(); }
  }

  /* ---------- confetti: hearts, petals, snow or paper, by theme ---------- */
  const PN = 180;
  const pMat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .4, side: THREE.DoubleSide, toneMapped: false });
  const flakes = new THREE.InstancedMesh(new THREE.PlaneGeometry(.1, .1), pMat, PN);
  flakes.frustumCulled = false; flakes.instanceMatrix.setUsage(THREE.DynamicDrawUsage); flakes.setColorAt(0, new THREE.Color()); scene.add(flakes);
  const parts = Array.from({ length: PN }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: 1 }));
  let palette = [new THREE.Color()], drift = .5, next = 0;
  function emit(at, n, speed) {
    if (reduce) return;
    for (let i = 0; i < PN && n > 0; i++) {
      const p = parts[i]; if (p.life > 0) continue; n--;
      const a = Math.random() * TAU, up = Math.random();
      p.p.copy(at); p.v.set(Math.cos(a) * speed * (.25 + Math.random() * .5), speed * (.3 + up), Math.sin(a) * speed * (.25 + Math.random() * .5));
      p.r.set(Math.random() * TAU, Math.random() * TAU, 0); p.w.set(Math.random() * 6 - 3, Math.random() * 6 - 3, 0);
      p.life = 3.5 + Math.random() * 3; p.s = .7 + Math.random() * .9;
      flakes.setColorAt(i, palette[Math.floor(Math.random() * palette.length)]);
    }
    flakes.instanceColor.needsUpdate = true;
  }
  function stepFlakes(dt) {
    if (spin && T > next) { next = T + .22; emit(v3.set(Math.random() * 4 - 2, 4.3, Math.random() * 2 - 1), 1, .25); } // a slow fall once the gift is open
    parts.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt; p.v.y -= 3.2 * dt; p.v.multiplyScalar(1 - dt * 1.6); p.v.y = Math.max(p.v.y, -drift);
        p.p.addScaledVector(p.v, dt); p.r.addScaledVector(p.w, dt);
        if (p.p.y < .02) { p.p.y = .02; p.w.set(0, 0, 0); p.v.set(0, 0, 0); }
      }
      const s = p.life > 0 ? p.s * Math.min(1, p.life * 1.5) : 0;
      flakes.setMatrixAt(i, M.compose(p.p, q.setFromEuler(e.set(p.r.x, p.r.y, 0)), sc.setScalar(s)));
    });
    flakes.instanceMatrix.needsUpdate = true;
  }

  /* ---------- sound: every item is one note of a pentatonic scale ---------- */
  let actx = null, muted = false;
  function note(i, gain = .08) {
    if (muted || navigator.userActivation?.hasBeenActive === false) return; // browsers block sound before the first tap
    try {
      actx ??= new AudioContext(); if (actx.state === 'suspended') actx.resume();
      const t = actx.currentTime, f = 392 * 2 ** (([0, 2, 4, 7, 9][i % 5] + 12 * (Math.floor(i / 5) % 2)) / 12), g = actx.createGain();
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.4); g.connect(actx.destination);
      for (const [mult, vol] of [[1, 1], [2.76, .22]]) { // a fundamental and one bell partial
        const o = actx.createOscillator(), og = actx.createGain(); o.frequency.value = f * mult; og.gain.value = vol;
        o.connect(og).connect(g); o.start(t); o.stop(t + 1.5);
      }
    } catch {}
  }

  /* ---------- pointer: drag to spin, tap to play ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let drag = null, yaw = 0, yawV = 0; // yawV: radians a second, for the coast after release
  canvas.addEventListener('pointerdown', ev => { drag = { x: ev.clientX, x0: ev.clientX, y0: ev.clientY, moved: false }; try { canvas.setPointerCapture(ev.pointerId); } catch {} });
  canvas.addEventListener('pointermove', ev => {
    if (!drag) return;
    if (Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 8) drag.moved = true;
    if (drag.moved) { const d = (ev.clientX - drag.x) * .008; yaw += d; yawV = d * 60; if (kind === 2 && !hidden && Math.abs(d) > .1) swirl(.5); } // a fast spin stirs the globe
    drag.x = ev.clientX;
  });
  function release(ev) {
    if (!drag) return;
    const tap = !drag.moved && ev.type === 'pointerup'; drag = null;
    if (!tap) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(ndc.set((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2), camera);
    if (box.visible) { if (opening === null && ray.intersectObject(box, true).length) on.box?.(); return; }
    const hit = ray.intersectObjects(kind === 0 ? [items, tag] : [items], true)[0]; if (!hit) return; // the raycaster also hits what is not drawn, so only offer it what is
    if (hit.object === tag || hit.object === tagHeart) return on.note?.();
    let f = hit.object; while (f.parent !== items) f = f.parent;
    poke(f);
  }
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

  /* ---------- the phone itself: tilt turns the gift a little, a shake throws confetti or stirs the snow ---------- */
  // shortcut: the tilt range (40°) and the shake threshold (16 m/s²) are estimates never tried on a real phone, tune them on one.
  let tilt = 0, tiltNow = 0, lastShake = -9, listening = false;
  function listen() {
    if (listening || reduce) return; listening = true;
    addEventListener('deviceorientation', ev => { if (ev.gamma != null) tilt = Math.max(-1, Math.min(1, ev.gamma / 40)) * .45; });
    addEventListener('devicemotion', ev => {
      const a = ev.acceleration; if (!a || hidden || Math.hypot(a.x || 0, a.y || 0, a.z || 0) < 16 || T - lastShake < .7) return;
      lastShake = T; if (kind === 2) swirl(1); else emit(v3.set(0, 2.2, 0), 30, 2.6);
    });
  }
  // iPhones only hand over motion after asking, and only from a tap; everything else may listen from the start.
  const mustAsk = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
  if (!mustAsk) listen();

  /* ---------- camera and loop ---------- */
  function resize() {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1, tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), [at, half, wide] = FRAME[kind];
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const bar = stage.querySelector('.stagebar').offsetHeight; // buttons float over the stage, so lift the view clear of them
    if (bar) camera.setViewOffset(w, h, 0, bar * .5 + 14, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    const dist = Math.max(half / tan, wide / (tan * camera.aspect));
    camera.position.set(0, at + dist * .27, dist); camera.lookAt(0, at, 0);
  }
  new ResizeObserver(resize).observe(stage); resize();

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
    if (opening !== null) stepOpening(dt);
    else if (box.visible && !reduce) { // a little hop: "open me"; a locked box shakes its head instead
      shake += dt; box.position.y = Math.max(0, Math.sin(T * 2.6)) ** 10 * .09;
      box.rotation.z = shake < .5 ? Math.sin(shake * 40) * .05 * (1 - shake / .5) : Math.sin(T * 2.6 + .8) ** 9 * .02;
    }
    if (!drag) { yaw += (yawV + (spin && !reduce ? .1 : 0)) * dt; yawV *= 1 - Math.min(1, dt * 4); }
    tiltNow += (tilt - tiltNow) * Math.min(1, dt * 5); rig.rotation.y = yaw + tiltNow;
    for (const f of items.children) {
      const u = f.userData; let s = 1;
      if (u.born >= 0) {
        const k = (T - u.born) / .6;
        if (k < 0) s = 0; else { if (!u.rang) { u.rang = true; note(u.i); } if (k < 1) s = backOut(k); else u.born = -1; }
      }
      f.scale.setScalar(Math.max(.0001, s));
      u.poke += dt;
      const wig = Math.sin(u.poke * 15) * Math.exp(-u.poke * 3.2) * .13, sway = reduce || kind ? 0 : .016; // only flowers sway
      f.rotation.set(Math.cos(T * .9 + u.i * 2) * sway + wig * .6, 0, Math.sin(T * 1.1 + u.i) * sway + wig);
      if (u.flame) { u.flame.scale.y = 1 + Math.sin(T * 19 + u.i * 3) * .14; if (u.blowAt && T >= u.blowAt) blow(f); }
    }
    if (kind === 2) stepSnow(dt);
    stepFlakes(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- pictures: one item for the tray, the whole stage for "save a picture" ---------- */
  const shot = new THREE.Scene(), shotCam = new THREE.PerspectiveCamera(30, 1, .1, 10), size = new THREE.Vector2();
  const shotKey = new THREE.DirectionalLight(0xfff0dc, 1.7); shotKey.position.set(-2, 4, 4);
  shot.environment = scene.environment; shot.add(shotKey, new THREE.HemisphereLight(0xffffff, 0xcbb8a8, .4));
  function thumb(k, t, c, px = 128) {
    const m = new THREE.Mesh(geoFor(k, t, c), paper); m.geometry.computeBoundingSphere();
    const b = m.geometry.boundingSphere; m.rotation.x = k === 0 && !KINDS[k].items[t].tall ? .95 : .15; shot.add(m); // flower heads face the camera
    const at = b.center.clone().applyEuler(m.rotation);
    shotCam.position.copy(at).add(v3.set(0, 0, b.radius / Math.sin(THREE.MathUtils.degToRad(15)) * 1.02)); shotCam.lookAt(at);
    const pr = renderer.getPixelRatio(); renderer.getSize(size);
    renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.render(shot, shotCam);
    const url = canvas.toDataURL(); // must be read before the browser's next paint clears the buffer
    shot.remove(m); renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false);
    return url;
  }
  // The canvas is see-through and the backdrop is CSS, so a saved picture paints the backdrop itself.
  function snapshot([inner, outer]) {
    const w = canvas.width, h = canvas.height, out = document.createElement('canvas'); out.width = w; out.height = h;
    const x = out.getContext('2d'), g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g;
    x.save(); x.translate(w * .5, h * .4); x.scale(w * 1.2, h * .85); x.fillRect(-1, -1, 2, 2); x.restore(); // the stage's CSS gradient: 120% by 85% at 50% 40%
    renderer.render(scene, camera); x.drawImage(canvas, 0, 0); // same task as the render, before the buffer is cleared
    return out;
  }

  return {
    setItems, wrap, unwrap, open, thumb, snapshot, swirl,
    setKind(k) { kind = k; stands.forEach((s, i) => s.visible = i === k); stands[k].scale.setScalar(hidden ? .0001 : 1); resize(); },
    setTheme(i) {
      const t = THEMES[i];
      boxMat.color.set(t.box); tagHeart.material.color.set(t.box);
      pMat.map = shapes[t.fx]; pMat.needsUpdate = true; palette = t.confetti.map(h => new THREE.Color(h)); drift = t.fx === 'confetti' ? 1.6 : .55;
    },
    setColors(body, trim) { bodyMat.color.set(body); trimMat.color.set(trim); boxRibbon.color.set(trim); },
    candles: () => lit().length,
    blow() { lit().forEach((f, k) => f.userData.blowAt = T + .01 + k * .16); }, // one after another, like a real breath across the cake
    nudge() { shake = 0; },
    askMotion() { if (mustAsk && !listening) DeviceMotionEvent.requestPermission().then(r => r === 'granted' && listen()).catch(() => {}); },
    mute(v) { muted = v; },
  };
}
