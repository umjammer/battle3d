// First-person layers: the Heron's arms (vm scene) and the cockpit interior (its own scene).
import * as THREE from 'three';
import { Parts, plate, cyl, hull, glow, toonMat, outlineMat } from './toon.js';
import { viewForearm, viewHand, rifle, shield, setShield, shieldStage, beamBlade, BLADE_LEN } from './mech.js';
import { Trail } from './fx.js';
import { clamp, damp, lerp, easeOut } from './util.js';
const v3 = a => new THREE.Vector3(...a), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);

// blade keyframes: [time 0..1, hand position, blade direction] in camera space
const CUTS = [
  [[0, [5, 1.6, -7], [.75, .75, .3]], [.38, [2.6, .6, -9], [.4, .75, -.6]], [.52, [-.6, -1, -9.6], [-.3, .3, -1]], [.68, [-4.6, -3, -8], [-.95, -.1, -.4]], [1, [-5.2, -3.6, -7.4], [-1, -.1, -.1]]],
  [[0, [-4.8, -1.6, -7], [-.95, .35, .1]], [.38, [-3, -1.4, -9], [-.75, .3, -.6]], [.52, [.4, -1.5, -9.8], [.1, .22, -1]], [.68, [4.8, -1.4, -8], [.95, .2, -.35]], [1, [5.4, -1.6, -7], [1, .25, .1]]],
  [[0, [1.8, 3.2, -7], [.15, .9, .45]], [.38, [1.2, 2.6, -9], [.08, .95, -.3]], [.52, [.2, -.4, -10], [0, .3, -1]], [.68, [-.6, -4, -9], [-.1, -.35, -1]], [1, [-.8, -4.4, -8.5], [-.15, -.5, -.9]]],
  [[0, [5.6, -1.8, -6.4], [.9, .35, .4]], [.3, [4.6, -1.4, -8.6], [.85, .3, -.4]], [.5, [0, -1.1, -10.4], [0, .16, -1]], [.7, [-5.2, -.6, -8], [-.95, .3, -.3]], [1, [-6, -.4, -7], [-1, .4, .1]]],
];
export class Arms {
  mode = 'rifle'; bits = []; stage = 0; jolt = 0; k = 1; recoil = 0; guard = 0; charge = 0; cut = -1; ct = 0; hasShield = 1; sway = new THREE.Vector2(); bob = 0;
  constructor() {
    this.scene = new THREE.Scene(); const sun = new THREE.DirectionalLight('#fff3dc', 1.95); this.sun = sun; this.scene.add(sun, sun.target, new THREE.AmbientLight('#aab6f5', 1.45));
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.r = new THREE.Group(); this.r.add(this.hand = viewHand()); this.root.add(this.r); this.hand.rotation.y = Math.PI;
    this.rifle = rifle(); this.r.add(this.rifle); this.blade = beamBlade(); this.r.add(this.blade); this.fr = viewForearm('R'); this.fl = viewForearm('L'); this.sh = shield(); this.root.add(this.fr, this.fl, this.sh); this.root.traverse(o => { o.frustumCulled = false; });
    this.trail = new Trail(this.root, '#39c8ff'); this.p = v3([4.2, -3.6, -8]); this.d = v3([0, 0, -1]); this.sp = v3([-5.5, -5, -8]); this.sq = new THREE.Euler();
    this.flash = new THREE.PointLight('#58ccff', 0, 60, 1.2); this.scene.add(this.flash); this.bl = new THREE.PointLight('#58ccff', 0, 30, 1.2); this.scene.add(this.bl);
  }
  /** Update the shield to its remaining strength; pieces that just broke tumble away. */
  shieldTo(k) {
    const st = shieldStage(k), was = this.stage || 0; this.stage = st; if (st > was) for (const c of this.sh.userData.chunks) if (was < c.userData.lostAt && st >= c.userData.lostAt) { const d = c.clone(); this.sh.updateWorldMatrix(true, false); this.root.add(d); d.applyMatrix4(this.root.matrixWorld.clone().invert().multiply(this.sh.matrixWorld)); this.bits.push({ d, v: new THREE.Vector3(Math.random() * 16 - 10, 7 + Math.random() * 8, -6 - Math.random() * 10), s: new THREE.Vector3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4), t: 0 }); }
    setShield(this.sh, st); return st > was ? st : 0;
  }
  clearBits() { for (const b of this.bits) this.root.remove(b.d); this.bits = []; }
  swing(i) { this.mode = 'saber'; this.cut = i; this.ct = 0; this.trail.s = []; }
  place(f, elbow, hand) { f.position.copy(elbow); const d = hand.clone().sub(elbow); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); f.position.copy(hand).addScaledVector(d, -3.4); }
  update(dt, s) {
    let tp, td, rate = 13; const breathe = Math.sin(s.t * 1.7) * .06; this.recoil = damp(this.recoil, 0, 9, dt); this.guard = damp(this.guard, s.guard && this.hasShield ? 1 : 0, 18, dt); this.flash.intensity *= Math.exp(-18 * dt);
    if (this.cut >= 0) { // sampled keyframes; snappy, no smoothing
      this.ct += dt / s.cutLen; const K = CUTS[this.cut], q = Math.min(1, this.ct), t = q < .3 ? q * .75 : q < .56 ? .225 + (q - .3) * 2.55 : .888 + (q - .56) * .2545; // gather, snap, hold
      let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = clamp((t - a[0]) / (b[0] - a[0])); tp = v3(a[1]).lerp(v3(b[1]), u); td = v3(a[2]).lerp(v3(b[2]), u).normalize(); rate = 45; if (this.ct >= 1) this.cut = -1;
    } else if (this.mode === 'saber') { const c = this.charge; tp = v3([lerp(4.3, 5.8, c), lerp(-3.3, -1.7, c) + breathe, lerp(-8, -6.3, c)]); td = v3([lerp(-.28, .85, c), lerp(1, .5, c), lerp(-.5, .35, c)]).normalize(); if (c > .05) { tp.x += Math.sin(s.t * 60) * .04 * c; tp.y += Math.cos(s.t * 53) * .04 * c; } if (s.lockb) { tp = v3([.8 + Math.sin(s.t * 47) * .15, -1.6, -8.5]); td = v3([-.75, .7, -.25]).normalize(); rate = 25; } }
    else { tp = v3([3.7, -3.5 + breathe + this.recoil * .5, -7.6 + this.recoil * 2]); td = v3([-.05, .02 + this.recoil * .35, -1]).normalize(); }
    if (s.boost) { tp.y -= .35; tp.x += .3; } tp.x -= this.guard * -.6; this.p.lerp(tp, 1 - Math.exp(-rate * dt)); this.d.lerp(td, 1 - Math.exp(-rate * dt)).normalize();
    this.r.position.copy(this.p); if (this.mode === 'rifle') { this.r.up.copy(UP); this.r.lookAt(this.p.clone().add(this.d).applyMatrix4(this.root.matrixWorld)); } else this.r.quaternion.setFromUnitVectors(FWD, this.d);
    this.rifle.visible = this.mode === 'rifle'; this.blade.visible = this.mode === 'saber'; this.blade.scale.z = damp(this.blade.scale.z, this.mode === 'saber' ? 1 : .05, 16, dt); this.hand.rotation.y = 0;
    this.place(this.fr, v3([5.6, -6.4, -3.4]), this.p.clone());
    this.bits = this.bits.filter(b => { b.t += dt; b.v.y -= 30 * dt; b.d.position.addScaledVector(b.v, dt); b.d.rotation.x += b.s.x * dt; b.d.rotation.y += b.s.y * dt; b.d.rotation.z += b.s.z * dt; if (b.t > 1.6) this.root.remove(b.d); return b.t <= 1.6; }); this.jolt = damp(this.jolt, 0, 9, dt);
    const g = this.guard, b = Math.max(0, this.cut >= 0 ? 1 : 0); const st = v3([lerp(-6.9, -1.9, g) - b * 1.2, lerp(-5.9, -1.9, g) + breathe - (s.boost ? .3 : 0) + (1 - this.hasShield) * -8, lerp(-9.2, -8.4, g)]); this.sp.lerp(st, 1 - Math.exp(-20 * dt)); this.sh.position.copy(this.sp); this.sh.position.z += this.jolt * 1.7; this.sh.position.y -= this.jolt * .5; this.sh.rotation.set(lerp(-.25, -.05, g), Math.PI + lerp(.75, .12, g), lerp(.25, .1, g)); this.sh.visible = this.hasShield > .5; this.sh.scale.setScalar(.82);
    this.place(this.fl, v3([-6, -7, -3]), this.sh.visible ? this.sp.clone().add(v3([0, -.4, 1.2])) : v3([-4.8, -4.4 + g * 2, -7.5]));
    if (this.cut >= 0 && this.ct > .28 && this.ct < .7) this.trail.push(this.p.clone().addScaledVector(this.d, 2), this.p.clone().addScaledVector(this.d, BLADE_LEN + 1.2)); this.trail.update(dt, .2);
    this.bl.position.copy(this.p).addScaledVector(this.d, 4); this.bl.intensity = this.mode === 'saber' ? 60 + this.charge * 160 + Math.random() * 14 : 0;
    this.sway.x = damp(this.sway.x, clamp(s.yawV * .5, -.9, .9), 7, dt); this.sway.y = damp(this.sway.y, clamp(-s.vy * .012, -.6, .6), 7, dt); this.bob = damp(this.bob, s.walk, 6, dt);
    this.root.position.set(this.sway.x + Math.sin(s.phase) * .14 * this.bob, this.sway.y - Math.abs(Math.cos(s.phase)) * .2 * this.bob + s.spring * .35, 0);
    const L = s.sun.clone().applyQuaternion(s.camQ.clone().invert()); this.sun.position.copy(L.multiplyScalar(50));
  }
}

export class Cockpit {
  constructor() {
    this.scene = new THREE.Scene(); const G = '#4a5280', K = '#1f2340', T = '#eef0fa', Y = '#e8402c', mat = this.mat = toonMat({}, .2, '#ffcf90'), inkL = outlineMat(.35, '#0c0f13');
    this.key = new THREE.DirectionalLight('#ffe2b8', 2.2); this.key.position.set(-1, 2, -1.5); this.red = new THREE.PointLight('#ff3a28', 0, 6, 1); this.red.position.set(0, .8, 0); this.scene.add(this.key, this.red, new THREE.AmbientLight('#8f9ce0', 1.3));
    this.root = new THREE.Group(); this.scene.add(this.root); const P = new Parts();
    // dashboard hood, pillars, overhead bar
    P.add(hull([[-1.7, -.72, -1.35], [1.7, -.72, -1.35], [-1.7, -1.3, -1.3], [1.7, -1.3, -1.3], [-1.6, -.86, -.8], [1.6, -.86, -.8], [-1.6, -1.3, -.6], [1.6, -1.3, -.6]]), G);
    P.add(plate(.8, .36, .1, { b: .03 }), K, [0, -.735, -1.13], [-.42, 0, 0]).pair(plate(.62, .36, .1, { b: .03 }), K, [.75, -.74, -1.08], [-.42, -.28, 0]).pair(plate(.09, 1.9, .12, { b: .02 }), G, [1.6, .05, -1.35], [-.1, 0, -.2]).pair(plate(.05, 1.8, .06, { b: .01 }), Y, [1.51, .05, -1.3], [-.1, 0, -.2]).add(plate(3.4, .14, .2, { b: .03 }), G, [0, .93, -1.35]);
    P.pair(plate(.5, .16, 1.0, { b: .04 }), T, [1.35, -.88, -.55], [0, 0, .12]); for (let i = 0; i < 6; i++) P.add(plate(.045, .03, .045, { b: .008 }), i % 3 ? '#c8c0aa' : Y, [-.42 + i * .07 + (i > 2 ? .5 : 0), -.565, -1.19], [-.4, 0, 0]);
    const body = P.build(mat, inkL); this.root.add(body);
    this.scr = [this.screen(.74, .29, 780, 290, [0, -.72, -1.07], [-.42, 0, 0]), this.screen(.55, .29, 550, 290, [-.735, -.725, -1.02], [-.42, .28, 0]), this.screen(.55, .29, 550, 290, [.735, -.725, -1.02], [-.42, -.28, 0])];
    this.lamps = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.075, .028, .02), glow('#333')); m.position.set(-.16 + i * .1, -.562, -1.2); this.root.add(m); this.lamps.push(m); }
    this.sticks = [-1, 1].map(s => { const g = new THREE.Group(), q = new Parts().add(cyl(.028, .035, .3, 8), K, [0, .1, 0]).add(plate(.075, .17, .085, { b: .02 }), '#2a2f36', [0, .3, 0]).add(cyl(.018, .018, .03, 8), '#d2452f', [0, .4, 0]); // gloved hand
      q.add(plate(.12, .13, .13, { b: .035 }), '#f0f2fa', [s * .02, .29, .035]); for (let i = 0; i < 4; i++) q.add(plate(.1, .032, .05, { b: .012 }), '#cfd4ea', [0, .24 + i * .036, -.05]); q.add(plate(.035, .1, .04, { b: .012 }), '#cfd4ea', [-s * .05, .36, .0], [0, 0, s * .5]).add(cyl(.058, .085, .4, 9), '#26305e', [s * .07, .2, .24], [1.25, 0, -s * .25]).add(cyl(.068, .07, .07, 9), '#e8402c', [s * .035, .265, .1], [1.25, 0, -s * .25]);
      g.add(q.build(mat, inkL)); g.position.set(s * .78, -1.12, -.8); this.root.add(g); return g; });
  }
  screen(w, h, W, H, p, r) { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(...p); m.rotation.set(...r); m.position.z += .02; this.root.add(m); return { g: c.getContext('2d'), t, W, H }; }
  update(dt, s) {
    const R = this.root; R.position.x = damp(R.position.x, clamp(-s.yawV * .012, -.03, .03), 8, dt); R.position.y = damp(R.position.y, .1 + clamp(-s.vy * .0009, -.035, .035) - Math.abs(Math.cos(s.phase)) * .008 * s.walk + s.spring * .03 + (Math.random() - .5) * s.rattle * .02, 20, dt); R.position.z = damp(R.position.z, s.boost ? .05 : 0, 6, dt); R.rotation.z = damp(R.rotation.z, clamp(s.roll * .5, -.05, .05), 8, dt);
    const [a, b] = this.sticks, i = s.input; a.rotation.set(damp(a.rotation.x, -i.my * .3, 14, dt), 0, damp(a.rotation.z, -i.mx * .3, 14, dt)); b.rotation.set(damp(b.rotation.x, i.ly * .3 + (i.down('slash') ? -.25 : 0), 14, dt), 0, damp(b.rotation.z, -i.lx * .3, 14, dt));
    const al = s.danger ? .5 + .5 * Math.sin(s.t * 9) : 0; this.red.intensity = al * 3.5; const col = [s.locked ? '#5ff0d0' : '#22383a', s.warn ? '#ff4a30' : '#3a2422', s.boostLow ? '#ffb347' : '#3a3020', s.shieldOk ? '#5ff0d0' : '#ff4a30', s.open ? '#ffe08a' : '#3a3020']; this.lamps.forEach((m, k) => m.material.color.set(col[k]).multiplyScalar(1.3));
  }
}
