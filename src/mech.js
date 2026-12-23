// Machine models and the pose-driven rig. Models face +Z; the right arm is on -X.
import * as THREE from 'three';
import { Parts, plate, cyl, hull, glow, armour, ghostMat, ink } from './toon.js';
import { custom } from './models.js';
import { bone, shell, bell, hose, drum } from './frame.js';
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
  constructor(parts, scale = 1, { thigh = 4, shin = 3.7, shX = 3.7, lift = 1.3, at = {} } = {}) {
    Object.assign(this, { thigh, shin, lift });
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.scale.setScalar(scale);
    this.j.pelvis = new THREE.Group(); this.body.add(this.j.pelvis); this.j.pelvis.position.y = 9;
    for (const [n, [p, x, y, z]] of Object.entries(J)) { const g = new THREE.Group(); g.position.set(x, y, z); this.j[p].add(g); this.j[n] = g; this.cur[n] = [...BASE[n]]; }
    for (const s of ['R', 'L']) { this.j['knee' + s].position.y = -thigh; this.j['foot' + s].position.y = -shin; this.j['sh' + s].position.x = s === 'R' ? -shX : shX; }
    for (const n in at) this.j[n].position.set(...at[n]);
    this.shPos = { R: this.j.shR.position.clone(), L: this.j.shL.position.clone() };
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
    let low = 0; for (const k of ['R', 'L']) { const a = j['hip' + k].rotation.x, b = a + j['knee' + k].rotation.x; j['foot' + k].rotation.x = -b * (this.toe ?? 1) - j.pelvis.rotation.x; low = Math.max(low, this.thigh * Math.cos(a) + this.shin * Math.cos(b)); }
    j.pelvis.position.y = damp(j.pelvis.position.y, low + this.lift, 25, dt);
    return Math.floor(this.phase / Math.PI) !== before && w > .3;
  }
  /** Invisible to the camera but still throwing a shadow (used for the player's own body). */
  ghost(on) { if (this._g === on) return; this._g = on; this.root.traverse(o => { if (o.userData.solid) { o.userData.mat ||= o.material; o.material = on ? ghostMat : o.userData.mat; } else if (o.userData.ink || o.userData.light) o.layers.set(on ? 5 : 0); }); }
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
export function shield() { // asymmetric kite of separate slabs, so that it can come apart
  const T = '#2f7076', B = '#ece0c6', Y = '#e0a02e', G = new THREE.Group(), chunks = [];
  const slab = (o, z0, z1) => { const cx = o.reduce((s, p) => s + p[0], 0) / o.length, cy = o.reduce((s, p) => s + p[1], 0) / o.length; return hull(o.flatMap(([x, y]) => [[x, y, z0], [cx + (x - cx) * .82, cy + (y - cy) * .86, z1]])); };
  const chunk = (P, lostAt) => { const c = P.build(); c.userData.lostAt = lostAt; chunks.push(c); G.add(c); };
  chunk(new Parts().add(slab([[-2.15, 1.4], [1.3, 4.6], [2.3, 2.6], [2.1, -1], [-2.2, -.4]], 0, .75), T).add(hull([[-.5, 2.2, .6], [.7, 3, .6], [.9, -1.4, .5], [-.4, -1.2, .5], [-.2, 1.9, 1.15], [.5, 2.6, 1.15], [.6, -1.1, 1.05], [-.1, -.9, 1.05]]), Y).add(plate(1.4, 3, .6), '#39444c', [0, 0, -.4]), 4);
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

// ---------------------------------------------------------------- HERON (player)
const H = { T: '#2f7076', B: '#ece0c6', Y: '#e0a02e', D: '#39444c', K: '#262d34', M: '#7d8c90', F: '#56616a' };
/** Hydraulic ram: dark sleeve with a bright rod, running down -Y. */
const ram = (P, x, y, z, h, r = .16, tilt = 0) => P.add(cyl(r, r, h * .55, 8), H.K, [x, y - h * .27, z], [tilt, 0, 0]).add(cyl(r * .55, r * .55, h * .5, 8), '#cdd3d2', [x, y - h * .72, z - Math.sin(tilt) * h * .45], [tilt, 0, 0]);
export function heronForearm() {
  const P = new Parts(); P.add(bone('elL', 1.05), H.F).add(drum(.62, 1.35), H.K, [0, 0, 0], [0, 0, 1.57]).add(drum(.36, 1.5), H.Y, [0, 0, 0], [0, 0, 1.57]);
  P.add(shell([[-2.9, .78, .82], [-2.3, .92, 1.0], [-1.1, 1.02, 1.12], [-.55, .8, .9]], 3.7, .16), H.B, [0, 0, 0], [0, Math.PI, 0]).add(shell([[-2.5, .72, .8], [-1.5, .84, .95], [-.9, .7, .8]], 1.7, .16), H.T);
  P.add(shell([[-2.3, 1.08, 1.2], [-1.3, 1.18, 1.3], [-.95, 1.05, 1.15]], 1.3, .12), H.T, [0, 0, 0], [0, Math.PI, 0]).add(shell([[-3.02, .84, .88], [-2.74, .88, .92]], 6.2, .2, 14), H.Y); ram(P, .62, -.5, .55, 1.9, .11); return P.build();
}
export function heronHand() {
  const P = new Parts(); P.add(plate(1, .95, 1.05, { b: .24 }), H.D, [0, -.1, 0]).add(plate(1.08, .55, .7, { b: .16 }), H.B, [0, .1, -.38]);
  for (let i = 0; i < 4; i++) P.add(plate(.62, .23, .3, { b: .08 }), H.K, [-.2, -.5 + i * .27, .64]).add(plate(.34, .23, .42, { b: .08 }), H.F, [.34, -.5 + i * .27, .55]); P.add(plate(.28, .6, .32, { b: .08 }), H.F, [-.52, .2, .5], [.5, 0, 0]); return P.build();
}
/** Forearm and hand for the cockpit view, from the player's own model when there is one. */
export function viewForearm(s) { const c = custom.player; if (!c) return heronForearm(); const g = new THREE.Group(), p = c.piece('el' + s); p.scale.setScalar(3.3 / c.foreLen); g.add(p); return g; }
export function viewHand() { const c = custom.player; if (!c) return heronHand(); const g = new THREE.Group(), p = c.piece('haR'), k = 3.3 / c.foreLen; p.scale.setScalar(k); p.position.set(...c.grip.pos).multiplyScalar(-k); g.add(p); return g; }
const pieces = c => Object.fromEntries(Object.keys(BASE).concat('pelvis').map(n => [n, c.piece(n)]));
function gripGroup(rig, c) { const g = new THREE.Group(); g.position.set(...c.grip.pos); g.rotation.set(...c.grip.rot); g.scale.setScalar(c.grip.scale); rig.j.haR.add(g); return g; }
function customPlayer(c) {
  const rig = new Rig(pieces(c), 1, c.opts), g = gripGroup(rig, c); for (const s of 'LR') rig.j['sh' + s].add(c.piece('pad' + s));
  g.add(rig.blade = beamBlade(), rig.rifle = rifle()); rig.shield = shield(); if (c.cfg.gameShield === false) rig.shield = new THREE.Group(); rig.shield.position.set((c.bounds.elL?.max.x ?? 1) + .4, -c.foreLen * .55, 0); rig.shield.rotation.y = Math.PI / 2; rig.j.elL.add(rig.shield); return rig;
}
function customEnemy(c) {
  const rig = new Rig(pieces(c), 1, c.opts), eye = glow('#9dffb0', 2), fire = glow('#ff7a2a', 1.7), edge = glow('#ff9a45', 1.5), pads = {}, joints = {};
  for (const s of 'LR') { const sh = rig.j['sh' + s]; sh.add(pads[s] = c.piece('pad' + s)); joints[s] = new THREE.Mesh(new THREE.TorusGeometry(1.05, .28, 8, 18), glow('#ffcf6a', 1.8)); joints[s].rotation.y = 1.57; joints[s].visible = false; sh.add(joints[s]); }
  Object.assign(rig, { pads, joints, eye, fire, edge, smokeless: true, cleaver: cleaver(edge) }); if (c.cfg.gameWeapon !== false) gripGroup(rig, c).add(rig.cleaver); return rig;
}
export function makeHeron() {
  if (custom.player) return customPlayer(custom.player);
  const { T, B, Y, D, K, M, F } = H, eye = glow('#ffc65c', 2), jet = glow('#9ff3ff', 1.6), thigh = 4.5, shin = 4.3;
  const tor = new Parts().add(bone('torso', 1, 1), F).add(drum(1.15, 1.3), K, [0, -.1, 0]).add(drum(1.3, .8), F, [0, .75, 0]).add(drum(1.45, .8), K, [0, 1.5, 0]);
  tor.add(shell([[2.1, 1.7, 1.5], [2.9, 2.35, 2.0], [4.0, 2.6, 2.25], [4.9, 2.2, 1.75], [5.25, 1.5, 1.15]], 2.9, .3, 14), T) // main chest shell
    .add(shell([[1.9, 1.0, 1.9], [2.7, 1.35, 2.4], [3.7, 1.5, 2.62], [4.5, 1.25, 2.25]], 1.7, .22, 10), B) // centre prow
    .add(shell([[1.55, .6, 2.0], [2.2, .75, 2.35], [2.6, .7, 2.6]], 1.5, .2, 6), Y)
    .add(shell([[4.95, 1.75, 1.6], [5.6, 1.95, 1.8], [5.85, 1.8, 1.65]], 4.2, .2, 14), D); // collar
  tor.add(drum(.62, .7), K, [-1.75, 3.75, 1.75], [1.3, 0, .45]).add(drum(.36, .8), M, [-1.76, 3.75, 1.8], [1.3, 0, .45]); for (let i = 0; i < 3; i++) tor.add(plate(.9, .12, .3, { b: .04 }), K, [1.8, 3.4 + i * .32, 1.62], [0, .7, 0]);
  tor.pair(plate(.8, 1.9, 1.7, { b: .25, tz: .8 }), D, [2.55, 4.3, 0], [0, 0, -.1]).add(hose([[1.1, 1.3, 1.0], [1.7, 1.9, .9], [2.0, 2.7, .3], [1.6, 3.2, -1.2]], .17), K).add(hose([[1.1, 1.3, 1.0], [1.7, 1.9, .9], [2.0, 2.7, .3], [1.6, 3.2, -1.2]].map(([x, y, z]) => [-x, y, z]), .17), K);
  tor.add(plate(3, 3, 1.4, { b: .35 }), D, [0, 3.6, -1.8]).add(shell([[2.2, 1.5, .9], [3.6, 1.75, 1.15], [4.9, 1.3, .8]], 2.7, .2), T, [0, 0, -2.0], [0, Math.PI, 0])
    .add(drum(1.25, 1.15), T, [-1.9, 4.9, -2.5], [0, 0, 1.57]).add(drum(.75, 1.35), Y, [-1.9, 4.9, -2.5], [0, 0, 1.57]).add(plate(1.5, 2.6, 1.2, { b: .3, tz: .7 }), B, [1.7, 4.5, -2.7], [-.2, 0, 0]).add(cyl(.05, .11, 5, 6), D, [2.1, 7, -3], [-.3, 0, 0])
    .pair(bell(.75, 1.05, 1.7), M, [.95, 2.9, -3.0], [.45, 0, 0]).light(new THREE.SphereGeometry(.5, 10, 8), jet, [.95, 1.75, -3.5]).light(new THREE.SphereGeometry(.5, 10, 8), jet, [-.95, 1.75, -3.5]);
  const parts = {
    torso: tor,
    pelvis: new Parts().add(bone('pelvis', 1), F).add(plate(2.6, 1.1, 1.9, { b: .3 }), D, [0, .1, 0]).add(shell([[-1.6, .55, 1.35], [-.7, .7, 1.6], [.45, .65, 1.45]], 1.8, .2, 6), Y).pair(shell([[-2.3, 1.15, 1.1], [-1.1, 1.05, 1.0], [.35, .8, .75]], 1.7, .18), T, [1.35, 0, .55], [0, .25, 0]).pair(shell([[-2.6, 1.3, 1.5], [-1.2, 1.2, 1.35], [.4, .85, 1.0]], 1.5, .18), B, [1.75, 0, 0], [0, 1.57, .06]).add(shell([[-1.9, 1.6, 1.1], [-.6, 1.5, 1.1], [.4, 1.2, .9]], 1.9, .18), T, [0, 0, -.5], [0, Math.PI, 0]),
    head: new Parts().add(cyl(.5, .62, .8, 10), K, [0, 0, 0]).add(shell([[.3, .85, 1.0], [.8, 1.15, 1.25], [1.5, 1.2, 1.25], [2.05, .95, .95], [2.3, .35, .4]], 6.28, .2, 20), B).add(shell([[.84, 1.28, 1.4], [1.36, 1.3, 1.4]], 2.8, .16, 14), K).add(shell([[1.36, 1.38, 1.62], [1.62, 1.28, 1.42]], 2.9, .2, 14), T).add(shell([[.35, .8, 1.15], [.8, .95, 1.4]], 1.4, .2, 6), D).add(drum(.48, .5), T, [1.3, 1.2, -.2], [0, 0, 1.57]).add(plate(.14, .3, 3.8, { b: .04 }), Y, [1.55, 1.75, -1.9], [.35, 0, 0]).light(shell([[1.0, 1.33, 1.45], [1.2, 1.33, 1.45]], 2.3, .05, 14), eye),
    haR: heronHand(), haL: heronHand(), elR: heronForearm(), elL: heronForearm(),
  };
  for (const s of ['R', 'L']) {
    const k = s === 'R' ? -1 : 1, c1 = k > 0 ? T : B, c2 = k > 0 ? B : T;
    const sh = new Parts().add(bone('sh' + s, 1.05), F).add(drum(.85, 1.5), K, [0, 0, 0], [0, 0, 1.57]).add(shell([[-2.6, .78, .82], [-1.6, .95, 1.0], [-1.0, .8, .85]], 3.6, .16), D, [0, 0, 0], [0, k * 1.57, 0]);
    sh.add(shell([[-1.05, 1.75, 1.75], [-.1, 1.8, 1.8], [.8, 1.5, 1.5], [1.4, .8, .8], [1.55, .2, .2]], 3.7, .2, 14), c1, [k * .25, .1, 0], [0, k * 1.57, 0]).add(shell([[-2.0, 1.75, 1.75], [-1.0, 2.0, 2.0], [-.3, 2.02, 2.02]], 2.3, .18, 10), c2, [k * .25, .1, 0], [0, k * 1.57, 0]).add(shell([[.25, 1.9, 1.9], [.55, 1.8, 1.8]], 3.3, .16, 12), Y, [k * .25, .1, 0], [0, k * 1.57, 0]); parts['sh' + s] = sh.build();
    const th = new Parts().add(bone('hip' + s, 1.1, thigh / 4), F).add(drum(.85, 1.5), K, [0, 0, 0], [0, 0, 1.57]).add(shell([[-3.7, .95, 1.0], [-2.4, 1.15, 1.2], [-.9, 1.1, 1.15], [-.4, .9, .95]], 3.5, .18, 12), B).add(shell([[-3.0, 1.2, 1.25], [-1.9, 1.32, 1.36], [-1.3, 1.25, 1.3]], 1.2, .14, 6), T, [0, 0, 0], [0, k * .9, 0]); ram(th, .4, -.9, -1.0, 3.1, .17); ram(th, -.4, -.9, -1.0, 3.1, .17); parts['hip' + s] = th.build();
    const kn = new Parts().add(bone('knee' + s, 1.1, shin / 3.7), F).add(drum(.85, 1.7), K, [0, 0, 0], [0, 0, 1.57]).add(drum(.45, 1.86), Y, [0, 0, 0], [0, 0, 1.57]).add(shell([[-4.1, 1.15, 1.2], [-3.0, 1.2, 1.35], [-1.6, 1.12, 1.32], [-.7, .95, 1.1]], 3.3, .18, 12), T);
    kn.add(shell([[-3.4, .35, 1.45], [-2.0, .62, 1.62], [-.6, .75, 1.55], [.35, .7, 1.35], [.85, .4, 1.1]], 2.0, .18, 6), B).add(shell([[-3.6, 1.2, 1.35], [-2.2, 1.35, 1.6], [-1.0, .95, 1.1]], 1.7, .16, 8), B, [0, 0, -.1], [0, Math.PI, 0]).add(plate(.32, 3, 1.1, { b: .12, tz: .4 }), Y, [k * 1.22, -2.3, -.6]); ram(kn, .55, -.3, -.85, 3.4, .15); ram(kn, -.55, -.3, -.85, 3.4, .15); parts['knee' + s] = kn.build();
    parts['foot' + s] = new Parts().add(drum(.6, 1.5), K, [0, .1, 0], [0, 0, 1.57]).pair(plate(.85, .85, 2.6, { b: .25, tz: .75, sz: -.25 }), D, [.48, -.38, 1.7]).add(plate(1.7, .85, 2, { b: .25 }), D, [0, -.38, .1]).add(shell([[-.5, 1.15, 1.75], [.1, 1.05, 1.5], [.6, .8, .95]], 2.6, .2, 10), B, [0, 0, .3]).add(plate(1.2, .75, 1.3, { b: .2, tz: .7 }), T, [0, -.42, -1.6]).build();
  }
  for (const n in parts) if (parts[n] instanceof Parts) parts[n] = parts[n].build();
  const rig = new Rig(parts, .95, { thigh, shin }); rig.blade = beamBlade(); rig.j.haR.add(rig.blade); rig.rifle = rifle(); rig.j.haR.add(rig.rifle);
  rig.shield = shield(); rig.shield.position.set(1.45, -1.8, 0); rig.shield.rotation.y = Math.PI / 2; rig.j.elL.add(rig.shield); return rig;
}

// ---------------------------------------------------------------- THRESHER (opponent)
export function makeThresher() {
  if (custom.enemy) return customEnemy(custom.enemy);
  const O = '#8e2f35', C = '#3a3336', V = '#5fa08a', I = '#211c22', S = '#b9a48c', Q = '#5e2230', F = '#5c5358';
  const eye = glow('#9dffb0', 2), fire = glow('#ff7a2a', 1.7), edge = glow('#ff9a45', 1.5), joint = glow('#ffcf6a', 1.8);
  const pel = new Parts().add(bone('pelvis', 1.35), F).add(drum(2.1, 1.6), C, [0, .1, 0]); // apron of lapped plates all the way round
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; for (let r = 0; r < 3; r++) pel.add(shell([[-1.35 - r * .95, 2.75 + r * .34, 2.45 + r * .32], [-.35 - r * .95, 2.6 + r * .34, 2.3 + r * .32]], .6, .16, 3), (i + r) % 2 ? C : O, [0, .2, 0], [0, a, 0]); }
  const tor = new Parts().add(bone('torso', 1.25), F).add(drum(1.8, 1.1), F, [0, 0, 0]).add(drum(2.0, .9), I, [0, .8, 0]).add(drum(2.25, .8), C, [0, 1.6, 0]);
  tor.add(shell([[1.9, 2.3, 2.0], [2.8, 3.1, 2.6], [4.1, 3.3, 2.7], [5.2, 2.6, 2.1], [5.8, 1.5, 1.3]], 6.28, .35, 24), O).add(shell([[2.0, 2.5, 2.2], [2.35, 2.95, 2.5]], 6.28, .3, 22), S)
    .add(drum(1.5, .8, 20), I, [0, 3.6, 2.5], [1.57, 0, 0]).add(new THREE.TorusGeometry(1.45, .2, 8, 22), S, [0, 3.6, 2.85]).add(shell([[4.9, 2.3, 2.1], [5.6, 2.2, 2.0], [6.2, 1.8, 1.65]], 4.6, .25, 16), Q);
  for (let i = 0; i < 5; i++) { const y = (i - 2) * .46, w = 2 * Math.sqrt(1.2 * 1.2 - y * y); tor.light(new THREE.BoxGeometry(w, .2, .1), fire, [0, 3.6 + y, 2.93]); } for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; tor.add(cyl(.11, .11, .3, 6), I, [Math.cos(a) * 1.45, 3.6 + Math.sin(a) * 1.45, 3.05], [1.57, 0, 0]); }
  tor.add(hose([[1.7, 1.6, 1.5], [2.7, 1.9, 1.7], [3.2, 2.9, 1.2], [2.8, 3.6, -.4], [1.8, 4, -2.4]], .26), I).add(hose([[1.7, 1.6, 1.5], [2.7, 1.9, 1.7], [3.2, 2.9, 1.2], [2.8, 3.6, -.4], [1.8, 4, -2.4]].map(([x, y, z]) => [-x, y, z]), .26), I).add(hose([[1.3, 1.4, 1.7], [2.2, 1.4, 2.0], [2.9, 2.2, 1.7], [2.9, 3.0, .2]], .2), V).add(hose([[1.3, 1.4, 1.7], [2.2, 1.4, 2.0], [2.9, 2.2, 1.7], [2.9, 3.0, .2]].map(([x, y, z]) => [-x, y, z]), .2), V);
  tor.add(plate(4.2, 3.4, 2, { b: .6 }), C, [0, 3.8, -2.8]); for (const [x, h] of [[-1.4, 5], [0, 6.2], [1.4, 4.4]]) { tor.add(cyl(.42, .55, h, 12), V, [x, 5.6, -3.5], [-.22, 0, 0]).light(new THREE.CircleGeometry(.38, 10), fire, [x, 5.6 + h / 2 * .97, -3.52 - h * .11], [-1.79, 0, 0]); for (const q of [.12, .34]) tor.add(new THREE.TorusGeometry(.5, .09, 6, 14), S, [x, 5.6 + h * q, -3.5 - h * q * .22], [1.35, 0, 0]); }
  const hd = new Parts().add(cyl(.95, 1.3, .8, 14), I, [0, .1, 0]).add(cyl(.95, 1.1, 2, 14), C, [0, 1.3, .1]).add(shell([[2.2, 1.5, 1.5], [2.5, 1.2, 1.2], [2.95, .7, .7], [3.15, .3, .3]], 6.28, .2, 18), O, [0, 0, .1]).add(drum(.25, .6, 10), V, [0, 3.3, .1]).add(shell([[.15, 1.6, 1.6], [.6, 1.45, 1.45]], 6.28, .3, 18), Q, [0, 0, .1]); // lantern head
  for (const a of [-.55, 0, .55]) hd.light(new THREE.BoxGeometry(.17, 1.35, .12), eye, [Math.sin(a) * 1.13, 1.35, Math.cos(a) * 1.13 + .1], [0, a, 0]); for (let i = 0; i < 11; i++) { const a = -.85 + i * .5712; hd.add(cyl(.09, .09, 1.9, 6), S, [Math.sin(a) * 1.32, 1.4, Math.cos(a) * 1.32 + .1]); }
  const parts = { pelvis: pel.build(), torso: tor.build(), head: hd.build() }, pads = {}, joints = {};
  for (const s of ['R', 'L']) {
    const k = s === 'R' ? -1 : 1, pad = new Parts(); // lapped, curved pauldron; comes off in the first break and bares the frame
    for (let i = 0; i < 5; i++) pad.add(shell([[-.55, 2.15 - i * .06, 2.3 - i * .06], [.25, 2.0 - i * .06, 2.15 - i * .06], [.6, 1.75, 1.9]], 2.75, .2, 12), i % 2 ? S : O, [k * (-.1 + i * .16), 1.35 - i * .72, 0], [0, k * 1.57, 0]);
    pad.add(shell([[1.2, 1.9, 2.05], [1.9, 1.3, 1.4], [2.2, .4, .5]], 3.6, .22, 12), Q, [0, .1, 0], [0, k * 1.57, 0]);
    const sg = new Parts().add(bone('sh' + s, 1.45), F).add(drum(1.05, 1.9), I, [0, 0, 0], [0, 0, 1.57]).add(shell([[-2.9, 1.05, 1.1], [-2.0, 1.2, 1.25], [-1.5, 1.05, 1.1]], 4, .18), C, [0, 0, 0], [0, k * 1.57, 0]); ram(sg, 0, -.4, -.95, 2.4, .17); const sh = sg.build(); pads[s] = pad.build(); sh.add(pads[s]);
    joints[s] = new THREE.Mesh(new THREE.TorusGeometry(1.05, .28, 8, 18), joint); joints[s].rotation.y = 1.57; joints[s].position.x = k * -.3; joints[s].visible = false; sh.add(joints[s]); parts['sh' + s] = sh;
    const el = new Parts().add(bone('el' + s, 1.4), F).add(drum(.9, 1.8), I, [0, 0, 0], [0, 0, 1.57]).add(shell([[-3.0, 1.1, 1.2], [-2.0, 1.4, 1.5], [-1.0, 1.3, 1.4], [-.6, 1.05, 1.1]], 4.6, .2, 14), O, [0, 0, 0], [0, k * 1.57, 0]).add(shell([[-3.1, 1.25, 1.35], [-2.7, 1.38, 1.48]], 6.28, .3, 16), S);
    if (s === 'L') { for (let i = 0; i < 5; i++) el.add(cyl(.19, .19, 1.8, 9), I, [(i - 2) * .44, -2.6, 1.55 - Math.abs(i - 2) * .14]).add(cyl(.24, .24, .3, 9), S, [(i - 2) * .44, -3.35, 1.55 - Math.abs(i - 2) * .14]); el.add(drum(1.05, 1.1, 18), V, [1.45, -1.4, 0], [0, 0, 1.57]).add(drum(.5, 1.3, 12), I, [1.45, -1.4, 0], [0, 0, 1.57]).add(hose([[1.6, -2.3, .4], [1.2, -3, .8], [.6, -3.5, .6]], .16), I); }
    else el.add(plate(.7, 2.3, 1.3, { b: .2, tz: .7 }), V, [-1.45, -1.5, 0]).add(hose([[-1.2, -.4, -.9], [-1.5, -1.4, -1.3], [-.9, -2.6, -1.2]], .18), I); parts['el' + s] = el.build();
    const ha = new Parts().add(plate(1.35, 1.1, 1.3, { b: .28 }), C, [0, -.1, 0]).add(plate(1.42, .6, .8, { b: .18 }), O, [0, .1, -.45]); for (let i = 0; i < 4; i++) ha.add(plate(.75, .27, .42, { b: .09 }), I, [-.2, -.55 + i * .31, .8]).add(plate(.4, .27, .5, { b: .09 }), F, [.42, -.55 + i * .31, .7]); parts['ha' + s] = ha.build();
    const th = new Parts().add(bone('hip' + s, 1.4), F).add(drum(1.05, 1.8), I, [0, 0, 0], [0, 0, 1.57]).add(shell([[-3.5, 1.3, 1.35], [-2.2, 1.5, 1.55], [-.8, 1.35, 1.4]], 3.8, .2, 12), C); ram(th, .5, -.9, -1.25, 2.8, .2); ram(th, -.5, -.9, -1.25, 2.8, .2); parts['hip' + s] = th.build();
    const kn = new Parts().add(bone('knee' + s, 1.4), F).add(drum(1.05, 2.1), I, [0, 0, 0], [0, 0, 1.57]).add(shell([[-3.9, 2.15, 2.3], [-3.0, 2.0, 2.15], [-1.6, 1.5, 1.6], [-.8, 1.25, 1.35]], 5.2, .22, 18), O).add(shell([[-3.75, 2.28, 2.42], [-3.3, 2.2, 2.34]], 5.2, .2, 18), S).add(shell([[-1.9, 1.5, 2.0], [-.4, 1.55, 2.0], [.5, 1.2, 1.6], [.9, .6, 1.0]], 2.0, .22, 10), S).add(drum(.4, .4, 12), Q, [0, -.3, 1.98], [1.57, 0, 0]).pair(cyl(.24, .3, 1.6, 9), V, [.6, -1.6, -1.75], [.25, 0, 0]); parts['knee' + s] = kn.build();
    parts['foot' + s] = new Parts().add(drum(1.65, .75, 18), C, [0, -.42, 0]).add(plate(2.7, .85, 3, { b: .35, tx: .8, tz: .75 }), C, [0, -.38, 1.4]).add(plate(.8, .7, 1.5, { b: .2, tz: .6 }), S, [0, -.42, 3.0]).pair(plate(.75, .65, 1.5, { b: .2, tz: .6 }), S, [.95, -.45, 2.7], [0, .2, 0]).build();
  }
  const rig = new Rig(parts, 1.08, { shX: 4.2 }); Object.assign(rig, { pads, joints, eye, fire, edge });
  rig.cleaver = cleaver(edge); rig.j.haR.add(rig.cleaver); return rig;
}
// furnace cleaver: broad hooked slab with a glowing edge (cutting side = -Y)
function cleaver(edge) {
  const C = '#3a3336', V = '#5fa08a', I = '#211c22';
  const prof = [[-.35, .5], [.5, 1.1], [.8, 6], [1.3, 9.6], [-.2, 11.2], [-1.5, 9.4], [-1.05, 7.6], [-1.2, 2], [-.6, .9]], sl = (a, b, w) => hull([...a, ...b].flatMap(([y, z]) => [[-w, y, z], [w, y, z]]));
  const cl = new Parts().add(cyl(.28, .3, 3, 8), C, [0, 0, -.3], [1.57, 0, 0]).add(plate(1, 2.2, .5, { b: .12 }), V, [0, 0, 1]).add(sl([[.8, 1.2], [1.0, 6], [-.4, 6], [-.4, 1.2]], [], .24), '#4c4144').add(sl([[1.0, 5.8], [1.5, 9.8], [0, 11.4], [-.4, 5.8]], [], .24), '#4c4144').add(cyl(.45, .45, .6, 10), I, [0, .4, 3.2], [0, 0, 1.57]);
  cl.light(sl([[-.4, 1.4], [-.4, 6], [-1.0, 5.6], [-.95, 1.9]], [], .13), edge).light(sl([[-.45, 5.8], [0, 11.4], [-.9, 10.8], [-1.3, 9.2], [-1.0, 5.6]], [], .13), edge);
  return cl.build();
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
