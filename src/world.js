// Desert basin under a summer sky: pale dunes, stone spires, a tiled-roof town with a shrine gate, a beached hauler, painted sky.
import * as THREE from 'three';
import { FOG, toonMat, canvasTex, Parts, plate, cyl, ink, hull } from './toon.js';
import { fbm, noise, rng, smooth, clamp } from './util.js';

export const LIMIT = 760;
export function height(x, z) {
  const r = Math.hypot(x, z);
  const dune = 1 - Math.abs(noise(x * .0085 + z * .003 + 40, z * .0055 + 9) * 2 - 1);
  let h = (fbm(x * .0032 + 7, z * .0032 + 3, 3) - .45) * 46 * smooth(60, 420, r) + dune * dune * 9 * smooth(20, 200, r) + (fbm(x * .012, z * .012, 2) - .4) * 3;
  h += smooth(LIMIT + 10, LIMIT + 330, r) * (90 + 130 * fbm(x * .006 + 90, z * .006, 3));
  return h;
}

export class World {
  colliders = []; // {x,z,r,top}
  props = []; caches = [];
  constructor(scene) {
    this.scene = scene; const r = this.r = rng(4242);
    scene.fog = new THREE.Fog(FOG.color, FOG.near, FOG.far);
    this.sunDir = new THREE.Vector3(-.55, .62, -.5).normalize();
    this.sun = new THREE.DirectionalLight('#fff3dc', 2.2); const s = this.sun.shadow;
    this.sun.castShadow = true; s.mapSize.set(4096, 4096); s.camera.left = s.camera.bottom = -170; s.camera.right = s.camera.top = 170; s.camera.near = 10; s.camera.far = 900; s.bias = -.0006; s.normalBias = .25; s.radius = 1.2;
    scene.add(this.sun, this.sun.target, new THREE.AmbientLight('#aab6f5', 1.45));
    this.sky(); this.terrain(); this.mesas(); this.town(); this.hauler(); this.scatter(); this.supply();
  }
  sky() {
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 }, sun: { value: this.sunDir }, fogC: { value: FOG.color } },
      vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 d; uniform float t; uniform vec3 sun,fogC;
        float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.07+3.1; a*=.5; } return s; }
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
          vec3 c=mix(vec3(.30,.68,.94),vec3(.02,.16,.60),smoothstep(.05,.75,y)); c=mix(fogC,c,smoothstep(0.,.2,y));
          float a=atan(v.x,v.z);
          // towering cumulus built from a wrapped cylinder projection, three flat tones
          vec2 q=vec2(cos(a),sin(a))*2.6; float base=fb(q*1.3+t*.004+8.); float top=.05+.5*smoothstep(.38,.72,base);
          vec2 cp=vec2(a*3.2*1.5+t*.01,y*9.); float puff=fb(cp+fb(cp*2.)*.6);
          float m=smoothstep(0.,.012,top*(.55+.75*puff)-y-.05); float lit=fb(cp+vec2(.32*sign(sun.x),.38)+fb(cp*2.)*.6);
          vec3 cc=mix(vec3(.56,.68,.90),vec3(1.,1.,1.),step(.02,puff-lit+.045)); cc=mix(cc,vec3(.78,.86,.97),step(y,.11+.05*puff)*.7); cc=mix(fogC,cc,smoothstep(.0,.16,y));
          c=mix(c,cc,m*step(.001,y));
          vec2 w=v.xz/(y+.18); float ci=fb(vec2(w.x*.9+t*.006,w.y*3.6)); c=mix(c,vec3(.93,.96,.97),step(.62,ci)*.45*smoothstep(.25,.5,y)*(1.-m));
          float s=dot(v,sun); c+=vec3(1.,.8,.5)*(smoothstep(.9965,.997,s)*1.6+pow(max(s,0.),60.)*.3); c=mix(min(c,vec3(.97)),c,smoothstep(.99,.9965,s));
          gl_FragColor=vec4(c,1.); }` });
    const m = this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), this.skyMat); m.renderOrder = -10; m.frustumCulled = false; this.scene.add(m);
  }
  terrain() {
    const N = 300, S = 2700, geo = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), p = geo.attributes.position, col = new Float32Array(p.count * 3);
    const A = new THREE.Color('#ffe6b4'), B = new THREE.Color('#f8d196'), C = new THREE.Color('#fff0c9'), R = new THREE.Color('#a9b4c8'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y);
      c.copy(A).lerp(B, smooth(.42, .62, fbm(x * .01 + 50, z * .01, 3))).lerp(C, smooth(.55, .7, fbm(x * .02, z * .02 + 70, 3)) * .7).lerp(R, smooth(LIMIT + 60, LIMIT + 160, Math.hypot(x, z)));
      c.toArray(col, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 64, p.getZ(i) / 64);
    const map = canvasTex(1024, 1024, (g, W) => { // wind ripples and brush marks
      g.fillStyle = '#f6f1ea'; g.fillRect(0, 0, W, W); const r = rng(5); g.lineCap = 'round';
      for (let i = 0; i < 520; i++) {
        const x = r() * W, y = r() * W, l = 40 + r() * 190; g.strokeStyle = r() < .62 ? `rgba(190,140,130,${.1 + r() * .16})` : 'rgba(255,255,255,.6)'; g.lineWidth = 1.5 + r() * 4.5;
        for (const [ox, oy] of [[0, 0], [-W, 0], [0, -W], [-W, -W]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.bezierCurveTo(x + ox + l * .3, y + oy - 16, x + ox + l * .6, y + oy + 14, x + ox + l, y + oy - 4); g.stroke(); }
      }
      for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(150,110,130,.35)'; g.beginPath(); g.ellipse(r() * W, r() * W, 2 + r() * 5, 1.5 + r() * 2, 0, 0, 7); g.fill(); }
    });
    const m = new THREE.Mesh(geo, toonMat({ map }, 0)); m.receiveShadow = true; this.scene.add(m);
  }
  rock(x, z, R, H, seed, sink = 6) {
    const r = rng(seed), P = new Parts(), n = 9, layers = Math.max(2, Math.round(H / 34)), tones = ['#cdb6a6', '#dec6ae', '#bca6a4', '#ead5b8', '#d2bba8'];
    let y = -sink, rad = R * 1.12; const off = Array.from({ length: n }, () => .8 + r() * .36);
    for (let i = 0; i < layers; i++) {
      const h = (H + sink) / layers * (.8 + r() * .4), top = rad * (.74 + r() * .1), pts = [];
      for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r() * .12, o = off[k]; pts.push([Math.cos(a) * rad * o, y, Math.sin(a) * rad * o], [Math.cos(a) * top * o, y + h, Math.sin(a) * top * o], [Math.cos(a) * rad * o * 1.02, y + h * .55, Math.sin(a) * rad * o * 1.02]); }
      P.add(hull(pts), tones[(i + seed) % 5]); y += h; rad = top * .97;
    }
    const g = P.build(this.rockMat ||= toonMat({}, .15)); g.position.set(x, height(x, z), z); this.scene.add(g);
    if (R > 5) this.colliders.push({ x, z, r: R * 1.02, rt: rad, top: height(x, z) + y });
  }
  mesas() {
    const L = [[-210, 170, 46, 92], [250, 240, 60, 120], [320, -120, 38, 74], [-330, -200, 66, 130], [60, 420, 52, 88], [-120, -430, 58, 110], [470, 60, 44, 96], [-500, 90, 60, 118], [180, -470, 40, 70], [-430, 430, 70, 140], [520, -420, 74, 150], [430, 510, 60, 120],
      [105, 120, 13, 26], [-95, -130, 15, 32], [150, -190, 12, 22], [-170, 20, 11, 30], [30, 230, 14, 28], [-20, -260, 12, 20]];
    L.forEach(([x, z, R, H], i) => this.rock(x, z, R, H, i + 3));
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + .2, d = 1150 + this.r() * 130; this.rock(Math.cos(a) * d, Math.sin(a) * d, 90 + this.r() * 80, 170 + this.r() * 170, 60 + i, 20); }
  }
  prop(P, x, z, ry, r, sink = 0) { const g = P.build(this.propMat ||= toonMat({}, .15)); g.position.set(x, height(x, z) - sink, z); g.rotation.y = ry; this.scene.add(g); const o = { g, x, z, r, alive: true }; this.props.push(o); return o; }
  town() { // human-sized things sell the scale of the machines
    const r = this.r, cx = 195, cz = 45, walls = ['#e9d3ae', '#d9b48c', '#c7d0c4', '#e2bfa0'], roofs = ['#3f5a8c', '#4a4f78', '#8c4550'];
    for (let i = 0; i < 34; i++) {
      const x = cx + (i % 6 - 2.5) * 21 + r() * 7, z = cz + (Math.floor(i / 6) - 2.5) * 21 + r() * 7, w = 6 + r() * 5, d = 6 + r() * 5, h = 3.2 + Math.floor(r() * 3) * 2.8, P = new Parts();
      P.add(plate(w, h, d, { b: .08 }), walls[i % 4], [0, h / 2, 0]);
      r() < .5 ? P.add(plate(w + .8, 1.6, d + .8, { b: .05, tz: .1 }), roofs[i % 3], [0, h + .8, 0]) : P.add(plate(w + .4, .5, d + .4, { b: .05 }), roofs[i % 3], [0, h + .2, 0]).add(cyl(.8, .8, 1.6, 8), '#b7bdb8', [w * .2, h + 1.2, 0]);
      for (let k = 0; k < 3; k++) P.add(new THREE.BoxGeometry(.9, 1.1, .1), '#2d3440', [(k - 1) * w * .28, 1.7, d / 2 + .03]).add(new THREE.BoxGeometry(.1, 1.1, .9), '#2d3440', [w / 2 + .03, h - 1.4, (k - 1) * d * .28]);
      this.prop(P, x, z, Math.floor(r() * 4) * Math.PI / 2 + r() * .1, 5.5);
    }
    for (let i = 0; i < 26; i++) { const P = new Parts(); P.add(cyl(.14, .2, 9, 6), '#5d4238', [0, 4.5, 0]).add(plate(3, .25, .25), '#5d4238', [0, 8.2, 0]).add(plate(2.2, .22, .22), '#5d4238', [0, 7.4, 0]); this.prop(P, -260 + i * 26, 88 + Math.sin(i * .5) * 12, Math.PI / 2, 1.5); }
    for (let i = 0; i < 9; i++) { const P = new Parts(), c = ['#c26a3c', '#7d9a98', '#d8c49a'][i % 3]; P.add(plate(2.1, 1.3, 5, { b: .2 }), c, [0, 1.1, 0]).add(plate(1.9, 1, 1.8, { b: .2, tz: .7 }), '#39434f', [0, 2.1, .8]); for (const a of [-1, 1]) for (const b of [-1, 1]) P.add(cyl(.5, .5, .4, 10), '#2b2529', [a, .5, b * 1.6], [0, 0, 1.57]); this.prop(P, 40 + i * 24 + r() * 8, 70 + r() * 14, r() * 6, 2.5); }
    for (const [x, z, a] of [[92, 58, .9], [118, -34, 2.2]]) { const T = new Parts(), c = '#d8402f'; for (const k of [-1, 1]) T.add(cyl(.7, .85, 15, 10), c, [k * 5.6, 7.5, 0], [0, 0, k * .04]).add(cyl(1, 1.05, 1.4, 10), '#2b2439', [k * 5.9, .7, 0]); T.add(plate(13.4, .9, .9, { b: .1 }), c, [0, 11.4, 0]).add(plate(16, 1.1, 1.3, { b: .15, tx: 1.05 }), c, [0, 14.7, 0]).add(plate(17.6, .7, 1.8, { b: .15, tx: 1.05 }), '#2b2439', [0, 15.6, 0]).add(plate(1.1, 2.3, .5, { b: .08 }), '#e0aa3a', [0, 13, 0]); this.prop(T, x, z, a, 6); } // torii
    const P = new Parts(); P.add(cyl(3.6, 3.2, 6, 14), '#9aa9a4', [0, 15, 0]).add(cyl(.2, 3.8, 2, 14), '#8c4a3f', [0, 19, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) P.add(cyl(.2, .3, 13, 6), '#5d4238', [a * 2, 6, b * 2]); this.prop(P, 150, 20, 0, 4);
  }
  hauler() { // ribbed wreck of a land-ship half swallowed by a dune
    const P = new Parts(), g = '#7b7f7a', rust = '#94523a';
    for (let i = 0; i < 9; i++) { const s = 1 - Math.abs(i - 3.5) * .06; if (i !== 5) P.add(plate(30 * s, 24 * s, 11, { b: 2.5, tx: .8 }), i % 3 ? g : rust, [0, 6, i * 12 - 48]); for (const a of [-1, 1]) P.add(plate(1.6, 34 * s, 1.6), rust, [a * 15.5 * s, 9, i * 12 - 48], [0, 0, a * -.14]); }
    P.add(plate(12, 16, 16, { b: 1.5, tz: .6 }), '#b9b39d', [0, 25, 22]).add(plate(12.4, 2.5, 10), '#2c343d', [0, 28, 26]).add(cyl(4, 5, 14, 12), '#4b4a4e', [8, 12, -60], [1.57, 0, 0]).add(cyl(4, 5, 14, 12), '#4b4a4e', [-8, 12, -60], [1.57, 0, 0]);
    const m = P.build(); m.position.set(-60, height(-60, 300) - 6, 300); m.rotation.set(.05, 1.15, .2); this.scene.add(m);
    for (let i = -3; i <= 3; i++) this.colliders.push({ x: -60 + Math.sin(1.15) * i * 15, z: 300 + Math.cos(1.15) * i * 15, r: 16, top: height(-60, 300) + 18 });
  }
  scatter() {
    const r = this.r, geos = [0, 1, 2].map(s => { const q = rng(s + 9), pts = []; for (let i = 0; i < 14; i++) { const a = q() * 6.28, b = q(); pts.push([Math.cos(a) * (.5 + q() * .5), b * .9 - .2, Math.sin(a) * (.5 + q() * .5)]); } return hull(pts); });
    const mat = toonMat({ vertexColors: false }, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
    for (const g of geos) {
      const im = new THREE.InstancedMesh(g, mat, 420); im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
      for (let i = 0; i < 420; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 880, x = Math.cos(a) * d, z = Math.sin(a) * d, s = .4 + r() ** 4 * 5; Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, height(x, z), z), Q, new THREE.Vector3(s, s * (.6 + r() * .6), s))); im.setColorAt(i, c.set(['#c7b2a4', '#ad9a9a', '#d9c5ac'][i % 3])); }
      this.scene.add(im);
    }
    const blade = hull([[-.12, 0, 0], [.12, 0, 0], [0, 0, .1], [.25, 1.6, .1]]); const im = new THREE.InstancedMesh(blade, mat, 1500); im.frustumCulled = false; // dry scrub
    for (let i = 0; i < 1500; i++) { const k = Math.floor(i / 6), q = rng(k + 900), a = q() * 6.283, d = Math.sqrt(q()) * 620, x = Math.cos(a) * d + r() * 1.4, z = Math.sin(a) * d + r() * 1.4; Q.setFromEuler(new THREE.Euler(0, r() * 6.28, 0)); const s = .7 + r() * 1.1; im.setMatrixAt(i, M.compose(new THREE.Vector3(x, height(x, z) - .05, z), Q, new THREE.Vector3(s, s, s))); im.setColorAt(i, c.set(i % 2 ? '#5fa356' : '#8dbd55')); }
    this.scene.add(im);
  }
  supply() {
    for (const [x, z] of [[-150, 95], [175, -95], [-15, -190]]) {
      const P = new Parts(); P.add(plate(5, 4, 9, { b: .4 }), '#d9a441', [0, 2, 0]).add(plate(5.3, .7, 9.3, { b: .1 }), '#3b4650', [0, 2.6, 0]).add(cyl(.15, .15, 7, 6), '#3b4650', [1.8, 6, 3.6]);
      const g = P.build(); g.position.set(x, height(x, z), z); g.rotation.y = x; this.scene.add(g);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, 130, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#5ff0d0', transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); b.position.y = 65; g.add(b);
      this.caches.push({ x, z, g, beam: b, ready: true });
    }
  }
  reset() { for (const p of this.props) { p.alive = true; p.g.scale.set(1, 1, 1); p.g.position.y = height(p.x, p.z); } for (const c of this.caches) { c.ready = true; c.beam.visible = true; } }
  crushNear(x, z, r, cb) { for (const p of this.props) if (p.alive && Math.hypot(p.x - x, p.z - z) < r + p.r) { p.alive = false; p.g.scale.set(1.12, .16, 1.12); cb?.(p); } }
  /** Push a circle out of rocks; returns true when touching. */
  collide(pos, r) {
    let hit = false;
    for (const c of this.colliders) { const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz) || .01, m = c.r + r; if (d < m && pos.y < c.top - 1) { pos.x = c.x + dx / d * m; pos.z = c.z + dz / d * m; hit = true; } }
    const d = Math.hypot(pos.x, pos.z); if (d > LIMIT) { pos.x *= LIMIT / d; pos.z *= LIMIT / d; hit = true; } return hit;
  }
  /** Ground level including mesa tops. */
  floor(x, z, y = -1e9) { let h = height(x, z); for (const c of this.colliders) if (y >= c.top - 1.5 && Math.hypot(x - c.x, z - c.z) < (c.rt ?? c.r * .95)) h = Math.max(h, c.top); return h; }
  solid(p) { if (p.y < height(p.x, p.z)) return true; for (const c of this.colliders) if (p.y < c.top && Math.hypot(p.x - c.x, p.z - c.z) < c.r) return true; return false; }
  blocked(a, b) { const d = b.clone().sub(a), n = Math.ceil(d.length() / 6); for (let i = 1; i < n; i++) if (this.solid(a.clone().addScaledVector(d, i / n))) return true; return false; }
  update(t, focus, cam) {
    this.skyMat.uniforms.t.value = t; this.skyMesh.position.copy(cam);
    const q = 170 / 2048 * 2, x = Math.round(focus.x / q) * q, z = Math.round(focus.z / q) * q; this.sun.target.position.set(x, focus.y, z); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 420);
    for (const c of this.caches) c.beam.material.opacity = .22 + .1 * Math.sin(t * 3 + c.x);
  }
}
