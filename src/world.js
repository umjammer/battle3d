// Desert basin, handled as a painted background: dunes, mesas, a small well town, a beached hauler, cumulus sky.
import * as THREE from 'three';
import { FOG, toonMat, paintMat, canvasTex, Parts, plate, cyl, hull } from './toon.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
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
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 }, cloud: { value: this.clouds() }, sun: { value: this.sunDir }, fogC: { value: FOG.color } },
      vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 d; uniform float t; uniform vec3 sun,fogC; uniform sampler2D cloud;
        float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.07+3.1; a*=.5; } return s; }
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
          vec3 c=mix(vec3(.30,.68,.94),vec3(.02,.16,.60),smoothstep(.05,.75,y)); c=mix(fogC,c,smoothstep(0.,.2,y));
          vec4 cu=texture2D(cloud,vec2(atan(v.x,v.z)/6.28318+.5+t*.00006,clamp(asin(clamp(v.y,-1.,1.))/.95,0.,1.))); vec3 cc=mix(mix(fogC,vec3(1.),.35),cu.rgb,smoothstep(-.02,.2,y)); // painted cumulus, sunk in haze at the foot
          vec2 w=v.xz/(y+.22); float ci=fb(vec2(w.x*.7+w.y*.3+t*.004,w.y*2.6)); c=mix(c,vec3(.95,.98,1.),smoothstep(.52,.8,ci)*.5*smoothstep(.2,.5,y)); c=mix(c,cc,cu.a*step(0.,v.y));
          float s=dot(v,sun); c+=vec3(1.,.8,.5)*(smoothstep(.9965,.997,s)*1.6+pow(max(s,0.),60.)*.3); c=mix(min(c,vec3(.97)),c,smoothstep(.99,.9965,s));
          gl_FragColor=vec4(c,1.); }` });
    const m = this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), this.skyMat); m.renderOrder = -10; m.frustumCulled = false; this.scene.add(m);
  }
  /** Cumulus painted the way a background artist does it: hundreds of rounded dabs, each lit from the sun side, small ones over large. */
  clouds() {
    const r = rng(311), W = 4096, H = 1024, sunU = Math.atan2(this.sunDir.x, this.sunDir.z) / 6.28318 + .5, t = canvasTex(W, H, g => {
      const mix = (a, b, k, o) => `rgba(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()},${o})`, dab = (x, y, R, lx, shade) => { for (const o of [-W, 0, W]) { if (x + o < -R || x + o > W + R) continue; const X = x + o + lx * R * .22, Y = y - R * .26, q = g.createRadialGradient(X, Y, 0, X, Y, R), c = k => mix([255, 254, 249], [172, 193, 222], shade, k); q.addColorStop(0, c(.95)); q.addColorStop(.45, c(.75)); q.addColorStop(.8, c(.22)); q.addColorStop(1, c(0)); g.fillStyle = q; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); } };
      const heap = (cx, w, h) => { const lx = Math.sin((sunU - cx / W) * 6.28318) > 0 ? 1 : -1, P = r() * 9, env = u => (1 - Math.abs(u) ** 2.2) * (.45 + .75 * noise(u * 2.3 + P, P)) * h, n = Math.round(w * 1.1) + 60, L = [];
        for (let i = 0; i < n; i++) { const u = r() * 2 - 1, e = env(u), v = r() ** .55, small = r(); L.push({ x: cx + u * w, v, e, R: Math.max(5, e * (.30 - .20 * v) * (.55 + small * .75) + 3) }); } L.sort((a, b) => b.R - a.R);
        const lay = document.createElement('canvas'); lay.width = W; lay.height = H; const main = g; g = lay.getContext('2d'); g.fillStyle = '#b4c8e2'; for (const q of L) for (const o of [-W, 0, W]) { g.beginPath(); g.arc(q.x + o, H - q.v * q.e + q.R * .7, q.R, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-atop'; // crisp silhouette first, then the light inside it
        for (const q of L) { const top = q.v * q.e; dab(q.x, H - top + q.R * .7, q.R, lx, clamp(.95 - q.v * .95 - lx * (q.x - cx) / w * .28 + (r() - .5) * .3)); } g = main; g.drawImage(lay, 0, 0); lay.width = 0; };
      for (let i = 0; i < 26; i++) heap(r() * W, 90 + r() * 170, 60 + r() * 90); // far bank along the horizon
      for (const [u, w, h] of [[.47, 330, 520], [.60, 250, 330], [.71, 380, 610], [.86, 260, 390], [.05, 360, 560], [.2, 230, 330], [.33, 300, 430]]) heap(u * W, w, h);
    }); t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
  }
  terrain() {
    const N = 300, S = 2700, geo = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), p = geo.attributes.position, col = new Float32Array(p.count * 3);
    const A = new THREE.Color('#ecd2a0'), B = new THREE.Color('#dcb27c'), C = new THREE.Color('#f6e4bb'), R = new THREE.Color('#a9b0b8'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y);
      c.copy(A).lerp(B, smooth(.42, .62, fbm(x * .01 + 50, z * .01, 3))).lerp(C, smooth(.55, .7, fbm(x * .02, z * .02 + 70, 3)) * .7).lerp(R, smooth(LIMIT + 60, LIMIT + 160, Math.hypot(x, z)));
      c.toArray(col, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, paintMat({}, { rough: .8 })); m.receiveShadow = true; this.scene.add(m);
  }
  /** Weathered mesa: scree skirt, fluted cliff, level top. */
  rock(x, z, R, H, seed, sink = 6) {
    const N = 84, K = 26, P = [], C = [], I = [], c = new THREE.Color(), tones = ['#c08e6c', '#d8ac82', '#b27f66', '#e2bf93', '#c99a77', '#a8776a'].map(q => new THREE.Color(q)), y0 = height(x, z), T = H, rt = R * .74;
    for (let j = 0; j <= K; j++) for (let i = 0; i < N; i++) {
      const v = j / K, a = i / N * 6.2832, ca = Math.cos(a), sa = Math.sin(a), y = -sink + (T + sink) * v, big = fbm(ca * 1.7 + seed * 3.1, sa * 1.7 + seed, 3) - .45, flute = Math.abs(noise(ca * 5 + seed, sa * 5 + v * 1.1) * 2 - 1), ledge = noise(v * 7 + seed, 4.5 + ca * .6) - .5;
      const prof = v < .3 ? 1.12 - .24 * (v / .3) ** .6 : .88 - .12 * (v - .3) / .7, f = smooth(0, .3, v), r = R * (prof + big * .62 - (1 - flute) ** 4 * .17 * f + ledge * .13 * f) * (j === K ? .97 : 1);
      P.push(ca * r, y - (j === K ? 0 : 0), sa * r); const b = v * 9 + noise(ca * 2 + seed, sa * 2) * 1.6, q = Math.floor(b); c.copy(tones[(q + seed) % 6]).lerp(tones[(q + 1 + seed) % 6], smooth(.55, 1, b - q)).lerp(tones[5], (1 - flute) ** 3 * .5 * f).lerp(tones[3], smooth(.3, .05, v) * .6); c.toArray(C, C.length);
    }
    for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const p = j * N + i, q = j * N + (i + 1) % N; I.push(p, p + N, q, q, p + N, q + N); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.rockMat ||= paintMat()); m.position.set(x, y0, z); m.castShadow = m.receiveShadow = true; this.scene.add(m);
    const top = P.slice(K * N * 3), tp = [0, T, 0], tc = tones[3].toArray(), ti = []; for (let i = 0; i < N; i++) { tp.push(top[i * 3], T, top[i * 3 + 2]); tc.push(...tones[3].toArray()); ti.push(0, (i + 1) % N + 1, i + 1); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); cg.setIndex(ti); cg.computeVertexNormals(); const cap = new THREE.Mesh(cg, this.rockMat); cap.position.copy(m.position); cap.receiveShadow = true; this.scene.add(cap);
    if (R > 5) this.colliders.push({ x, z, r: R * 1.0, rt, top: y0 + T });
  }
  mesas() {
    const L = [[-210, 170, 46, 92], [250, 240, 60, 120], [320, -120, 38, 74], [-330, -200, 66, 130], [60, 420, 52, 88], [-120, -430, 58, 110], [470, 60, 44, 96], [-500, 90, 60, 118], [180, -470, 40, 70], [-430, 430, 70, 140], [520, -420, 74, 150], [430, 510, 60, 120],
      [105, 120, 13, 26], [-95, -130, 15, 32], [150, -190, 12, 22], [-170, 20, 11, 30], [30, 230, 14, 28], [-20, -260, 12, 20]];
    L.forEach(([x, z, R, H], i) => this.rock(x, z, R, H, i + 3));
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + .2, d = 1150 + this.r() * 130; this.rock(Math.cos(a) * d, Math.sin(a) * d, 90 + this.r() * 80, 170 + this.r() * 170, 60 + i, 20); }
  }
  prop(P, x, z, ry, r, sink = 0) { const g = P.build(this.propMat ||= paintMat({}, { rough: .6 }), null); g.position.set(x, height(x, z) - sink, z); g.rotation.y = ry; this.scene.add(g); const o = { g, x, z, r, alive: true }; this.props.push(o); return o; }
  town() { // human-sized things sell the scale of the machines
    const r = this.r, cx = 195, cz = 45, walls = ['#e6d2b0', '#d3b08c', '#dcc8a8', '#cfa88a'], roofs = ['#c9ab86', '#b89a7c', '#d6bd96'];
    for (let i = 0; i < 34; i++) {
      const x = cx + (i % 6 - 2.5) * 21 + r() * 7, z = cz + (Math.floor(i / 6) - 2.5) * 21 + r() * 7, w = 6 + r() * 5, d = 6 + r() * 5, h = 3.2 + Math.floor(r() * 3) * 2.8, P = new Parts();
      P.add(plate(w, h, d, { b: .08 }), walls[i % 4], [0, h / 2, 0]);
      P.add(plate(w + .3, .7, d + .3, { b: .08 }), roofs[i % 3], [0, h + .1, 0]); r() < .5 ? P.add(cyl(.8, .8, 1.6, 12), '#aeb6b4', [w * .2, h + 1.2, 0]) : P.add(plate(w * .5, 2.4, d * .55, { b: .08 }), walls[(i + 1) % 4], [-w * .18, h + 1.4, 0]); // flat-roofed desert housing
      for (let k = 0; k < 3; k++) P.add(new THREE.BoxGeometry(.9, 1.1, .1), '#2d3440', [(k - 1) * w * .28, 1.7, d / 2 + .03]).add(new THREE.BoxGeometry(.1, 1.1, .9), '#2d3440', [w / 2 + .03, h - 1.4, (k - 1) * d * .28]);
      this.prop(P, x, z, Math.floor(r() * 4) * Math.PI / 2 + r() * .1, 5.5);
    }
    for (let i = 0; i < 26; i++) { const P = new Parts(); P.add(cyl(.14, .2, 9, 6), '#5d4238', [0, 4.5, 0]).add(plate(3, .25, .25), '#5d4238', [0, 8.2, 0]).add(plate(2.2, .22, .22), '#5d4238', [0, 7.4, 0]); this.prop(P, -260 + i * 26, 88 + Math.sin(i * .5) * 12, Math.PI / 2, 1.5); }
    for (let i = 0; i < 9; i++) { const P = new Parts(), c = ['#c26a3c', '#7d9a98', '#d8c49a'][i % 3]; P.add(plate(2.1, 1.3, 5, { b: .2 }), c, [0, 1.1, 0]).add(plate(1.9, 1, 1.8, { b: .2, tz: .7 }), '#39434f', [0, 2.1, .8]); for (const a of [-1, 1]) for (const b of [-1, 1]) P.add(cyl(.5, .5, .4, 10), '#2b2529', [a, .5, b * 1.6], [0, 0, 1.57]); this.prop(P, 40 + i * 24 + r() * 8, 70 + r() * 14, r() * 6, 2.5); }
    for (const [x, z, a] of [[92, 58, .9], [118, -34, 2.2]]) { // drilling derricks: the well everyone is fighting over
      const T = new Parts(), c = '#8d8a84'; for (const i of [-1, 1]) for (const k of [-1, 1]) T.add(cyl(.22, .34, 27.4, 6), c, [i * 2.6, 13.4, k * 2.6], [-k * .155, 0, i * .155]); for (let q = 0; q < 6; q++) { const y = 2 + q * 4.2, s = 4.7 - y * .158; for (const k of [-1, 1]) T.add(cyl(.12, .12, s * 2, 5), c, [0, y, k * s], [0, 0, 1.57]).add(cyl(.12, .12, s * 2, 5), c, [k * s, y, 0], [1.57, 0, 0]).add(cyl(.1, .1, Math.hypot(s * 2, 4.2), 5), c, [0, y + 2.1, k * (s - .33)], [0, 0, (q % 2 ? 1 : -1) * Math.atan2(s * 1.8, 4.2)]); }
      T.add(plate(3, 1.4, 3, { b: .1 }), '#6f6a66', [0, 27, 0]).add(cyl(.35, .35, 25, 8), '#5d5a5c', [0, 12.5, 0]).add(plate(7, 2.6, 4.4, { b: .2 }), '#a58a5c', [7.5, 1.3, 0]); this.prop(T, x, z, a, 6); }
    const P = new Parts(); P.add(cyl(3.6, 3.2, 6, 14), '#9aa9a4', [0, 15, 0]).add(cyl(.2, 3.8, 2, 14), '#7f8a88', [0, 19, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) P.add(cyl(.2, .3, 13, 6), '#5d4238', [a * 2, 6, b * 2]); this.prop(P, 150, 20, 0, 4);
  }
  hauler() { // ribbed wreck of a land-ship half swallowed by a dune
    const P = new Parts(), g = '#7b7f7a', rust = '#94523a';
    for (let i = 0; i < 9; i++) { const s = 1 - Math.abs(i - 3.5) * .06; if (i !== 5) P.add(plate(30 * s, 24 * s, 11, { b: 2.5, tx: .8 }), i % 3 ? g : rust, [0, 6, i * 12 - 48]); for (const a of [-1, 1]) P.add(plate(1.6, 34 * s, 1.6), rust, [a * 15.5 * s, 9, i * 12 - 48], [0, 0, a * -.14]); }
    P.add(plate(12, 16, 16, { b: 1.5, tz: .6 }), '#b9b39d', [0, 25, 22]).add(plate(12.4, 2.5, 10), '#2c343d', [0, 28, 26]).add(cyl(4, 5, 14, 12), '#4b4a4e', [8, 12, -60], [1.57, 0, 0]).add(cyl(4, 5, 14, 12), '#4b4a4e', [-8, 12, -60], [1.57, 0, 0]);
    const m = P.build(paintMat(), null); m.position.set(-60, height(-60, 300) - 6, 300); m.rotation.set(.05, 1.15, .2); this.scene.add(m);
    for (let i = -3; i <= 3; i++) this.colliders.push({ x: -60 + Math.sin(1.15) * i * 15, z: 300 + Math.cos(1.15) * i * 15, r: 16, top: height(-60, 300) + 18 });
  }
  scatter() {
    const r = this.r, geos = [0, 1, 2].map(s => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = .62 + .55 * fbm(X * 1.4 + s * 9 + Y, Z * 1.4 + Y * 1.7 + 20, 3); p.setXYZ(i, X * k, Math.max(-.2, Y * k * .72 + .1), Z * k); } const n = p.array; g.deleteAttribute('uv'); g.deleteAttribute('normal'); const w = mergeVertices(g); w.computeVertexNormals(); return w; });
    const mat = paintMat({ vertexColors: false }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
    for (const g of geos) {
      const im = new THREE.InstancedMesh(g, mat, 420); im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
      for (let i = 0; i < 420; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 880, x = Math.cos(a) * d, z = Math.sin(a) * d, s = .4 + r() ** 4 * 5; Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, height(x, z), z), Q, new THREE.Vector3(s, s * (.6 + r() * .6), s))); im.setColorAt(i, c.set(['#c29d7c', '#a98570', '#d4b48e'][i % 3])); }
      this.scene.add(im);
    }
    const blade = hull([[-.12, 0, 0], [.12, 0, 0], [0, 0, .1], [.25, 1.6, .1]]); const im = new THREE.InstancedMesh(blade, mat, 1500); im.frustumCulled = false; // dry scrub
    for (let i = 0; i < 1500; i++) { const k = Math.floor(i / 6), q = rng(k + 900), a = q() * 6.283, d = Math.sqrt(q()) * 620, x = Math.cos(a) * d + r() * 1.4, z = Math.sin(a) * d + r() * 1.4; Q.setFromEuler(new THREE.Euler(0, r() * 6.28, 0)); const s = .7 + r() * 1.1; im.setMatrixAt(i, M.compose(new THREE.Vector3(x, height(x, z) - .05, z), Q, new THREE.Vector3(s, s, s))); im.setColorAt(i, c.set(i % 2 ? '#7f9058' : '#a3a466')); }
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
