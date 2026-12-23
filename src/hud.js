// 2D overlay: reticle, target frame, titles, subtitles - plus the three cockpit screens.
import * as THREE from 'three';
import { clamp, wrap, easeOut } from './util.js';
import { LIMIT } from './world.js';
import { VOICES } from './story.js';
import { rng } from './util.js';
import { custom, notes } from './models.js';
const CY = '#8ff5dc', AM = '#ffc65c', RD = '#ff5a3c', WH = '#fff6e4', INK = 'rgba(20,14,22,.8)', F = '"Avenir Next Condensed","Arial Narrow",sans-serif', M = 'Menlo,monospace';
const PADL = { rifle: 'R2', vulcan: 'R1', slash: '□', heavy: '△', guard: 'L2', lock: 'L1', jump: '✕', boost: '○', move: 'L STICK', look: 'R STICK', pause: 'OPTIONS' };
const KEYL = { rifle: 'LMB', vulcan: 'Q', slash: 'E / RMB', heavy: 'R', guard: 'C', lock: 'TAB', jump: 'SPACE', boost: 'SHIFT', move: 'WASD', look: 'MOUSE', pause: 'ESC' };
const NAME = { player: (custom.player?.cfg.name || 'HERON').toUpperCase(), enemy: (custom.enemy?.cfg.name || 'THRESHER').toUpperCase() };
export class Hud {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); }
  resize(w, h, r) { this.c.width = w * r; this.c.height = h * r; this.w = w; this.h = h; this.r = r; this.u = Math.min(w / 1600, h / 900); }
  text(s, x, y, size, col = WH, al = 'left', font = F, w = 700, line = .16) { const g = this.g; g.font = `${w} ${size}px ${font}`; g.textAlign = al; g.textBaseline = 'middle'; if (line) { g.lineJoin = 'round'; g.lineWidth = size * line; g.strokeStyle = INK; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
  bar(x, y, w, h, k, col, back = 'rgba(20,14,22,.6)') { const g = this.g, s = h * .6; const q = (a, b, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + a + s, y); g.lineTo(x + b + s, y); g.lineTo(x + b, y + h); g.lineTo(x + a, y + h); g.fill(); }; q(-2, w + 2, back); if (k > 0) q(0, w * clamp(k), col); }
  draw(G) {
    const { g, w, h, u } = this, t = G.time; g.setTransform(this.r, 0, 0, this.r, 0, 0); g.clearRect(0, 0, w, h); const L = this.lab = G.input.device === 'pad' ? PADL : KEYL;
    if (G.state === 'title') this.title(G); if (G.state === 'fight' && !G.paused) this.fight(G, L);
    if (G.state === 'result') this.result(G); if (G.state === 'lost') this.lost(G); if (G.card) this.cardDraw(G.card, G); this.subs(G); if (G.paused) this.pause(G, L);
    if (G.state === 'intro') this.text(`${L.jump}  SKIP`, w - 40 * u, h - 34 * u, 18 * u, WH, 'right');
  }
  subs(G) {
    const { h, u } = this, res = G.state === 'result', w = res ? this.w - 640 * this.u : this.w, big = res ? 22 : 27; let y = h * .735; for (const s of G.lines) { const sys = s.who === 'system', a = clamp(Math.min(s.t * 6, (s.life - s.t) * 4)); this.g.globalAlpha = a; if (sys) this.text(s.text, w / 2, h * .3, 30 * u, AM, 'center'); else { const rv = s.who === 'rival'; if (rv) this.comm(G, s, a); this.text(VOICES[s.who], w / 2, y - 25 * u, 14 * u, s.who === 'ops' ? CY : rv ? RD : AM, 'center', M); this.text(s.text, w / 2, y, big * u, WH, 'center', F, 600); } this.g.globalAlpha = 1; }
  }
  /** Radio window: a stitched desert hood and welding visor, lit by the furnace. */
  comm(G, s, a) {
    const { g, u } = this, W = 168 * u, H = 150 * u, x = 46 * u, y = 120 * u, t = G.time; g.save(); g.globalAlpha = a; g.translate(x, y); g.fillStyle = '#2a1217'; g.fillRect(0, 0, W, H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); const gr = g.createRadialGradient(W / 2, H * 1.1, 10 * u, W / 2, H, 130 * u); gr.addColorStop(0, '#ff8a3a'); gr.addColorStop(1, 'rgba(142,47,53,.25)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const P = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([X, Y]) => g.lineTo(W / 2 + X * u, (Y + Math.sin(t * 2) * 1.5) * u)); g.fill(); }; P('#1c1013', [-78, 152], [-60, 112], [-34, 96], [34, 96], [60, 112], [78, 152]); P('#b9a48c', [-44, 104], [-50, 52], [-30, 20], [2, 12], [32, 22], [50, 54], [44, 104]); P('#8e7a66', [-44, 104], [-50, 52], [-38, 32], [-34, 100]); P('#3a3336', [-32, 100], [-34, 50], [-18, 36], [18, 36], [34, 50], [32, 100], [0, 112]); P('#ffd9a0', [-25, 66], [-25, 56], [25, 56], [25, 66]); P('#5fa08a', [-14, 100], [-14, 82], [14, 82], [14, 100]);
    g.strokeStyle = CY; g.lineWidth = 2 * u; g.beginPath(); for (let i = 0; i <= 40; i++) { const k = s.t < s.life - .5 ? 1 : .1; g.lineTo(i / 40 * W, (134 + Math.sin(i * 1.7 + t * 31) * Math.sin(i * .5 + t * 9) * 9 * k) * u); } g.stroke(); g.fillStyle = 'rgba(20,14,22,.35)'; for (let i = 0; i < H; i += 5 * u) g.fillRect(0, i, W, 1.5 * u); if (Math.random() < .12) { g.fillStyle = 'rgba(255,246,228,.35)'; g.fillRect(0, Math.random() * H, W, 7 * u); } g.restore(); g.globalAlpha = a; g.strokeStyle = RD; g.lineWidth = 3 * u; g.strokeRect(x, y, W, H);
  }
  /** Cracked canopy glass and shorting wires; grows as armour is lost, clears with repairs. */
  wounds(G) {
    const { g, w, h, u } = this, n = Math.ceil(clamp((760 - G.player.hp) / 760) * 6), at = [[.93, .2], [.06, .3], [.8, .7], [.2, .06], [.97, .55], [.1, .66]]; g.lineJoin = 'miter';
    for (let i = 0; i < n; i++) { const r = rng(i * 31 + 7), [X, Y] = at[i], cx = X * w, cy = Y * h; for (const [lw, c, o] of [[3.2, 'rgba(20,14,22,.55)', 1.5], [1.3, 'rgba(255,250,238,.85)', 0]]) { const q = rng(i * 31 + 7); g.lineWidth = lw * u; g.strokeStyle = c; g.beginPath(); for (let k = 0; k < 9; k++) { let a = k / 9 * 6.283 + q() * .5, x = cx, y = cy; const m = 2 + Math.floor(q() * 3); g.moveTo(x + o * u, y + o * u); for (let j = 0; j < m; j++) { a += (q() - .5) * .8; const l = (22 + q() * 52) * u; x += Math.cos(a) * l; y += Math.sin(a) * l; g.lineTo(x + o * u, y + o * u); } } g.stroke(); } }
    if (G.player.hp < 380) { this.sp ||= []; if (Math.random() < .06) { const X = w * (Math.random() < .5 ? .12 : .88), Y = h * .8; for (let i = 0; i < 14; i++) this.sp.push([X, Y, (Math.random() - .5) * 13, -4 - Math.random() * 9, 1]); G.snd.zap(); } g.lineWidth = 2.4 * u; this.sp = this.sp.filter(p => { g.strokeStyle = `rgba(255,${200 * p[4] + 50 | 0},120,${p[4]})`; g.beginPath(); g.moveTo(p[0], p[1]); p[0] += p[2] * u; p[1] += p[3] * u; p[3] += .6; g.lineTo(p[0], p[1]); g.stroke(); return (p[4] -= .035) > 0; }); }
  }
  fight(G, L) {
    this.wounds(G);
    const { g, w, h, u } = this, p = G.player, e = G.enemy, cx = w / 2, cy = h / 2, t = G.time;
    // reticle
    g.lineCap = 'butt'; const ret = (r, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(cx, cy, r, i * 1.571 + .35, i * 1.571 + 1.22); g.stroke(); } }; const rr = (26 + G.arms.recoil * 14) * u; ret(rr, 5 * u, INK); ret(rr, 2.2 * u, G.arms.mode === 'saber' ? AM : CY); g.fillStyle = WH; g.fillRect(cx - 1.5 * u, cy - 1.5 * u, 3 * u, 3 * u);
    if (G.hitMark > 0) { g.strokeStyle = WH; g.lineWidth = 3.5 * u; const a = 12 * u, b = (18 + 12 * G.hitMark) * u; for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.beginPath(); g.moveTo(cx + a * x, cy + a * y); g.lineTo(cx + b * x, cy + b * y); g.stroke(); } }
    // boost arc
    g.lineWidth = 9 * u; g.strokeStyle = INK; const R = 74 * u; g.beginPath(); g.arc(cx, cy, R, .5, -.5, true); g.stroke(); g.lineWidth = 5 * u; g.strokeStyle = p.burnout > 0 ? RD : p.boost < 25 ? AM : CY; if (p.boost > 0) { g.beginPath(); g.arc(cx, cy, R, .5, .5 - p.boost / 100, true); g.stroke(); }
    if (p.charge > 0) { g.lineWidth = 6 * u; g.strokeStyle = p.charge >= 1 ? WH : AM; g.beginPath(); g.arc(cx, cy, R, Math.PI - .5, Math.PI - .5 + p.charge); g.stroke(); }
    // target
    const c = e.center().project(G.camera), on = c.z < 1 && Math.abs(c.x) < 1 && Math.abs(c.y) < 1, dist = p.pos.distanceTo(e.pos); let x = (c.x * .5 + .5) * w, y = (-c.y * .5 + .5) * h; const open = e.state === 'stagger';
    if (on) {
      const s = clamp(9200 / dist, 34, 250) * u, col = open ? AM : p.locked ? RD : WH, k = s * .28; for (const [lw, cc] of [[6 * u, INK], [2.6 * u, col]]) { g.lineWidth = lw; g.strokeStyle = cc; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.beginPath(); g.moveTo(x + a * (s - k), y + b * s); g.lineTo(x + a * s, y + b * s); g.lineTo(x + a * s, y + b * (s - k)); g.stroke(); } }
      if (dist > 45) this.text(`${Math.round(dist)} m`, x + s + 9 * u, y - s + 9 * u, 19 * u, WH, 'left', M, 600);
      if (e.exposed || open) { const q = e.rig.world('sh' + (e.exposed || 'R')).project(G.camera), X = (q.x * .5 + .5) * w, Y = (-q.y * .5 + .5) * h, z = (24 + Math.sin(t * 12) * 4) * u; g.save(); g.translate(X, Y); g.rotate(t * 2); g.strokeStyle = AM; g.lineWidth = 3 * u; g.strokeRect(-z / 1.4, -z / 1.4, z * 1.43, z * 1.43); g.restore(); }
      if (e.glintT > 0) { const q = e.rig.world('head', [0, 2, 1]).project(G.camera), X = (q.x * .5 + .5) * w, Y = (-q.y * .5 + .5) * h, k2 = e.glintT / .4, z = 150 * u * Math.sin(k2 * 3.1); g.fillStyle = e.glintRed ? RD : WH; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + (1 - k2), r = i % 2 ? z * .07 : (i % 4 ? z * .4 : z); g.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); } g.fill(); }
    } else { const a = wrap(Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - p.yaw), s = a > 0 ? -1 : 1, X = cx + s * 330 * u; g.fillStyle = RD; g.beginPath(); g.moveTo(X + s * 26 * u, cy); g.lineTo(X, cy - 17 * u); g.lineTo(X, cy + 17 * u); g.fill(); }
    // opponent status
    const bw = 520 * u, bx = cx - bw / 2, by = 60 * u; this.text(NAME.enemy, bx, by - 17 * u, 21 * u, WH); this.text(e.exposed ? `${e.exposed === 'R' ? 'BLADE' : 'LASH'} ARM EXPOSED` : 'SHOULDER ARMOUR INTACT', bx + bw, by - 17 * u, 16 * u, e.exposed ? AM : CY, 'right'); this.bar(bx, by, bw, 9 * u, e.hp / 2200, RD); const bk = open ? 1 - e.t / e.dur : e.bal / 100; this.bar(bx, by + 16 * u, bw, 13 * u, bk, open ? (Math.sin(t * 25) > 0 ? WH : AM) : AM); this.text(open ? 'OPEN' : 'BALANCE', bx - 10 * u, by + 22 * u, 14 * u, AM, 'right');
    if (open) { const k = 1 + Math.sin(t * 14) * .05; this.text(e.exposed ? 'SEVER THE ARM' : 'BREAK THE SHOULDER', cx, h * .22, 46 * u * k, AM, 'center', F, 800); this.text(`${L.slash}  or  hold ${L.heavy}`, cx, h * .22 + 42 * u, 24 * u, WH, 'center'); }
    if (p.tether > 0) this.text(`${L.slash}  CUT THE LASH`, cx, h * .4 - 60 * u, 38 * u, Math.sin(t * 20) > 0 ? WH : AM, 'center');
    if (G.clash) { const k = G.clash, W = 420 * u; this.text(`MASH  ${L.slash}`, cx, h * .3, 50 * u * (1 + .08 * Math.sin(t * 30)), WH, 'center', F, 800); this.bar(cx - W / 2, h * .3 + 40 * u, W, 18 * u, k.k, AM, 'rgba(160,30,20,.85)'); }
    if (e.glintT > 0 && dist < 85 && G.diff.hints) this.text(e.glintRed ? `${L.boost}  EVADE` : `${L.guard}  GUARD`, cx, cy + 118 * u, 26 * u, e.glintRed ? RD : CY, 'center');
    if (G.hitDir?.t > 0) { const a = wrap(G.hitDir.a - p.yaw); g.save(); g.translate(cx, cy); g.rotate(-a); g.globalAlpha = G.hitDir.t; g.fillStyle = RD; g.beginPath(); g.arc(0, 0, 180 * u, -1.85, -1.29); g.arc(0, 0, 164 * u, -1.35, -1.79, true); g.fill(); g.restore(); g.globalAlpha = 1; }
    if (G.tip) { g.globalAlpha = clamp(Math.min(G.tip.t * 5, (G.tip.life - G.tip.t) * 4)); const s = G.tip.text.replace(/\{(\w+)\}/g, (_, k) => `[${L[k]}]`); this.text(s, 46 * u, h * .5, 22 * u, WH, 'left', F, 600); g.globalAlpha = 1; }
    const nr = Math.hypot(p.pos.x, p.pos.z); if (nr > LIMIT - 70) this.text('EDGE OF THE OPERATION AREA', cx, h * .36, 24 * u, RD, 'center');
  }
  cardDraw(c, G) { const { g, w, h, u } = this, k = clamp(c.t / .25), o = clamp((c.life - c.t) / .25), H = 150 * u * easeOut(k) * o; g.fillStyle = 'rgba(20,14,22,.86)'; g.beginPath(); g.moveTo(0, h / 2 - H / 2 + 24 * u); g.lineTo(w, h / 2 - H / 2 - 24 * u); g.lineTo(w, h / 2 + H / 2 - 24 * u); g.lineTo(0, h / 2 + H / 2 + 24 * u); g.fill(); g.save(); g.beginPath(); g.rect(0, h / 2 - H / 2, w, H); g.clip(); const x = w / 2 + (1 - easeOut(k)) * 300 * u - c.t * 14 * u; this.text(c.text, x, h / 2 - (c.sub ? 14 * u : 0), 86 * u, c.col || WH, 'center', F, 800, 0); if (c.sub) this.text(c.sub, x, h / 2 + 46 * u, 24 * u, AM, 'center', F, 600, 0); g.restore(); }
  title(G) {
    const { g, w, h, u } = this; const gr = g.createLinearGradient(0, 0, w * .62, 0); gr.addColorStop(0, 'rgba(22,14,22,.86)'); gr.addColorStop(1, 'rgba(22,14,22,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const x = 100 * u;
    this.text('RUSTWAKE', x - 5 * u, h * .3, 150 * u, WH, 'left', F, 800, 0); g.fillStyle = AM; g.fillRect(x, h * .3 + 78 * u, 420 * u, 7 * u); this.text('One frame. One blade. Take its arm.', x, h * .3 + 116 * u, 28 * u, WH, 'left', F, 500, 0);
    ['CADET', 'PILOT', 'ACE'].forEach((d, i) => { const s = i === G.di; if (s) { g.fillStyle = AM; g.fillRect(x + i * 138 * u, h * .56, 124 * u, 46 * u); } this.text(d, x + (i * 138 + 62) * u, h * .56 + 24 * u, 26 * u, s ? '#1d1520' : WH, 'center', F, 700, 0); });
    this.text(['Slower tells, long openings, on-screen defence prompts.', 'The intended duel.', 'Fast tells, short openings, no prompts.'][G.di], x, h * .56 + 76 * u, 20 * u, WH, 'left', F, 500, 0);
    const L = this.lab; if (Math.sin(G.time * 4) > -.5) this.text(`${G.input.device === 'pad' ? '✕' : 'ENTER'}   LAUNCH`, x, h * .74, 40 * u, AM, 'left', F, 800, 0);
    this.text(G.input.pad ? 'Controller connected' : 'Press any button on the DualShock 4 to connect it, or use keyboard and mouse', x, h * .74 + 46 * u, 19 * u, G.input.pad ? CY : WH, 'left', F, 500, 0); notes.forEach((n, i) => this.text((n.ok ? n.text + (n.warn.length ? ` (${n.warn.length} notes, see viewer.html?who=${n.who})` : '') : 'Using the built-in machine. ' + n.text).slice(0, 170), x, h * .93 + i * 24 * u, 16 * u, n.ok ? CY : AM, 'left', F, 500, 0)); const b = G.best(); if (b) this.text(`Best time  ${fmt(b)}`, x, h * .74 + 76 * u, 19 * u, WH, 'left', F, 500, 0);
  }
  pause(G, L) {
    const { g, w, h, u } = this; g.fillStyle = 'rgba(22,14,22,.84)'; g.fillRect(0, 0, w, h); this.text('PAUSED', w / 2, 100 * u, 66 * u, WH, 'center', F, 800, 0);
    [['move', 'Walk'], ['look', 'Look / shift aim while locked'], ['jump', 'Jump; hold for thrusters'], ['boost', 'Quick dash; hold to boost'], ['rifle', 'Beam rifle'], ['vulcan', 'Vulcan guns'], ['slash', 'Saber combo, closes distance; cuts the lash'], ['heavy', 'Hold and release: charged lunge'], ['guard', 'Shield; raise it just before a blade lands to parry'], ['lock', 'Toggle target lock']].forEach(([k, d], i) => { const y = (190 + i * 45) * u; this.text(L[k], w / 2 - 110 * u, y, 25 * u, AM, 'right', F, 700, 0); this.text(d, w / 2 - 80 * u, y, 25 * u, WH, 'left', F, 500, 0); });
    this.text(`${L.pause} resume      ${G.input.device === 'pad' ? 'SHARE' : 'BACKSPACE'} quit to title`, w / 2, h - 120 * u, 24 * u, CY, 'center', F, 600, 0);
  }
  result(G) {
    const { g, w, h, u } = this, k = easeOut(clamp(G.stateT / .5)); g.fillStyle = `rgba(22,14,22,${.72 * k})`; g.beginPath(); g.moveTo(w, 0); g.lineTo(w, h); g.lineTo(w - 720 * u * k, h); g.lineTo(w - 560 * u * k, 0); g.fill(); if (k < 1) return; const x = w - 500 * u, s = G.stat; this.text('ARM SEVERED', x, h * .2, 72 * u, AM, 'left', F, 800, 0); this.text(s.side === 'R' ? 'Blade arm' : 'Lash arm', x, h * .2 + 54 * u, 26 * u, WH, 'left', F, 500, 0);
    [['Time', fmt(s.time)], ['Damage taken', Math.round(G.player.taken)], ['Beam hits', s.beam], ['Saber hits', s.saber], ['Parries', s.parry]].forEach(([a, b], i) => { this.text(a, x, h * .38 + i * 42 * u, 25 * u, WH, 'left', F, 500, 0); this.text(String(b), w - 90 * u, h * .38 + i * 42 * u, 27 * u, WH, 'right', M, 600, 0); }); this.text('Rank', x, h * .72, 28 * u, WH, 'left', F, 500, 0); this.text(s.rank, w - 90 * u, h * .72, 110 * u, AM, 'right', F, 800, 0); this.text(`${G.input.device === 'pad' ? '✕' : 'ENTER'}  continue`, x, h * .87, 24 * u, CY, 'left', F, 600, 0);
  }
  lost(G) { const { g, w, h, u } = this; if (G.stateT < 1.4) return; g.fillStyle = 'rgba(12,8,12,.7)'; g.fillRect(0, 0, w, h); this.text('SIGNAL LOST', w / 2, h * .42, 96 * u, RD, 'center', F, 800, 0); this.text(`${G.input.device === 'pad' ? '✕  relaunch      ○' : 'ENTER  relaunch      SHIFT'}  title`, w / 2, h * .56, 28 * u, WH, 'center', F, 600, 0); }
  screens(G, S) {
    const p = G.player, e = G.enemy, [r, a, b] = S, base = (s, ttl) => { const { g, W, H } = s; g.fillStyle = '#0d1a1e'; g.fillRect(0, 0, W, H); g.strokeStyle = '#24474a'; g.lineWidth = 3; for (let y = 0; y < H; y += 24) { g.globalAlpha = .4; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.globalAlpha = 1; g.fillStyle = CY; g.font = `700 28px ${F}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(ttl, 18, 26); return g; };
    { // map
      const g = base(r, 'TERRAIN'), cx = r.W / 2, cy = r.H * .64, s = .42, f = (x, z) => { const dx = x - p.pos.x, dz = z - p.pos.z, c = Math.cos(p.yaw), n = Math.sin(p.yaw); return [cx + (-dx * c + dz * n) * s, cy - (dx * n + dz * c) * s]; }; g.save(); g.beginPath(); g.rect(0, 0, r.W, r.H); g.clip();
      g.fillStyle = '#2d5a58'; for (const c of G.world.colliders) { const [x, y] = f(c.x, c.z); g.beginPath(); g.arc(x, y, c.r * s, 0, 7); g.fill(); } g.strokeStyle = '#2d5a58'; g.lineWidth = 2; for (const q of [100, 200, 300]) { g.beginPath(); g.arc(cx, cy, q * s, 0, 7); g.stroke(); } g.strokeStyle = CY; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - 90, cy - 170); g.moveTo(cx, cy); g.lineTo(cx + 90, cy - 170); g.stroke();
      for (const c of G.world.caches) if (c.ready) { let [x, y] = f(c.x, c.z); x = clamp(x, 14, r.W - 14); y = clamp(y, 14, r.H - 14); g.fillStyle = '#5ff0d0'; g.fillRect(x - 8, y - 8, 16, 16); } let [x, y] = f(e.pos.x, e.pos.z); x = clamp(x, 16, r.W - 16); y = clamp(y, 16, r.H - 16); g.fillStyle = RD; g.beginPath(); g.moveTo(x, y - 15); g.lineTo(x + 13, y + 11); g.lineTo(x - 13, y + 11); g.fill(); g.fillStyle = WH; g.beginPath(); g.moveTo(cx, cy - 14); g.lineTo(cx + 10, cy + 10); g.lineTo(cx - 10, cy + 10); g.fill(); g.restore();
    }
    const row = (g, n, v, k, y, c, W) => { g.fillStyle = WH; g.textAlign = 'left'; g.font = `600 34px ${F}`; g.fillText(n, 20, y); g.textAlign = 'right'; g.font = `700 44px ${M}`; g.fillStyle = c; g.fillText(v, W - 20, y); g.fillStyle = '#1c3438'; g.fillRect(20, y + 28, W - 40, 16); g.fillStyle = c; g.fillRect(20, y + 28, (W - 40) * clamp(k), 16); };
    { const g = base(a, NAME.player); row(g, 'ARMOUR', Math.ceil(p.hp / 10), p.hp / 1000, 74, p.hp < 300 ? RD : CY, a.W); row(g, 'SHIELD', Math.ceil(p.shield / 4), p.shield / 400, 160, p.shield < 100 ? RD : CY, a.W); }
    { const g = base(b, 'WEAPONS'); row(g, 'RIFLE', p.beam, p.beam / 12, 74, p.beam < 3 ? RD : AM, b.W); row(g, 'VULCAN', Math.floor(p.vul), p.vul / 240, 160, p.vul < 40 ? RD : AM, b.W); } const bad = clamp((520 - p.hp) / 520); for (const { g, W, H } of S) if (Math.random() < bad * .5) { if (Math.random() < .25) { g.fillStyle = '#0a1012'; g.fillRect(0, 0, W, H); } for (let i = 0; i < 9; i++) { g.fillStyle = Math.random() < .5 ? '#8ff5dc' : '#1c3438'; g.globalAlpha = .6; g.fillRect(Math.random() * W - 60, Math.random() * H, W * Math.random(), 3 + Math.random() * 13); } g.globalAlpha = 1; } for (const s of S) s.t.needsUpdate = true;
  }
}
export const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
