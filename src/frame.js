// Inner mechanical frame (derived from the CC0 "Shock Bot" by Teh_Bucket) and curved-armour helpers.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
const res = await fetch(new URL('../assets/frame.json', import.meta.url));
if (!res.ok) throw new Error('assets/frame.json is missing');
const DATA = await res.json();
/** Frame piece for a joint, thickened by k and stretched along its length by l. */
export function bone(name, k = 1, l = 1) {
  const a = new Float32Array(DATA[name]); for (let i = 0; i < a.length; i += 3) { a[i] *= k; a[i + 1] = Math.min(a[i + 1] * l, 5.9); a[i + 2] *= k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return toCreasedNormals(g, .6);
}
/** Curved armour shell. rows: [y, radiusX, radiusZ] from bottom to top; arc is centred on +Z. */
export function shell(rows, arc, t = .18, n = 9) {
  const P = [], pt = (r, i, inn) => { const a = (i / n - .5) * arc, k = inn ? t : 0; return [Math.sin(a) * (r[1] - k), r[0], Math.cos(a) * (r[2] - k)]; }, q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let j = 0; j < rows.length - 1; j++) { const A = rows[j], B = rows[j + 1];
    for (let i = 0; i < n; i++) { q(pt(A, i), pt(A, i + 1), pt(B, i + 1), pt(B, i)); q(pt(A, i + 1, 1), pt(A, i, 1), pt(B, i, 1), pt(B, i + 1, 1)); }
    q(pt(A, 0), pt(B, 0), pt(B, 0, 1), pt(A, 0, 1)); q(pt(A, n, 1), pt(B, n, 1), pt(B, n), pt(A, n)); }
  const lo = rows[0], hi = rows.at(-1); for (let i = 0; i < n; i++) { q(pt(hi, i), pt(hi, i + 1), pt(hi, i + 1, 1), pt(hi, i, 1)); q(pt(lo, i, 1), pt(lo, i + 1, 1), pt(lo, i + 1), pt(lo, i)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); return toCreasedNormals(g, .5);
}
export const bell = (r1, r2, h) => new THREE.LatheGeometry([[r1 * .6, 0], [r1, -h * .15], [r1 * .8, -h * .35], [r2, -h], [r2 * .82, -h], [r1 * .5, -h * .3]].reverse().map(p => new THREE.Vector2(...p)), 14);
export const hose = (pts, r = .2, n = 16) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 7);
export const drum = (r, h, n = 16) => new THREE.LatheGeometry([[0, -h / 2], [r * .85, -h / 2], [r, -h * .36], [r, h * .36], [r * .85, h / 2], [r * .6, h / 2], [r * .5, h * .4], [0, h * .4]].map(p => new THREE.Vector2(...p)), n);
