// Lasting damage: burns and glowing cuts stuck to the armour they hit, and loose shards of plate.
import * as THREE from 'three';
import { Parts, plate, hull } from './toon.js';
import { rand } from './util.js';
const flat = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new THREE.ShapeGeometry(s); };
const star = (n, a, b) => flat(Array.from({ length: n * 2 }, (_, i) => { const t = i / n * Math.PI, r = i % 2 ? a * rand(.7, 1.1) : b * rand(.75, 1.2); return [Math.cos(t) * r, Math.sin(t) * r]; }));
const BURN = [0, 1, 2].map(() => star(9, .5, .95)), CORE = star(7, .16, .34), GASH = flat([[-2.3, 0], [-.9, .22], [.4, .3], [2.4, .02], [.7, -.2], [-.7, -.26]]), LINE = flat([[-2, 0], [-.3, .09], [2.1, .01], [.2, -.08]]);
const dark = new THREE.MeshBasicMaterial({ color: '#1b1216', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const ray = new THREE.Raycaster(), HOT = new THREE.Color('#ffb050').multiplyScalar(2.4), COLD = new THREE.Color('#4a1a14');
export class Scars {
  list = [];
  constructor(rig) { this.rig = rig; }
  add(kind, from, to, angle = 0) {
    const solids = []; this.rig.root.updateMatrixWorld(true); this.rig.root.traverse(o => { if (o.userData.solid) solids.push(o); }); ray.set(from, to.clone().sub(from).normalize()); const h = ray.intersectObjects(solids, false)[0]; if (!h) return null;
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: HOT.clone(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), burn = kind === 'burn'; g.add(new THREE.Mesh(burn ? BURN[Math.floor(rand(3))] : GASH, dark), new THREE.Mesh(burn ? CORE : LINE, mat)); g.children[1].position.z = .03;
    g.position.copy(h.point).addScaledVector(h.face.normal.clone().transformDirection(h.object.matrixWorld), .06); h.object.parent.worldToLocal(g.position); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), h.face.normal); g.rotateZ(burn ? rand(6.28) : angle); g.scale.setScalar(burn ? rand(.9, 1.3) : rand(.8, 1.1)); h.object.parent.add(g);
    this.list.push({ g, mat, t: 0 }); if (this.list.length > 30) this.drop(this.list.shift()); return h.point;
  }
  drop(s) { s.g.removeFromParent(); s.mat.dispose(); }
  update(dt) { for (const s of this.list) if (s.t < 6) { s.t += dt; s.mat.color.copy(COLD).lerp(HOT, Math.exp(-s.t * .8)); } }
  /** World position of a random scar, for trailing smoke. */
  spot() { const s = this.list[Math.floor(rand(this.list.length))]; return s ? s.g.getWorldPosition(new THREE.Vector3()) : null; }
  clear() { this.list.forEach(s => this.drop(s)); this.list = []; }
}
export function shed(fx, at, dir, colors, n = 4) { for (let i = 0; i < n; i++) { const s = rand(.5, 1.3), o = new Parts().add(i % 2 ? plate(1.5 * s, .22, 1.1 * s, { b: .06, tx: .6 }) : hull([[-.8 * s, 0, 0], [.7 * s, .1, .5 * s], [.2, 0, -.8 * s], [0, .25, 0], [.5 * s, -.1, -.3]]), colors[i % colors.length]).build(); o.position.copy(at).add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1))); fx.scene.add(o); fx.toss(o, dir.clone().multiplyScalar(rand(6, 18)).add(new THREE.Vector3(rand(-9, 9), rand(10, 24), rand(-9, 9))), new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9))); } }
