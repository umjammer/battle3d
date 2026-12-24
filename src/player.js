import * as THREE from 'three';
import { clamp, damp, wrap, rand } from './util.js';
import { Lash, setShield } from './mech.js';
import { LASH } from './machines.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const EYE = 16.4;

export class Player {
  constructor(game) { this.g = game; this.lash = new Lash(game.scene); this.pos = V(); this.vel = V(); }
  /** Climb into a machine. */
  mount(rig, m) { this.rig = rig; this.m = m; rig.shield ||= new THREE.Group(); this.g.arms.use(m.id); this.reset(); }
  reset() {
    Object.assign(this, { yaw: 0, pitch: 0, hp: this.m.hp, boost: 100, regenAt: 0, beam: 12, beamHeat: 0, vul: this.m.gun.n, shield: this.m.shield, yawR: 0, owe: 0, whip: null, whipCd: 0, autoCd: 0, autoT: 0, broke: 0, nerve: this.m.rookie ? .5 : 0, calm: this.m.rookie ? .4 : 0, grounded: true, locked: true, dash: 0, burnout: 0, stun: 0, inv: 0, guardT: -1, guard: false, atk: null, combo: 0, comboT: 0, queued: false, charge: 0, rifleCd: 0, vulCd: 0, tether: 0, taken: 0, yawV: 0, boosting: false, thrust: false, roll: 0, shake: 0, landed: 0, hitstop: 0 });
    this.pos.set(0, 0, -150); this.pos.y = this.g.world.floor(0, -150); this.vel.set(0, 0, 0); this.lash.hide(); this.rig.shield.visible = true; this.g.arms.mode = this.m.main === 'rifle' ? 'rifle' : 'saber'; this.g.arms.cut = -1; this.g.arms.charge = 0; this.g.arms.hasShield = 1; this.g.arms.clearBits(); this.fixShield();
  }
  fixShield() { const st = this.g.arms.shieldTo(this.shield / this.m.shield); setShield(this.rig.shield, this.g.arms.stage); return st; }
  get fwd() { return V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  get eye() { return V(this.pos.x, this.pos.y + EYE, this.pos.z); }
  get aim() { const c = Math.cos(this.pitch); return V(Math.sin(this.yaw) * c, Math.sin(this.pitch), Math.cos(this.yaw) * c); }
  get chest() { return V(this.pos.x, this.pos.y + 12, this.pos.z); }
  // ---- the pilot: a beginner's hands shake; every success steadies them for good
  rattle(k) { if (this.m.rookie) this.nerve = Math.min(1, this.nerve + k); }
  steady(k) { if (this.m.rookie) { this.nerve = Math.max(0, this.nerve - k); this.calm = Math.max(.05, this.calm - k * .25); } }
  /** Aim drift [right, up] in radians. */
  get sway() { const t = this.g.time, k = this.nerve * .026; return [(Math.sin(t * 2.1) + .5 * Math.sin(t * 5.3)) * k, (Math.cos(t * 1.7) + .4 * Math.sin(t * 4.1)) * k * .7]; }
  spend(n) { if (this.boost <= 0 || this.burnout > 0) return false; this.boost -= n; this.regenAt = .45; if (this.boost <= 0) { this.boost = 0; this.burnout = this.m.overheat; this.g.snd.alarm(); this.g.say('system', 'BOOST DEPLETED', 1.2); } return true; }
  update(dt, input, control) {
    const g = this.g, e = g.enemy, W = g.world, M = this.m, i = control ? input : { mx: 0, my: 0, lx: 0, ly: 0, down: () => false, hit: () => false, released: () => false, takeMouse: () => [0, 0] };
    for (const k of ['dash', 'burnout', 'stun', 'inv', 'rifleCd', 'vulCd', 'comboT', 'regenAt', 'landed', 'whipCd', 'autoCd', 'autoT', 'broke']) this[k] = Math.max(0, this[k] - dt);
    this.nerve = damp(this.nerve, this.calm + (this.hp < M.hp * .3 && M.rookie ? .25 : 0), .22, dt); const to = e.pos.clone().sub(this.pos), dist = Math.hypot(to.x, to.z), oldYaw = this.yaw;
    // ---- look
    const [mx, my] = input.takeMouse(), lx = i.lx, ly = i.ly, sens = control ? 1 : 0;
    if (i.hit('lock')) { this.locked = !this.locked; g.snd.blip(this.locked ? 1200 : 700); }
    if (i.hit('reset')) { this.pitch = 0; }
    // the torso is a heavy turret: it takes time to start swinging and time to stop
    let turn; if (this.locked) {
      const ty = Math.atan2(to.x, to.z), tp = Math.atan2(e.pos.y + 11 - (this.pos.y + EYE), Math.max(dist, 8)), k = this.atk ? 14 : 7;
      turn = clamp(wrap(ty - lx * .55 - this.yaw) * k, -M.turn, M.turn) * (this.atk ? 2 : 1); this.pitch = damp(this.pitch, clamp(tp - ly * .35, -.9, 1.1), 6, dt); this.owe = 0;
    } else { this.owe = clamp(this.owe - mx * .0021 * sens, -.7, .7); turn = clamp(this.owe * 12, -M.turn * 1.5, M.turn * 1.5) - lx * M.turn; this.pitch -= (ly * 1.7 * dt + my * .0019 * sens); }
    { const A = this.atk ? 70 : 20; this.yawR += clamp(turn - this.yawR, -A * dt, A * dt); const s = this.yawR * dt; if (this.owe && Math.sign(s) === Math.sign(this.owe)) this.owe -= Math.abs(s) > Math.abs(this.owe) ? this.owe : s; this.yaw += s; }
    this.pitch = clamp(this.pitch, -.95, 1.15); this.yaw = wrap(this.yaw);
    this.yawV = damp(this.yawV, wrap(this.yaw - oldYaw) / Math.max(dt, .001), 12, dt);
    // ---- movement
    const f = this.fwd, r = V(-f.z, 0, f.x), wish = f.clone().multiplyScalar(i.my).addScaledVector(r, i.mx), free = this.stun <= 0 && !this.tether, busy = !!this.atk;
    if (free && i.hit('boost') && this.spend(15)) { const d = wish.lengthSq() > .04 ? wish.clone().normalize() : f.clone(); this.vel.x = d.x * M.dash; this.vel.z = d.z * M.dash; this.dash = .24; this.inv = Math.max(this.inv, .2); g.snd.dash(); g.input.rumble(.5, .4, 130); g.speed = 1; if (this.grounded) g.fx.dust(this.pos, 14, 5, 22, 6); if (this.atk?.phase === 'rec') this.atk = null; }
    this.boosting = free && i.down('boost') && this.dash <= 0 && wish.lengthSq() > .04 && !busy && this.spend(M.use * dt);
    const max = this.guard ? 11 : this.charge > 0 ? 15 : this.boosting ? M.boost : M.run, acc = this.boosting ? 115 : this.grounded ? 40 : 28;
    if (free && this.dash <= 0 && !(busy && this.atk.phase !== 'rec')) { const t = wish.clone().multiplyScalar(max), dx = t.x - this.vel.x, dz = t.z - this.vel.z, m = Math.hypot(dx, dz) || 1, s = Math.min(m, acc * dt * (this.grounded || this.boosting ? 1 : .8)); this.vel.x += dx / m * s; this.vel.z += dz / m * s; }
    else if (!free) { const k = Math.exp(-(this.grounded ? 3 : .8) * dt); this.vel.x *= k; this.vel.z *= k; }
    if (free && i.hit('jump') && this.grounded && !busy) { this.vel.y = 25; this.grounded = false; g.fx.dust(this.pos, 16, 5, 16, 8); g.snd.dash(); this.spend(6); this.jumpHold = .16; }
    this.jumpHold = Math.max(0, (this.jumpHold || 0) - dt); this.thrust = free && !this.grounded && i.down('jump') && this.jumpHold <= 0 && this.spend(27 * dt); if (this.thrust) this.vel.y = Math.min(24, this.vel.y + 78 * dt);
    this.vel.y -= (this.boosting && !this.grounded && !this.thrust ? 16 : 40) * dt; this.pos.addScaledVector(this.vel, dt);
    const fl = W.floor(this.pos.x, this.pos.z, this.pos.y); if (this.pos.y <= fl || (this.grounded && this.pos.y - fl < 2.5 && this.vel.y <= 0)) { if (!this.grounded) { const k = clamp(-this.vel.y / 45); this.landed = .3; g.shake(k * 1.05); g.kick(-20 * k, -.5 * k); if (k > .45) g.stop = Math.max(g.stop, .045); g.snd.land(); g.fx.mark(this.pos, 4.5); g.fx.dust(this.pos, 18, 6, 22 * k + 6, 6); g.fx.ring(this.pos.clone().setY(fl + .6), 18 * k + 5, .5, '#f0c890'); W.crushNear(this.pos.x, this.pos.z, 9, p => g.crush(p)); this.vel.x *= .6; this.vel.z *= .6; g.input.rumble(k, .3, 160); } this.pos.y = fl; this.vel.y = 0; this.grounded = true; } else this.grounded = false;
    W.collide(this.pos, 4); W.crushNear(this.pos.x, this.pos.z, 3, p => this.pos.y < fl + 5 && g.crush(p));
    if (dist < 14 && Math.abs(to.y) < 15 && g.state === 'fight') { const k = (14 - dist) / (dist || 1); this.pos.x -= to.x * k * .7; this.pos.z -= to.z * k * .7; }
    if (this.regenAt <= 0 && this.burnout <= 0) this.boost = Math.min(100, this.boost + (this.grounded ? M.regen : 12) * dt);
    if ((this.boosting || this.dash > 0) && this.grounded && Math.random() < dt * 60) g.fx.dust(this.pos.clone().addScaledVector(this.vel, .03), 1, 4, 9, 4);
    // ---- tether: cut free with the saber
    if (this.tether > 0) { this.tether -= dt; this.boost = Math.max(0, this.boost - LASH.drain * dt); g.arms.jolt = Math.max(g.arms.jolt, .25 + Math.random() * .2); if (Math.random() < dt * 14) { g.snd.zap(); g.fx.arcs(this.eye.addScaledVector(this.aim, 9), 4, 4); } this.hurtRaw(LASH.burn * dt); const pull = to.clone().setY(0).normalize(); if (dist > 17) { this.vel.x = pull.x * LASH.pull; this.vel.z = pull.z * LASH.pull; } g.glitch = Math.max(g.glitch, .35); if (i.hit('slash') || i.hit('heavy')) { g.arms.swing(0); g.cutLen = .32; this.tether = 0; e.lashCut(); g.snd.ignite(); } }
    // ---- guard
    const wantG = free && !busy && i.down('guard') && this.shield > 0 && this.broke <= 0 && !this.whip; if (wantG && !this.guard) { this.guardT = g.time; g.snd.blip(300); } this.guard = wantG || this.autoT > 0; if (M.guardRegen && !this.guard && this.broke <= 0) this.shield = Math.min(M.shield, this.shield + M.guardRegen * dt);
    // ---- guns
    this.beamHeat += dt; if (this.beamHeat > 2.6 && this.beam < 12 && M.rifle) { this.beam++; this.beamHeat = 1.4; }
    if (M.lash) { if (free && !busy && !this.guard && !this.whip && this.whipCd <= 0 && i.hit('rifle')) this.throwLash(); this.whipping(dt); }
    else if (free && !busy && !this.guard && i.down('rifle')) {
      if (g.arms.mode !== 'rifle') { g.arms.mode = 'rifle'; this.rifleCd = .28; g.snd.blip(500); }
      else if (this.rifleCd <= 0) { if (this.beam > 0) this.fireBeam(dist); else if (i.hit('rifle')) { g.snd.empty(); g.say('system', 'RIFLE EMPTY', 1); } }
    }
    if (free && i.down('vulcan') && this.vulCd <= 0) { if (this.vul >= 1) { const G = M.gun; this.vulCd = G.cd; this.vul--; this.vulN = (this.vulN | 0) + 1; const s = this.vulN % 2 ? 1 : -1, from = M.lash ? this.eye.addScaledVector(r, -4.4 + s * .5).add(V(0, -2.6, 0)).addScaledVector(this.aim, 12) : this.eye.addScaledVector(r, s * 1.5).add(V(0, .9, 0)).addScaledVector(this.aim, 3), d = this.leadDir(from, G.speed, G.lead).add(V(rand(-.012, .012), rand(-.012, .012), rand(-.012, .012))).normalize(); g.fx.shoot(G.kind, from, d, G.speed, 'player', G.dmg); g.snd.gun(M.lash ? 1.25 : 1); g.arms.reach = 1; g.shake(M.lash ? .14 : .07); g.input.rumble(.05, .35, 50); } else if (i.hit('vulcan')) g.snd.empty(); } else if (!i.down('vulcan')) this.vul = Math.min(M.gun.n, this.vul + M.gun.regen * dt);
    this.melee(dt, i, free, dist, to); 
    // ---- body follows along (it throws the shadow, and stars in the exterior shots)
    const sp = Math.hypot(this.vel.x, this.vel.z), stride = this.vel.dot(f) >= -2 ? sp : -sp; this.rig.pose(!this.grounded ? 'air' : this.boosting || this.dash > 0 ? 'boost' : this.guard ? 'guard' : M.lash ? 'idle' : 'aim', 9);
    const sk = this.boosting || this.dash > 0 || !this.grounded || busy; if (this.rig.update(dt, sk ? 0 : stride)) { this.foot = -(this.foot || 1); const q = this.pos.clone().addScaledVector(r, this.foot * 1.8); g.snd.stepS(.8); g.shake(.24); g.kick(-6.4, -.13, this.foot * .13); g.fx.dust(q, 7, 3, 9, 3); g.fx.mark(q, 1.9); g.input.rumble(.32, .05, 80); }
    this.rig.root.position.copy(this.pos); this.rig.root.rotation.y = this.yaw; this.roll = damp(this.roll, clamp(i.mx * (this.boosting || this.dash > 0 ? -.045 : -.012), -.06, .06), 6, dt);
  }
  leadDir(from, speed, assist = 1) { // converge on the reticle; soft lead when the lock is on
    const e = this.g.enemy, far = this.eye.addScaledVector(this.aim, 400), base = far.sub(from).normalize(), c = e.center(), d = c.clone().sub(this.eye), ang = d.clone().normalize().angleTo(this.aim); if (ang > (this.locked ? .22 : .05)) return base; const t = c.distanceTo(from) / speed; return c.addScaledVector(e.vel, t * assist * .92).sub(from).normalize();
  }
  fireBeam(dist) {
    const g = this.g, R = this.m.rifle; this.beam--; this.beamHeat = 0; this.rifleCd = R.cd; const f = this.fwd, r = V(-f.z, 0, f.x), from = this.eye.addScaledVector(r, 3.6).add(V(0, -2.8, 0)).addScaledVector(this.aim, 14), [sx, sy] = this.sway, d = this.leadDir(from, 640).addScaledVector(r, sx).add(V(0, sy, 0)).normalize();
    g.fx.shoot('beam', from, d, 640, 'player', R.dmg); g.fx.flash(from, .9, '#8fdcff'); g.fx.star(from, 9, '#bff2ff', .16); if (this.grounded) { g.fx.dust(this.pos, 16, 6, 26, 5); g.fx.ring(this.pos.clone().setY(this.pos.y + .6), 20, .45, '#f0c890'); } this.vel.addScaledVector(f, this.grounded ? -13 : -26);
    g.arms.recoil = 1.7; g.kick(5, .75, -.16); g.flashA = Math.max(g.flashA, .16); g.arms.flash.position.set(3.6, -2.6, -15); g.arms.flash.intensity = 420; g.snd.beam(); g.shake(.6); g.input.rumble(1, .8, 220); g.enemy.sawShot(dist);
  }
  // ---- the old machine's lash: hooks the opponent and drags it in
  lashFrom() { const f = this.fwd; return this.eye.addScaledVector(V(-f.z, 0, f.x), -3.6).add(V(0, -2.4, 0)).addScaledVector(this.aim, 9); }
  throwLash() { const g = this.g, e = g.enemy, a = this.lashFrom(); this.whip = { t: 0, on: false, done: false, d: this.leadDir(a, 460) }; this.whipCd = this.m.lash.cd; g.snd.lash(); g.arms.reach = 1; g.kick(1.5, .1, .12); g.shake(.2); e.sawShot(a.distanceTo(e.center())); }
  whipping(dt) {
    const w = this.whip, g = this.g, e = g.enemy; if (!w) return; w.t += dt; g.arms.reach = 1; const a = this.lashFrom();
    if (w.on) { if (e.state !== 'snared') { w.on = false; w.t = .4; w.d = e.center().sub(a).normalize(); return; } const c = e.center(); this.lash.set(a, c, 1.4, true, dt); g.fx.arcs(c, 4, 1); if (Math.random() < dt * 12) g.snd.zap(); return; }
    const k = w.t < .4 ? clamp(w.t / .24) : 1 - clamp((w.t - .4) / .35), b = a.clone().addScaledVector(w.d, LASH.len * k); if (k <= 0) { this.whip = null; this.lash.hide(); return; } this.lash.set(a, b, w.t < .4 ? 12 * (1 - k) + 1.2 : 6, w.t < .4, dt);
    if (!w.done && w.t < .4) { const o = e.center().sub(a), l = clamp(o.dot(w.d), 0, LASH.len * k); if (o.addScaledVector(w.d, -l).length() < LASH.wide && l < LASH.len * k) { w.done = true; if (e.snare() === 'hit') { w.on = e.state === 'snared'; g.stat.lash++; g.story.on('snare'); } if (!w.on) w.t = .4; } }
  }
  melee(dt, i, free, dist, to) {
    const g = this.g, e = g.enemy, a = this.atk; if (this.comboT <= 0 && !a) this.combo = 0;
    if (g.clash) return;
    if (free && !a && !this.guard) {
      if (i.hit('slash')) return this.start(this.combo % 3, i.mx, false);
      if (i.down('heavy')) { if (this.charge === 0) { g.arms.mode = 'saber'; g.snd.ignite(); this.charge = .001; } const was = this.charge; this.charge = Math.min(1, this.charge + dt / .75); if (was < 1 && this.charge >= 1) { g.snd.glint(false); g.input.rumble(.3, .8, 100); } }
      else if (this.charge > 0) { const c = this.charge; this.charge = 0; g.arms.charge = 0; return this.start(3, i.mx, true, c); }
    } else if (!free) this.charge = 0;
    g.arms.charge = damp(g.arms.charge, this.charge, 12, dt); if (!a) return;
    a.t += dt; if (i.hit('slash') && !a.heavy && a.t > .12) a.queue = true; const dir = to.clone().setY(0).normalize();
    if (a.phase === 'lunge') { const sp = a.heavy ? 118 : 88; if (dist > 16 && a.t < a.lunge) { this.vel.x = dir.x * sp; this.vel.z = dir.z * sp; if (Math.abs(to.y) > 3) this.vel.y = clamp(to.y * 3, -45, 34); g.speed = 1; if (this.grounded && Math.random() < dt * 50) g.fx.dust(this.pos, 1, 4, 10, 4); } else { a.phase = 'cut'; a.t = 0; g.arms.swing(a.i); g.cutLen = a.len; g.snd.swing(a.heavy ? .75 : 1 + a.i * .1); this.vel.multiplyScalar(.35); } }
    else if (a.phase === 'cut') { if (!a.done && a.t > a.len * .42) { a.done = true; if (dist < (a.heavy ? this.m.blade.hreach : this.m.blade.reach) && Math.abs(to.y) < 13 && Math.abs(wrap(Math.atan2(to.x, to.z) - this.yaw)) < 1) e.takeMelee(a); } if (a.t > a.len * .75) { a.phase = 'rec'; a.t = 0; } }
    else if (a.queue && this.combo < 3 && a.t > .04) { this.atk = null; this.start(this.combo % 3, i.mx, false); } else if (a.t > (a.heavy ? .42 : this.combo >= 3 ? .4 : .2)) { this.atk = null; this.comboT = .5; if (this.combo >= 3) this.combo = 0; }
  }
  start(i, mx, heavy, charge = 0) { const g = this.g, first = g.arms.mode !== 'saber'; if (first) g.snd.ignite(); g.arms.mode = 'saber'; this.combo++; const d = Math.hypot(g.enemy.pos.x - this.pos.x, g.enemy.pos.z - this.pos.z), reach = heavy ? 55 + 65 * charge : 52; this.atk = { i, heavy, charge, side: mx > .3 ? 'L' : mx < -.3 ? 'R' : null, t: 0, phase: 'lunge', len: this.m.blade.len + (heavy ? .08 : 0), lunge: d < reach && this.locked ? (heavy ? .95 : .5) : .08, done: false, queue: false }; if (heavy) { if (charge >= .95) g.cutIn(this.m.cut, '一閃!'); this.spend(14); g.snd.dash(); this.inv = Math.max(this.inv, .1); } g.enemy.sawSlash(this.atk); }
  /** The new machine raises its own shield when its pilot is too slow. */
  reflex(o) { if (!this.m.auto || this.autoCd > 0 || this.shield <= 0 || o.unblock || o.dmg < 50 || this.atk || this.tether > 0 || this.stun > 0) return false; this.autoCd = this.m.auto; this.autoT = .5; const g = this.g; g.snd.reflex(); g.say('system', 'AUTO GUARD', .9); g.story.on('reflex'); return true; }
  hurtRaw(d) { this.hp -= d; this.taken += d; if (this.hp <= 0 && this.g.state === 'fight') { this.hp = 0; this.g.lose(); } }
  /** o: {dmg, from, melee, unblock, push, lash} -> 'miss' | 'parry' | 'block' | 'hit' */
  damage(o) {
    const g = this.g; if (g.state !== 'fight' || (this.inv > 0 && !o.sure)) return 'miss'; const d = o.from.clone().sub(this.pos).setY(0).normalize(), front = d.dot(this.fwd) > .2;
    if (front && !o.unblock && (this.guard || this.reflex(o))) {
      if (o.melee && this.autoT <= 0 && g.time - this.guardT < this.m.parry) { this.steady(.25); g.snd.parry(); g.fx.sparks(this.eye.addScaledVector(this.aim, 9), 40, 60); g.impact(.09, .5); g.input.rumble(.9, 1, 180); this.boost = Math.min(100, this.boost + 35); g.stat.parry++; g.story.on('parry'); return 'parry'; }
      this.shield -= o.dmg * (o.melee ? .9 : .7); g.snd.clash(); g.shake(.45); g.arms.jolt = Math.min(1, .25 + o.dmg / 110); g.kick(-o.dmg * .05, .004 * o.dmg); g.input.rumble(.6, .3, 130); const st = this.fixShield(); if (st) { g.snd.boom(.35 + st * .1); g.stop = Math.max(g.stop, .05); g.shake(.8); if (st < 4) g.story.on(st === 1 ? 'shield1' : 'shield3'); } g.fx.sparks(this.eye.addScaledVector(this.aim, 9).add(V(0, -2, 0)), 14, 40); this.vel.addScaledVector(d, -(o.push || 5) * .5);
      if (this.shield <= 0) { this.shield = 0; this.autoT = 0; this.stun = .5; if (this.m.guardRegen) { this.broke = 5; this.stun = .8; g.say('system', 'GUARD BROKEN', 1.2); } else { g.arms.hasShield = 0; this.rig.shield.visible = false; g.fx.boom(this.eye.addScaledVector(this.aim, 9).add(V(0, -4, 0)), .4); g.story.on('shieldGone'); } g.snd.boom(.7); } return 'block';
    }
    const m = g.diff.dmg, low = this.m.hp * .3; this.charge = 0; this.rattle(o.dmg / 420); g.loss = Math.max(g.loss, clamp(o.dmg / 190)); g.arms.jolt = Math.max(g.arms.jolt, clamp(o.dmg / 120)); g.hurt = 1; g.glitch = Math.max(g.glitch, clamp(o.dmg / 130)); g.shake(clamp(o.dmg / 110, .1, 1.3)); g.input.rumble(clamp(o.dmg / 120, .2), .6, 80 + o.dmg); g.hitDir = { a: Math.atan2(o.from.x - this.pos.x, o.from.z - this.pos.z), t: 1 };
    if (o.dmg > 30) { g.snd.hit(1); this.stun = Math.max(this.stun, .32); this.inv = .5; this.atk = null; g.arms.cut = -1; this.vel.addScaledVector(d, -(o.push || 8)); g.fx.sparks(this.eye.addScaledVector(this.aim, 8), 26, 46); if (this.hp > low && this.hp - o.dmg * m <= low) { g.snd.alarm(); g.story.on('low'); } else if (this.hp - o.dmg * m > 0) g.story.on('hurt'); { const s = o.from.clone().sub(this.pos), q = this.fwd, sd = Math.sign(s.x * -q.z + s.z * q.x) || 1, w = clamp(o.dmg / 110, .5, 1.6); g.kick(-11 * w, .7 * w, sd * .75 * w); g.gf[0] -= sd * .5 * w; g.gf[2] += .5 * w; } } else g.snd.noise(.08, 'bandpass', 2300, 900, .4, 3);
    this.hurtRaw(o.dmg * m); return 'hit';
  }
}
