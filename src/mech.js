// Machine models and the pose-driven rig. Models face +Z; the right arm is on -X.
import * as THREE from 'three';
import { Parts, plate, cyl, hull, glow, armour, ghostMat, ink } from './toon.js';
import { clamp, damp } from './util.js';

const J = { torso: ['pelvis', 0, .8, 0], head: ['torso', 0, 5.7, .2], shR: ['torso', -3.7, 4.5, 0], elR: ['shR', 0, -3.2, 0], haR: ['elR', 0, -3.3, 0], shL: ['torso', 3.7, 4.5, 0], elL: ['shL', 0, -3.2, 0], haL: ['elL', 0, -3.3, 0],
  hipR: ['pelvis', -1.7, -.5, 0], kneeR: ['hipR', 0, -4, 0], footR: ['kneeR', 0, -3.7, 0], hipL: ['pelvis', 1.7, -.5, 0], kneeL: ['hipL', 0, -4, 0], footL: ['kneeL', 0, -3.7, 0] };
export const BASE = { torso: [0, 0, 0], head: [0, 0, 0], shR: [-.35, 0, -.25], elR: [-.7, 0, 0], haR: [.5, 0, 0], shL: [-.3, 0, .25], elL: [-.6, 0, 0], haL: [0, 0, 0], hipR: [-.16, 0, -.1], kneeR: [.28, 0, 0], footR: [0, 0, 0], hipL: [-.16, 0, .1], kneeL: [.28, 0, 0], footL: [0, 0, 0] };
export const POSES = {
  idle: {},
  boost: { torso: [.45, 0, 0], head: [-.35, 0, 0], hipR: [.1, 0, -.1], kneeR: [.75, 0, 0], hipL: [-.5, 0, .1], kneeL: [.9, 0, 0], shR: [.4, 0, -.5], shL: [.35, 0, .5] },
  air: { torso: [.12, 0, 0], hipR: [-.55, 0, -.1], kneeR: [1.0, 0, 0], hipL: [-.1, 0, .1], kneeL: [.6, 0, 0], shR: [-.2, 0, -.7], shL: [-.2, 0, .7] },
  windA: { torso: [-.1, -.75, 0], shR: [-2.5, 0, -.7], elR: [-1.0, 0, 0], haR: [0, 0, 0], shL: [-.7, 0, .5], hipR: [.25, 0, -.15], hipL: [-.6, 0, .15], kneeL: [.7, 0, 0] },
  hitA: { torso: [.35, .85, 0], shR: [-1.1, .3, .3], elR: [-.15, 0, 0], haR: [1.2, 0, 0], hipL: [-.8, 0, .1], kneeL: [.8, 0, 0], hipR: [.45, 0, -.1] },
  windB: { torso: [.1, .95, 0], shR: [-1.4, 1.0, 0], elR: [-1.2, 0, 0], haR: [.6, 0, 0], hipR: [-.5, 0, -.1], kneeR: [.7, 0, 0] },
  hitB: { torso: [.2, -.85, 0], shR: [-1.45, -.7, -.3], elR: [-.1, 0, 0], haR: [1.4, 0, 0], hipR: [-.8, 0, -.1], kneeR: [.8, 0, 0], hipL: [.4, 0, .1] },
  windH: { torso: [-.3, 0, 0], shR: [-2.95, 0, .15], elR: [-.6, 0, 0], haR: [0, 0, 0], shL: [-2.8, 0, -.25], elL: [-.7, 0, 0], hipR: [.2, 0, -.2], hipL: [-.5, 0, .2], kneeL: [.8, 0, 0] },
  hitH: { torso: [.65, 0, 0], shR: [-1.0, 0, .35], elR: [-.1, 0, 0], haR: [1.0, 0, 0], shL: [-1.0, 0, -.35], elL: [-.2, 0, 0], hipR: [-.9, 0, -.2], kneeR: [1.2, 0, 0], hipL: [.3, 0, .2], kneeL: [.6, 0, 0] },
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
};

export class Rig {
  j = {}; cur = {}; target = POSES.idle; rate = 10; phase = 0; walk = 0; fold = 1; lights = {};
  constructor(parts, scale = 1) {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.scale.setScalar(scale);
    this.j.pelvis = new THREE.Group(); this.body.add(this.j.pelvis); this.j.pelvis.position.y = 9;
    for (const [n, [p, x, y, z]] of Object.entries(J)) { const g = new THREE.Group(); g.position.set(x, y, z); this.j[p].add(g); this.j[n] = g; this.cur[n] = [...BASE[n]]; }
    for (const n in parts) this.j[n].add(parts[n]);
  }
  pose(p, rate = 10) { this.target = typeof p === 'string' ? POSES[p] : p; this.rate = rate; }
  snap() { for (const n in this.cur) this.cur[n] = [...(this.target[n] || BASE[n])]; }
  /** stride: signed ground speed (m/s) used for the step cycle. Returns true on footfall. */
  update(dt, stride = 0) {
    this.walk = damp(this.walk, clamp(Math.abs(stride) / 14), 8, dt); const before = Math.floor(this.phase / Math.PI);
    this.phase += dt * clamp(stride, -26, 26) * .27; const s = Math.sin(this.phase), c = Math.cos(this.phase), w = this.walk;
    for (const n in this.cur) { const t = this.target[n] || BASE[n], q = this.cur[n]; for (let i = 0; i < 3; i++) q[i] = damp(q[i], t[i], this.rate, dt); this.j[n].rotation.set(q[0], q[1], q[2]); }
    const j = this.j;
    j.hipR.rotation.x += -s * .55 * w; j.kneeR.rotation.x += Math.max(0, c) * .75 * w; j.hipL.rotation.x += s * .55 * w; j.kneeL.rotation.x += Math.max(0, -c) * .75 * w;
    j.shR.rotation.x += s * .18 * w; j.shL.rotation.x += -s * .22 * w; j.torso.rotation.y += -s * .09 * w; j.torso.rotation.x += .07 * w;
    let low = 0; for (const k of ['R', 'L']) { const a = j['hip' + k].rotation.x, b = a + j['knee' + k].rotation.x; j['foot' + k].rotation.x = -b * (this.toe ?? 1) - j.pelvis.rotation.x; low = Math.max(low, 4 * Math.cos(a) + 3.7 * Math.cos(b)); }
    j.pelvis.position.y = damp(j.pelvis.position.y, low + 1.3, 25, dt);
    return Math.floor(this.phase / Math.PI) !== before && w > .3;
  }
  /** Invisible to the camera but still throwing a shadow (used for the player's own body). */
  ghost(on) { if (this._g === on) return; this._g = on; this.root.traverse(o => { if (o.userData.solid) o.material = on ? ghostMat : armour; else if (o.userData.ink || o.userData.light) o.layers.set(on ? 5 : 0); }); }
  world(name, off = [0, 0, 0]) { return this.j[name].localToWorld(new THREE.Vector3(...off)); }
}

// ---------------------------------------------------------------- shared weapons
export const BLADE_LEN = 11.5;
export function beamBlade(color = '#ffb347') {
  const g = new THREE.Group(), core = new THREE.Mesh(new THREE.CapsuleGeometry(.17, BLADE_LEN, 4, 10), glow('#fff6de', 2.2)), out = new THREE.Mesh(new THREE.CapsuleGeometry(.42, BLADE_LEN, 4, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  for (const m of [core, out]) { m.rotation.x = Math.PI / 2; m.position.z = BLADE_LEN / 2 + .9; m.userData.light = true; g.add(m); }
  g.add(new Parts().add(cyl(.22, .26, 2.1, 8), '#3a4048', [0, 0, 0], [1.57, 0, 0]).add(cyl(.4, .32, .4, 8), '#e0a02e', [0, 0, 1], [1.57, 0, 0]).build()); return g;
}
export function rifle() {
  const D = '#39444c', M = '#66757c', P = new Parts();
  P.add(plate(.9, 1.3, 4.2, { b: .2, tz: .8 }), D, [0, .35, .8]).add(plate(1.15, .7, 2.3, { b: .15 }), M, [0, .95, .6]).add(cyl(.27, .33, 5, 8), D, [0, .5, 5], [1.57, 0, 0]).add(plate(.75, 1.05, 1.7, { b: .15 }), '#e0a02e', [0, .45, 3.4]);
  P.add(cyl(.45, .45, .9, 8), M, [0, .5, 7.3], [1.57, 0, 0]).add(plate(.6, 1.5, .7, { b: .1 }), D, [0, -.8, 0], [.25, 0, 0]).add(plate(.6, 1.1, 2.1, { b: .15, tz: .6 }), D, [0, .1, -2.1]).add(cyl(.4, .4, 1.6, 10), '#28313a', [.2, 1.65, .7], [1.57, 0, 0]).add(cyl(.7, .7, .8, 12), M, [0, -.45, 2], [0, 0, 1.57]);
  P.light(new THREE.CircleGeometry(.3, 12), glow('#7ff5e0', 1.4), [.2, 1.65, 1.52]).light(new THREE.BoxGeometry(.05, .14, 1.4), glow('#7ff5e0', 1.3), [.6, .95, .6]).light(new THREE.BoxGeometry(.05, .14, 1.4), glow('#7ff5e0', 1.3), [-.6, .95, .6]);
  return P.build();
}
export function shield() { // asymmetric kite made of three overlapping slabs
  const P = new Parts(), T = '#2f7076', B = '#ece0c6', Y = '#e0a02e';
  P.add(hull([[-2.1, 3.6, 0], [1.3, 4.6, 0], [2.3, 2.6, 0], [2.1, -1, 0], [-2.2, -.4, 0], [-1.6, 3.2, .7], [1, 4, .7], [1.7, 2.3, .8], [1.6, -.7, .8], [-1.7, -.2, .8]]), T);
  P.add(hull([[-2, .2, -.1], [1.9, -.6, -.1], [1.2, -5.6, -.1], [-.2, -6.8, -.1], [-1.7, -4, -.1], [-1.5, 0, .55], [1.4, -.6, .55], [.8, -5.2, .45], [-1.2, -3.8, .5]]), B);
  P.add(hull([[-.5, 2.7, .6], [.7, 3.1, .6], [.9, -2.8, .5], [-.4, -2.4, .5], [-.2, 2.4, 1.15], [.5, 2.7, 1.15], [.6, -2.4, 1.05], [-.1, -2.1, 1.05]]), Y).add(plate(1.4, 3, .6), '#39444c', [0, 0, -.4]);
  return P.build();
}

// ---------------------------------------------------------------- HERON (player)
const H = { T: '#2f7076', B: '#ece0c6', Y: '#e0a02e', D: '#39444c', K: '#262d34', M: '#7d8c90' };
export function heronForearm() { const P = new Parts(); P.add(cyl(.6, .6, 1.4, 10), H.K, [0, 0, 0], [0, 0, 1.57]).add(plate(1.5, 2.7, 1.7, { b: .3, tx: .75, tz: .8 }), H.B, [0, -1.6, 0], [Math.PI, 0, 0]).add(plate(.5, 2.1, 1.1, { b: .15 }), H.T, [0, -1.5, -.95]).add(plate(1.7, .35, 1.9, { b: .1 }), H.Y, [0, -2.75, 0]); return P.build(); }
export function heronHand() { const P = new Parts(); P.add(plate(1, 1, 1.1, { b: .2 }), H.D, [0, -.1, 0]); for (let i = 0; i < 4; i++) P.add(plate(.95, .22, .3, { b: .06 }), H.K, [0, -.5 + i * .27, .62]); return P.build(); }
export function makeHeron() {
  const { T, B, Y, D, K, M } = H, eye = glow('#ffc65c', 2), jet = glow('#9ff3ff', 1.6);
  const parts = {
    pelvis: new Parts().add(plate(3, 1.5, 2.2, { b: .3 }), D, [0, 0, 0]).add(plate(1.2, 1.9, .8, { b: .2 }), Y, [0, -.4, 1.2]).pair(plate(1.7, 2.6, .5, { b: .15, tx: .8 }), T, [1.6, -.7, 1.3], [-.18, 0, .12]).pair(plate(.5, 2.7, 2.2, { b: .15, tz: .8 }), B, [2.7, -.6, 0], [0, 0, .2]).add(plate(2.6, 2.3, .5, { b: .15 }), T, [0, -.6, -1.4], [.2, 0, 0]),
    torso: new Parts().add(cyl(1.2, 1.4, 2, 10), K, [0, .6, 0]).add(plate(3.4, 1.7, 2.6, { b: .3, tx: 1.2 }), D, [0, 1.6, 0]).add(plate(4.4, 3, 3.1, { b: .5, tx: 1.15, tz: .75 }), T, [0, 3.6, .1]).add(hull([[-1.5, 4.8, 1.2], [1.5, 4.8, 1.2], [1.1, 2.2, 1.7], [-1.1, 2.2, 1.7], [-.8, 4.2, 2.2], [.8, 4.2, 2.2], [.5, 2.7, 2.5], [-.5, 2.7, 2.5]]), B)
      .add(plate(1.2, 1, .8, { b: .15 }), K, [-1.75, 3.8, 1.5]).add(plate(.9, .5, .9, { b: .1 }), Y, [1.75, 4.2, 1.5]).add(plate(2, .9, 2, { b: .2 }), D, [0, 5.2, 0])
      .add(plate(3, 3.2, 1.5, { b: .3 }), D, [0, 3.6, -2]).add(cyl(1.25, 1.25, 1.1, 14), T, [-1.9, 4.9, -2.6], [0, 0, 1.57]).add(cyl(.7, .7, 1.3, 12), Y, [-1.9, 4.9, -2.6], [0, 0, 1.57]).add(plate(1.5, 2.6, 1.3, { b: .3 }), B, [1.7, 4.4, -2.8], [-.2, 0, 0]).add(cyl(.09, .12, 5, 6), D, [2.1, 7, -3.1], [-.3, 0, 0]).pair(cyl(.7, .95, 1.6, 10), M, [1, 2, -3], [.5, 0, 0]).pair(new THREE.CircleGeometry(.1, 3), K, [1, 1, -3]).light(new THREE.SphereGeometry(.55, 10, 8), jet, [1, 1.35, -3.35]).light(new THREE.SphereGeometry(.55, 10, 8), jet, [-1, 1.35, -3.35]),
    head: new Parts().add(cyl(.5, .6, .8, 8), K, [0, 0, 0]).add(hull([[-1.7, .8, .5], [1.7, .8, .5], [-1.5, 1.5, .4], [1.5, 1.5, .4], [-1.2, 1.7, -1], [1.2, 1.7, -1], [-1.1, .6, -1.2], [1.1, .6, -1.2], [-.7, .3, 1], [.7, .3, 1], [-.9, 1.4, 1.2], [.9, 1.4, 1.2]]), B).add(plate(2.9, .5, .7, { b: .1 }), K, [0, 1.05, .8]).add(plate(.4, .9, 1.6, { b: .1 }), T, [1.75, 1.2, -.2]).add(plate(.14, .3, 4.2, { b: .04 }), Y, [1.95, 1.8, -2], [.35, 0, 0]).light(new THREE.BoxGeometry(2.5, .2, .1), eye, [0, 1.08, 1.17]),
    haR: heronHand(), haL: heronHand(), elR: heronForearm(), elL: heronForearm(),
  };
  for (const s of ['R', 'L']) {
    const k = s === 'R' ? -1 : 1;
    parts['sh' + s] = new Parts().add(cyl(.8, .8, 1.6, 10), K, [0, 0, 0], [0, 0, 1.57]).add(plate(1.2, 3, 1.3, { b: .2 }), D, [0, -1.7, 0]).add(plate(2.4, 1.7, 2.9, { b: .4, tx: .75, tz: .75 }), k > 0 ? T : B, [k * .6, .5, 0], [0, 0, k * -.15]).add(plate(.4, 2.3, 2.2, { b: .15, tz: .7 }), k > 0 ? B : T, [k * 1.55, -.6, 0], [0, 0, k * .12]).add(plate(1.5, .3, 2.3, { b: .08 }), Y, [k * .7, 1.4, 0], [0, 0, k * -.15]).build();
    parts['hip' + s] = new Parts().add(cyl(.75, .75, 1.5, 10), K, [0, 0, 0], [0, 0, 1.57]).add(plate(1.7, 3.6, 2, { b: .3, tx: 1.1, tz: 1.1 }), B, [0, -1.9, 0]).add(plate(1, 1.2, .5), T, [0, -1.6, 1.1]).build();
    parts['knee' + s] = new Parts().add(cyl(.8, .8, 1.7, 10), K, [0, 0, 0], [0, 0, 1.57]).add(plate(1.9, 3.6, 2.3, { b: .3, tx: .8, tz: .75 }), T, [0, -1.9, -.15], [Math.PI, 0, 0]).add(hull([[-.8, .6, .7], [.8, .6, .7], [0, 1, .9], [-.9, -1, 1.1], [.9, -1, 1.1], [0, -3, 1.5], [0, -.6, 1.9]]), B).add(plate(.4, 3.4, 1.2, { b: .12, tz: .4 }), Y, [k * 1.1, -2, -.7]).build();
    parts['foot' + s] = new Parts().add(plate(1.8, .9, 4.4, { b: .25, tz: .7, sz: -.3 }), D, [0, -.35, .5]).add(plate(1.5, .8, 2, { b: .2, tz: .6 }), B, [0, .15, .9]).add(plate(1.3, .7, 1.2), T, [0, -.4, -1.7]).build();
  }
  for (const n in parts) if (parts[n] instanceof Parts) parts[n] = parts[n].build();
  const rig = new Rig(parts); rig.blade = beamBlade(); rig.j.haR.add(rig.blade); rig.rifle = rifle(); rig.j.haR.add(rig.rifle);
  rig.shield = shield(); rig.shield.position.set(1.3, -1.8, 0); rig.shield.rotation.y = Math.PI / 2; rig.j.elL.add(rig.shield); return rig;
}

// ---------------------------------------------------------------- THRESHER (opponent)
export function makeThresher() {
  const O = '#8e2f35', C = '#3a3336', V = '#5fa08a', I = '#211c22', S = '#b9a48c', Q = '#5e2230';
  const eye = glow('#9dffb0', 2), fire = glow('#ff7a2a', 1.7), edge = glow('#ff9a45', 1.5), joint = glow('#ffcf6a', 1.8);
  const chain = (P, x, z, ry) => { for (let i = 0; i < 4; i++) P.add(plate(1.5 - i * .1, 1.05, .3, { b: .08 }), i % 2 ? C : O, [x + Math.sin(ry) * i * .16, -.6 - i * .95, z + Math.cos(ry) * i * .16], [-.12, ry, 0]); };
  const pel = new Parts().add(plate(3.8, 1.8, 2.8, { b: .4 }), C); for (const a of [-1.9, 0, 1.9]) chain(pel, a, 1.6, a * .15); for (const a of [-1.6, 0, 1.6]) chain(pel, a, -1.7, Math.PI); chain(pel, 2.5, 0, 1.57); chain(pel, -2.5, 0, -1.57);
  const tor = new Parts().add(cyl(1.6, 1.8, 2, 12), I, [0, .6, 0]).add(cyl(2.4, 1.9, 1.6, 12), C, [0, 1.7, 0]).add(plate(5.6, 3.6, 4, { b: .9, tx: .9, tz: .8 }), O, [0, 3.7, 0]).add(plate(2.6, 2.2, .7, { b: .25 }), I, [0, 3.5, 2]).add(plate(3.4, 1.1, 3, { b: .3 }), Q, [0, 5.6, -.2]).pair(plate(1.2, 2.9, .5, { b: .15 }), S, [2, 3.6, 2], [0, .25, 0]);
  tor.add(plate(4, 3.4, 2, { b: .4 }), C, [0, 3.8, -2.6]); for (const [x, h] of [[-1.3, 5], [0, 6.2], [1.3, 4.4]]) tor.add(cyl(.42, .55, h, 9), V, [x, 5.6, -3.3], [-.22, 0, 0]).light(new THREE.CircleGeometry(.38, 10), fire, [x, 5.6 + h / 2 * .97, -3.32 - h * .11], [-1.79, 0, 0]);
  for (let i = 0; i < 4; i++) tor.light(new THREE.BoxGeometry(2.0, .2, .1), fire, [0, 2.8 + i * .45, 2.37]);
  const hd = new Parts().add(cyl(.9, 1.2, .8, 10), I, [0, .1, 0]).add(cyl(1.0, 1.15, 2, 8), C, [0, 1.3, .1]).add(cyl(.25, 1.35, .9, 8), O, [0, 2.7, .1]).add(cyl(.16, .2, .7, 6), V, [0, 3.4, .1]).add(plate(2.7, .5, 2.4, { b: .15 }), Q, [0, .55, .2]); // lantern head
  for (const a of [-.55, 0, .55]) hd.light(new THREE.BoxGeometry(.17, 1.35, .12), eye, [Math.sin(a) * 1.13, 1.35, Math.cos(a) * 1.13 + .1], [0, a, 0]); for (const a of [-.85, -.28, .28, .85]) hd.add(plate(.22, 2, .25, { b: .04 }), S, [Math.sin(a) * 1.2, 1.4, Math.cos(a) * 1.2 + .1], [0, a, 0]);
  const parts = { pelvis: pel.build(), torso: tor.build(), head: hd.build() }, pads = {}, joints = {};
  for (const s of ['R', 'L']) {
    const k = s === 'R' ? -1 : 1, pad = new Parts(); // tiled pauldron, comes off in the first break
    for (let i = 0; i < 4; i++) pad.add(plate(3.5 - i * .25, .55, 3.9 - i * .35, { b: .12, tx: .85, tz: .9 }), i % 2 ? S : O, [k * (.5 + i * .48), 1.5 - i * .75, 0], [0, 0, k * (-.25 - i * .26)]);
    const sh = new Parts().add(cyl(1.05, 1.05, 2, 12), I, [0, 0, 0], [0, 0, 1.57]).add(plate(1.6, 3, 1.8, { b: .3 }), C, [0, -1.8, 0]).build(); pads[s] = pad.build(); sh.add(pads[s]);
    joints[s] = new THREE.Mesh(new THREE.TorusGeometry(1.05, .28, 8, 18), joint); joints[s].rotation.y = 1.57; joints[s].position.x = k * -.3; joints[s].visible = false; sh.add(joints[s]); parts['sh' + s] = sh;
    const el = new Parts().add(cyl(.85, .85, 1.8, 12), I, [0, 0, 0], [0, 0, 1.57]).add(plate(2.1, 2.9, 2.3, { b: .35, tx: .75, tz: .75 }), O, [0, -1.65, 0], [Math.PI, 0, 0]).add(plate(2.3, .5, 2.5, { b: .1 }), S, [0, -2.8, 0]);
    if (s === 'L') { for (let i = 0; i < 5; i++) el.add(cyl(.18, .18, 1.7, 7), I, [(i - 2) * .42, -2.6, 1.35 - Math.abs(i - 2) * .12]); el.add(cyl(1, 1, 1.1, 14), V, [1.2, -1.4, 0], [0, 0, 1.57]); } else el.add(plate(.7, 2.2, 1.3, { b: .15 }), V, [-1.15, -1.4, 0]);
    parts['el' + s] = el.build();
    const ha = new Parts().add(plate(1.3, 1.1, 1.3, { b: .2 }), C, [0, -.1, 0]); for (let i = 0; i < 4; i++) ha.add(plate(1.1, .25, .4, { b: .06 }), I, [0, -.55 + i * .3, .75]); parts['ha' + s] = ha.build();
    parts['hip' + s] = new Parts().add(cyl(.95, .95, 1.8, 12), I, [0, 0, 0], [0, 0, 1.57]).add(plate(2.2, 3.5, 2.4, { b: .4, tx: 1.05 }), C, [0, -1.9, 0]).build();
    parts['knee' + s] = new Parts().add(cyl(1, 1, 2, 12), I, [0, 0, 0], [0, 0, 1.57]).add(plate(3.1, 3.8, 3.4, { b: .5, tx: .68, tz: .66 }), O, [0, -1.9, -.2], [0, 0, 0]).add(plate(2, 1.6, .8, { b: .25, tx: .7 }), S, [0, -.1, 1.2]).add(plate(3.3, .5, 3.6, { b: .1 }), Q, [0, -3.3, -.2]).build();
    parts['foot' + s] = new Parts().add(plate(3.2, .9, 4.6, { b: .3, tx: .8, tz: .75 }), C, [0, -.35, .4]).pair(plate(.9, .6, 1.4, { b: .15 }), S, [.8, -.45, 2.7]).build();
  }
  const rig = new Rig(parts, 1.08); Object.assign(rig, { pads, joints, eye, fire, edge });
  // furnace cleaver: broad hooked slab with a glowing edge (cutting side = -Y)
  const prof = [[-.35, .5], [.5, 1.1], [.8, 6], [1.3, 9.6], [-.2, 11.2], [-1.5, 9.4], [-1.05, 7.6], [-1.2, 2], [-.6, .9]], sl = (a, b, w) => hull([...a, ...b].flatMap(([y, z]) => [[-w, y, z], [w, y, z]]));
  const cl = new Parts().add(cyl(.28, .3, 3, 8), C, [0, 0, -.3], [1.57, 0, 0]).add(plate(1, 2.2, .5, { b: .12 }), V, [0, 0, 1]).add(sl([[.8, 1.2], [1.0, 6], [-.4, 6], [-.4, 1.2]], [], .24), '#4c4144').add(sl([[1.0, 5.8], [1.5, 9.8], [0, 11.4], [-.4, 5.8]], [], .24), '#4c4144').add(cyl(.45, .45, .6, 10), I, [0, .4, 3.2], [0, 0, 1.57]);
  cl.light(sl([[-.4, 1.4], [-.4, 6], [-1.0, 5.6], [-.95, 1.9]], [], .13), edge).light(sl([[-.45, 5.8], [0, 11.4], [-.9, 10.8], [-1.3, 9.2], [-1.0, 5.6]], [], .13), edge);
  rig.cleaver = cl.build(); rig.j.haR.add(rig.cleaver); return rig;
}

/** Segmented arc lash following a bending curve. */
export class Lash {
  N = 46; tip = new THREE.Vector3(); amt = 0; t = 0;
  constructor(scene) {
    this.mat = new THREE.MeshBasicMaterial({ color: '#3c3a44' }); this.m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.32, .9, 3, 8).rotateX(Math.PI / 2), this.mat, this.N); this.m.frustumCulled = false; this.m.castShadow = true; scene.add(this.m); this.m.visible = false;
  }
  set(from, to, wave, live, dt) {
    this.t += dt; this.m.visible = true; const d = to.clone().sub(from), side = new THREE.Vector3(-d.z, 0, d.x).normalize(), P = [], M = new THREE.Matrix4(), o = new THREE.Object3D(), len = d.length();
    for (let i = 0; i <= this.N; i++) { const u = i / this.N, w = Math.sin(u * Math.PI) * wave, p = from.clone().addScaledVector(d, u); p.addScaledVector(side, Math.sin(u * 7 - this.t * 22) * w * .5); p.y += Math.cos(u * 6 - this.t * 19) * w * .4 + Math.sin(u * Math.PI) * wave * .3; P.push(p); }
    for (let i = 0; i < this.N; i++) { o.position.copy(P[i]).lerp(P[i + 1], .5); o.lookAt(P[i + 1]); o.scale.set(1, 1, Math.max(.6, len / this.N / 1.5)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }
    this.m.instanceMatrix.needsUpdate = true; live ? this.mat.color.set(Math.random() < .5 ? '#c9b8ff' : '#8f7bff').multiplyScalar(1.8) : this.mat.color.set('#5b5468'); this.pts = P;
  }
  hide() { this.m.visible = false; }
}
