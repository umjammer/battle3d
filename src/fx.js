// Toon smoke (opaque, dissolving), glowing sparks, beams, bullets, rings, blade trails, loose debris.
import * as THREE from 'three';
import { rand, clamp } from './util.js';

class Particles {
  constructor(scene, max, additive) {
    this.max = max; this.add_ = additive; this.list = []; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.a = { p: at('iP', 3), d: at('iD', 4), c: at('iC', 3), v: at('iV', 3) }; g.instanceCount = 0; this.g = g;
    this.mat = new THREE.ShaderMaterial({ transparent: additive, depthWrite: !additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 iP,iC,iV; attribute vec4 iD; varying vec2 u; varying vec3 c; varying vec2 k; varying float seed;
        void main(){ u=position.xy; c=iC; k=vec2(iD.y,iD.z); seed=iD.w; vec4 mv=viewMatrix*vec4(iP,1.); ${additive ? `
          vec3 vv=mat3(viewMatrix)*iV; float l=length(vv.xy); vec2 ax=l>.01?vv.xy/l:vec2(0,1); vec2 q=vec2(-ax.y,ax.x)*position.x*iD.x+ax*position.y*(iD.x+l*.5); mv.xy+=q; k.y*=smoothstep(3.,22.,-mv.z);`
          : `float s=sin(seed*6.+k.x),co=cos(seed*6.+k.x); mv.xy+=mat2(co,s,-s,co)*position.xy*iD.x; u=mat2(co,s,-s,co)*u;`}
          gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 u; varying vec3 c; varying vec2 k; varying float seed;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ ${additive ? `float r=length(u); float a=smoothstep(1.,0.,r); a=a*a*2.; gl_FragColor=vec4(c*a*k.y,a*k.y);`
          : `float a=atan(u.y,u.x), r=length(u); float lob=.80+.13*sin(a*5.+seed*40.)*sin(a*3.+seed*9.); if(r>lob) discard;
             float dn=n(u*2.6+seed*50.)*.7+n(u*6.+seed*20.)*.3; if(dn<k.x*1.15-.12) discard;
             float l=dot(u,vec2(-.55,.8)); float t=step(-.12,l+(dn-.5)*.5); vec3 col=c*mix(.68,1.,t); col=mix(col,c*1.12,step(.42,l)); if(r>lob-.045) col=c*.5; gl_FragColor=vec4(col,1.);`} }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 5 : 1; scene.add(this.mesh);
  }
  spawn(p, v, size, life, color, o = {}) { if (this.list.length >= this.max) this.list.shift(); this.list.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, size, grow: o.grow ?? 0, life, t: 0, c: color, drag: o.drag ?? 1, g: o.g ?? 0, seed: Math.random(), delay: o.delay || 0 }); }
  update(dt) {
    let n = 0; const { p, d, c, v } = this.a; this.list = this.list.filter(q => (q.delay > 0 ? (q.delay -= dt, true) : (q.t += dt) < q.life));
    for (const q of this.list) { if (q.delay > 0) continue; const f = Math.exp(-q.drag * dt); q.vx *= f; q.vz *= f; q.vy = q.vy * f - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const k = q.t / q.life;
      p.setXYZ(n, q.x, q.y, q.z); d.setXYZW(n, q.size + q.grow * Math.sqrt(k), k, 1 - k * k, q.seed); c.setXYZ(n, q.c.r, q.c.g, q.c.b); v.setXYZ(n, q.vx * .06, q.vy * .06, q.vz * .06); n++; }
    this.g.instanceCount = n; for (const a of [p, d, c, v]) a.needsUpdate = true;
  }
}
const C = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
const SAND = C('#e5b27c'), SMOKE = C('#6b5a5c'), FIRE = [C('#fff1c0', 1.2), C('#ffb347'), C('#e8622c'), C('#6b4a4c')], SPARK = C('#ffc070', 2.2), ARC = C('#a893ff', 2.4), BEAM = C('#ffb060', 2);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Trail {
  constructor(parent, color, n = 22) {
    this.n = n; this.s = []; this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 6); this.al = new Float32Array(n * 2); this.g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.g.setAttribute('al', new THREE.BufferAttribute(this.al, 1));
    const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); this.g.setIndex(ix);
    this.m = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: C(color, 1.1) } }, vertexShader: `attribute float al; varying float a; varying float e; void main(){ a=al; e=float(gl_VertexID%2); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `uniform vec3 c; varying float a,e; void main(){ float k=smoothstep(.0,.2,a-(1.-e)*.35); gl_FragColor=vec4(mix(c,vec3(1.6,1.5,1.3),step(.93,e))*k*(.35+.65*a),k*a); }` }));
    this.m.frustumCulled = false; parent.add(this.m);
  }
  push(a, b) { this.s.unshift([a.clone(), b.clone(), 1]); if (this.s.length > this.n) this.s.pop(); }
  update(dt, life = .2) {
    for (const q of this.s) q[2] -= dt / life; this.s = this.s.filter(q => q[2] > 0); this.m.visible = this.s.length > 1; if (!this.m.visible) return;
    for (let i = 0; i < this.n; i++) { const q = this.s[Math.min(i, this.s.length - 1)]; q[0].toArray(this.pos, i * 6); q[1].toArray(this.pos, i * 6 + 3); this.al[i * 2] = this.al[i * 2 + 1] = i < this.s.length ? q[2] : 0; }
    this.g.attributes.position.needsUpdate = this.g.attributes.al.needsUpdate = true;
  }
}

export class FX {
  shots = []; rings = []; debris = []; marks = [];
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.puff = new Particles(scene, 1100, false); this.spk = new Particles(scene, 1200, true);
    this.beamCore = new THREE.CylinderGeometry(.32, .32, 1, 8).rotateX(Math.PI / 2); this.ringG = new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2);
    this.coreM = new THREE.MeshBasicMaterial({ color: C('#fff4d8', 2.5), fog: false }); this.outM = new THREE.MeshBasicMaterial({ color: C('#ff9a3c', 1.4), transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); this.bulM = new THREE.MeshBasicMaterial({ color: C('#ffe08a', 2), fog: false }); this.ebulM = new THREE.MeshBasicMaterial({ color: C('#9dffb0', 2), fog: false });
    this.markM = new THREE.MeshBasicMaterial({ color: '#5a2f2c', transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    this.light = new THREE.PointLight('#ffb060', 0, 120, 1.4); scene.add(this.light);
  }
  flash(p, k = 1, color = '#ffb060') { this.light.position.copy(p); this.light.color.set(color); this.light.intensity = 420 * k; }
  dust(p, n = 8, size = 3, sp = 9, up = 3) { for (let i = 0; i < n; i++) { const a = rand(6.283), s = rand(.4, 1) * sp; this.puff.spawn(V(p.x + Math.cos(a) * size * .5, p.y + rand(size * .3), p.z + Math.sin(a) * size * .5), V(Math.cos(a) * s, rand(up), Math.sin(a) * s), size * rand(.4, .8), rand(.6, 1.5), SAND, { grow: size * .9, drag: 2.2 }); } }
  sparks(p, n = 16, sp = 40, c = SPARK, dir) { for (let i = 0; i < n; i++) { const v = V(rand(-1, 1), rand(-.6, 1), rand(-1, 1)).normalize().multiplyScalar(rand(.3, 1) * sp); if (dir) v.addScaledVector(dir, sp * .6); this.spk.spawn(p, v, rand(.12, .34), rand(.2, .7), c, { g: 45, drag: 1.4 }); } if (n > 20) this.spk.spawn(p, V(), 2.6, .09, c, {}); }
  arcs(p, r = 3, n = 5) { for (let i = 0; i < n; i++) this.spk.spawn(V(p.x + rand(-r, r), p.y + rand(-r, r), p.z + rand(-r, r)), V(rand(-60, 60), rand(-60, 60), rand(-60, 60)), .16, .1, ARC, {}); }
  boom(p, s = 1) {
    this.flash(p, s); this.spk.spawn(p, V(), 8 * s, .12, C('#fff0c8', 2)); this.sparks(p, 26 * s, 60);
    for (let i = 0; i < 16 * s; i++) { const v = V(rand(-1, 1), rand(-.3, 1), rand(-1, 1)).normalize().multiplyScalar(rand(6, 22) * s); this.puff.spawn(p, v, rand(1.2, 2.6) * s, rand(.3, .6), FIRE[i % 3], { grow: 3 * s, drag: 3 }); this.puff.spawn(p, v.multiplyScalar(.7), rand(1.5, 3) * s, rand(.8, 1.7), SMOKE, { grow: 4 * s, drag: 2, g: -4, delay: rand(.08, .25) }); }
  }
  smoke(p, s = 1) { this.puff.spawn(p, V(rand(-2, 2), rand(5, 9), rand(-2, 2)), rand(.6, 1.2) * s, rand(.9, 1.7), SMOKE, { grow: 2.6 * s, drag: .6 }); }
  jet(p, d, k = 1) { this.spk.spawn(p, d.clone().multiplyScalar(30).add(V(rand(-3, 3), rand(-3, 3), rand(-3, 3))), .8 * k, .16, C('#7fdcff', 1.4), {}); }
  ring(p, r = 20, life = .5, color = '#fff0d0') { const m = new THREE.Mesh(this.ringG, new THREE.MeshBasicMaterial({ color: C(color, 1.4), transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.copy(p); this.scene.add(m); this.rings.push({ m, r, life, t: 0 }); return m; }
  mark(p, s) { const m = new THREE.Mesh(this.markG ||= new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), this.markM); const h = (x, z) => this.world.floor(x, z, p.y + 3), e = 2; m.position.set(p.x, h(p.x, p.z) + .15, p.z); m.quaternion.setFromUnitVectors(V(0, 1, 0), V(h(p.x - e, p.z) - h(p.x + e, p.z), 2 * e, h(p.x, p.z - e) - h(p.x, p.z + e)).normalize()); m.scale.setScalar(s); this.scene.add(m); this.marks.push(m); if (this.marks.length > 140) this.scene.remove(this.marks.shift()); }
  /** kind: beam | bullet | ebullet. onHit(point) is consulted through game.testShot */
  shoot(kind, from, dir, speed, owner, dmg) {
    const g = new THREE.Group(); if (kind === 'beam') { const a = new THREE.Mesh(this.beamCore, this.coreM), b = new THREE.Mesh(this.beamCore, this.outM); a.scale.set(1, 1, 46); b.scale.set(3, 3, 52); g.add(a, b); } else { const a = new THREE.Mesh(this.beamCore, kind === 'bullet' ? this.bulM : this.ebulM); a.scale.set(.6, .6, 7); g.add(a); }
    g.position.copy(from); g.lookAt(from.clone().add(dir)); this.scene.add(g); const s = { g, p: from.clone(), v: dir.clone().multiplyScalar(speed), owner, dmg, kind, life: 1100 / speed }; this.shots.push(s); return s;
  }
  toss(obj, vel, spin, onLand) { this.scene.attach(obj); this.debris.push({ o: obj, v: vel, s: spin, t: 0, n: 0, onLand }); }
  clear() { for (const s of this.shots) this.scene.remove(s.g); for (const d of this.debris) this.scene.remove(d.o); for (const m of this.marks) this.scene.remove(m); for (const r of this.rings) this.scene.remove(r.m); this.shots = []; this.debris = []; this.marks = []; this.rings = []; this.puff.list = []; this.spk.list = []; }
  update(dt, test) {
    this.light.intensity *= Math.exp(-14 * dt); this.puff.update(dt); this.spk.update(dt);
    this.shots = this.shots.filter(s => {
      const step = s.v.length() * dt, n = Math.max(1, Math.ceil(step / 3)), d = s.v.clone().multiplyScalar(dt / n); s.life -= dt; let dead = s.life <= 0;
      for (let i = 0; i < n && !dead; i++) { s.p.add(d); if (test(s)) dead = true; else if (this.world.solid(s.p)) { dead = true; if (s.kind === 'beam') { this.boom(s.p, .45); this.mark(s.p, 3); this.world.crushNear(s.p.x, s.p.z, 2); } else if (Math.random() < .6) this.dust(s.p, 2, 1.6, 4, 9); } }
      s.g.position.copy(s.p); if (dead) this.scene.remove(s.g); return !dead; });
    this.rings = this.rings.filter(r => { r.t += dt; const k = r.t / r.life; r.m.scale.setScalar(.1 + r.r * (1 - (1 - k) ** 3)); r.m.material.opacity = 1 - k; if (k >= 1) { this.scene.remove(r.m); r.m.material.dispose(); } return k < 1; });
    for (const d of this.debris) { if (d.done) { if (d.smoke && Math.random() < dt * 5) this.smoke(d.o.position, .8); continue; } d.t += dt; d.v.y -= 30 * dt; d.o.position.addScaledVector(d.v, dt); d.o.rotation.x += d.s.x * dt; d.o.rotation.y += d.s.y * dt; d.o.rotation.z += d.s.z * dt;
      const h = this.world.floor(d.o.position.x, d.o.position.z, d.o.position.y) + 1; if (d.o.position.y < h && d.v.y < 0) { d.o.position.y = h; this.dust(d.o.position, 10, 4, 12, 7); d.onLand?.(d.n); if (d.n++ > 1 || Math.abs(d.v.y) < 6) d.done = true; d.v.multiplyScalar(.45); d.v.y = Math.abs(d.v.y) * .6; d.s.multiplyScalar(.4); } }
  }
}
export { ARC, SPARK };
