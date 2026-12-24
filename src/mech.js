// Machine models and the pose-driven rig. Models face +Z; the right arm is on -X.
import * as THREE from 'three';
import { Parts, plate, cyl, hull, glow, armour, ghostMat, ink } from './toon.js';
import { custom } from './models.js';
import { bone, shell, bell, hose, drum, loft, mirror } from './frame.js';
import { clamp, damp } from './util.js';

const J = { torso: ['pelvis', 0, .8, 0], head: ['torso', 0, 5.7, .2], shR: ['torso', -3.7, 4.5, 0], elR: ['shR', 0, -3.2, 0], haR: ['elR', 0, -3.3, 0], shL: ['torso', 3.7, 4.5, 0], elL: ['shL', 0, -3.2, 0], haL: ['elL', 0, -3.3, 0],
  hipR: ['pelvis', -1.7, -.5, 0], kneeR: ['hipR', 0, -4, 0], footR: ['kneeR', 0, -3.7, 0], hipL: ['pelvis', 1.7, -.5, 0], kneeL: ['hipL', 0, -4, 0], footL: ['kneeL', 0, -3.7, 0] };
export const BASE = { torso: [0, 0, 0], head: [0, 0, 0], shR: [-.35, 0, -.25], elR: [-.7, 0, 0], haR: [.5, 0, 0], shL: [-.3, 0, .25], elL: [-.6, 0, 0], haL: [0, 0, 0], hipR: [-.16, 0, -.1], kneeR: [.28, 0, 0], footR: [0, 0, 0], hipL: [-.16, 0, .1], kneeL: [.28, 0, 0], footL: [0, 0, 0] };
export const POSES = {
  idle: {},
  boost: { torso: [.62, .12, 0], head: [-.55, 0, 0], hipR: [.45, 0, -.12], kneeR: [.6, 0, 0], hipL: [-.85, 0, .12], kneeL: [1.35, 0, 0], shR: [.75, 0, -.5], elR: [-.35, 0, 0], shL: [.55, 0, .6], elL: [-.5, 0, 0] },
  air: { torso: [.12, 0, 0], hipR: [-.55, 0, -.1], kneeR: [1.0, 0, 0], hipL: [-.1, 0, .1], kneeL: [.6, 0, 0], shR: [-.2, 0, -.7], shL: [-.2, 0, .7] },
  windA: { torso: [-.15, -.95, -.08], head: [.1, .7, 0], shR: [-2.65, 0, -.75], elR: [-1.25, 0, 0], haR: [-.3, 0, 0], shL: [-1.3, -.3, .3], elL: [-.5, 0, 0], hipR: [.4, 0, -.3], kneeR: [.75, 0, 0], hipL: [-.95, 0, .3], kneeL: [1.05, 0, 0] },
  hitA: { torso: [.5, 1.0, .1], head: [-.3, -.7, 0], shR: [-1.0, .35, .35], elR: [-.05, 0, 0], haR: [1.25, 0, 0], shL: [.7, 0, .7], hipL: [-1.25, 0, .15], kneeL: [1.2, 0, 0], hipR: [.8, 0, -.2], kneeR: [.35, 0, 0] },
  windB: { head: [0, -.8, 0], torso: [.1, 1.1, 0], shR: [-1.4, 1.0, 0], elR: [-1.2, 0, 0], haR: [.6, 0, 0], hipR: [-.5, 0, -.1], kneeR: [.7, 0, 0] },
  hitB: { head: [-.1, .7, 0], shL: [.5, 0, .7], torso: [.3, -1.0, 0], shR: [-1.45, -.7, -.3], elR: [-.1, 0, 0], haR: [1.4, 0, 0], hipR: [-.8, 0, -.1], kneeR: [.8, 0, 0], hipL: [.4, 0, .1] },
  windH: { head: [.35, 0, 0], torso: [-.38, 0, 0], shR: [-2.95, 0, .15], elR: [-.6, 0, 0], haR: [0, 0, 0], shL: [-2.8, 0, -.25], elL: [-.7, 0, 0], hipR: [.2, 0, -.2], hipL: [-.5, 0, .2], kneeL: [.8, 0, 0] },
  hitH: { head: [-.55, 0, 0], torso: [.8, 0, 0], shR: [-1.0, 0, .35], elR: [-.1, 0, 0], haR: [1.0, 0, 0], shL: [-1.0, 0, -.35], elL: [-.2, 0, 0], hipR: [-.9, 0, -.2], kneeR: [1.2, 0, 0], hipL: [.3, 0, .2], kneeL: [.6, 0, 0] },
  windL: { torso: [-.05, .7, 0], shL: [-2.5, 0, .8], elL: [-1.1, 0, 0], shR: [-.5, 0, -.5], hipL: [.25, 0, .1], hipR: [-.5, 0, -.1], kneeR: [.6, 0, 0] },
  hitL: { torso: [.25, -.6, 0], shL: [-1.5, 0, 0], elL: [-.05, 0, 0], shR: [.2, 0, -.6], hipR: [.3, 0, -.1], hipL: [-.7, 0, .1], kneeL: [.7, 0, 0] },
  gun: { torso: [0, -.25, 0], shL: [-1.5, .25, 0], elL: [-.05, 0, 0] },
  guard: { torso: [.1, .3, 0], shR: [-1.35, .55, 0], elR: [-1.1, 0, 0], haR: [0, 1.2, 0], shL: [-1, -.3, 0], elL: [-1.2, 0, 0], hipR: [-.4, 0, -.2], kneeR: [.7, 0, 0], hipL: [-.4, 0, .2], kneeL: [.7, 0, 0] },
  stagger: { torso: [.6, .2, .12], head: [.45, 0, .2], shR: [-.35, 0, -.25], elR: [-.25, 0, 0], haR: [1, 0, 0], shL: [-.35, 0, .3], elL: [-.2, 0, 0], hipR: [-.9, 0, -.2], kneeR: [1.5, 0, 0], hipL: [-.5, 0, .2], kneeL: [1.2, 0, 0] },
  hurt: { torso: [-.4, .3, 0], head: [-.3, .2, 0], shR: [.2, 0, -.8], shL: [.2, 0, .8] },
  kneel: { torso: [.5, 0, 0], head: [.5, 0, 0], hipR: [-1.5, 0, -.15], kneeR: [1.65, 0, 0], hipL: [-.05, 0, .15], kneeL: [1.75, 0, 0], shR: [-.4, 0, -.2], elR: [-.3, 0, 0], haR: [1.2, 0, 0], shL: [-.5, 0, .1], elL: [-.6, 0, 0] },
  aim: { torso: [0, .25, 0], shR: [-1.45, .2, 0], elR: [-.1, 0, 0], haR: [1.55, 0, 0], shL: [-.7, -.3, .2], elL: [-1.2, 0, 0] },
  sweepW: { torso: [.25, -1.0, 0], shR: [-.9, -.8, -.9], elR: [-.5, 0, 0], haR: [.6, 0, 0], hipR: [.5, 0, -.1], kneeR: [.6, 0, 0], hipL: [-.9, 0, .1], kneeL: [.9, 0, 0], shL: [-.8, 0, .3], elL: [-1, 0, 0] },
  sweepH: { torso: [.3, 1.0, 0], shR: [-1.5, .7, 0], elR: [-.05, 0, 0], haR: [1.5, 0, 0], hipR: [.6, 0, -.1], kneeR: [.5, 0, 0], hipL: [-1.0, 0, .1], kneeL: [.9, 0, 0], shL: [.5, 0, .6] },
  hero: { torso: [-.06, -.22, 0], head: [.05, -.35, 0], shR: [-.2, 0, -.42], elR: [-.4, 0, 0], haR: [.9, 0, 0], shL: [-.35, 0, .5], elL: [-1.0, 0, 0], hipR: [.12, 0, -.24], hipL: [-.3, 0, .24], kneeL: [.35, 0, 0] },
  zanshin: { torso: [.3, .5, 0], head: [-.15, -.45, 0], shR: [-.75, .2, -1.15], elR: [-.05, 0, 0], haR: [1.35, 0, 0], shL: [.45, 0, .75], elL: [-.45, 0, 0], hipR: [.75, 0, -.35], kneeR: [.45, 0, 0], hipL: [-1.2, 0, .35], kneeL: [1.35, 0, 0] }, // blade held out, long after the cut
};
const WINDUP = new Set(['windA', 'windB', 'windH', 'windL', 'sweepW'].map(n => POSES[n]));
/** Fast out, a touch past the mark, then settle: the key pose reads and the in-betweens are nearly skipped. */
const snapTo = t => t >= 1 ? 1 : 1 + 2.5 * (t - 1) ** 3 + 1.5 * (t - 1) ** 2;

/** Poses are drawn like limited animation: held "on twos" (12 drawings a second, 24 for strikes) while the camera and the ground stay smooth. */
export class Rig {
  static slow = 1; // slow motion keeps the drawing rate in real time
  hold = 1; acc = 0; tt = 9; from = {}; j = {}; cur = {}; target = POSES.idle; rate = 10; phase = 0; walk = 0; fold = 1; lights = {};
  constructor(parts, scale = 1, { thigh = 4, shin = 3.7, shX = 3.7, lift = 1.3, at = {} } = {}) {
    Object.assign(this, { thigh, shin, lift });
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.scale.setScalar(scale);
    this.j.pelvis = new THREE.Group(); this.body.add(this.j.pelvis); this.j.pelvis.position.y = 9;
    for (const [n, [p, x, y, z]] of Object.entries(J)) { const g = new THREE.Group(); g.position.set(x, y, z); this.j[p].add(g); this.j[n] = g; this.cur[n] = [...BASE[n]]; }
    for (const s of ['R', 'L']) { this.j['knee' + s].position.y = -thigh; this.j['foot' + s].position.y = -shin; this.j['sh' + s].position.x = s === 'R' ? -shX : shX; }
    for (const n in at) this.j[n].position.set(...at[n]);
    this.shPos = { R: this.j.shR.position.clone(), L: this.j.shL.position.clone() };
    for (const n in parts) this.j[n].add(parts[n]);
    this.home = Object.fromEntries(Object.keys(BASE).map(n => [n, this.j[n].parent]));
  }
  pose(p, rate = 10) { p = typeof p === 'string' ? POSES[p] : p; if (p !== this.target) { this.target = p; this.tt = 0; this.hold = 1; for (const n in this.cur) this.from[n] = [...this.cur[n]]; } this.rate = rate; }
  snap() { this.tt = 9; this.hold = 1; for (const n in this.cur) this.cur[n] = [...(this.target[n] || BASE[n])]; }
  /** stride: signed ground speed (m/s) used for the step cycle. Returns true on footfall. */
  update(dt, stride = 0) {
    this.walk = damp(this.walk, clamp(Math.abs(stride) / 14), 8, dt); const before = Math.floor(this.phase / Math.PI); this.phase += dt * clamp(stride, -26, 26) * .27; this.tt += dt; this.acc += dt;
    const fall = Math.floor(this.phase / Math.PI) !== before && this.walk > .3, frame = (this.rate >= 20 ? 1 / 24 : 1 / 12) * Rig.slow; this.hold += dt; if (this.hold < frame) return fall; this.hold = this.hold > frame * 2 ? 0 : this.hold - frame; dt = this.acc; this.acc = 0;
    const s = Math.sin(this.phase), c = Math.cos(this.phase), w = this.walk, len = 3 / this.rate, k = snapTo(this.tt / len), late = Math.max(0, this.tt - len), wind = WINDUP.has(this.target), creep = wind ? .1 * (1 - Math.exp(-late * 2.5)) : 0; // wind-ups keep gathering, trembling, until they are let go
    for (const n in this.cur) { const t = this.target[n] || BASE[n], q = this.cur[n], f = this.from[n] || q; if (this.tt < 9) for (let i = 0; i < 3; i++) q[i] = f[i] + (t[i] - f[i]) * (k + creep); if (this.j[n].parent !== this.home[n]) continue; const z = wind && late > .1 ? (Math.random() - .5) * .035 : 0; this.j[n].rotation.set(q[0] + z, q[1], q[2] + z); }
    if (this.target === POSES.idle && w < .2) { const b = Math.sin(performance.now() * .0022) * .025; this.j.torso.rotation.x += b; this.j.shR.rotation.x -= b * 1.6; this.j.shL.rotation.x -= b * 1.6; }
    const j = this.j;
    j.hipR.rotation.x += -s * .55 * w; j.kneeR.rotation.x += Math.max(0, c) * .75 * w; j.hipL.rotation.x += s * .55 * w; j.kneeL.rotation.x += Math.max(0, -c) * .75 * w;
    j.shR.rotation.x += s * .18 * w; j.shL.rotation.x += -s * .22 * w; j.torso.rotation.y += -s * .09 * w; j.torso.rotation.x += .07 * w;
    let low = 0; for (const k of ['R', 'L']) { const a = j['hip' + k].rotation.x, b = a + j['knee' + k].rotation.x; j['foot' + k].rotation.x = -b * (this.toe ?? 1) - j.pelvis.rotation.x; low = Math.max(low, this.thigh * Math.cos(a) + this.shin * Math.cos(b)); }
    j.pelvis.position.y = damp(j.pelvis.position.y, low + this.lift, 25, dt);
    return fall;
  }
  /** Invisible to the camera but still throwing a shadow (used for the player's own body). */
  ghost(on) { if (this._g === on) return; this._g = on; this.root.traverse(o => { if (o.userData.solid) { o.userData.mat ||= o.material; o.material = on ? ghostMat : o.userData.mat; } else if (o.userData.ink || o.userData.light) o.layers.set(on ? 5 : 0); }); }
  world(name, off = [0, 0, 0]) { return this.j[name].localToWorld(new THREE.Vector3(...off)); }
}

// ---------------------------------------------------------------- shared weapons
export const BLADE_LEN = 11.5;
export function beamBlade(color = '#39c8ff') {
  const g = new THREE.Group(), core = new THREE.Mesh(new THREE.CapsuleGeometry(.17, BLADE_LEN, 4, 10), glow('#f2fdff', 2.2)), out = new THREE.Mesh(new THREE.CapsuleGeometry(.42, BLADE_LEN, 4, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  for (const m of [core, out]) { m.rotation.x = Math.PI / 2; m.position.z = BLADE_LEN / 2 + .9; m.userData.light = true; g.add(m); }
  g.add(new Parts().add(cyl(.22, .26, 2.1, 8), '#3a4048', [0, 0, 0], [1.57, 0, 0]).add(cyl(.4, .32, .4, 8), '#e0a02e', [0, 0, 1], [1.57, 0, 0]).build()); return g;
}
export function rifle() {
  const D = '#2c3152', M = '#7f88ab', P = new Parts();
  P.add(plate(.9, 1.3, 4.2, { b: .2, tz: .8 }), D, [0, .35, .8]).add(plate(1.15, .7, 2.3, { b: .15 }), M, [0, .95, .6]).add(cyl(.27, .33, 5, 8), D, [0, .5, 5], [1.57, 0, 0]).add(plate(.75, 1.05, 1.7, { b: .15 }), '#e8402c', [0, .45, 3.4]);
  P.add(cyl(.45, .45, .9, 8), M, [0, .5, 7.3], [1.57, 0, 0]).add(plate(.6, 1.5, .7, { b: .1 }), D, [0, -.8, 0], [.25, 0, 0]).add(plate(.6, 1.1, 2.1, { b: .15, tz: .6 }), D, [0, .1, -2.1]).add(cyl(.4, .4, 1.6, 10), '#1c1f38', [.2, 1.65, .7], [1.57, 0, 0]).add(cyl(.7, .7, .8, 12), M, [0, -.45, 2], [0, 0, 1.57]);
  P.light(new THREE.CircleGeometry(.3, 12), glow('#7ff5e0', 1.4), [.2, 1.65, 1.52]).light(new THREE.BoxGeometry(.05, .14, 1.4), glow('#7ff5e0', 1.3), [.6, .95, .6]).light(new THREE.BoxGeometry(.05, .14, 1.4), glow('#7ff5e0', 1.3), [-.6, .95, .6]);
  return P.build();
}
export function shield() { // asymmetric kite of separate slabs, so that it can come apart
  const T = '#26305e', B = '#f3f5fc', Y = '#e8402c', G = new THREE.Group(), chunks = [];
  const slab = (o, z0, z1) => { const cx = o.reduce((s, p) => s + p[0], 0) / o.length, cy = o.reduce((s, p) => s + p[1], 0) / o.length; return hull(o.flatMap(([x, y]) => [[x, y, z0], [cx + (x - cx) * .82, cy + (y - cy) * .86, z1]])); };
  const chunk = (P, lostAt) => { const c = P.build(); c.userData.lostAt = lostAt; chunks.push(c); G.add(c); };
  chunk(new Parts().add(slab([[-2.15, 1.4], [1.3, 4.6], [2.3, 2.6], [2.1, -1], [-2.2, -.4]], 0, .75), T).add(hull([[-.5, 2.2, .6], [.7, 3, .6], [.9, -1.4, .5], [-.4, -1.2, .5], [-.2, 1.9, 1.15], [.5, 2.6, 1.15], [.6, -1.1, 1.05], [-.1, -.9, 1.05]]), Y).add(plate(1.4, 3, .6), '#2c3152', [0, 0, -.4]), 4);
  chunk(new Parts().add(slab([[-2, .2], [1.9, -.6], [1.52, -3.2], [-1.85, -2.2]], -.1, .5), B).add(plate(.9, 1.5, .5, { b: .12 }), Y, [.1, -1.9, .55]), 4);
  chunk(new Parts().add(slab([[-1.87, -2.25], [1.5, -3.25], [1.2, -5.6], [-.2, -6.8], [-1.7, -4]], -.1, .48), B), 2);
  chunk(new Parts().add(slab([[-2.1, 3.6], [1.25, 4.62], [-2.15, 1.45]], 0, .7), T), 3);
  const crack = new Parts(), run = (pts, z) => { for (let i = 0; i < pts.length - 1; i++) { const [x, y] = pts[i], [u, v] = pts[i + 1], l = Math.hypot(u - x, v - y); crack.add(plate(.09 + .06 * (i % 2), l * 1.08, .05, { b: .01 }), '#120c10', [(x + u) / 2, (y + v) / 2, z], [0, 0, Math.atan2(v - y, u - x) - Math.PI / 2]); } };
  for (const z of [.8, -.13]) { run([[1.9, 2.4], [1.1, 1.7], [1.3, .9], [.4, .3], [.6, -.5]], z); run([[1.1, 1.7], [-.2, 1.9], [-.9, 1.2]], z); run([[.4, .3], [-.8, -.1], [-1.5, .3]], z); } for (const z of [.55, -.16]) { run([[.6, -.8], [.1, -1.6], [.7, -2.6]], z); run([[.1, -1.6], [-1.2, -1.9]], z); }
  const cr = crack.build(undefined, null); cr.visible = false; G.add(cr); G.userData = { chunks, cracks: cr }; return G;
}
/** 0 whole, 1 cracked, 2 tip gone, 3 corner gone, 4 destroyed */
export const shieldStage = k => k <= 0 ? 4 : k < .2 ? 3 : k < .45 ? 2 : k < .72 ? 1 : 0;
export function setShield(g, stage) { const u = g.userData; if (!u.chunks) return; u.cracks.visible = stage > 0 && stage < 4; for (const c of u.chunks) c.visible = stage < c.userData.lostAt; }

// ---------------------------------------------------------------- HERON / 白鷺 (player): white, night blue and a vermilion crown, like a crane
const H = { W: '#f6f7fd', N: '#26305e', R: '#e8402c', G: '#f7b91c', D: '#434a70', K: '#1c1f38', M: '#8d96b8', F: '#5a628a' };
/** Hydraulic ram: dark sleeve with a bright rod, running down -Y. */
const ram = (P, x, y, z, h, r = .16, tilt = 0) => P.add(cyl(r, r, h * .55, 8), H.K, [x, y - h * .27, z], [tilt, 0, 0]).add(cyl(r * .55, r * .55, h * .5, 8), '#d5daea', [x, y - h * .72, z - Math.sin(tilt) * h * .45], [tilt, 0, 0]);
/** Geometry on the left (+x) side and its mirror image on the right. */
const both = (P, geo, color, p = [0, 0, 0], r = [0, 0, 0]) => P.add(geo, color, p, r).add(mirror(geo), color, [-p[0], p[1], p[2]], [r[0], -r[1], -r[2]]);
/** Flat blade in the XY plane, sharpened towards its rim. */
const fin = (pts, t = .12, k = .72) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return hull(pts.flatMap(([x, y]) => [[x, y, 0], [cx + (x - cx) * k, cy + (y - cy) * k, t], [cx + (x - cx) * k, cy + (y - cy) * k, -t]])); };
export function heronForearm() {
  const P = new Parts(); P.add(bone('elL', 1), H.F).add(drum(.6, 1.3), H.K, [0, 0, 0], [0, 0, 1.57]).add(drum(.34, 1.5), H.M, [0, 0, 0], [0, 0, 1.57]);
  P.add(loft([[-2.95, .84, .9, .95, .28], [-2.1, 1.02, 1.12, 1.15, .32, .1], [-.9, .92, 1.08, 1.0, .3, .1], [-.35, .6, .74, .7, .2]]), H.W).add(loft([[-3.12, .74, .8, .85, .25], [-2.72, .95, 1.04, 1.06, .3]]), H.N);
  P.add(loft([[-2.45, .3, 1.32, 0, .1, .08], [-1.1, .42, 1.34, 0, .12, .1], [-.2, .22, 1.12, 0, .08, .05]]), H.N).pair(plate(.16, 1.5, .55, { b: .06 }), H.R, [1.0, -1.55, 0]); return P.build();
}
export function heronHand() {
  const P = new Parts(); P.add(plate(1, .95, 1.05, { b: .2 }), H.D, [0, -.1, 0]).add(plate(1.12, .62, .74, { b: .16, tz: .8 }), H.W, [0, .1, -.38]);
  for (let i = 0; i < 4; i++) P.add(plate(.62, .23, .3, { b: .06 }), H.K, [-.2, -.5 + i * .27, .64]).add(plate(.34, .23, .42, { b: .06 }), H.D, [.34, -.5 + i * .27, .55]); P.add(plate(.28, .6, .32, { b: .08 }), H.D, [-.52, .2, .5], [.5, 0, 0]); return P.build();
}
/** Forearm and hand for the cockpit view, from a supplied model when there is one. */
export function viewForearm(s, id = 'heron') { const c = id === 'heron' ? custom.player : custom.enemy; if (!c) return id === 'heron' ? heronForearm() : thresherForearm(s); const g = new THREE.Group(), p = c.piece('el' + s); p.scale.setScalar(3.3 / c.foreLen); g.add(p); return g; }
export function viewHand(id = 'heron', s = 'R') { const c = id === 'heron' ? custom.player : custom.enemy; if (!c) return id === 'heron' ? heronHand() : thresherHand(); const g = new THREE.Group(), p = c.piece('ha' + s), k = 3.3 / c.foreLen; p.scale.setScalar(k); p.position.set(...c.grip.pos).multiplyScalar(-k); g.add(p); return g; }
/** Which weapon the white machine holds. */
const carry = rig => w => { rig.rifle.visible = w === 'rifle'; rig.blade.visible = w === 'saber'; };
const exposedJoint = (x = 0) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.05, .28, 8, 18), glow('#ffcf6a', 1.8)); m.rotation.y = 1.57; m.position.x = x; m.visible = false; return m; };
const pieces = c => Object.fromEntries(Object.keys(BASE).concat('pelvis').map(n => [n, c.piece(n)]));
function gripGroup(rig, c) { const g = new THREE.Group(); g.position.set(...c.grip.pos); g.rotation.set(...c.grip.rot); g.scale.setScalar(c.grip.scale); rig.j.haR.add(g); return g; }
function customPlayer(c) {
  const rig = new Rig(pieces(c), 1, c.opts), g = gripGroup(rig, c), pads = {}, joints = {}; for (const s of 'LR') rig.j['sh' + s].add(pads[s] = c.piece('pad' + s), joints[s] = exposedJoint());
  g.add(rig.blade = beamBlade(), rig.rifle = rifle()); rig.shield = shield(); if (c.cfg.gameShield === false) rig.shield = new THREE.Group(); rig.shield.position.set((c.bounds.elL?.max.x ?? 1) + .4, -c.foreLen * .55, 0); rig.shield.rotation.y = Math.PI / 2; rig.j.elL.add(rig.shield);
  return Object.assign(rig, { pads, joints, eye: glow('#6ff6ff'), fire: glow('#000'), edge: glow('#000'), smokeless: true, arm: carry(rig) });
}
function customEnemy(c) {
  const rig = new Rig(pieces(c), 1, c.opts), eye = glow('#9dffb0', 2), fire = glow('#ff7a2a', 1.7), edge = glow('#ff9a45', 1.5), pads = {}, joints = {};
  for (const s of 'LR') { const sh = rig.j['sh' + s]; sh.add(pads[s] = c.piece('pad' + s)); sh.add(joints[s] = exposedJoint()); }
  Object.assign(rig, { pads, joints, eye, fire, edge, smokeless: true, cleaver: cleaver(edge) }); if (c.cfg.gameWeapon !== false) gripGroup(rig, c).add(rig.cleaver); return rig;
}
export function makeHeron() {
  if (custom.player) return customPlayer(custom.player);
  const { W, N, R, G, D, K, M, F } = H, eye = glow('#6ff6ff', 2.2), jet = glow('#8fe6ff', 1.6), gem = glow('#6ff6ff', 1.3), thigh = 4.7, shin = 5;
  const tor = new Parts().add(bone('torso', .95, 1), F).add(drum(1.05, 1.3), K, [0, -.1, 0]);
  tor.add(loft([[-.1, .95, .9, .8, .3, .1], [1.1, .82, .85, .75, .25, .1], [2.0, 1.2, 1.15, 1.0, .3, .1]]), D) // narrow waist
    .add(loft([[1.75, 1.3, 1.2, 1.1, .4, .25], [2.9, 2.35, 1.75, 1.45, .6, .55], [4.2, 2.8, 1.85, 1.6, .65, .6], [5.15, 2.15, 1.15, 1.4, .5, .25]]), W) // chest
    .add(loft([[1.35, .32, 1.55, 0, .12, .2], [2.4, .7, 2.2, 0, .22, .4], [3.3, .5, 2.42, 0, .16, .3]]), R) // cockpit hatch
    .add(loft([[4.7, 1.5, 1.6, 1.3, .4, .5], [5.6, 1.15, 1.0, 1.15, .35, .25]]), N); // collar
  for (const k of [1, -1]) { tor.add(loft([[-.62, .72, .62, .7, .2], [.55, .92, .74, .7, .22]]), N, [k * 1.62, 3.85, 1.5], [-.12, k * .28, 0]); for (let i = 0; i < 3; i++) tor.add(plate(1.12 + i * .1, .13, .2, { b: .03 }), G, [k * 1.76, 3.52 + i * .31, 2.2 - i * .02], [0, k * .28, 0]); }
  tor.light(new THREE.OctahedronGeometry(.34).scale(1, 1.25, .5), gem, [0, 4.0, 2.5]).pair(loft([[-.8, .55, .9, .9, .2], [.8, .7, 1.0, 1.0, .25]]), D, [2.7, 4.45, 0], [0, 0, -.1]);
  // folded wing binders: the crane's flight feathers
  const feather = (l, w) => fin([[0, .7], [w, .1], [w * .82, -l * .68], [0, -l], [-w * .62, -l * .62], [-w * .8, .1]], .17), tip = (l, w) => fin([[w * .84, -l * .66], [0, -l * 1.03], [-w * .66, -l * .6]], .22, .8);
  tor.add(loft([[2.1, 1.0, 0, 1.0, .3], [3.6, 1.5, 0, 1.5, .4], [5.1, 1.2, 0, 1.1, .35]]), N, [0, 0, -1.5]);
  for (const [a, l, w, z] of [[2.55, 6.4, .8, 0], [1.05, 5.4, .72, -.25], [.6, 6.6, .74, -.5], [.2, 5.8, .66, -.75]]) both(both(tor, feather(l, w), W, [1.45, 4.5, -2.5 + z], [.1, 0, a]), tip(l, w), N, [1.45, 4.5, -2.5 + z], [.1, 0, a]);
  tor.pair(drum(.62, .9), R, [1.45, 4.5, -2.75], [1.57, 0, 0]).pair(bell(.55, .85, 1.5), M, [.78, 2.7, -2.6], [.45, 0, 0]).light(new THREE.SphereGeometry(.4, 10, 8), jet, [.78, 1.7, -3.0]).light(new THREE.SphereGeometry(.4, 10, 8), jet, [-.78, 1.7, -3.0]);
  const hd = new Parts().add(cyl(.42, .52, .9, 8), K, [0, 0, -.05]);
  hd.add(loft([[.62, .6, .35, .75, .22], [1.15, .86, .72, .95, .3], [1.8, .86, .78, 1.0, .34, .1], [2.35, .48, .38, .66, .24, .08]]), W).add(loft([[.3, .22, .98, 0, .08, .16], [.72, .46, .96, 0, .14, .2], [1.12, .54, .86, 0, .12, .14]]), '#cdd3e8').add(loft([[.1, .1, 1.0, 0, .04, .3], [.5, .3, 1.02, 0, .08, .34], [.86, .12, .98, 0, .04, .28]]), W);
  hd.add(loft([[1.08, .64, .88, 0, .2, .14], [1.52, .68, .9, 0, .2, .14]]), K).add(loft([[1.46, .74, .98, 0, .24, .26], [1.72, .74, .92, 0, .24, .2]]), W).add(loft([[1.62, .17, 1.15, 0, .05, .1], [2.35, .24, .9, 0, .07, .12], [2.62, .1, .55, 0, .03, .05]]), R); // vermilion crown
  hd.add(hull([[0, 2.2, .7], [.16, 2.25, .2], [-.16, 2.25, .2], [0, 3.0, .1], [0, 3.9, -2.9], [0, 2.0, -1.0]]), R); // crest plume, swept back
  for (const [pts, c] of [[[[.62, 1.9, .5], [.5, 2.2, .3], [.7, 1.95, -.2], [1.0, 3.3, -2.3], [.95, 2.6, -.9]], W], [[[.84, 1.1, .2], [1.02, 1.5, .1], [.86, 1.6, -.4], [1.55, 2.5, -1.7], [.9, 1.0, -.3]], N]]) both(hd, hull(pts), c); hd.pair(drum(.32, .36), M, [.9, 1.3, 0], [0, 0, 1.57]);
  for (const k of [1, -1]) hd.light(hull([[.09, 1.17, 1.06], [.2, 1.12, 1.0], [.58, 1.3, .9], [.62, 1.47, .84], [.1, 1.33, 1.06], [.2, 1.2, .7], [.5, 1.35, .6]].map(([x, y, z]) => [x * k, y, z])), eye);
  const pel = new Parts().add(bone('pelvis', .95), F).add(plate(2.4, 1.1, 1.7, { b: .25 }), K, [0, .1, 0]).add(loft([[-1.75, .24, 1.0, 0, .08, .15], [-.5, .6, 1.4, 0, .16, .25], [.45, .52, 1.3, 0, .14, .15]]), W).add(loft([[-.42, .3, 1.68, 0, .1, .12], [.18, .38, 1.62, 0, .1, .12]]), R);
  pel.pair(loft([[-2.3, .5, .3, .12, .18, .08], [-1.2, .86, .32, .12, .2, .12], [.4, .74, .2, .12, .16, .08]]), W, [1.35, 0, 1.2], [-.2, .12, .06]).pair(loft([[-2.4, .2, .62, .62, .12], [-1.2, .3, .98, .98, .16], [.4, .22, .72, .72, .12]]), N, [2.25, -.05, 0], [0, 0, .2]).pair(loft([[-2.0, .6, .1, .3, .16], [.4, .74, .1, .25, .16]]), W, [.85, 0, -1.15], [.22, 0, .04]);
  const parts = { torso: tor, pelvis: pel, head: hd, haR: heronHand(), haL: heronHand(), elR: heronForearm(), elL: heronForearm() }, pads = {}, joints = {};
  for (const s of ['R', 'L']) {
    const k = s === 'R' ? -1 : 1, sh = new Parts().add(bone('sh' + s, 1), F).add(drum(.8, 1.5), K, [0, 0, 0], [0, 0, 1.57]).add(loft([[-2.75, .62, .7, .7, .2], [-1.0, .72, .8, .8, .22]]), D), pad = new Parts();
    pad.add(loft([[-1.7, 1.05, 1.35, 1.35, .35], [-.35, 1.42, 1.72, 1.72, .45], [.8, 1.36, 1.6, 1.6, .5], [1.45, .8, .95, .95, .35]]), W, [k * .55, .15, 0], [0, 0, k * .1]).add(loft([[-1.95, .22, .9, .9, .1], [-.4, .3, 1.25, 1.25, .12], [.7, .22, 1.0, 1.0, .1]]), N, [k * 1.86, .1, 0], [0, 0, k * .12]).add(plate(.2, .42, 1.5, { b: .05 }), R, [k * 2.12, -.15, 0], [0, 0, k * .12]);
    pad.add(hull([[-.15, .2, .9], [.15, .2, .9], [0, .1, -1.3], [-.1, .9, -.6], [.1, .9, -.6], [0, 1.5, -2.6]]), R, [k * .7, 1.35, 0]); const G = sh.build(); G.add(pads[s] = pad.build(), joints[s] = exposedJoint(k * -.2)); parts['sh' + s] = G;
    parts['hip' + s] = new Parts().add(bone('hip' + s, 1.05, thigh / 4), F).add(drum(.8, 1.4), K, [0, 0, 0], [0, 0, 1.57]).add(loft([[-4.0, .74, .85, .8, .22], [-2.6, .95, 1.1, 1.0, .3, .1], [-.7, .92, 1.0, 1.0, .28, .05], [-.2, .6, .7, .7, .2]]), W).add(loft([[-3.6, .3, 1.14, 0, .1, .06], [-1.8, .4, 1.3, 0, .12, .08]]), D);
    const kn = new Parts().add(bone('knee' + s, 1.05, shin / 3.7), F).add(drum(.78, 1.6), K, [0, 0, 0], [0, 0, 1.57]).add(drum(.42, 1.8), G, [0, 0, 0], [0, 0, 1.57]);
    kn.add(loft([[-4.75, 1.32, 1.35, 1.6, .4, .15], [-3.6, 1.24, 1.38, 1.7, .4, .25], [-1.9, 1.08, 1.32, 1.4, .34, .25], [-.6, .74, .95, .85, .25, .15]]), W).add(loft([[-4.95, 1.18, 1.2, 1.4, .36, .15], [-4.55, 1.42, 1.46, 1.7, .42, .15]]), N); // flared shin
    kn.add(loft([[-2.4, .16, 1.55, 0, .05, .1], [-.5, .56, 1.5, 0, .16, .3], [.4, .5, 1.35, 0, .14, .25], [1.15, .2, .95, 0, .06, .1]]), N).add(loft([[-.55, .3, 1.8, 0, .08, .14], [.15, .3, 1.68, 0, .08, .12]]), R).add(hull([[-.14, -1.2, -1.2], [.14, -1.2, -1.2], [0, -1.0, -2.3], [-.14, -4, -1.5], [.14, -4, -1.5], [0, -3.4, -2.5]]), N).pair(plate(.3, 1.9, .8, { b: .1, tz: .5 }), N, [1.2, -3.2, -.3]); parts['knee' + s] = kn;
    parts['foot' + s] = new Parts().add(drum(.6, 1.4), K, [0, .1, 0], [0, 0, 1.57]).add(plate(1.8, .5, 4.4, { b: .2 }), K, [0, -.56, .7]).add(loft([[-.55, .95, 3.1, 1.2, .5, .3], [-.05, .8, 2.3, 1.1, .4, .2], [.55, .6, 1.0, .9, .3, .1]]), W).add(loft([[-.6, .74, 3.4, -1.9, .35, .3], [-.12, .56, 2.75, -1.7, .28, .25]]), R).add(plate(1.0, .7, .9, { b: .15, tz: .7 }), N, [0, -.4, -1.4]);
  }
  for (const n in parts) if (parts[n] instanceof Parts) parts[n] = parts[n].build();
  const rig = new Rig(parts, .9, { thigh, shin }); rig.eye = eye; rig.blade = beamBlade(); rig.j.haR.add(rig.blade); rig.rifle = rifle(); rig.j.haR.add(rig.rifle);
  rig.shield = shield(); rig.shield.position.set(1.4, -1.8, 0); rig.shield.rotation.y = Math.PI / 2; rig.j.elL.add(rig.shield);
  return Object.assign(rig, { pads, joints, fire: glow('#000'), edge: glow('#000'), smokeless: true, arm: carry(rig) });
}

// ---------------------------------------------------------------- THRESHER / 鬼刈 (opponent): harvest machine armoured as a samurai
const T = { O: '#c0222f', C: '#2b2439', I: '#181426', S: '#e0aa3a', F: '#5b5470' };
export function thresherForearm(s) {
  const { O, C, I, S, F } = T, k = s === 'R' ? -1 : 1;
  const el = new Parts().add(bone('el' + s, 1.3), F).add(drum(.85, 1.8), I, [0, 0, 0], [0, 0, 1.57]).add(loft([[-3.0, 1.05, 1.15, 1.2, .35, .1], [-2.0, 1.36, 1.45, 1.45, .45, .15], [-.9, 1.2, 1.3, 1.25, .4, .1], [-.3, .85, .95, .95, .3]]), O).add(loft([[-3.2, 1.1, 1.2, 1.25, .35], [-2.75, 1.26, 1.36, 1.4, .4]]), S);
  for (let i = 0; i < 3; i++) el.add(loft([[-2.4 + i * .62, .22, 1.62, 0, .06, .08], [-1.95 + i * .62, .3, 1.66, 0, .08, .1]]), C); // kote splints
  if (s === 'L') { for (let i = 0; i < 4; i++) el.add(cyl(.2, .2, 2.1, 6), I, [(i - 1.5) * .5, -2.7, -1.6]).add(cyl(.27, .27, .3, 6), S, [(i - 1.5) * .5, -3.6, -1.6]); el.add(new THREE.CylinderGeometry(1.0, 1.0, 1.0, 6), C, [1.5, -1.4, 0], [0, 0, 1.57]).add(new THREE.CylinderGeometry(.45, .45, 1.2, 6), S, [1.5, -1.4, 0], [0, 0, 1.57]); }
  else el.add(hull([[0, -.6, -.9], [0, -2.4, -.9], [-.25, -.6, .7], [.25, -.6, .7], [k * 1.1, .7, -.6]]), S, [k * 1.2, 0, 0]); return el.build();
}
export function thresherHand() {
  const { O, I, F } = T;
  const ha = new Parts().add(plate(1.35, 1.1, 1.3, { b: .24 }), I, [0, -.1, 0]).add(plate(1.42, .7, .8, { b: .18, tz: .8 }), O, [0, .1, -.45]); for (let i = 0; i < 4; i++) ha.add(plate(.75, .27, .42, { b: .07 }), I, [-.2, -.55 + i * .31, .8]).add(plate(.4, .27, .5, { b: .07 }), F, [.42, -.55 + i * .31, .7]); return ha.build();
}
export function makeThresher() {
  if (custom.enemy) return customEnemy(custom.enemy);
  const O = '#c0222f', C = '#2b2439', I = '#181426', S = '#e0aa3a', Q = '#7d1530', B = '#efe4cf', F = '#5b5470', V = '#5b3f9a';
  const eye = glow('#9dffb0', 2), fire = glow('#ff7a2a', 1.7), edge = glow('#ff9a45', 1.5);
  const pel = new Parts().add(bone('pelvis', 1.3), F).add(drum(1.9, 1.5), I, [0, .1, 0]); // kusazuri: hanging tassets of lapped boards
  for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * 6.283; for (let r = 0; r < 4; r++) pel.add(shell([[-1.15 - r * .8, 2.6 + r * .32, 2.3 + r * .3], [-.2 - r * .8, 2.42 + r * .32, 2.14 + r * .3]], .74, .16, 2), r === 3 ? S : r % 2 ? C : O, [0, .3, 0], [0, a, 0]); }
  const tor = new Parts().add(bone('torso', 1.2), F).add(drum(1.6, 1.1), I, [0, 0, 0]); for (let i = 0; i < 3; i++) tor.add(loft([[.35 + i * .62, 1.72 + i * .2, 1.5 + i * .12, 1.5, .6, .1], [1.05 + i * .62, 1.6 + i * .2, 1.38 + i * .12, 1.4, .55, .1]]), i % 2 ? O : C);
  tor.add(loft([[2.1, 2.2, 1.75, 1.7, .8, .3], [3.1, 3.0, 2.25, 2.0, 1.0, .5], [4.6, 3.35, 2.3, 2.1, 1.0, .5], [5.5, 2.6, 1.5, 1.7, .8, .2]]), O).add(loft([[2.0, 2.3, 1.85, 1.75, .8, .3], [2.35, 2.48, 1.98, 1.85, .8, .36]]), S).add(loft([[5.2, 2.2, 1.7, 1.6, .7, .3], [6.1, 1.75, 1.45, 1.5, .6, .2]]), C)
    .pair(loft([[-1.1, .5, .3, .2, .14], [1.0, .75, .3, .2, .16]]), C, [2.2, 4.3, 2.1], [-.05, .45, .1]);
  tor.add(new THREE.CylinderGeometry(1.45, 1.6, .6, 6), I, [0, 3.7, 2.72], [1.57, 0, 0]).add(new THREE.TorusGeometry(1.42, .17, 4, 6).toNonIndexed(), S, [0, 3.7, 3.02], [0, 0, .524]); // furnace behind a hexagonal crest
  for (let i = 0; i < 5; i++) { const y = (i - 2) * .42; for (const k of [1, -1]) tor.light(new THREE.BoxGeometry(1.02 - Math.abs(i - 2) * .14, .19, .1), fire, [k * (.47 - Math.abs(i - 2) * .06), 3.6 + y, 3.04], [0, 0, k * .38]); }
  tor.add(plate(3.8, 3.4, 1.8, { b: .4, tz: .7 }), C, [0, 3.8, -2.7]).pair(plate(.9, 3, .9, { b: .2 }), O, [1.6, 3.7, -3.4]);
  for (const k of [1, -1]) { tor.add(new THREE.CylinderGeometry(.55, .42, 4.6, 6), I, [k * 1.75, 6.6, -3.7], [-.3, 0, -k * .28]).add(new THREE.CylinderGeometry(.7, .62, .8, 6), S, [k * 2.3, 8.5, -4.27], [-.3, 0, -k * .28]).light(new THREE.CircleGeometry(.48, 6), fire, [k * 2.43, 8.93, -4.4], [-1.87, k * .28, 0]); }
  tor.add(cyl(.11, .11, 9, 6), I, [0, 8.2, -4.1]).add(cyl(.09, .09, 2.5, 6), I, [1.1, 12.5, -4.1], [0, 0, 1.57]).add(plate(2, 5.4, .08, { b: .02 }), Q, [1.2, 9.7, -4.1]).add(plate(2.02, .5, .1, { b: .02 }), B, [1.2, 11.6, -4.1]).add(new THREE.CylinderGeometry(.68, .68, .14, 20), B, [1.2, 9.9, -4.1], [1.57, 0, 0]).add(new THREE.CylinderGeometry(.36, .36, .18, 6), Q, [1.2, 9.9, -4.1], [1.57, 0, 0]); // sashimono banner
  const hd = new Parts().add(cyl(.8, 1.0, .9, 10), I, [0, .1, 0]);
  hd.add(loft([[.25, .34, 1.12, .5, .12, .3], [.8, .78, 1.12, .8, .25, .22], [1.35, .9, 1.0, .9, .3, .12]]), C).add(loft([[.5, .5, 1.3, 0, .14, .26], [.82, .62, 1.24, 0, .16, .26]]), O).add(loft([[1.2, .86, 1.0, 0, .25, .12], [1.72, .92, 1.0, 0, .25, .12]]), I); // demon half-mask
  both(hd, hull([[.24, .84, 1.46], [.42, .84, 1.36], [.33, .9, 1.2], [.37, 1.1, 1.5]]), B); both(hd, hull([[.12, .5, 1.5], [.26, .5, 1.42], [.2, .55, 1.2], [.19, .2, 1.5]]), B);
  hd.add(shell([[1.62, 1.32, 1.42], [2.2, 1.28, 1.36], [2.75, .95, 1.0], [3.05, .4, .42], [3.1, .1, .1]], 6.28, .2, 10), O).add(shell([[1.5, 1.52, 1.78], [1.78, 1.34, 1.44]], 2.5, .14, 7), S).add(drum(.3, .4, 8), S, [0, 3.1, 0]); for (let i = 0; i < 5; i++) { const a = Math.PI + (i - 2) * .75; hd.add(hull([[-.07, 1.8, 1.36], [.07, 1.8, 1.36], [0, 1.8, 1.5], [0, 2.6, 1.16], [0, 3.05, .4]]), S, [0, 0, 0], [0, a, 0]); }
  for (let i = 0; i < 4; i++) hd.add(shell([[1.2 - i * .42, 1.5 + i * .24, 1.55 + i * .24], [1.68 - i * .42, 1.36 + i * .22, 1.42 + i * .22]], 4.1, .13, 9), i % 2 ? C : i ? Q : O, [0, 0, 0], [0, Math.PI, 0]); // neck guard
  const horn = (k, P) => { for (let i = 0; i < P.length - 1; i++) hd.add(hull([P[i], P[i + 1]].flatMap(([x, y, z, w]) => [[k * x, y - w * .2, z + .1], [k * (x + w), y, z], [k * x, y - w * .2, z - .1]])), S); }; horn(1, [[.15, 2.05, 1.55, .5], [1.25, 2.65, 1.5, .62], [1.95, 3.8, 1.3, .52], [2.05, 5.0, 1.05, .34], [1.7, 6.1, .8, .04]]); horn(-1, [[.15, 2.05, 1.55, .5], [1.25, 2.65, 1.5, .62], [1.85, 3.55, 1.35, .5]]); // sickle crest, one side snapped off
  hd.add(new THREE.CylinderGeometry(.36, .36, .2, 6), S, [0, 2.12, 1.55], [1.4, 0, 0]);
  for (const k of [1, -1]) hd.light(hull([[.12, 1.3, 1.2], [.62, 1.46, 1.02], [.74, 1.62, .94], [.14, 1.42, 1.2], [.2, 1.35, .8], [.6, 1.5, .7]].map(([x, y, z]) => [x * k, y, z])), eye);
  const parts = { pelvis: pel.build(), torso: tor.build(), head: hd.build() }, pads = {}, joints = {};
  for (const s of ['R', 'L']) {
    const k = s === 'R' ? -1 : 1, pad = new Parts(); // o-sode: hanging shoulder board of lapped, laced plates; comes off in the first break and bares the frame
    pad.add(loft([[.1, 1.2, 1.6, 1.6, .4], [1.0, 1.3, 1.75, 1.75, .5], [1.6, .8, 1.1, 1.1, .4]]), O, [k * .3, .2, 0]).add(plate(.5, .7, 4.5, { b: .12 }), S, [k * 1.75, 1.55, 0], [0, 0, k * .2]);
    for (let i = 0; i < 6; i++) { const X = k * (1.82 + i * .17), Y = 1.0 - i * .64; pad.add(plate(.34, .78, 4.3 + i * .08, { b: .09 }), i % 2 ? C : O, [X, Y, 0], [0, 0, k * .3]); for (const z of [-1.5, -.5, .5, 1.5]) pad.add(plate(.4, .34, .16, { b: .02 }), i === 5 ? S : B, [X + k * .03, Y, z], [0, 0, k * .3]); }
    const sg = new Parts().add(bone('sh' + s, 1.4), F).add(drum(1.0, 1.9), I, [0, 0, 0], [0, 0, 1.57]).add(loft([[-2.9, .9, 1.0, 1.0, .3], [-1.4, 1.02, 1.15, 1.15, .35]]), C); ram(sg, 0, -.4, -.95, 2.4, .17); const sh = sg.build(); pads[s] = pad.build(); sh.add(pads[s]);
    sh.add(joints[s] = exposedJoint(k * -.3)); parts['sh' + s] = sh;
    parts['el' + s] = thresherForearm(s); parts['ha' + s] = thresherHand();
    const th = new Parts().add(bone('hip' + s, 1.35), F).add(drum(1.0, 1.7), I, [0, 0, 0], [0, 0, 1.57]).add(loft([[-3.4, 1.1, 1.2, 1.15, .35], [-1.8, 1.4, 1.5, 1.4, .45, .1], [-.5, 1.2, 1.3, 1.25, .4]]), C).add(loft([[-3.0, .8, 1.45, 0, .2, .1], [-2.2, .95, 1.62, 0, .24, .14]]), O); parts['hip' + s] = th.build();
    const kn = new Parts().add(bone('knee' + s, 1.35), F).add(drum(1.0, 2.0), I, [0, 0, 0], [0, 0, 1.57]).add(loft([[-3.5, 1.75, 1.75, 2.0, .55, .2], [-2.4, 1.55, 1.65, 1.9, .5, .3], [-1.2, 1.25, 1.45, 1.4, .4, .25], [-.5, .95, 1.1, 1.05, .3, .1]]), O).add(loft([[-3.75, 1.62, 1.6, 1.85, .5, .2], [-3.2, 1.86, 1.88, 2.1, .58, .2]]), S);
    for (const x of [-.75, 0, .75]) kn.add(loft([[-3.1, .2, 2.1 - Math.abs(x) * .25, 0, .06, .06], [-1.3, .16, 1.85 - Math.abs(x) * .35, 0, .05, .05]]), C, [x, 0, 0]); kn.add(loft([[-1.2, .4, 1.75, 0, .14, .15], [0, .95, 1.75, 0, .3, .4], [.7, .85, 1.45, 0, .28, .35], [1.5, .3, .95, 0, .1, .15]]), S); parts['knee' + s] = kn.build();
    parts['foot' + s] = new Parts().add(plate(2.6, .45, 4.8, { b: .2 }), I, [0, -.6, .8]).add(loft([[-.5, 1.3, 2.2, 1.5, .5, .2], [.1, 1.05, 1.4, 1.3, .4, .1], [.7, .7, .7, .9, .3]]), O).add(loft([[-.55, .72, 1.15, 0, .3, .15], [-.05, .55, .75, 0, .22, .1]]), S, [-k * .5, 0, 2.2]).add(loft([[-.55, .42, .95, 0, .2, .12], [-.08, .3, .6, 0, .14, .08]]), S, [k * .82, 0, 2.1]).build(); // split toe
  }
  const rig = new Rig(parts, 1.05, { shX: 4.0 }); Object.assign(rig, { pads, joints, eye, fire, edge });
  rig.cleaver = cleaver(edge); rig.j.haR.add(rig.cleaver); return rig;
}
// furnace-heated field sword: long curved single edge (cutting side = -Y)
export function cleaver(edge = glow('#ff9a45', 1.4)) {
  const I = '#181426', S = '#e0aa3a', L = '#d3d8ea', V = '#7d1530', cl = new Parts(), N = 7, at = i => { const z = 1.2 + i * 1.62; return { z, y: .0105 * z * z - .1, w: .62 - i * .03 }; };
  cl.add(cyl(.27, .3, 4, 8), I, [0, 0, -.8], [1.57, 0, 0]).add(cyl(.36, .36, .4, 8), S, [0, 0, -2.8], [1.57, 0, 0]).add(new THREE.CylinderGeometry(1.0, 1.0, .22, 8), S, [0, 0, 1.1], [1.57, 0, 0]); for (let i = 0; i < 5; i++) cl.add(plate(.66, .3, .3, { b: .04 }), V, [0, 0, -2.2 + i * .62], [.78, 0, 0]);
  for (let i = 0; i < N; i++) { const a = at(i), b = at(i + 1), end = i === N - 1, seg = (hi, lo, t, u) => hull([a, end ? { ...b, y: b.y + .5, w: .1 } : b].flatMap(q => [[-t, q.y + q.w * hi, q.z], [t, q.y + q.w * hi, q.z], [-u, q.y + q.w * lo, q.z], [u, q.y + q.w * lo, q.z]])); cl.add(seg(1, .72, .17, .17), I).add(seg(.76, -.45, .15, .13), L).light(seg(-.4, -1.15, .125, .02), edge); }
  return cl.build();
}

/** Segmented arc lash following a bending curve. */
export class Lash {
  N = 70; tip = new THREE.Vector3(); amt = 0; t = 0;
  constructor(scene) {
    this.mat = new THREE.MeshBasicMaterial({ color: '#3c3a44' }); this.m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.46, .9, 3, 8).rotateX(Math.PI / 2), this.mat, this.N); this.m.frustumCulled = false; this.m.castShadow = true; scene.add(this.m); this.m.visible = false;
  }
  set(from, to, wave, live, dt) {
    this.t += dt; this.m.visible = true; const d = to.clone().sub(from), side = new THREE.Vector3(-d.z, 0, d.x).normalize(), P = [], M = new THREE.Matrix4(), o = new THREE.Object3D(), len = d.length();
    for (let i = 0; i <= this.N; i++) { const u = i / this.N, w = Math.sin(u * Math.PI) * wave, p = from.clone().addScaledVector(d, u); p.addScaledVector(side, Math.sin(u * 7 - this.t * 22) * w * .5); p.y += Math.cos(u * 6 - this.t * 19) * w * .4 + Math.sin(u * Math.PI) * wave * .3; P.push(p); }
    for (let i = 0; i < this.N; i++) { o.position.copy(P[i]).lerp(P[i + 1], .5); o.lookAt(P[i + 1]); o.scale.set(1, 1, Math.max(.6, len / this.N / 1.5)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }
    this.m.instanceMatrix.needsUpdate = true; live ? this.mat.color.set(Math.random() < .5 ? '#c9b8ff' : '#8f7bff').multiplyScalar(1.8) : this.mat.color.set('#5b5468'); this.pts = P;
  }
  hide() { this.m.visible = false; }
}
