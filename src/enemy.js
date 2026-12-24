import * as THREE from 'three';
import { clamp, wrap, rand } from './util.js';
import { Lash, setShield, shieldStage } from './mech.js';
import { MACHINES, LASH } from './machines.js';
import { Trail, ARC } from './fx.js';
import { Scars, shed } from './damage.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const pick = a => { let s = a.reduce((x, y) => x + Math.max(0, y[1]), 0) * Math.random(); for (const [n, w] of a) { s -= Math.max(0, w); if (s <= 0) return n; } return a[0][0]; };
// wind-up / strike pose, timings (s), damage, reach. red = cannot be guarded, must be evaded
const MOVES = {
  slashA: { w: 'windA', h: 'hitA', wind: .58, act: .16, rec: .5, dmg: 95, reach: 21.5, step: 46, next: 'slashB' },
  slashB: { w: 'windB', h: 'hitB', wind: .36, act: .16, rec: .6, dmg: 95, reach: 21.5, step: 42, next: 'heavy' },
  heavy: { w: 'windH', h: 'hitH', wind: .95, act: .16, rec: .95, dmg: 190, reach: 23.5, step: 60, red: true },
};
const PUSHY = new Set(['rush', 'lash', 'leap', 'approach', 'heavy', 'circle']);
const DODGES = 4; // thruster bursts before the engine has to vent
export class Enemy {
  constructor(game) { this.g = game; this.lash = new Lash(game.scene); this.trails = {}; for (const id in MACHINES) this.trails[id] = new Trail(game.scene, MACHINES[id].trail); this.pos = V(); this.vel = V(); }
  mount(rig, m) { this.rig = rig; this.m = m; this.max = m.ehp; this.scars = rig.scars ||= new Scars(rig); this.trail = this.trails[m.id]; rig.ghost(false); this.reset(); }
  /** Put the machine back together (scars, shoulder armour, arms). */
  repair() { const r = this.rig; this.scars.clear(); for (const s of ['R', 'L']) { const sh = r.j['sh' + s]; if (r.pads[s].parent !== sh) sh.add(r.pads[s]); r.pads[s].position.set(0, 0, 0); r.pads[s].rotation.set(0, 0, 0); r.pads[s].scale.set(1, 1, 1); r.joints[s].visible = false; if (sh.parent !== r.j.torso) r.j.torso.add(sh); sh.position.copy(r.shPos[s]); sh.scale.set(1, 1, 1); } r.eye.color.set(this.m.eye).multiplyScalar(2); if (r.shield) { r.shield.visible = true; setShield(r.shield, 0); } }
  reset() {
    const r = this.rig; this.repair();
    Object.assign(this, { yaw: Math.PI, hp: this.max, bal: 0, balT: 0, exposed: null, poise: 0, state: 'idle', t: 0, dur: 1, move: null, strafe: 1, weaveT: 0, juice: DODGES, vent: 0, grounded: true, combo: 0, evadeCd: 0, glintT: 0, wall: this.m.shield });
    this.pos.set(0, 0, 60); this.pos.y = this.g.world.floor(0, 60); this.vel.set(0, 0, 0); r.pose('idle'); r.snap(); r.arm?.(this.m.main === 'rifle' ? 'rifle' : 'saber'); this.lash.hide();
  }
  center() { return V(this.pos.x, this.pos.y + 11.5, this.pos.z); }
  get fwd() { return V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  go(s, dur = 1) { this.state = s; this.t = 0; this.dur = dur; this.fired = 0; this.done = false; this.feint = false; }
  get rage() { return this.exposed ? 1 : 0; }
  tell(red) { this.g.snd.glint(red); this.glintT = .4; this.glintRed = red; }
  attack(n) { this.move = MOVES[n]; this.rig.arm?.('saber'); this.go('wind', this.move.wind * this.g.diff.wind * (this.rage ? .88 : 1)); this.feint = this.g.di > 0 && Math.random() < this.m.ai.feint; this.tell(!!this.move.red); const q = () => this.rig.world('haR', [0, 0, 11]); this.g.fx.star(q(), this.move.red ? 20 : 13, this.move.red ? '#ff4040' : '#ffffff', .4, q); }
  decide(dist) {
    const a = this.g.diff.aggr + this.rage * .35, K = this.m.ai, zone = dist < 32 ? 'near' : dist < (this.m.main === 'lash' ? LASH.len - 6 : 90) ? 'mid' : 'far'; this.strafe = Math.random() < .5 ? -1 : 1; if (dist > 210) return this.begin('approach');
    const c = pick(K[zone].map(([n, w]) => [n, n === 'leap' && dist > 125 || n === 'guard' && this.wall <= 0 ? 0 : PUSHY.has(n) ? w * a : w])); MOVES[c] ? this.attack(c) : this.begin(c);
  }
  begin(c) {
    const w = this.g.diff.wind; if (c === 'lash') { this.go('lashW', .72 * w); this.tell(false); this.g.snd.zap(); } else if (c === 'gun') this.go('gun', 1.5); else if (c === 'leap') { this.go('leapW', .5 * w); this.tell(true); }
    else if (c === 'beam') { this.rig.arm?.('rifle'); this.go('beam', .95 * w); this.tell(true); this.g.snd.charge(.95 * w); } else if (c === 'back') this.go('back', .45); else if (c === 'guard') this.go('guard', rand(.6, 1.2)); else this.go(c, c === 'rush' ? 1.6 : c === 'approach' ? rand(1, 1.8) : c === 'circle' ? rand(.7, 1.1) : rand(.6, 1.2));
  }
  // ---------------------------------------------------------------- evasion: read the shot, break the line, make the distance pay
  /** Free to abandon what it is doing? Wind-ups can be dropped early; blows, falls and stumbles cannot. */
  loose() { const S = this.state; return !(['stagger', 'strike', 'hurt', 'leap', 'leapW', 'tether', 'snared', 'hop', 'evade', 'slip', 'sway', 'clash', 'lash'].includes(S) || (S === 'wind' && this.t > this.dur * .4) || (S === 'rec' && this.t < this.dur * .5)) && this.juice >= 1 && this.evadeCd <= 0; }
  burst(s, dur) {
    const g = this.g, d = g.player.pos.clone().sub(this.pos).setY(0).normalize(), side = V(-d.z, 0, d.x), v = this.vel.dot(side); this.strafe = Math.abs(v) > 12 ? -Math.sign(v) : Math.random() < .5 ? -1 : 1; // against its own drift, so that a led shot goes wide
    const free = k => { const q = this.pos.clone().addScaledVector(side, k * 26); q.y = g.world.floor(q.x, q.z) + 8; return !g.world.solid(q); }; if (!free(this.strafe)) this.strafe *= -1;
    this.lash.hide(); this.juice--; this.evadeCd = .4; this.go(s, dur); side.multiplyScalar(this.strafe); if (s === 'hop') { this.vel.set(side.x * 58 + d.x * 18, 27, side.z * 58 + d.z * 18); this.grounded = false; } else this.vel.addScaledVector(side, s === 'sway' ? 0 : 46);
    g.snd.burst(clamp(1.2 - this.pos.distanceTo(g.player.pos) / 160, .2)); g.fx.dust(this.pos, 12, 5, 22, 6); for (let i = 0; i < 5; i++) g.fx.jet(this.rig.world('torso', [0, 3, -4]), side.clone().negate(), 2.4);
    if (this.juice < 1) { this.vent = 1.5; g.story.on('vent'); }
  }
  sawShot(dist) {
    if (!this.loose() || Math.random() > Math.min(.95, this.g.diff.evade * this.m.ai.read * clamp(dist / 100, .3, 1))) return; const r = Math.random();
    r < .4 && dist > 45 && this.m.ai.read > 1 ? this.burst('slip', .42) : r < .62 && dist > 60 ? this.burst('hop', 1.5) : this.burst('evade', .34);
  }
  /** The player has committed to a slash: step out of its reach and come back in, or go round the side. */
  sawSlash(a) { const dist = this.pos.distanceTo(this.g.player.pos); if (dist > 62 || !this.loose() || Math.random() > this.g.diff.evade * this.m.ai.read * (a.heavy ? .9 : .6)) return; dist > 24 && Math.random() < .4 ? this.burst('slip', .4) : this.burst('sway', .3); }
  weave(dt) { if ((this.weaveT -= dt) < 0) { this.weaveT = rand(.3, .85) / this.m.ai.read; if (Math.random() < .7) this.strafe *= -1; } }
  update(dt) {
    const g = this.g, p = g.player, r = this.rig; if (g.state !== 'fight' && g.state !== 'lost') { this.free(dt); return; }
    this.t += dt; this.evadeCd -= dt; this.balT -= dt; this.glintT -= dt; if (this.balT <= 0 && this.state !== 'stagger') this.bal = Math.max(0, this.bal - 3 * dt);
    if (this.vent > 0) { this.vent -= dt; if (Math.random() < dt * 34) g.fx.smoke(r.world('torso', [rand(-2, 2), 5, -4]), 1.5); if (this.vent <= 0) this.juice = 1; } else this.juice = Math.min(DODGES, this.juice + dt * .75 * g.diff.aggr);
    const to = p.pos.clone().sub(this.pos), dist = Math.hypot(to.x, to.z) || 1, d = to.clone().setY(0).normalize(), want = V(); let acc = 90, turn = 5, stride = false; const S = this.state, end = this.t >= this.dur; if (g.state === 'lost' && !['stagger', 'idle'].includes(S)) this.go('idle', 99); if (['approach', 'strafe', 'rush', 'gun'].includes(S)) this.weave(dt); const side = V(-d.z, 0, d.x).multiplyScalar(this.strafe);
    switch (S) {
      case 'idle': r.pose('idle', 6); if (end && g.state === 'fight') this.decide(dist); break;
      case 'approach': want.copy(d).multiplyScalar(54).addScaledVector(side, 40); acc = 190; r.pose('boost', 7); if (dist < 58 || end) this.decide(dist); break;
      case 'strafe': want.copy(side).multiplyScalar(dist > 60 ? 46 : 20).addScaledVector(d, dist > 90 ? 12 : 0); if (dist > 60) acc = 170; r.pose(dist > 60 ? 'boost' : 'idle', 6); stride = dist <= 60; if (end) this.decide(dist); break;
      case 'circle': want.copy(side).multiplyScalar(66).addScaledVector(d, (dist - 30) * 1.6); acc = 260; turn = 8; r.pose('boost', 10); if (end) dist < 40 ? this.attack(pick([['slashA', 2], ['slashB', 2], ['heavy', .6]])) : this.decide(dist); break; // round to the blind side
      case 'evade': want.copy(side).multiplyScalar(100); acc = 760; r.pose('boost', 14); if (end) this.decide(dist); break;
      case 'slip': want.copy(side).multiplyScalar(78).addScaledVector(d, 70); acc = 640; turn = 8; r.pose('boost', 14); if (end) dist < 38 ? this.attack(Math.random() < .3 ? 'heavy' : 'slashB') : this.begin('rush'); break; // forward, past the line of fire
      case 'hop': r.pose('air', 12); if ((this.grounded && this.t > .2) || end) this.decide(dist); break;
      case 'sway': want.copy(d).multiplyScalar(-96); acc = 900; r.pose('air', 16); if (end) dist < 48 ? this.attack(Math.random() < .3 ? 'heavy' : 'slashA') : this.decide(dist); break;
      case 'back': want.copy(d).multiplyScalar(-72); acc = 420; r.pose('air', 12); if (end) this.begin(this.m.main === 'rifle' ? pick([['beam', 1.4], ['gun', 1], ['strafe', .6]]) : pick([['gun', .8], ['lash', 1.6], ['circle', .7]])); break;
      case 'rush': want.copy(d).multiplyScalar(84).addScaledVector(side, dist > 45 ? 38 : 0); acc = 260; r.pose('boost', 10); if (dist < 27) this.attack(Math.random() < .28 ? 'heavy' : Math.random() < .5 ? 'slashA' : 'slashB'); else if (end) this.decide(dist); break;
      case 'guard': r.pose('guard', 14); want.copy(side).multiplyScalar(9); if (end) this.decide(dist); break;
      case 'gun': r.pose('gun', 12); want.copy(side).multiplyScalar(30); acc = 130; if (this.t > .4 && this.fired < 12 && this.t > .4 + this.fired * .075) { this.fired++; const o = this.m.main === 'rifle' ? r.world('head', [this.fired % 2 ? .8 : -.8, 1.4, 1.4]) : r.world('elL', [0, -4.6, 1.2]), T = p.chest.add(p.vel.clone().multiplyScalar(dist / 260 * g.diff.lead)), v = T.sub(o).normalize(), s = g.diff.spread * this.m.ai.spread; v.add(V(rand(-s, s), rand(-s, s), rand(-s, s))).normalize(); g.fx.shoot(this.m.gun.kind === 'bullet' ? 'bullet' : 'ebullet', o, v, 260, 'enemy', 13); g.fx.spk.spawn(o, V(), 2, .05, new THREE.Color(this.m.eye), {}); g.snd.gun(.6); } if (end) this.decide(dist); break;
      case 'beam': { r.pose('aim', 12); turn = this.t > this.dur - .2 ? .3 : 6; want.copy(side).multiplyScalar(dist < 40 ? 0 : 10); const o = r.world('haR', [0, .5, 8.4]); if (Math.random() < dt * 40) g.fx.spk.spawn(o, V(), 1 + 2.5 * this.t / this.dur, .06, ARC, {}); if (!this.aimed && this.t > this.dur - .2) { const s = .012 * this.m.ai.spread; this.aimed = p.chest.addScaledVector(p.vel, (dist / 640 + .2) * g.diff.lead).add(V(rand(-s, s), rand(-s, s), rand(-s, s)).multiplyScalar(dist)); } // the line is fixed just before it fires: move then
        if (end) { const v = this.aimed.sub(o).normalize(); this.aimed = null; g.fx.shoot('beam', o, v, 640, 'enemy', 140); g.fx.flash(o, .6, '#58ccff'); g.fx.star(o, 16, '#bff2ff', .18); g.snd.beam(clamp(1.25 - dist / 260, .45)); g.shake(.4 * clamp(1.2 - dist / 150)); this.vel.addScaledVector(this.fwd, -18); this.go('beamR', .55 * g.diff.wind); } break; }
      case 'beamR': r.pose('aim', 8); turn = 2; if (end) this.decide(dist); break;
      case 'wind': { const m = this.move; r.pose(m.w, 11); turn = 7; if (dist > 17) want.copy(d).multiplyScalar(this.t > this.dur * .55 ? m.step : 12); if (this.feint && this.t > this.dur * .55 && this.juice >= 1) { this.burst('slip', .32); break; } if (end) { this.go('strike', m.act); g.snd.swing(m.red ? .55 : .75); } break; }
      case 'strike': { const m = this.move; r.pose(m.h, 26); turn = 1; want.copy(this.fwd).multiplyScalar(m.step * .5); this.trail.push(r.world('haR', [0, 0, 5]), r.world('haR', [0, -.3, 11.5]));
        if (!this.done && this.t > m.act * .5) { this.done = true; const face = Math.abs(wrap(Math.atan2(to.x, to.z) - this.yaw)); if (dist < m.reach && face < .85 && p.pos.y - this.pos.y < 13) { if (p.atk && p.atk.phase !== 'rec' && !(p.atk.phase === 'lunge' && p.atk.t < .05)) { g.startClash(m.red || p.atk.heavy); break; } const res = p.damage({ dmg: m.dmg, from: this.pos, melee: true, unblock: m.red, push: 34 }); if (res === 'parry') { this.addBal(32, true); if (this.state !== 'stagger') { this.go('hurt', .95); this.vel.addScaledVector(d, -30); } break; } } if (m.red) { const q = this.pos.clone().addScaledVector(this.fwd, 13); q.y = g.world.floor(q.x, q.z, q.y + 4); g.fx.dust(q, 16, 5, 18, 14); g.fx.mark(q, 4); g.snd.boom(.5); g.shake(.4 * clamp(1 - dist / 80)); } }
        if (end) this.go('rec', m.rec * g.diff.wind); break; }
      case 'rec': turn = 1.5; if (this.t < .2) this.trail.push(r.world('haR', [0, 0, 5]), r.world('haR', [0, -.3, 11.5])); { const m = this.move; if (m.next && dist < 34 && this.t > .12 && !this.chk) { this.chk = true; if (Math.random() < g.diff.combo + this.rage * .2 && this.combo < 2) { this.combo++; this.chk = false; this.attack(m.next); break; } } } if (end) { this.chk = false; this.combo = 0; Math.random() < .45 ? this.go('back', .4) : this.decide(dist); } break;
      case 'lashW': r.pose('windL', 10); turn = 6; { const a = r.world('haL'), b = a.clone().add(V(0, 12 + Math.sin(this.t * 14) * 5, 0)).addScaledVector(this.fwd, -22); this.lash.set(a, b, 13, true, dt); if (Math.random() < .5) g.fx.arcs(b, 2, 2); } if (end) { this.go('lash', .4); g.snd.lash(); this.lashT = p.chest.addScaledVector(p.vel, .06 + dist / 700); } break;
      case 'lash': r.pose('hitL', 24); turn = .4; { const R = LASH.len, k = clamp(this.t / .24), a = r.world('haL'); this.lashD = this.lashT.clone().sub(a).normalize(); const b = a.clone().addScaledVector(this.lashD, R * k); this.lash.set(a, b, 14 * (1 - k) + 1.4, true, dt); g.fx.arcs(b, 2, 2); if (!this.done) { const o = p.chest.sub(a), l = clamp(o.dot(this.lashD), 0, R * k), gap = o.sub(this.lashD.clone().multiplyScalar(l)).length(); if (gap < LASH.wide && l < R * k) { this.done = true; const res = p.damage({ dmg: LASH.dmg, from: this.pos, push: 0, lash: true }); if (res === 'hit') { p.tether = 3; p.stun = 0; p.rattle(.3); g.story.on('lash'); this.go('tether', 3); g.snd.alarm(); break; } if (res === 'block') this.go('rec2', .5); } } } if (this.state === 'lash' && end) this.go('rec2', .55); break;
      case 'rec2': r.pose('idle', 6); { const a = r.world('haL'), k = 1 - clamp(this.t / .35); k > 0 ? this.lash.set(a, a.clone().addScaledVector(this.lashD || d, LASH.len * .9 * k).add(V(0, -6 * (1 - k), 0)), 6, false, dt) : this.lash.hide(); } if (end) { this.lash.hide(); this.decide(dist); } break;
      case 'tether': r.pose('gun', 8); this.lash.set(r.world('haL'), p.eye.addScaledVector(p.aim, 8).add(V(0, -3, 0)), 1.2, true, dt); if (p.tether <= 0 || end) { p.tether = 0; this.lash.hide(); dist < 40 ? this.attack('slashA') : this.decide(dist); } else if (dist < 22) { p.tether = 0; this.lash.hide(); this.attack('heavy'); } break;
      case 'snared': r.pose('stagger', 9); turn = 1; acc = 300; if (dist > 18) want.copy(d).multiplyScalar(LASH.pull * 1.15); if (Math.random() < dt * 20) g.fx.arcs(this.center(), 4, 3); if (end || dist < 19) this.go('hurt', .55); break;
      case 'leapW': r.pose('stagger', 9); if (end) { const T = clamp(dist / 78, .75, 1.35); this.vel.set(d.x * dist / T, 20 * T, d.z * dist / T); this.grounded = false; this.go('leap', 3); g.fx.dust(this.pos, 22, 6, 24, 9); g.snd.dash(); } break;
      case 'leap': r.pose(this.vel.y > 0 ? 'windH' : 'hitH', this.vel.y > 0 ? 9 : 14); if (this.grounded) { g.snd.boom(.9); g.shake(clamp(1.3 - dist / 90)); const q = this.pos.clone(); g.fx.ring(q.setY(q.y + 1), 34, .55, '#ffb070'); g.fx.dust(this.pos, 34, 8, 40, 14); g.fx.mark(this.pos, 9); g.world.crushNear(this.pos.x, this.pos.z, 20, p => g.crush(p)); if (dist < 25 && p.grounded) p.damage({ dmg: 130, from: this.pos, unblock: dist < 12, melee: false, push: 48 }); this.move = MOVES.heavy; this.go('rec', .85); } break;
      case 'hurt': r.pose('hurt', 16); turn = 0; if (end) this.m.ai.read > 1 && this.juice >= 1 && Math.random() < .5 ? this.burst(Math.random() < .5 ? 'sway' : 'slip', .32) : Math.random() < .5 ? this.go('back', .4) : this.decide(dist); break;
      case 'stagger': r.pose('stagger', 7); turn = 0; if (Math.random() < dt * 9) { g.fx.arcs(this.center(), 4, 3); g.fx.smoke(this.center(), 1); } if (end) { this.bal = 25; g.story.on('recover'); this.go('back', .5); } break;
    }
    if (this.state !== 'beam') this.aimed = null;
    // locomotion
    if (this.grounded) { const dx = want.x - this.vel.x, dz = want.z - this.vel.z, m = Math.hypot(dx, dz) || 1, s = Math.min(m, acc * dt); this.vel.x += dx / m * s; this.vel.z += dz / m * s; }
    if (dist < 16 && !['stagger', 'hurt'].includes(S)) { this.vel.x -= d.x * 60 * dt; this.vel.z -= d.z * 60 * dt; }
    this.yaw = wrap(this.yaw + clamp(wrap(Math.atan2(to.x, to.z) - this.yaw), -turn * dt, turn * dt)); this.vel.y -= 40 * dt; this.pos.addScaledVector(this.vel, dt);
    const fl = g.world.floor(this.pos.x, this.pos.z, this.pos.y); if (this.pos.y <= fl || (this.grounded && this.pos.y - fl < 2.5 && this.vel.y <= 0)) { if (!this.grounded && this.vel.y < -12) { g.snd.land(clamp(1.1 - dist / 150, .15)); g.fx.dust(this.pos, 14, 5, 18, 5); g.shake(.4 * clamp(1 - dist / 90)); } this.pos.y = fl; this.vel.y = 0; this.grounded = true; } else this.grounded = false;
    if (g.world.collide(this.pos, 5) && ['approach', 'rush', 'strafe', 'circle'].includes(S)) this.vel.addScaledVector(side, 160 * dt); g.world.crushNear(this.pos.x, this.pos.z, 3.5, p => g.crush(p));
    this.body(dt, stride);
  }
  body(dt, stride) {
    const g = this.g, r = this.rig, sp = Math.hypot(this.vel.x, this.vel.z); if (r.update(dt, stride ? sp : 0)) { const n = clamp(1.15 - g.player.pos.distanceTo(this.pos) / 85); this.foot = -(this.foot || 1); const f = this.fwd, q = this.pos.clone().add(V(-f.z, 0, f.x).multiplyScalar(this.foot * 2)); g.fx.dust(q, 8, 3.5, 10, 3); g.fx.mark(q, 2.6); g.snd.stepS(.25 + .75 * n); if (g.state === 'fight') { g.shake(.34 * n); g.kick(-2.5 * n); g.input.rumble(.25 * n, 0, 70); } } if (!stride && sp > 25 && this.grounded && Math.random() < dt * 55) g.fx.dust(this.pos.clone().addScaledVector(this.vel, .04), 1, 4, 9, 5); if (sp > 30 && Math.random() < dt * 60) g.fx.jet(r.world('torso', [0, 3, -4]), this.vel.clone().normalize().negate(), 1.6);
    if (!r.smokeless && Math.random() < dt * (this.rage ? 9 : 4)) g.fx.smoke(r.world('torso', [rand(-1.3, 1.3), 9, -4]), .7); if (this.exposed && Math.random() < dt * 7) g.fx.sparks(r.world('sh' + this.exposed), 4, 18);
    this.scars.update(dt); const wear = 1 - this.hp / this.max; if (wear > .3 && Math.random() < dt * wear * 4) { const q = this.scars.spot(); if (q) { g.fx.smoke(q, .25 + wear * .3); if (Math.random() < wear * .3) g.fx.sparks(q, 5, 20); } }
    r.root.position.copy(this.pos); r.root.rotation.y = this.yaw; this.trail.update(dt, .22); r.fire.color.set('#ff7a2a').multiplyScalar(1.5 + .3 * Math.sin(g.time * 9) + this.rage * .8); const hot = this.state === 'wind' || this.state === 'strike'; r.edge.color.set(hot && this.move.red ? '#ff3520' : '#ff9a45').multiplyScalar(hot ? 2.4 : 1.2);
  }
  free(dt) { this.vel.multiplyScalar(Math.exp(-3 * dt)); this.body(dt, false); }
  addBal(n) { if (this.state === 'stagger') return; this.bal += n * (1 + (1 - this.hp / this.max) * .7) * this.g.diff.bal; this.balT = 2.6; if (this.bal >= 100) { this.bal = 100; this.lash.hide(); this.g.player.tether = 0; this.go('stagger', this.g.diff.open); this.vel.multiplyScalar(.2); this.g.opened(); } }
  /** Poise: after a flinch it shrugs off light hits for a while and answers back. */
  flinch(d) { if (this.g.time < (this.poise || 0)) return false; this.poise = this.g.time + d + 2.4 / this.g.diff.aggr; return true; }
  /** Leaves a mark where the hit landed and throws plate loose as the armour wears down. */
  wound(kind, from, to, was, angle) {
    const g = this.g, at = this.scars.add(kind, from, to, angle) || this.scars.add(kind, from, this.center(), angle), out = g.player.pos.clone().sub(this.pos).setY(0).normalize(), c = this.m.scrap; if (!at) return;
    for (const k of [.75, .5, .25]) if (was > this.max * k && this.hp <= this.max * k) { shed(g.fx, at, out, c, 6); g.fx.boom(at, .6); g.snd.boom(.5); g.stop = Math.max(g.stop, .06); if (k === .5) g.story.on('worn'); return; } if (Math.random() < .5) shed(g.fx, at, out, c, 1);
  }
  lashCut() { const g = this.g; g.story.on('cut'); this.lash.hide(); g.fx.sparks(g.player.eye.addScaledVector(g.player.aim, 11), 30, 50, ARC); g.snd.clash(); g.impact(.06, .4); this.go('hurt', 1); this.addBal(24); }
  /** Wear on the carried shield; hides and explodes it once depleted. */
  wearWall(n) { if (!this.rig.shield) return; this.wall -= n; setShield(this.rig.shield, shieldStage(this.wall / this.m.shield)); if (this.wall <= 0) { this.rig.shield.visible = false; this.g.fx.boom(this.rig.world('elL', [1.4, -1.8, 0]), .5); this.g.snd.boom(.7); this.g.story.on('wallGone'); } }
  /** Caught by the player's lash. */
  snare() {
    const g = this.g, d = g.player.pos.clone().sub(this.pos).setY(0).normalize(); if (this.wall > 0 && (this.state === 'guard' || (this.loose() && Math.random() < g.diff.block * .6)) && d.dot(this.fwd) > .2) { this.go('guard', .5); this.wearWall(70); g.snd.clash(); g.fx.sparks(this.center().addScaledVector(d, 4), 24, 45, ARC); return 'block'; }
    this.hp = Math.max(1, this.hp - LASH.dmg); g.hitMark = 1; g.snd.hit(.8); g.impact(.07, .5); this.lash.hide(); if (this.state !== 'stagger') { this.go('snared', 1.6); this.addBal(16); } return 'hit';
  }
  takeShot(s) {
    const g = this.g, d = g.player.pos.clone().sub(this.pos).setY(0).normalize(), beam = s.kind === 'beam'; if (this.state === 'guard' && this.wall > 0 && d.dot(this.fwd) > .3 && (!beam || Math.random() < .55)) { g.fx.sparks(s.p, beam ? 30 : 2, 50); this.wearWall(beam ? 110 : s.dmg * .7); if (beam) { g.snd.clash(); this.vel.addScaledVector(d, -30); this.addBal(12); } return; }
    const was = this.hp; this.hp = Math.max(1, this.hp - s.dmg); if (beam) { const d2 = s.v.clone().normalize(); this.wound('burn', s.p.clone().addScaledVector(d2, -14), s.p.clone().add(V(rand(-1.5, 1.5), rand(-2, 2), 0)), was); g.story.on('beam'); g.player.steady(.1); } this.addBal(beam ? 24 : s.dmg * .08); g.hitMark = beam ? 1 : .5;
    if (beam) { g.fx.boom(s.p, 1.05); g.snd.boom(.75); g.snd.hit(1); g.stat.beam++; g.stop = Math.max(g.stop, .05); g.shake(.35); this.vel.addScaledVector(d, -44); if (!['stagger', 'strike', 'leap'].includes(this.state) && (this.state !== 'wind' || !this.move.red) && this.flinch(.6)) this.go('hurt', .6); } else g.fx.sparks(s.p, 3, 24);
  }
  takeMelee(a) {
    const g = this.g, p = g.player, B = p.m.blade, d = p.pos.clone().sub(this.pos).setY(0).normalize(), at = this.center().addScaledVector(d, 4);
    if (this.state === 'stagger') { const side = this.exposed || a.side || 'R'; if (!this.exposed) return g.breakShoulder(side); return g.sever(side); }
    if (this.state === 'strike') return g.startClash(a.heavy);
    const canG = this.wall > 0 && ['idle', 'strafe', 'guard', 'approach', 'gun', 'back', 'circle'].includes(this.state), blocks = canG && d.dot(this.fwd) > .2 && Math.random() < (this.state === 'guard' ? 1 : g.diff.block) * (a.heavy ? .45 : 1);
    if (blocks) { this.go('guard', .5); g.snd.clash(); g.fx.sparks(at, 34, 55); g.impact(.07, .45); this.addBal(a.heavy ? 13 : 4); this.wearWall(a.heavy ? 110 : 55); p.vel.addScaledVector(d, 24); this.vel.addScaledVector(d, -24); if (Math.random() < .4 && this.state !== 'stagger') this.attack('slashB'); return; }
    const was = this.hp, snared = this.state === 'snared'; this.hp = Math.max(1, this.hp - (a.heavy ? B.heavy + B.charge * a.charge : B.dmg)); g.stat.saber++; p.steady(.1); this.wound('cut', p.eye, this.center().add(V(rand(-2.5, 2.5), rand(-2, 3), 0)), was, [.8, .1, 1.5, -.15][a.i] + rand(-.2, .2)); g.story.on('slash'); g.hitMark = 1; g.fx.sparks(at, 44, 60); g.fx.boom(at, .3); g.snd.hit(1); g.impact(a.heavy ? .13 : .085, .75); g.input.rumble(.9, .6, 140); this.vel.addScaledVector(d, a.heavy ? -46 : -18); this.addBal((a.heavy ? 13 + 15 * a.charge : 8) * B.dmg / 58); if (this.state === 'stagger') return; if (snared || (a.heavy && a.charge > .9)) this.go('hurt', .7); else if (this.state !== 'wind') { if (this.flinch(.42)) this.go('hurt', .42); else this.attack(pick([['slashA', 2], ['slashB', 2], ['heavy', .6]])); }
  }
}
