// Optional user-supplied machines: models/player.glb and models/enemy.glb, each with an optional .json beside it.
// A model is cut into one rigid piece per game joint, posed arms-down, scaled, and given the cel-shaded look.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonMat, ink, addSmoothNormals, boxUV, armourTex } from './toon.js';

export const JOINTS = ['pelvis', 'torso', 'head', 'shR', 'elR', 'haR', 'shL', 'elL', 'haL', 'hipR', 'kneeR', 'footR', 'hipL', 'kneeL', 'footL'];
const PARENT = { torso: 'pelvis', head: 'torso' }; for (const s of 'RL') Object.assign(PARENT, { ['sh' + s]: 'torso', ['el' + s]: 'sh' + s, ['ha' + s]: 'el' + s, ['hip' + s]: 'pelvis', ['knee' + s]: 'hip' + s, ['foot' + s]: 'knee' + s });
const label = n => n.userData.name || n.name || '', norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const words = s => s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/).filter(Boolean);

/** Joint for a common bone/part name (Mixamo, Biped, Rigify, Unreal, plain English) or null. */
export function guess(name, splitLeg) {
  const w = words(name.replace(/mixamorig\d*/i, '')), s = w.some(x => x === 'l' || x === 'left') ? 'L' : w.some(x => x === 'r' || x === 'right') ? 'R' : '', j = w.filter(x => !['l', 'r', 'left', 'right'].includes(x)).join('');
  if (s) {
    if (/clavicle|collar|shoulder/.test(j)) return 'torso'; if (/hand|wrist|palm|finger|thumb|index|middle|ring|pinky/.test(j)) return 'ha' + s; if (/forearm|lowerarm|elbow/.test(j)) return 'el' + s; if (/arm/.test(j)) return 'sh' + s;
    if (/foot|ankle|toe/.test(j)) return 'foot' + s; if (/calf|shin|lowerleg|knee/.test(j)) return 'knee' + s; if (/thigh|upperleg|upleg|hip/.test(j)) return 'hip' + s; if (/leg/.test(j)) return (splitLeg ? 'knee' : 'hip') + s; return null;
  }
  if (/head|neck/.test(j)) return 'head'; if (/spine|chest|torso|waist|abdomen/.test(j)) return 'torso'; if (/hips?$|pelvis/.test(j)) return 'pelvis'; return null;
}

export function cut(gltf, cfg, defHeight) {
  const root = new THREE.Group(), warn = []; root.rotation.y = THREE.MathUtils.degToRad(cfg.yaw || 0); root.add(gltf.scene); root.updateMatrixWorld(true);
  const nodes = []; gltf.scene.traverse(n => nodes.push(n)); const names = [...new Set(nodes.map(label).filter(Boolean))];
  const lists = o => [].concat(o || []).map(norm), hide = lists(cfg.hide), padL = lists(cfg.pads?.L), padR = lists(cfg.pads?.R), up = (n, f) => { for (; n && n !== root; n = n.parent) { const r = f(n); if (r) return r; } return null; };
  for (const q of [...lists(cfg.hide), ...padL, ...padR, ...Object.values(cfg.joints || {}).flatMap(lists)]) if (!nodes.some(n => norm(label(n)) === q || (n.isMesh && [].concat(n.material).some(m => norm(m.name || '') === q)))) warn.push(`Nothing in the model is called "${q}"`);
  // ---- names -> joints
  const map = new Map(), user = new Map(); for (const [j, l] of Object.entries(cfg.joints || {})) { if (!JOINTS.includes(j)) throw new Error(`Unknown joint "${j}" in "joints". Use: ${JOINTS.join(', ')}`); for (const q of lists(l)) user.set(q, j); }
  const splitLeg = names.some(n => /thigh|upperleg|upleg/.test(norm(n))); for (const n of nodes) { const j = user.get(norm(label(n))) || (cfg.guess === false ? null : guess(label(n), splitLeg)); if (j) map.set(n, j); }
  const owner = new Map(), jointOf = n => { if (!owner.has(n)) owner.set(n, up(n, x => map.get(x)) || null); return owner.get(n); };
  // ---- triangles, in model space at the rest pose
  const bins = {}, box = {}, all = new THREE.Box3(), v = new THREE.Vector3(); let stray = 0, tris = 0;
  for (const m of nodes) {
    if (!m.isMesh || !m.visible) continue; const g = m.geometry, ix = g.index, n = ix ? ix.count : g.attributes.position.count, mats = [].concat(m.material), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, W = [], uv = g.attributes.uv;
    const own = i => { if (!m.isSkinnedMesh) return m; let b = 0; for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, b)) b = k; return m.skeleton.bones[si.getComponent(i, b)]; };
    for (let i = 0; i < g.attributes.position.count; i++) { m.getVertexPosition(i, v); W.push(v.applyMatrix4(m.matrixWorld).clone()); }
    const flip = m.matrixWorld.determinant() < 0, groups = g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
    for (const gr of groups) { const mat = mats[gr.materialIndex || 0], mn = norm(mat.name || ''); if (hide.includes(mn)) continue;
      for (let t = gr.start; t + 2 < Math.min(n, gr.start + gr.count); t += 3) {
        const a = [0, 1, 2].map(k => ix ? ix.getX(t + k) : t + k); if (flip) a.reverse(); const o = a.map(own), who = o[0] === o[1] || o[0] === o[2] ? o[0] : o[1] === o[2] ? o[1] : o[0], inside = l => l.length && (l.includes(mn) || up(m, x => l.includes(norm(label(x)))) || up(who, x => l.includes(norm(label(x)))));
        if (inside(hide)) continue; let j = jointOf(who) || jointOf(m); if (!j) { j = 'pelvis'; stray++; } const key = inside(padL) ? 'padL' : inside(padR) ? 'padR' : j; tris++;
        const b = (bins[key] ||= new Map()), e = b.get(mat) || b.set(mat, { p: [], u: [] }).get(mat); for (const i of a) { e.p.push(W[i].x, W[i].y, W[i].z); e.u.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); (box[key] ||= new THREE.Box3()).expandByPoint(W[i]); all.expandByPoint(W[i]); }
      } }
  }
  if (!tris) throw new Error('The model contains no visible triangles'); if (stray) warn.push(`${stray} triangles belong to no known joint and were fixed to the pelvis`); if (tris > 200000) warn.push(`${tris} triangles is heavy; under 100000 is recommended`);
  // ---- pivots: config, else the topmost node mapped to the joint, else estimated from the pieces
  const P = {}, depth = n => { let d = 0; while ((n = n.parent)) d++; return d; };
  for (const j of JOINTS) { if (cfg.pivots?.[j]) { P[j] = new THREE.Vector3(...cfg.pivots[j]).applyMatrix4(root.matrixWorld); continue; } const c = [...map].filter(([, x]) => x === j).map(([n]) => n).sort((a, b) => depth(a) - depth(b)), bone = c.find(n => n.isBone) || c[0]; if (bone) P[j] = bone.getWorldPosition(new THREE.Vector3()); }
  const H = all.max.y - all.min.y, near = (a, b) => a.distanceTo(b) < H * .02, touch = j => { const c = box[j], p = box[PARENT[j]]; return c && p ? c.clampPoint(p.getCenter(new THREE.Vector3()), new THREE.Vector3()) : null; };
  if (!P.pelvis && P.hipL && P.hipR) P.pelvis = P.hipL.clone().lerp(P.hipR, .5); if (!P.torso && P.pelvis) P.torso = P.pelvis.clone();
  for (const s of 'LR') for (const c of [['sh', 'el', 'ha'], ['hip', 'knee', 'foot']]) { const [a, b, d] = c.map(x => x + s); if ((P[a] && P[b] && near(P[a], P[b])) || (P[b] && P[d] && near(P[b], P[d]))) { for (const j of [a, b, d]) if (!cfg.pivots?.[j]) P[j] = touch(j) || P[j]; warn.push(`Pivots of ${a}/${b}/${d} coincide; estimated them. Set "pivots" if the limb bends in the wrong place`); } }
  const miss = JOINTS.filter(j => !P[j] && !/^(ha|foot|head)/.test(j)); if (miss.length) throw new Error(`No part found for: ${miss.join(', ')}. Name them under "joints" in the .json. Names in this model: ${names.slice(0, 60).join(', ')}`);
  for (const s of 'LR') { P['ha' + s] ||= P['el' + s].clone().multiplyScalar(2).sub(P['sh' + s]); P['foot' + s] ||= P['knee' + s].clone().setY(all.min.y + H * .04); } P.head ||= P.shL.clone().lerp(P.shR, .5).setY(P.shL.y + H * .06);
  if (P.shL.x < P.shR.x) throw new Error('The model faces backwards (its left arm is on the wrong side). Set "yaw": 180 in the .json, or 90 / -90 if it faces sideways');
  // ---- into joint space
  const k = (cfg.height || defHeight) / H, Q = {}, down = new THREE.Vector3(0, -1, 0), aim = (a, b) => new THREE.Quaternion().setFromUnitVectors(P[b].clone().sub(P[a]).normalize(), down), len = (a, b) => P[a].distanceTo(P[b]) * k, off = (a, b) => P[b].clone().sub(P[a]).multiplyScalar(k).toArray();
  for (const j of JOINTS) Q[j] = new THREE.Quaternion(); for (const s of 'LR') { Q['sh' + s] = aim('sh' + s, 'el' + s); Q['el' + s] = Q['ha' + s] = aim('el' + s, 'ha' + s); Q['hip' + s] = aim('hip' + s, 'knee' + s); Q['knee' + s] = aim('knee' + s, 'foot' + s); }
  const made = new Map(), material = m => { if (made.has(m)) return made.get(m); const em = m.emissive && Math.max(...m.emissive.toArray()) * (m.emissiveIntensity ?? 1) > .2 && !m.emissiveMap; const lines = !m.map && cfg.panelLines !== false, r = em ? new THREE.MeshBasicMaterial({ color: m.emissive.clone().multiplyScalar(1.6), fog: false }) : toonMat({ vertexColors: false, color: (m.color || new THREE.Color('#ccc')).clone(), map: m.map || (lines ? armourTex : null) }); r.userData = { em, lines }; made.set(m, r); return r; };
  const bounds = {}, pieces = {}; for (const key in bins) { const j = key.startsWith('pad') ? 'sh' + key[3] : key, M = new THREE.Matrix4().makeRotationFromQuaternion(Q[j]).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-P[j].x, -P[j].y, -P[j].z)); bounds[key] = new THREE.Box3();
    pieces[key] = [...bins[key]].map(([m, e]) => { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(e.u, 2)); g.applyMatrix4(M); g = toCreasedNormals(g, .6); const mat = material(m); if (mat.userData.lines) boxUV(g); addSmoothNormals(g); g.computeBoundingBox(); bounds[key].union(g.boundingBox); return { g, mat }; }); }
  const piece = key => { const G = new THREE.Group(); for (const { g, mat } of pieces[key] || []) { const m = new THREE.Mesh(g, mat); if (mat.userData.em) m.userData.light = true; else { m.castShadow = m.receiveShadow = m.userData.solid = true; const o = new THREE.Mesh(g, ink); o.userData.ink = true; G.add(o); } G.add(m); } return G; };
  const at = { torso: off('pelvis', 'torso'), head: off('torso', 'head') }; for (const s of 'LR') Object.assign(at, { ['sh' + s]: off('torso', 'sh' + s), ['el' + s]: [0, -len('sh' + s, 'el' + s), 0], ['ha' + s]: [0, -len('el' + s, 'ha' + s), 0], ['hip' + s]: off('pelvis', 'hip' + s) });
  const hb = bounds.haR, grip = { pos: cfg.grip?.pos || [0, hb ? (hb.min.y + hb.max.y) / 2 : 0, 0], rot: (cfg.grip?.rot || [0, 0, 0]).map(THREE.MathUtils.degToRad), scale: cfg.grip?.scale || 1 };
  return { cfg, warn, names, tris, map: [...map].map(([n, j]) => [label(n), j]), piece, bounds, grip, foreLen: len('elR', 'haR'),
    opts: { at, thigh: (len('hipL', 'kneeL') + len('hipR', 'kneeR')) / 2, shin: (len('kneeL', 'footL') + len('kneeR', 'footR')) / 2, lift: (P.pelvis.y - (P.hipL.y + P.hipR.y) / 2 + (P.footL.y + P.footR.y) / 2 - all.min.y) * k } };
}

export const custom = { player: null, enemy: null }, notes = [];
let files = []; try { const r = await fetch('/models.json'); if (r.ok) files = await r.json(); } catch { /* another server: built-in machines only */ }
for (const [who, h] of [['player', 18], ['enemy', 19.5]]) {
  if (!files.includes(who + '.glb')) continue; const file = `models/${who}.glb`;
  try {
    let cfg = {}; if (files.includes(who + '.json')) { const t = await (await fetch(`/models/${who}.json`)).text(); try { cfg = JSON.parse(t); } catch (e) { throw new Error(`models/${who}.json is not valid JSON: ${e.message}`); } }
    const gltf = await new GLTFLoader().loadAsync(`/${file}`); custom[who] = cut(gltf, cfg, h); notes.push({ who, ok: true, text: `${file} loaded`, warn: custom[who].warn }); for (const w of custom[who].warn) console.info(`[${file}] ${w}`);
  } catch (e) { notes.push({ who, ok: false, text: `${file}: ${/draco|meshopt|ktx2/i.test(e.message) ? 'compressed GLB files are not supported; export it again without compression' : e.message}`, warn: [] }); }
}
