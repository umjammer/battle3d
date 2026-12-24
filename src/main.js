import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { World } from './world.js';
import { Player, EYE } from './player.js';
import { Enemy } from './enemy.js';
import { Rig, makeHeron, makeThresher } from './mech.js';
import { MACHINES, other } from './machines.js';
import { Arms, Cockpit } from './cockpit.js';
import { FX } from './fx.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { Story, SIDES } from './story.js';
import { clamp, damp, lerp, rand, smooth, wrap } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = new URLSearchParams(location.search);
const DIFF = [{ dmg: .7, wind: 1.3, aggr: .8, evade: .3, block: .25, bal: .72, open: 6, spread: .035, lead: .4, combo: .3, hints: true }, { dmg: 1.25, wind: 1, aggr: 1, evade: .55, block: .45, bal: .42, open: 4.5, spread: .022, lead: .75, combo: .55, hints: true }, { dmg: 1.6, wind: .8, aggr: 1.4, evade: .75, block: .6, bal: .4, open: 3.4, spread: .015, lead: 1, combo: .8, hints: false }];

const FINAL = { uniforms: { tDiffuse: { value: null }, t: { value: 0 }, flash: { value: 0 }, hurt: { value: 0 }, speed: { value: 0 }, glitch: { value: 0 }, impact: { value: 0 }, fade: { value: 0 }, bars: { value: 0 }, cock: { value: 0 }, asp: { value: 1.6 }, still: { value: 0 } },
  vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t,flash,hurt,speed,glitch,impact,fade,bars,cock,asp,still; varying vec2 v; float h(float n){ return fract(sin(n*127.1)*43758.5); }
    float h2(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    float lum(vec3 c){ return dot(min(c,1.),vec3(.3,.6,.1)); }
    float wedge(vec2 p,float r,float N,float seed,float dens,float r0){ float a=atan(p.y,p.x*asp)/6.2832+.5; float n=a*N, i=floor(n), f=abs(fract(n)-.5)*2.; float s=h(i+seed*7.); return step(1.-dens,s)*step(f,(r-r0-h(i*3.1+seed)*.22)*(1.6+s*1.6)); } // concentration lines
    void main(){ vec2 u=v; float row=floor(v.y*42.); float j=step(1.-glitch*.55,h(row+floor(t*24.)))*glitch; u.x+=(h(row*3.+floor(t*30.))-.5)*.09*j; vec2 p=v-.5; float r=length(p*vec2(asp,1.)); vec2 ca=p*(.010*glitch+.005*hurt)*r;
      if(still>0.) u+=(vec2(n2(v*vec2(asp,1.)*70.),n2(v*vec2(asp,1.)*70.+40.))-.5)*.0022*still;
      vec3 c=vec3(texture2D(tDiffuse,u+ca).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-ca).b); float k12=floor(t*12.);
      if(still>0.){ // painted freeze frame: pastel pigment, pencil line, paper grain
        vec2 d=vec2(.0016/asp*1.6,.0016); float e=abs(lum(texture2D(tDiffuse,u+vec2(d.x,0.)).rgb)-lum(texture2D(tDiffuse,u-vec2(d.x,0.)).rgb))+abs(lum(texture2D(tDiffuse,u+vec2(0.,d.y)).rgb)-lum(texture2D(tDiffuse,u-vec2(0.,d.y)).rgb));
        vec3 q=sqrt(clamp(c,0.,1.)); vec2 g=v*vec2(asp,1.); float br=n2(vec2(g.x*18.+g.y*9.,g.y*90.-g.x*40.))-.5; q=mix(q,floor(q*7.+.5+br*.5)/7.,.7); q=mix(q,q*vec3(1.04,.98,.9)+vec3(.05,.03,.01),.8); float hat=step(.5,fract((g.x+g.y)*95.+br*.6))*(1.-smoothstep(.2,.5,lum(c))); q*=1.-.07*hat; q=mix(q,vec3(.16,.09,.12),smoothstep(.26,.6,e)*.6); q+=(h2(v*900.)-.5)*.05; c=mix(c,q*q,still); }
      c=mix(c,c*.55+vec3(.42,.45,.5),wedge(p,r,260.,floor(t*24.),.3,.56)*step(.05,speed)*min(1.,speed)*.55);
      if(impact>0.){ float ph=mod(floor(t*24.),3.); float l=step(.34,lum(c)); vec3 ink=vec3(.03,.02,.07), pap=vec3(1.); vec3 im=ph<1.?mix(ink,pap,l):ph<2.?mix(pap,ink,l):mix(ink,pap,l); c=im; }
      if(still<=0.&&impact<=0.){ // the camera stage: diffusion filter, light spilling in from the sun side, cool falloff opposite, film grain
        vec3 bl=vec3(0.); float ws=0.; for(int i=0;i<18;i++){ float q=(float(i)+.5)/18., th=float(i)*2.39996; vec2 o=vec2(cos(th)/asp,sin(th))*sqrt(q)*.026; float wt=1.-q*.6; bl+=min(texture2D(tDiffuse,u+o).rgb,vec3(1.6))*wt; ws+=wt; } bl/=ws;
        vec3 hi=max(bl-.32,0.)*.85; c=mix(c,1.-(1.-min(c,1.))*(1.-min(hi,1.)),.42)+max(c-1.,0.)*.5; c=mix(c,bl,.07);
        float k=smoothstep(.95,-.1,length((v-vec2(.12,1.05))*vec2(asp*.72,1.))); c+=vec3(1.,.86,.62)*k*k*.12; c*=mix(vec3(1.),vec3(.80,.85,1.02),smoothstep(.25,1.05,length((v-vec2(.1,1.))*vec2(asp*.6,1.)))*.55);
        float l=lum(c); c=mix(vec3(l),c,1.04); c=mix(c,c*vec3(.95,.98,1.08)+vec3(.012,.010,.028),smoothstep(.45,.0,l)); }
      c+=(h2(v*vec2(917.,613.)+floor(t*24.)*.37)-.5)*.10*(.012+sqrt(max(lum(c),0.))*.22)*(1.-impact);
      c+=vec3(.9,.05,.08)*hurt*smoothstep(.4,1.,r)*.45; c=mix(c,vec3(1.),flash); 
      if(v.y<bars||v.y>1.-bars) c=vec3(0.); c*=1.-fade; gl_FragColor=vec4(c,1.); }` };

class Game {
  state = 'title'; stateT = 0; time = 0; slow = 1; slowT = 0; stop = 0; shakeA = 0; speed = 0; glitch = 0; hurt = 0; flashA = 0; impactA = 0; fade = 1; bars = 0; hitMark = 0; lines = []; tip = null; tips = []; card = null; clash = null; cine = null; di = 1; diff = DIFF[1]; paused = false; cutLen = .36; cut = null; still = 0; stat = {}; hitDir = null; fov = 62; side = 'heron'; boot = 9; clashAt = 0; loss = 0; gf = [0, 0, 0]; volT = 0;
  constructor() {
    const c = document.getElementById('gl'); this.r = new THREE.WebGLRenderer({ canvas: c, antialias: false, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.toneMapping = THREE.NoToneMapping; this.r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(62, 1, .5, 4000); this.camera.rotation.order = 'YXZ'; this.vmCam = new THREE.PerspectiveCamera(62, 1, .1, 100); this.ckCam = new THREE.PerspectiveCamera(70, 1, .05, 20);
    this.story = new Story(this); this.input = new Input(c); this.snd = new Sound(); this.world = new World(this.scene); this.fx = new FX(this.scene, this.world); this.arms = new Arms(); this.cks = { heron: new Cockpit('heron'), thresher: new Cockpit('thresher') }; this.ck = this.cks.heron; this.rigs = { heron: makeHeron(), thresher: makeThresher() }; this.scene.add(this.rigs.heron.root, this.rigs.thresher.root); this.player = new Player(this); this.enemy = new Enemy(this); this.hud = new Hud(document.getElementById('hud'));
    this.comp = new EffectComposer(this.r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); const rp = (s, cam) => { const p = new RenderPass(s, cam); p.clear = false; p.clearDepth = true; return p; };
    this.comp.addPass(new RenderPass(this.scene, this.camera)); this.comp.addPass(this.pArms = rp(this.arms.scene, this.vmCam)); this.comp.addPass(this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .55, 1.02)); this.comp.addPass(this.pCk = rp(this.ck.scene, this.ckCam)); this.comp.addPass(this.fin = new ShaderPass(FINAL)); this.comp.addPass(new OutputPass());
    addEventListener('resize', () => this.resize()); this.resize(); for (const ev of ['keydown', 'mousedown']) addEventListener(ev, () => this.snd.start()); document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'fight') this.paused = true; });
    let was = 'heron'; try { was = localStorage.getItem('rustwake.side') || was; } catch { /* storage unavailable */ } this.exchange(MACHINES[was] ? was : 'heron'); this.set('title');
  }
  /** Take one machine and leave the other to the computer. */
  exchange(id = other(this.side)) {
    if (this.enemy.rig) this.enemy.repair(); this.side = id; const o = other(id); this.fx.clear(); this.player.mount(this.rigs[id], MACHINES[id]); this.enemy.mount(this.rigs[o], MACHINES[o]); this.rigs[id].ghost(false); this.ck = this.cks[id]; this.pCk.scene = this.ck.scene;
    try { localStorage.setItem('rustwake.side', id); } catch { /* storage unavailable */ }
  }
  get bestKey() { return 'rustwake.best.' + this.di + (this.side === 'heron' ? '' : '.' + this.side); }
  resize() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, Math.sqrt(4.2e6 / (w * h))) * (this.q || 1); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.comp.setPixelRatio(pr); this.comp.setSize(w, h); for (const c of [this.camera, this.vmCam, this.ckCam]) { c.aspect = w / h; c.updateProjectionMatrix(); } for (const c of Object.values(this.cks)) c.root.scale.x = clamp(w / h / 1.6, .7, 1.5); this.hud.resize(w, h, Math.min(devicePixelRatio, 2)); this.fin.uniforms.asp.value = w / h; }
  set(s) { this.state = s; this.stateT = 0; }
  best() { try { return Number(localStorage.getItem(this.bestKey)) || 0; } catch { return 0; } }
  /** Knock the pilot's head: vertical, pitch and roll impulses into a damped spring. */
  kick(y, p = 0, r = 0) { const s = this.spr; s[1] += y; s[3] += p; s[5] += r; }
  spr = [0, 0, 0, 0, 0, 0]; beatT = 0;
  say(who, text, life = 2.5) {
    this.snd.radio(who, text.length); this.lines = this.lines.filter(l => (l.who === 'system') !== (who === 'system')); this.lines.push({ who, text, life, t: 0 }); }
  /** Slanted cut-in across the screen: 'heron' (machine eyes) or 'rival' (pilot eyes). */
  cutIn(who) { this.cut = { who, t: 0, life: .8 }; }
  shake(k) { this.shakeA = Math.max(this.shakeA, k); }
  impact(stop, k = .5) { this.stop = Math.max(this.stop, stop); this.shake(k); this.flashA = Math.max(this.flashA, .22 * k); }
  crush(p) { this.fx.dust(V(p.x, this.world.floor(p.x, p.z) + 1, p.z), 12, 5, 12, 8); this.snd.noise(.4, 'lowpass', 900, 120, .4); this.shake(.12); }
  // ---------------------------------------------------------------- flow
  launch(skip) { this.diff = DIFF[this.di]; this.fx.clear(); this.world.reset(); this.player.reset(); this.enemy.reset(); this.player.rig.shield.visible = true; this.stat = { lash: 0, beam: 0, saber: 0, parry: 0, time: 0 }; this.clash = null; this.card = null; this.lines = []; this.tips = []; this.tip = null; this.clashAt = 0; this.slow = 1; this.slowT = 0; if (skip) return this.begin(); this.set('intro'); this.beat = 0; this.fade = 1; }
  begin() {
    this.set('fight'); this.bars = 0; this.glitch = 0; this.flashA = 0; this.fade = 0; this.boot = 0; this.loss = 0; this.gf = [0, 0, 0]; this.snd.boot(this.side === 'thresher'); this.enemy.go('idle', 3.4); this.cut = null; this.still = 0; this.card = { text: 'ENGAGE', sub: SIDES[this.side].sub, t: -2.5, life: 1.6 }; this.story.reset(); this.story.on('start'); this.spr.fill(0);
    this.tips = this.side === 'heron' ? [[4.5, 'The rifle hits very hard. Fire {rifle} when it stops weaving or its engine vents'], [11, '{boost} to dash. Hold it to boost'], [18, '{slash} closes the gap and slashes. Chain up to three'], [26, 'White flash: {guard} to guard, late for a parry. If you are too slow, the machine may do it for you'], [34, 'Red flash: cannot be blocked. {boost} out of the way'], [42, 'Its lash reaches 110 m. Caught: {slash} to cut it'], [50, 'Your hands shake when you are hit. Landing blows steadies them'], [58, 'Teal beacons mark supply crates: ammo, shield, repairs']]
      : [[4.5, '{rifle} throws the arc lash: 110 m. Hook it, drag it in, then {slash}'], [11, 'Its rifle hits very hard. Red flash: wait for the line, then {boost} aside'], [18, '{boost} to dash. This engine runs hot, so leave it time to cool'], [26, '{guard} holds the blade across. Raise it late for a wide parry'], [34, 'It hides behind its shield. Keep hitting until the shield breaks'], [42, 'Hold {heavy}, release for a charged lunge'], [50, '{vulcan} fires the repeater'], [58, 'Teal beacons mark supply crates: repairs']];
  }
  opened() { this.impact(.12, .8); this.snd.boom(.6); this.fx.boom(this.enemy.center(), .8); this.slow = .45; this.slowT = .35; this.story.on(this.enemy.exposed ? 'open2' : 'open1'); }
  startClash(heavy) {
    if (this.clash) return; const p = this.player, e = this.enemy; if (this.time < this.clashAt) { // blades meet again too soon: both machines are thrown apart
      const d = p.pos.clone().sub(e.pos).setY(0).normalize(); p.atk = null; this.arms.cut = -1; p.vel.addScaledVector(d, 52); e.go('back', .5); e.vel.addScaledVector(d, -46); e.addBal(6); this.fx.sparks(p.eye.addScaledVector(p.aim, 11), 46, 60); this.snd.clash(); this.impact(.1, .9); this.kick(-7, .5, rand(-.4, .4)); return; }
    this.clashAt = this.time + 13; p.atk = null; p.charge = 0; e.go('clash', 9); this.arms.cut = -1; e.rig.arm?.('saber'); if (p.whip) { p.whip = null; p.lash.hide(); } this.arms.mode = 'saber'; this.clash = { k: .45, t: 0 }; this.snd.clash(); this.impact(.08, .8); this.story.on('clash'); }
  doClash(dt) {
    const c = this.clash, p = this.player, e = this.enemy; c.t += dt; c.k -= dt * (.3 + .1 * this.di + this.enemy.rage * .05); if (this.input.hit('slash') || this.input.hit('heavy')) { c.k += .085; this.snd.zap(); } const d = p.pos.clone().sub(e.pos).setY(0).normalize(), want = e.pos.clone().addScaledVector(d, 15); p.pos.x = damp(p.pos.x, want.x, 14, dt); p.pos.z = damp(p.pos.z, want.z, 14, dt); p.vel.set(0, p.vel.y, 0); e.vel.set(0, 0, 0); e.rig.pose('guard', 14);
    const at = p.eye.addScaledVector(p.aim, 11).add(V(0, .3, 0)); if (Math.random() < dt * 40) this.fx.sparks(at, 5, 38); this.fx.flash(at, .12 + Math.random() * .12); this.shake(.3); this.input.rumble(.4, .7, 60); if (Math.random() < dt * 9) this.snd.noise(.12, 'highpass', 3000, 5000, .22);
    if (c.k >= 1 || c.k <= 0 || c.t > 4) { const win = c.k >= .5; this.clash = null; this.snd.clash(); this.impact(.1, 1); if (win) { this.cutIn(p.m.cut); p.steady(.2); this.arms.swing(1); this.cutLen = p.m.blade.len; e.vel.addScaledVector(d, -50); e.go('hurt', 1.1); e.addBal(30); this.story.on('clashWin'); } else { p.damage({ dmg: 85, from: e.pos, unblock: true, sure: true, push: 60 }); e.go('hurt', .4); this.story.on('clashLose'); } }
  }
  breakShoulder(side) {
    const e = this.enemy, at = e.rig.world('sh' + side), out = at.clone().sub(e.pos).setY(0).normalize(); this.impact(.2, 1.2); this.impactA = .13; this.snd.sever(); this.snd.boom(.8); this.fx.boom(at, .7); this.fx.sparks(at, 70, 70); this.fx.toss(e.rig.pads[side], out.multiplyScalar(22).add(V(0, 26, 0)), V(5, 3, 6), () => this.snd.land()); e.rig.joints[side].visible = true; e.exposed = side; e.bal = 0; e.hp = Math.min(e.hp, 1400); this.slow = .3; this.slowT = .7; e.vel.addScaledVector(e.fwd, -58); e.go('hurt', 1.2); this.player.steady(.3); e.rig.eye.color.set(e.m.hurtEye).multiplyScalar(2.2); this.cutIn(e.m.cut); this.fx.star(at, 24, '#ffffff', .4); this.card = { text: 'SHOULDER BROKEN', sub: 'The joint is exposed. Finish it.', t: -.7, life: 1.7 }; this.story.on('shoulder');
  }
  sever(side) { this.stat.time = this.fightT; this.stat.side = side; this.stat.arm = this.enemy.m.arms[side]; const p = this.player, s = this.stat.time / 60 + p.taken / 450 - this.stat.parry * .12 - this.di * .5; this.stat.rank = s < 2.2 ? 'S' : s < 3.6 ? 'A' : s < 5.2 ? 'B' : 'C'; try { const b = this.best(); if (!b || this.stat.time < b) localStorage.setItem(this.bestKey, this.stat.time); } catch { /* storage unavailable */ } this.lines = []; this.card = null; this.cut = null; this.fx.shots.forEach(q => this.scene.remove(q.g)); this.fx.shots = []; this.player.whip = null; this.player.lash.hide(); this.set('sever'); this.beat = 0; this.cutSide = side; this.enemy.lash.hide(); this.snd.sever(); this.impactA = .16; this.stop = .16; this.input.rumble(1, 1, 500); }
  lose() { this.set('lost'); this.glitch = 1; this.snd.boom(1); this.snd.alarm(); this.slow = 1; this.input.rumble(1, 1, 700); this.player.whip = null; this.player.lash.hide(); this.lines = []; const L = SIDES[this.side].lost; this.say(...L[0], 2.5); this.story.queue = L.slice(1); }
  look(pos, at, fov, roll = 0) { const c = this.camera; const y = this.world.floor(pos.x, pos.z) + 1.5; c.position.set(pos.x, Math.max(y, pos.y), pos.z); c.lookAt(at); c.rotateZ(roll); this.fov = fov; }
  // ---------------------------------------------------------------- exterior scenes
  titleScene(dt) {
    const p = this.player, e = this.enemy, t = this.time * .06; p.pos.set(-7, 0, -128); p.pos.y = this.world.floor(-7, -128); p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = .1; p.rig.pose('hero', 5); p.rig.arm?.('rifle'); p.rig.update(dt); e.pos.set(8, 0, -30); e.pos.y = this.world.floor(8, -30); e.yaw = 3.2; e.vel.set(0, 0, 0); e.rig.pose('idle', 5); e.body(dt, false);
    this.look(V(-1 + Math.sin(t) * 5, p.pos.y + 7, -161), V(5, p.pos.y + 14, -90), 46);
  }
  introScene(dt) {
    const T = this.stateT, p = this.player, e = this.enemy, on = n => this.beat < n && (this.beat = n, true); this.bars = .1; p.rig.arm?.('rifle'); p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = p.yaw; e.vel.set(0, 0, 0); this.fade = T < .5 ? 1 - T / .5 : 0;
    if (T < 3) { if (on(1)) { p.rig.pose('kneel'); p.rig.snap(); this.say(...SIDES[this.side].intro[0], 2.8); } p.rig.update(dt); e.body(dt, false); this.look(V(16 - T * 2.5, p.pos.y + 3, p.pos.z + 26), V(0, p.pos.y + 9, p.pos.z), 48); }
    else if (T < 5.6) { if (on(2)) { e.rig.pose('idle', 4); this.say(...SIDES[this.side].intro[1], 2.5); this.snd.boom(.4); this.telop = { who: 'enemy', t: 0, life: 2.3 }; this.lit = 0; } if (T > 4.1 && this.lit === 0) { this.lit = 1; this.fx.star(e.rig.world('head', [0, 1.5, 1.6]), 5, e.m.eye, .5, () => e.rig.world('head', [0, 1.5, 1.6])); this.snd.glint(false); } e.yaw = Math.PI; e.body(dt, false); if (Math.random() < dt * 20) this.fx.dust(e.pos.clone().add(V(rand(-14, 14), 0, rand(-14, 14))), 1, 3, 6, 3); const k = (T - 3) / 2.6; this.look(V(-9 + k * 4, e.pos.y + 3 + k * 4, e.pos.z - 30 + k * 6), V(0, e.pos.y + 12 + k * 3, e.pos.z), 42 - k * 8, .05); }
    else if (T < 7.8) { if (on(3)) { p.rig.pose('aim', 3.2); this.snd.dash(); this.say(...SIDES[this.side].intro[2], 2); this.telop = { who: 'player', t: 0, life: 2 }; this.lit = 0; } if (T > 6.7 && this.lit === 0) { this.lit = 1; this.fx.star(p.rig.world('head', [0, 1.4, 1.2]), 5, p.m.eye, .5, () => p.rig.world('head', [0, 1.4, 1.2])); this.snd.glint(false); } p.rig.update(dt); if (Math.random() < dt * 25) this.fx.dust(p.pos, 1, 6, 10, 3); const k = (T - 5.6) / 2.2; this.look(V(15, p.pos.y + 4 + k * 10, p.pos.z + 24 - k * 6), V(0, p.pos.y + 10 + k * 6, p.pos.z), 50 - k * 16, -.06); this.flashA = Math.max(0, (k - .93) * 12); } else this.begin();
    if (T > .6 && (this.input.hit('jump') || this.input.hit('pause') || this.input.hit('rifle'))) this.begin();
  }
  severScene(dt) {
    const T = this.state === 'result' ? 6.4 + this.stateT : this.stateT, // the results screen holds on the last shot
      p = this.player, e = this.enemy, s = this.cutSide, on = n => this.beat < n && (this.beat = n, true), rig = p.rig; this.speed = T < 1 ? 1 : 0;
    if (on(1)) { this.ax = p.pos.clone().sub(e.pos).setY(0).normalize(); this.mid = e.pos.clone(); rig.arm?.('saber'); e.yaw = Math.atan2(this.ax.x, this.ax.z); e.vel.set(0, 0, 0); p.vel.set(0, 0, 0); rig.pose('sweepW'); rig.snap(); this.snd.swing(.5); this.tr ||= new this.Trail(this.scene, '#ffb050', 30); }
    this.bars = damp(this.bars, .11, 9, dt); const ax = this.ax, sd = V(-ax.z, 0, ax.x), k = smooth(.05, .62, T), pass = lerp(27, -25, k), gy = q => this.world.floor(q.x, q.z), off = s === 'R' ? 7 : -7; // slide past on the side of the arm that goes
    const pp = this.mid.clone().addScaledVector(ax, pass).addScaledVector(sd, off * (T < .2 ? .7 : 1)); pp.y = gy(pp); p.pos.copy(pp); rig.root.position.copy(pp); rig.root.rotation.y = Math.atan2(-ax.x, -ax.z);
    if (T > .22 && T <= 3.4) rig.pose('sweepH', T < .7 ? 22 : 4); if (T > 3.4) rig.pose('zanshin', 5); rig.update(dt, 0); if (T > .18 && T < .62) this.tr.push(rig.world('haR', [0, 0, 2]), rig.world('haR', [0, 0, 12.5])); this.tr.update(dt, .5); if (T < .7 && Math.random() < dt * 110) this.fx.dust(pp, 1, 3, 14, 4);
    if (T >= .34 && on(2)) { // contact
      const sh = e.rig.j['sh' + s], at = e.rig.world('sh' + s); this.impactA = .12; this.stop = .14; this.flashA = .8; this.snd.boom(1); this.snd.sever(); this.fx.boom(at, .9); this.fx.sparks(at, 90, 70); this.fx.star(at, 46, '#ffffff', .22); this.arm = sh; this.fx.toss(sh, sd.clone().multiplyScalar(off * .9).add(V(0, 38, 0)).addScaledVector(ax, -7), V(2.2, 1.1, 5), n => { this.snd.land(); this.shake(.6); }); this.fx.debris.at(-1).smoke = true; e.rig.pose('hurt', 14); this.input.rumble(1, 1, 400); }
    if (T > .34 && T < 5 && Math.random() < dt * 26) this.fx.sparks(e.rig.world('torso', [s === 'R' ? -2.9 : 2.9, 4.5, 0]), 6, 26); if (T > 2.6) e.rig.pose('kneel', 3.5); e.body(dt, false);
    if (T > 3.1 && on(3)) { this.snd.land(); this.fx.dust(e.pos, 26, 7, 18, 6); }
    // three shots: the pass, the arm in the air, the aftermath
    if (T < 1.15) { this.slow = T < .3 ? .55 : .2; const c = this.mid.clone().addScaledVector(sd, off * 5.6).addScaledVector(ax, 10); c.y = this.mid.y + 5; this.look(c, this.mid.clone().add(V(0, 11, 0)).addScaledVector(sd, off * .5), 50, .1); }
    else if (T < 2.9) { this.slow = .62; const a = this.arm.position, c = this.mid.clone().addScaledVector(sd, off * 4.5).addScaledVector(ax, 26); c.y = gy(c) + 2.5; this.look(c, a.clone().add(V(0, -1, 0)), 40, -.08); }
    else { this.slow = 1; const k2 = clamp((T - 2.9) / 4), c = this.mid.clone().addScaledVector(ax, -64 - k2 * 6).addScaledVector(sd, -off * 3.2); c.y = gy(c) + 4 + k2 * 2; this.look(c, this.mid.clone().addScaledVector(ax, -16).addScaledVector(sd, off * .25).add(V(0, 9.5, 0)), 44); if (T > 3.6 && on(4)) this.card = { text: 'SEVERED', sub: `${e.m.arms[s].toLowerCase().replace(/^./, c => c.toUpperCase())} down`, t: 0, life: 2 }; if (T > 4 && on(5)) this.say(...SIDES[this.side].end[0], 2.6); if (T > 7.4 && on(6)) this.say(...SIDES[this.side].end[1], 4); if (T > 11.8 && on(7)) this.say(...SIDES[this.side].end[2], 3.2); }
    if (T > 3.55 && on(3.5)) { const q = () => rig.world('haR', [0, 0, 11.5]); this.fx.star(q(), 8, '#bff2ff', .55, q); this.snd.glint(false); }
    if (T > 6.4 && this.state === 'sever') { this.set('result'); this.flashA = .9; this.snd.noise(.5, 'highpass', 2500, 700, .2); }
  }
  testShot = s => {
    if (this.state !== 'fight') return false; if (s.owner === 'player') { const e = this.enemy, dx = s.p.x - e.pos.x, dz = s.p.z - e.pos.z, y = s.p.y - e.pos.y; if (dx * dx + dz * dz < 24 && y > 0 && y < 20) { e.takeShot(s); return true; } }
    else { const p = this.player, dx = s.p.x - p.pos.x, dz = s.p.z - p.pos.z, y = s.p.y - p.pos.y; if (dx * dx + dz * dz < 17 && y > 0 && y < 18) { if (s.kind === 'beam') { this.fx.boom(s.p, .8); this.snd.boom(.8); this.flashA = Math.max(this.flashA, .35); } p.damage({ dmg: s.dmg, from: s.p.clone().addScaledVector(s.v, -.1), push: s.kind === 'beam' ? 26 : 2, unblock: s.kind === 'beam' }); return true; } } return false; };
  // ---------------------------------------------------------------- frame
  tick(raw) {
    const I = this.input; I.update(); if (I.device === 'pad' && I.pad?.buttons.some(b => b.pressed)) this.snd.start(); raw = Math.min(raw, .05);
    this.volT = Math.max(0, this.volT - raw);
    if (I.hit('volDown') || (this.paused && I.hit('left'))) { this.snd.stepVolume(-.1); this.volT = 1.8; this.snd.blip(660); }
    if (I.hit('volUp') || (this.paused && I.hit('right'))) { this.snd.stepVolume(.1); this.volT = 1.8; this.snd.blip(880); }
    if (I.hit('mute')) { this.snd.toggleMute(); this.volT = 1.8; if (!this.snd.muted) this.snd.blip(780); }
    if (this.state === 'fight' && I.hit('pause')) { this.paused = !this.paused; this.snd.blip(); } else if (this.paused && I.hit('back')) { this.paused = false; this.fx.clear(); this.lines = []; this.card = null; this.clash = null; this.enemy.reset(); this.player.reset(); this.set('title'); }
    Rig.slow = 1; if (this.paused) { I.takeMouse(); this.snd.loops(0, 0); this.snd.cabin({ on: false, turn: 0, load: 0, nerve: 0, t: 0 }); this.snd.intensity = 0; return; }
    this.slowT -= raw; if (this.slowT <= 0 && this.state !== 'sever') this.slow = 1; let dt = raw * this.slow; Rig.slow = this.slow; if (this.stop > 0) { this.stop -= raw; dt = 0; } const S = this.state, p = this.player, e = this.enemy; this.time += raw; this.stateT += S === 'sever' ? dt * (this.stateT > .3 && this.stateT < 1.15 ? 1.5 : 1.15) : dt;
    const ext = ['title', 'intro', 'sever', 'result'].includes(S); p.rig.ghost(!ext);
    if (S === 'title') { if (I.hit('left')) { this.di = Math.max(0, this.di - 1); this.snd.blip(700); } if (I.hit('up') || I.hit('down') || I.hit('lock')) { this.exchange(); this.flashA = .5; this.snd.reflex(); } if (I.hit('right')) { this.di = Math.min(2, this.di + 1); this.snd.blip(900); } this.fade = damp(this.fade, 0, 3, raw); this.bars = 0; this.titleScene(dt); if (this.stateT > .4 && I.hit('jump')) { this.snd.supply(); this.launch(); } }
    else if (S === 'intro') this.introScene(dt); else if (S === 'fight') this.fight(dt);
    else if (S === 'sever' || S === 'result') { this.severScene(dt); if (S === 'result' && this.stateT > .8 && (I.hit('jump') || I.hit('rifle'))) { this.bars = 0; this.fx.clear(); e.reset(); p.reset(); this.set('title'); this.fade = 1; } else if (S === 'result' && this.stateT > .8 && I.hit('lock')) { this.bars = 0; this.still = 0; this.exchange(); this.launch(); } }
    else if (S === 'lost') { this.stateT > 1 && (this.glitch = .8); p.update(dt, I, false); e.update(dt); this.story.update(dt); this.fade = clamp((this.stateT - 1) / 1.5) * .7; if (this.stateT > 1.8) { if (I.hit('jump')) { this.fade = 0; this.launch(true); } else if (I.hit('boost')) { this.fx.clear(); e.reset(); p.reset(); this.set('title'); this.fade = 1; } } }
    { const s = this.spr, n = Math.max(1, Math.ceil(dt / .009)), h = dt / n; for (let q = 0; q < n; q++) for (let i = 0; i < 6; i += 2) { s[i + 1] += (-150 * s[i] - 14 * s[i + 1]) * h; s[i] += s[i + 1] * h; } const f = p.fwd, a = dt > 0 ? (p.vel.dot(f) - (this.pv || 0)) / dt : 0; this.pv = p.vel.dot(f); this.lean = damp(this.lean || 0, clamp(a * .00075, -.075, .075), 7, dt);
      // g-force on the pilot: [right, up, forward], felt by the cabin, the arms and the tags on their chain
      const r = V(-f.z, 0, f.x), P = this.pvel ||= V(), G = this.gf; if (dt > 0) { const q = p.vel.clone().sub(P).divideScalar(dt); [q.dot(r) / 260, q.y / 320, q.dot(f) / 260].forEach((v, i) => { G[i] = damp(G[i], clamp(v, -1, 1), 9, dt); }); } P.copy(p.vel); }
    if (S !== 'fight' && S !== 'lost') I.takeMouse(); this.fx.update(dt, this.testShot);
    // first-person camera
    const now = this.state, fp = now === 'fight' || now === 'lost'; if (fp) { const c = this.camera, ph = p.rig.phase, w = p.rig.walk; this.fov = damp(this.fov, 62 + (p.boosting ? 7 : 0) + (p.dash > 0 ? 12 : 0) + (this.clash ? -9 : 0), 9, raw); c.position.copy(p.eye); { const r = p.fwd; c.position.x += r.z * this.gf[0] * .9; c.position.z -= r.x * this.gf[0] * .9; } c.position.y += -this.gf[1] * .8 - Math.abs(Math.cos(ph)) * .62 * w - p.landed * 4 - (now === 'lost' ? clamp(this.stateT) * 7 : 0); c.position.y += this.spr[0]; c.rotation.set(p.pitch + this.spr[2] + this.lean, p.yaw + Math.PI - this.gf[0] * .02, p.roll + this.gf[0] * .035 + Math.sin(ph) * .011 * w + this.spr[4] + (now === 'lost' ? clamp(this.stateT) * .25 : 0)); }
    this.shakeA *= Math.exp(-6.5 * raw); const k = this.shakeA * this.shakeA, sh = n => (Math.sin(this.time * n) + Math.sin(this.time * n * 1.7 + 2)) * .5; this.camera.position.x += sh(61) * k * .9; this.camera.position.y += sh(73) * k * .9; this.camera.rotation.z += sh(47) * k * .02; if (this.camera.fov !== this.fov) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); } this.camera.updateMatrixWorld();
    this.world.update(this.time, now === 'fight' ? p.pos : now === 'intro' && this.stateT > 3 && this.stateT < 5.6 ? e.pos : now === 'sever' || now === 'result' ? this.mid || p.pos : p.pos, this.camera.position);
    this.pArms.enabled = this.pCk.enabled = fp; if (fp) { const s = { t: this.time, guard: p.guard, cutLen: this.cutLen, boost: p.boosting || p.dash > 0, lockb: !!this.clash, yawV: p.yawV, vy: p.vel.y, walk: p.rig.walk, phase: p.rig.phase, sun: this.world.sunDir, camQ: this.camera.quaternion, roll: p.roll, input: I, spring: this.spr[0], rattle: this.shakeA, danger: p.hp < p.m.hp * .3, sway: this.arms.mode === 'rifle' ? p.sway : [0, 0], gf: this.gf, boot: this.boot, loss: this.loss, side: this.hitDir ? (wrap(this.hitDir.a - p.yaw) > 0 ? 0 : 2) : 1, hp: p.hp / p.m.hp, nerve: p.nerve, load: p.boosting || p.dash > 0 || p.thrust ? 1 : 0, boostK: p.boost / 100, heat: 1.1 - p.boost / 100 + (p.burnout > 0 ? .3 : 0), locked: p.locked, warn: e.glintT > 0, boostLow: p.boost < 25, shieldOk: p.shield > p.m.shield / 4, open: e.state === 'stagger' }; this.arms.update(dt, s); this.ck.update(raw, s); if ((this.scrT = (this.scrT || 0) - raw) < 0) { this.scrT = .05; this.hud.screens(this, this.ck.scr); } }
    this.boot += raw; this.loss = Math.max(0, this.loss - raw * 1.7); this.snd.cabin({ on: fp, old: this.side === 'thresher', turn: fp ? clamp(Math.abs(p.yawR) / 2) : 0, load: p.boosting || p.dash > 0 || p.thrust ? 1 : clamp(p.rig.walk) * .3, nerve: fp ? p.nerve : 0, t: this.time });
    // decay
    for (const [n, r] of [['glitch', 3], ['hurt', 3], ['flashA', 7], ['hitMark', 6]]) this[n] = Math.max(0, this[n] - raw * r * (n === 'glitch' ? .6 : 1)); this.impactA = Math.max(0, this.impactA - raw); if (this.hitDir) this.hitDir.t -= raw * 1.4; if (now === 'fight') this.speed = damp(this.speed, p.boosting ? .35 : 0, 6, raw);
    this.still = now === 'result' ? Math.min(1, this.still + raw * 12) : 0; if (this.cut && (this.cut.t += raw) > this.cut.life) this.cut = null; if (this.telop && ((this.telop.t += raw) > this.telop.life || now !== 'intro')) this.telop = null;
    for (const l of this.lines) l.t += raw; this.lines = this.lines.filter(l => l.t < l.life); if (this.card && (this.card.t += raw) > this.card.life) this.card = null; if (this.tip && (this.tip.t += raw) > this.tip.life) this.tip = null;
    const u = this.fin.uniforms; u.t.value = this.time; u.flash.value = clamp(this.flashA); u.hurt.value = this.hurt; u.speed.value = this.speed; u.glitch.value = clamp(this.glitch); u.impact.value = this.impactA > 0 ? 1 : 0; u.fade.value = clamp(this.fade); u.bars.value = this.bars; u.cock.value = fp ? 1 : 0; u.still.value = this.still;
    this.snd.intensity = now === 'fight' ? clamp(.5 + (p.pos.distanceTo(e.pos) < 90 ? .2 : 0) + e.rage * .3) : now === 'intro' ? .25 : now === 'sever' ? 0 : .03; this.snd.loops(fp ? (p.boosting || p.dash > 0 ? 1 : p.thrust ? .8 : 0) : 0, fp && this.arms.mode === 'saber' ? 1 + p.charge : 0, p.charge + (this.arms.cut >= 0 ? 1 : 0)); this.snd.music();
  }
  fight(dt) {
    this.fightT = this.stateT; const p = this.player; this.story.update(dt); if ((p.hp < p.m.hp * .3 || p.nerve > .72) && (this.beatT -= dt) < 0) { this.beatT = .62 + Math.min(p.hp, 300) / 700; this.snd.heart(); this.input.rumble(.22, 0, 90); } if (this.clash) { this.doClash(dt); p.update(dt, this.input, false); this.enemy.body(dt, false); this.enemy.rig.root.position.copy(this.enemy.pos); } else { p.update(dt, this.input, true); if (this.state === 'fight') this.enemy.update(dt); }
    if (this.tips.length && this.stateT > this.tips[0][0] && !this.tip) { this.tip = { text: this.tips.shift()[1], t: 0, life: 5.5 }; }
    for (const c of this.world.caches) if (c.ready && Math.hypot(c.x - p.pos.x, c.z - p.pos.z) < 13) { c.ready = c.beam.visible = false; p.beam = 12; p.vul = p.m.gun.n; p.hp = Math.min(p.m.hp, p.hp + 200); p.shield = Math.min(p.m.shield, p.shield + 200); p.broke = 0; this.arms.hasShield = 1; p.rig.shield.visible = true; p.fixShield(); this.story.on('supply'); this.snd.supply(); this.say('system', 'RESUPPLIED', 1.5); }
  }
  render() { this.r.info.reset(); this.comp.render(); this.hud.draw(this); }
  Trail = null;
}
import { Trail } from './fx.js';
const game = new Game(); game.Trail = Trail; if (Q.has('test')) window.game = game;
let last = performance.now(), slowN = 0; const loop = now => { const dt = (now - last) / 1000; last = now; if (!game.manual) { if (dt > .024 && dt < .2) { if (++slowN > 150 && (game.q || 1) > .55) { game.q = (game.q || 1) * .85; slowN = 0; game.resize(); } } else slowN = Math.max(0, slowN - 1); game.tick(dt); game.render(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
