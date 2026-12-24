// Cel-shading toolkit: two-tone anime lighting, clean panel lines, ink outlines, convex armour plates.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './util.js';

export const FOG = { color: new THREE.Color('#bfe0f2'), near: 260, far: 2100 };

function ramp(steps) {
  const t = new THREE.DataTexture(new Uint8Array(steps), steps.length, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
const RAMP = ramp([0, 0, 0, 0, 0, 255, 255, 255]);

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const armourTex = canvasTex(1024, 1024, (g, W) => {
  const r = rng(77);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, W); const LINE = '#8d8fb0';
  g.globalAlpha = 1; g.lineCap = 'round';
  const split = (x, y, w, h, d) => {
    if (d === 0 || (d < 3 && r() < .25)) {
      if (r() < .16) { g.fillStyle = 'rgba(80,84,140,.1)'; g.fillRect(x, y, w, h); }
      if (r() < .3) { g.fillStyle = '#e0483a'; g.beginPath(); g.moveTo(x + 16, y + 30); g.lineTo(x + 25, y + 14); g.lineTo(x + 34, y + 30); g.fill(); g.fillStyle = LINE; for (let i = 0; i < 3; i++) g.fillRect(x + 40, y + 15 + i * 6, 26 - i * 6, 2.5); } // tiny caution marks
      if (r() < .14) { g.fillStyle = LINE; for (let i = 0; i < 3; i++) g.fillRect(x + w * .3, y + h * .4 + i * 14, w * .4, 5); }
      return;
    }
    g.strokeStyle = LINE; g.lineWidth = 4; g.beginPath();
    if (w > h) { const k = w * (.35 + r() * .3); g.moveTo(x + k, y); g.lineTo(x + k, y + h); g.stroke(); split(x, y, k, h, d - 1); split(x + k, y, w - k, h, d - 1); }
    else { const k = h * (.35 + r() * .3); g.moveTo(x, y + k); g.lineTo(x + w, y + k); g.stroke(); split(x, y, w, k, d - 1); split(x, y + k, w, h - k, d - 1); }
  };
  split(0, 0, W, W, 4);
});

export function toonMat(o = {}, rim = .22, rimColor = '#cfe6ff', gloss = 0) {
  const m = new THREE.MeshToonMaterial({ gradientMap: RAMP, vertexColors: true, ...o });
  if (rim || gloss) m.onBeforeCompile = s => {
    s.uniforms.uRim = { value: new THREE.Color(rimColor).multiplyScalar(rim) };
    s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>',
      `float rimv = 1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.);
       outgoingLight += uRim * smoothstep(.66, .7, rimv) * (.3 + diffuseColor.rgb);
       #if NUM_DIR_LIGHTS > 0
       outgoingLight += ${gloss.toFixed(2)} * (.25 + diffuseColor.rgb) * step(.955, dot(normal, normalize(directionalLights[0].direction + normalize(vViewPosition))));
       #endif
       #include <opaque_fragment>`);
  };
  return m;
}
export const armour = toonMat({ map: armourTex }, .22, '#cfe6ff', .14);
export const ghostMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: false });

export const outlineMat = (width = .8, color = '#17142e') => new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { uW: { value: width }, uC: { value: new THREE.Color(color) }, uF: { value: FOG.color }, uN: { value: FOG.near }, uR: { value: FOG.far } },
  vertexShader: `attribute vec3 sn; uniform float uW; varying float vD;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z;
      mv.xyz += normalize(normalMatrix*sn)*uW*clamp(vD*.0019,.022,.9); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uC,uF; uniform float uN,uR; varying float vD;
    void main(){ gl_FragColor = vec4(mix(uC,uF,smoothstep(uN,uR,vD)),1.); }`
});
export const ink = outlineMat();

// Averaged normals keep the ink hull closed at hard edges.
export function addSmoothNormals(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, map = new Map(), key = i => `${Math.round(p.getX(i) * 200)},${Math.round(p.getY(i) * 200)},${Math.round(p.getZ(i) * 200)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); let e = map.get(k); if (!e) map.set(k, e = [0, 0, 0, new Set()]);
    const q = [n.getX(i), n.getY(i), n.getZ(i)], qk = q.map(v => v.toFixed(1)).join(); if (!e[3].has(qk)) { e[3].add(qk); e[0] += q[0]; e[1] += q[1]; e[2] += q[2]; } }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const e = map.get(key(i)), l = Math.hypot(e[0], e[1], e[2]) || 1; out[i * 3] = e[0] / l; out[i * 3 + 1] = e[1] / l; out[i * 3 + 2] = e[2] / l; }
  geo.setAttribute('sn', new THREE.BufferAttribute(out, 3));
}
export function boxUV(geo, scale = 1 / 9) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const [u, v] = ax > ay && ax > az ? [z, y] : ay > az ? [x, z] : [x, y]; uv[i * 2] = u * scale + .13; uv[i * 2 + 1] = v * scale + .37;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
export const hull = pts => new ConvexGeometry(pts.map(p => new THREE.Vector3(...p)));
/** Chamfered box; the top (+y) face can be tapered by tx/tz and shifted by sx/sz. */
export function plate(w, h, d, { b = .16, tx = 1, tz = 1, sx = 0, sz = 0 } = {}) {
  const pts = [], c = Math.min(b, w * .3, h * .3, d * .3);
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) {
    const kx = j > 0 ? tx : 1, kz = j > 0 ? tz : 1, ox = j > 0 ? sx : 0, oz = j > 0 ? sz : 0;
    const X = i * w / 2 * kx + ox, Y = j * h / 2, Z = k * d / 2 * kz + oz;
    pts.push([X - i * c, Y, Z - k * c * .5], [X, Y - j * c, Z - k * c], [X - i * c, Y - j * c, Z]);
  }
  return hull(pts);
}
export const cyl = (r1, r2, h, n = 14) => new THREE.CylinderGeometry(r1, r2, h, n);

export class Parts {
  geos = []; lights = [];
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0]) {
    geo = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    addSmoothNormals(geo);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1));
    geo.applyMatrix4(m); geo.attributes.sn.transformDirection(m); boxUV(geo);
    const c = new THREE.Color(color), a = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.geos.push(geo); return this;
  }
  /** Same part on both sides (x mirrored). */
  pair(geo, color, p, r = [0, 0, 0]) { this.add(geo, color, p, r); return this.add(geo.clone().scale(1, 1, 1), color, [-p[0], p[1], p[2]], [r[0], -r[1], -r[2]]); }
  light(geo, mat, p = [0, 0, 0], r = [0, 0, 0]) { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); this.lights.push(m); return this; }
  build(mat = armour, outline = ink) {
    const g = new THREE.Group();
    if (this.geos.length) {
      const geo = mergeGeometries(this.geos), m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.userData.solid = true; g.add(m);
      if (outline) { const o = new THREE.Mesh(geo, outline); o.userData.ink = true; g.add(o); }
    }
    for (const l of this.lights) { l.userData.light = true; g.add(l); } return g;
  }
}
