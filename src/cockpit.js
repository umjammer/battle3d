// First-person layers: the Heron's arms (vm scene) and the cockpit interior (its own scene).
import * as THREE from 'three';
import { Parts, plate, cyl, hull, glow, toonMat, outlineMat } from './toon.js';
import { viewForearm, viewHand, rifle, shield, setShield, shieldStage, beamBlade, cleaver, BLADE_LEN } from './mech.js';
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
  mode = 'rifle'; bits = []; stage = 0; jolt = 0; k = 1; recoil = 0; guard = 0; charge = 0; cut = -1; ct = 0; hasShield = 1; reach = 0; lift = 0; sway = new THREE.Vector2(); bob = 0;
  constructor() {
    this.scene = new THREE.Scene(); const sun = new THREE.DirectionalLight('#fff3dc', 1.95); this.sun = sun; this.scene.add(sun, sun.target, new THREE.AmbientLight('#aab6f5', 1.45));
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.r = new THREE.Group(); this.root.add(this.r); const none = () => { const g = new THREE.Group(); g.userData = { chunks: [], cracks: g }; return g; };
    const kit = (id, gun, blade, sh, trail) => { const fl = viewForearm('L', id), fr = viewForearm('R', id); if (id === 'thresher') { const h = viewHand(id, 'L'); h.position.y = -3.4; fl.add(h); } if (id === 'thresher') blade.rotation.z = 1.05; return { id, hand: viewHand(id), rifle: gun, blade, fr, fl, sh, trail: new Trail(this.root, trail) }; };
    this.kits = { heron: kit('heron', rifle(), beamBlade(), shield(), '#39c8ff'), thresher: kit('thresher', none(), cleaver(), none(), '#ff6a2a') }; for (const k of Object.values(this.kits)) { this.r.add(k.hand, k.rifle, k.blade); this.root.add(k.fr, k.fl, k.sh); } this.root.traverse(o => { o.frustumCulled = false; }); this.p = v3([4.2, -3.6, -8]); this.d = v3([0, 0, -1]); this.sp = v3([-5.5, -5, -8]); this.sq = new THREE.Euler();
    this.flash = new THREE.PointLight('#58ccff', 0, 60, 1.2); this.scene.add(this.flash); this.bl = new THREE.PointLight('#58ccff', 0, 30, 1.2); this.scene.add(this.bl);
  }
  /** Put on the arms of one machine. */
  use(id) { for (const k of Object.values(this.kits)) for (const n of ['hand', 'rifle', 'blade', 'fr', 'fl', 'sh']) k[n].visible = k.id === id; for (const k of Object.values(this.kits)) { k.trail.s = []; k.trail.update(0); } Object.assign(this, this.kits[id]); this.old = id === 'thresher'; }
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
    } else if (this.mode === 'saber') { const c = this.charge; tp = v3([lerp(4.3, 5.8, c), lerp(-3.3, -1.7, c) + breathe, lerp(-8, -6.3, c)]); td = v3([lerp(-.28, .85, c), lerp(1, .5, c), lerp(-.5, .35, c)]).normalize(); if (c > .05) { tp.x += Math.sin(s.t * 60) * .04 * c; tp.y += Math.cos(s.t * 53) * .04 * c; } if (this.old) { tp.lerp(v3([1.6, -2.2 + this.jolt, -8.8 + this.jolt * 1.6]), this.guard); td.lerp(v3([-.96, .3, -.12]), this.guard).normalize(); } if (s.lockb) { tp = v3([.8 + Math.sin(s.t * 47) * .15, -1.6, -8.5]); td = v3([-.75, .7, -.25]).normalize(); rate = 25; } }
    else { tp = v3([3.7 + s.sway[0] * 14, -3.5 + breathe + this.recoil * .6 + s.sway[1] * 14, -7.6 + this.recoil * 2.4]); td = v3([-.05 + s.sway[0], .02 + this.recoil * .38 + s.sway[1], -1]).normalize(); }
    if (s.boost) { tp.y -= .35; tp.x += .3; } if (!this.old) tp.x += this.guard * .6; tp.x -= s.gf[0] * 1.1; tp.y -= s.gf[1] * .9; tp.z += s.gf[2] * .8; this.p.lerp(tp, 1 - Math.exp(-rate * dt)); this.d.lerp(td, 1 - Math.exp(-rate * dt)).normalize();
    this.r.position.copy(this.p); if (this.mode === 'rifle') { this.r.up.copy(UP); this.r.lookAt(this.p.clone().add(this.d).applyMatrix4(this.root.matrixWorld)); } else this.r.quaternion.setFromUnitVectors(FWD, this.d);
    this.rifle.visible = this.mode === 'rifle'; this.blade.visible = this.mode === 'saber'; this.blade.scale.z = damp(this.blade.scale.z, this.mode === 'saber' ? 1 : .05, 16, dt); this.hand.rotation.y = 0;
    this.place(this.fr, v3([5.6, -6.4, -3.4]), this.p.clone());
    this.bits = this.bits.filter(b => { b.t += dt; b.v.y -= 30 * dt; b.d.position.addScaledVector(b.v, dt); b.d.rotation.x += b.s.x * dt; b.d.rotation.y += b.s.y * dt; b.d.rotation.z += b.s.z * dt; if (b.t > 1.6) this.root.remove(b.d); return b.t <= 1.6; }); this.jolt = damp(this.jolt, 0, 9, dt);
    const g = this.guard, b = Math.max(0, this.cut >= 0 ? 1 : 0); const st = v3([lerp(-6.9, -1.9, g) - b * 1.2, lerp(-5.9, -1.9, g) + breathe - (s.boost ? .3 : 0) + (1 - this.hasShield) * -8, lerp(-9.2, -8.4, g)]); this.sp.lerp(st, 1 - Math.exp(-20 * dt)); this.sh.position.copy(this.sp); this.sh.position.z += this.jolt * 1.7; this.sh.position.y -= this.jolt * .5; this.sh.rotation.set(lerp(-.25, -.05, g), Math.PI + lerp(.75, .12, g), lerp(.25, .1, g)); this.sh.visible = !this.old && this.hasShield > .5; this.sh.scale.setScalar(.82);
    this.reach = Math.max(0, this.reach - dt * 2.2); this.lift = damp(this.lift, this.reach > .4 ? 1 : 0, 16, dt); this.place(this.fl, v3([-6, -7, -3]), this.sh.visible ? this.sp.clone().add(v3([0, -.4, 1.2])) : v3([lerp(-5.2, -3.9, this.lift), lerp(-4.6 + g * 2.4, -2.9, this.lift) + breathe, lerp(-7.3, -9.6, this.lift)]));
    if (this.cut >= 0 && this.ct > .28 && this.ct < .7) this.trail.push(this.p.clone().addScaledVector(this.d, 2), this.p.clone().addScaledVector(this.d, BLADE_LEN + 1.2)); this.trail.update(dt, .2);
    this.bl.position.copy(this.p).addScaledVector(this.d, 4); this.bl.intensity = this.mode === 'saber' ? 60 + this.charge * 160 + Math.random() * 14 : 0;
    this.sway.x = damp(this.sway.x, clamp(s.yawV * .5, -.9, .9), 7, dt); this.sway.y = damp(this.sway.y, clamp(-s.vy * .012, -.6, .6), 7, dt); this.bob = damp(this.bob, s.walk, 6, dt);
    this.root.position.set(this.sway.x + Math.sin(s.phase) * .14 * this.bob, this.sway.y - Math.abs(Math.cos(s.phase)) * .2 * this.bob + s.spring * .35, 0);
    const L = s.sun.clone().applyQuaternion(s.camQ.clone().invert()); this.sun.position.copy(L.multiplyScalar(50));
  }
}

const SKIN = {
  heron: { G: '#4a5280', K: '#1f2340', T: '#eef0fa', Y: '#e8402c', key: '#ffe2b8', amb: '#8f9ce0', glove: ['#f0f2fa', '#cfd4ea', '#26305e', '#e8402c'] },
  thresher: { G: '#50544f', K: '#20222a', T: '#6f7a70', Y: '#c98a3c', key: '#ffcf96', amb: '#a88a98', glove: ['#6a4a38', '#8a6448', '#2b4a52', '#e07a32'] },
};
/** Main monitor as seen from the seat: three panels that can lose their picture. k: 0 clear .. 1 dead, b: brightness of the snow. */
const snow = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 }, b: { value: 1 }, c: { value: new THREE.Color('#8fb4d8') } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 u; uniform float t,k,b; uniform vec3 c; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
    void main(){ if(k<=.001) discard; float f=floor(t*24.), n=h(floor(u*vec2(230.,310.))+f), row=h(vec2(floor(u.y*46.),f)), roll=smoothstep(.0,.12,abs(fract(u.y*.7-t*.35)-.5)); float a=step(1.-k,row*.55+n*.25+k*.25); vec3 q=mix(vec3(.02,.03,.07),c,step(.62,n)*(.35+.4*row)*roll*b); gl_FragColor=vec4(q,max(a,step(.98,k))); }` });
export class Cockpit {
  loss = [0, 0, 0]; swing = [0, 0, 0, 0];
  constructor(id = 'heron') {
    this.old = id === 'thresher'; const s = SKIN[id], { G, K, T, Y } = s, old = this.old; this.scene = new THREE.Scene(); const mat = this.mat = toonMat({}, .2, '#ffcf90'), inkL = outlineMat(.26, '#0c0f13');
    this.key = new THREE.DirectionalLight(s.key, 2.2); this.key.position.set(-1, 2, -1.5); this.red = new THREE.PointLight('#ff3a28', 0, 6, 1); this.red.position.set(0, .8, 0); this.scene.add(this.key, this.red, this.amb = new THREE.AmbientLight(s.amb, 1.3));
    this.root = new THREE.Group(); this.scene.add(this.root); const P = new Parts();
    // dashboard hood, pillars, overhead beam, side consoles: you sit deep inside the chest
    P.add(hull([[-1.7, -.72, -1.35], [1.7, -.72, -1.35], [-1.7, -1.3, -1.3], [1.7, -1.3, -1.3], [-1.6, -.86, -.8], [1.6, -.86, -.8], [-1.6, -1.3, -.6], [1.6, -1.3, -.6]]), G);
    P.add(plate(.8, .36, .1, { b: .03 }), K, [0, -.735, -1.13], [-.42, 0, 0]).pair(plate(.62, .36, .1, { b: .03 }), K, [.75, -.74, -1.08], [-.42, -.28, 0]).pair(plate(.16, 2.1, .16, { b: .03 }), G, [1.62, .05, -1.35], [-.1, 0, -.2]).pair(plate(.05, 1.9, .06, { b: .01 }), Y, [1.5, .05, -1.27], [-.1, 0, -.2]).add(plate(3.6, .24, .3, { b: .05 }), G, [0, .97, -1.3], [.2, 0, 0]).add(plate(1.1, .1, .2, { b: .03 }), K, [0, .85, -1.22], [.2, 0, 0]);
    P.pair(plate(.5, .16, 1.0, { b: .04 }), T, [1.35, -.88, -.55], [0, 0, .12]).pair(plate(.3, .7, .5, { b: .06 }), K, [1.72, -.45, -1.0], [0, -.3, .1]); for (let i = 0; i < 6; i++) P.add(plate(.045, .03, .045, { b: .008 }), i % 3 ? '#c8c0aa' : Y, [-.42 + i * .07 + (i > 2 ? .5 : 0), -.565, -1.19], [-.4, 0, 0]);
    P.pair(plate(.41, .41, .07, { b: .03 }), K, [1.02, .47, -1.22], [.2, -.3, 0]).pair(cyl(.02, .02, .4, 6), old ? Y : G, [1.0, .8, -1.25]); // hanging screens
    if (old) { for (let i = 0; i < 9; i++) P.add(cyl(.022, .022, .03, 6), Y, [-1.2 + i * .3, .93, -1.12], [1.57, 0, 0]); P.pair(cyl(.035, .035, 1.6, 8), '#7a4a34', [1.42, .1, -1.2], [-.1, 0, -.2]).pair(cyl(.05, .05, .06, 8), Y, [1.36, -.25, -1.2], [-.1, 0, -.2]).pair(cyl(.05, .05, .06, 8), Y, [1.48, .38, -1.2], [-.1, 0, -.2]); for (const x of [-.4, .4]) P.add(cyl(.079, .087, .04, 16), Y, [x, -.515, -1.15], [1.15, 0, 0]); }
    const body = P.build(mat, inkL); this.root.add(body); body.userData.solid = false;
    this.scr = [this.screen(.74, .29, 780, 290, [0, -.72, -1.07], [-.42, 0, 0]), this.screen(.55, .29, 550, 290, [-.735, -.725, -1.02], [-.42, .28, 0]), this.screen(.55, .29, 550, 290, [.735, -.725, -1.02], [-.42, -.28, 0]), this.screen(.36, .36, 420, 420, [-1.02, .47, -1.19], [.2, .3, 0]), this.screen(.36, .36, 420, 420, [1.02, .47, -1.19], [.2, -.3, 0])];
    this.panels = [[-1.42, 1.5], [0, 1.32], [1.42, 1.5]].map(([x, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.4), snow()); m.position.set(x, 0, -1.45); m.renderOrder = -2; if (old) m.material.uniforms.c.value.set('#d8a070'); this.root.add(m); return m.material.uniforms; });
    for (const x of [-.665, .665]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(old ? .02 : .007, 2.4), new THREE.MeshBasicMaterial({ color: old ? '#1a1218' : '#0c1030', transparent: true, opacity: old ? .8 : .4, depthWrite: false })); m.position.set(x, 0, -1.44); m.renderOrder = -1; this.root.add(m); }
    if (old) { // boiler gauges, and a pair of dog tags on a chain that swings with the machine
      this.needles = [-.4, .4].map(x => { const g = new THREE.Group(); g.position.set(x, -.505, -1.13); g.scale.setScalar(.75); g.rotation.set(-.42, 0, 0); const tex = this.dial(x < 0 ? 'PRES' : 'HEAT'); g.add(new THREE.Mesh(new THREE.CircleGeometry(.095, 24), new THREE.MeshBasicMaterial({ map: tex }))); const n = new THREE.Mesh(new THREE.PlaneGeometry(.008, .085).translate(0, .034, 0), new THREE.MeshBasicMaterial({ color: '#c0222f' })); n.position.z = .004; g.add(n); this.root.add(g); return n; });
      const q = new Parts().add(cyl(.004, .004, .2, 5), '#8d93a4', [0, -.1, 0]).add(plate(.06, .1, .008, { b: .02 }), '#c3c8d4', [-.012, -.24, 0], [0, 0, .12]).add(plate(.06, .1, .008, { b: .02 }), '#a9afbe', [.02, -.25, .014], [0, 0, -.16]); this.charm = q.build(mat, inkL); this.charm.position.set(.42, .84, -1.15); this.root.add(this.charm);
    } else { // the instruction manual, open on the dashboard on day one
      const c = document.createElement('canvas'); c.width = 320; c.height = 220; const g = c.getContext('2d'); g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, 320, 220); g.fillStyle = '#d8d2c2'; g.fillRect(157, 0, 6, 220); g.fillStyle = '#26305e'; g.font = '700 18px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.fillText('PILOT MANUAL', 78, 48); g.fillRect(22, 62, 112, 3); for (let i = 0; i < 14; i++) g.fillRect(i < 7 ? 22 : 182, 84 + i % 7 * 17, 60 + (i * 37) % 54, 5); g.fillStyle = '#e8402c'; g.fillRect(182, 26, 112, 42); g.fillStyle = '#fff'; g.font = '700 22px "Helvetica Neue",Arial,sans-serif'; g.fillText('1. STAY CALM', 238, 54, 104);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.26, .18), new THREE.MeshBasicMaterial({ map: t, color: '#d5d8ea' })); m.position.set(-1.08, -.575, -1.13); m.rotation.set(-.75, .35, .16); this.root.add(m);
    }
    this.lamps = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.075, .028, .02), glow('#333')); m.position.set(-.2 + i * .1, -.562, -1.2); this.root.add(m); this.lamps.push(m); }
    const S = s.glove; this.sticks = [-1, 1].map(s => { const g = new THREE.Group(), q = new Parts().add(cyl(.028, .035, .3, 8), K, [0, .1, 0]).add(plate(.075, .17, .085, { b: .02 }), '#2a2f36', [0, .3, 0]).add(cyl(.018, .018, .03, 8), '#d2452f', [0, .4, 0]); // gloved hand
      q.add(plate(.12, .13, .13, { b: .035 }), S[0], [s * .02, .29, .035]); for (let i = 0; i < 4; i++) q.add(plate(.1, .032, .05, { b: .012 }), S[1], [0, .24 + i * .036, -.05]); q.add(plate(.035, .1, .04, { b: .012 }), S[1], [-s * .05, .36, .0], [0, 0, s * .5]).add(cyl(.058, .085, .4, 9), S[2], [s * .07, .2, .24], [1.25, 0, -s * .25]).add(cyl(.068, .07, .07, 9), S[3], [s * .035, .265, .1], [1.25, 0, -s * .25]);
      g.add(q.build(mat, inkL)); g.position.set(s * .78, -1.12, -.8); this.root.add(g); return g; });
  }
  dial(label) { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#f0e4c8'; g.fillRect(0, 0, 160, 160); g.strokeStyle = '#3a2430'; g.lineWidth = 4; for (let i = 0; i <= 10; i++) { const a = -Math.PI * 1.25 + i * Math.PI * .15; g.strokeStyle = i > 7 ? '#c0222f' : '#3a2430'; g.beginPath(); g.moveTo(80 + Math.cos(a) * 56, 80 + Math.sin(a) * 56); g.lineTo(80 + Math.cos(a) * 72, 80 + Math.sin(a) * 72); g.stroke(); } g.fillStyle = '#3a2430'; g.font = '600 22px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.fillText(label, 80, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  screen(w, h, W, H, p, r) { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(...p); m.rotation.set(...r); m.position.z += .02; this.root.add(m); return { g: c.getContext('2d'), t, W, H }; }
  update(dt, s) {
    const R = this.root, G = s.gf, rt = s.rattle * .02 + (this.old ? .0016 : .0004) * (1 + s.load * 2), jit = () => (Math.random() - .5) * rt; // the cabin is thrown about you: walk, thrust, blows, engine shake
    R.position.x = damp(R.position.x, clamp(-s.yawV * .014 - G[0] * .1, -.09, .09) + jit(), 16, dt); R.position.y = damp(R.position.y, .1 + clamp(-s.vy * .0009, -.035, .035) - G[1] * .06 - Math.abs(Math.cos(s.phase)) * .012 * s.walk + s.spring * .036 + jit(), 20, dt); R.position.z = damp(R.position.z, clamp(G[2] * .12, -.08, .1), 9, dt); R.rotation.z = damp(R.rotation.z, clamp(s.roll * .5 + G[0] * .05, -.07, .07), 9, dt); R.rotation.x = damp(R.rotation.x, clamp(-G[2] * .035, -.04, .04), 9, dt);
    // main monitor: comes up panel by panel at launch, drops out when hit, and one side dies with the armour
    this.loss = this.loss.map((v, i) => { const up = s.boot < [1.1, .5, 1.45][i] ? 1 : s.boot < [1.1, .5, 1.45][i] + .3 ? .7 : 0; const hurt = i === 1 ? 0 : s.hp < .3 && i === 0 ? (Math.sin(s.t * 1.3) > .2 ? .82 : .3) : s.hp < .5 && Math.random() < dt * .5 ? .6 : 0; return Math.max(up, hurt, damp(v, 0, 5, dt), s.loss * (i === 1 ? .32 : i === s.side ? .95 : .5) * (Math.random() * .5 + .5)); });
    this.panels.forEach((u, i) => { u.t.value = s.t + i * 3.3; u.k.value = this.loss[i]; u.b.value = s.boot < .25 ? 0 : s.boot < 2 ? .45 : 1; }); this.amb.intensity = s.boot < .25 ? .25 : 1.3; this.key.intensity = s.boot < .5 ? .2 : 2.2;
    if (this.charm) { const w = this.swing; for (const [i, a] of [[0, -G[0] * 26 - s.yawV * 5], [2, G[2] * 26]]) { w[i + 1] += (a - 46 * w[i] - 1.6 * w[i + 1]) * dt; w[i] = clamp(w[i] + w[i + 1] * dt, -1.1, 1.1); } this.charm.rotation.set(w[2], w[0] * .6, w[0]); }
    if (this.needles) [s.boostK, clamp(s.heat)].forEach((k, i) => { this.needles[i].rotation.z = damp(this.needles[i].rotation.z, 2.35 - 4.7 * (s.boot < 1.6 ? 0 : k), 7, dt) + (Math.random() - .5) * .03; });
    const [a, b] = this.sticks, i = s.input; const sh = s.nerve * .05, q = () => (Math.random() - .5) * sh; a.rotation.set(damp(a.rotation.x, -i.my * .3, 14, dt) + q(), 0, damp(a.rotation.z, -i.mx * .3, 14, dt) + q()); b.rotation.set(damp(b.rotation.x, i.ly * .3 + (i.down('slash') ? -.25 : 0), 14, dt), 0, damp(b.rotation.z, -i.lx * .3, 14, dt));
    const al = s.danger ? .5 + .5 * Math.sin(s.t * 9) : 0; this.red.intensity = al * 3.5; const col = [s.locked ? '#5ff0d0' : '#22383a', s.warn ? '#ff4a30' : '#3a2422', s.boostLow ? '#ffb347' : '#3a3020', s.shieldOk ? '#5ff0d0' : '#ff4a30', s.open ? '#ffe08a' : '#3a3020']; this.lamps.forEach((m, k) => m.material.color.set(s.boot < .6 + k * .2 ? '#15171f' : col[k]).multiplyScalar(1.3));
  }
}
