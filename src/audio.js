// Everything is synthesised at runtime: effects and an original, intensity-driven battle score.
export class Sound {
  ctx = null; intensity = 0; step = 0; next = 0; on = true; volume = .35; muted = false;
  constructor() {
    try {
      const v = localStorage.getItem('rustwake.vol'); if (v !== null && !Number.isNaN(Number(v))) this.volume = Math.max(0, Math.min(1, Number(v)));
      this.muted = localStorage.getItem('rustwake.mute') === '1';
    } catch { /* storage unavailable */ }
  }
  gain() { return this.muted ? 0 : this.volume * .68; }
  applyGain() { if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.gain(), this.ctx.currentTime, .02); }
  setVolume(v) { this.volume = Math.round(Math.max(0, Math.min(1, v)) * 20) / 20; if (this.volume > 0) this.muted = false; this.applyGain(); try { localStorage.setItem('rustwake.vol', String(this.volume)); localStorage.setItem('rustwake.mute', this.muted ? '1' : '0'); } catch { /* storage unavailable */ } }
  stepVolume(d) { this.setVolume((this.muted && d > 0 ? 0 : this.volume) + d); }
  toggleMute() { this.muted = !this.muted; this.applyGain(); try { localStorage.setItem('rustwake.mute', this.muted ? '1' : '0'); } catch { /* storage unavailable */ } }
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 6; this.master = c.createGain(); this.master.gain.value = this.gain(); this.out.connect(this.master).connect(c.destination);
    
    // everything outside the machine is heard through its hull: driven hard, thick at the bottom, muffled at the top. Cabin sounds stay dry.
    this.sfx = c.createGain(); this.sfx.gain.value = .9; const sat = c.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 1.9); sat.curve = cv; sat.oversample = '2x'; const low = c.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 110; low.gain.value = 5; this.hull = c.createBiquadFilter(); this.hull.type = 'lowpass'; this.hull.frequency.value = 18000; this.hull.Q.value = .4; this.sfx.connect(sat).connect(low).connect(this.hull).connect(this.out); this.cab = c.createGain(); this.cab.connect(this.out);
    this.mus = c.createGain(); this.mus.gain.value = .5; this.mus.connect(this.out);
    const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = n;
    const ir = c.createBuffer(2, c.sampleRate * 3.0, c.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * (1 - i / e.length) ** 3.1; } this.rev = c.createConvolver(); this.rev.buffer = ir; const rlp = c.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 1400; const rg = c.createGain(); rg.gain.value = .36; this.sfx.connect(this.rev).connect(rlp).connect(rg).connect(this.out);
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(this.sfx); s.start(); return { b, g }; };
    this.jetL = loop('bandpass', 420, .6); this.wind = loop('bandpass', 300, 1.2); this.wind.g.gain.value = .05;
    this.hum = c.createOscillator(); this.hum.type = 'sawtooth'; this.hum.frequency.value = 92; const hf = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 520; this.humG = c.createGain(); this.humG.gain.value = 0; this.hum.connect(hf).connect(this.humG).connect(this.sfx); this.hum.start();
    // the machine around you: engine note, turret servo, the pilot's breath
    const eng = this.eng = c.createOscillator(), ef = c.createBiquadFilter(), am = c.createGain(), lfo = this.lfo = c.createOscillator(), ld = c.createGain(); eng.type = 'sawtooth'; eng.frequency.value = 44; ef.type = 'lowpass'; ef.frequency.value = 150; am.gain.value = .75; ld.gain.value = .25; lfo.frequency.value = 9; lfo.connect(ld).connect(am.gain); this.engG = c.createGain(); this.engG.gain.value = 0; eng.connect(ef).connect(am).connect(this.engG).connect(this.cab); eng.start(); lfo.start();
    const sv = this.sv = c.createOscillator(), sf = c.createBiquadFilter(); sv.type = 'triangle'; sv.frequency.value = 180; sf.type = 'bandpass'; sf.frequency.value = 520; sf.Q.value = 1.4; this.svG = c.createGain(); this.svG.gain.value = 0; sv.connect(sf).connect(this.svG).connect(this.cab); sv.start(); this.br = loop('bandpass', 900, 1.1); this.br.g.disconnect(); this.br.g.connect(this.cab); this.next = c.currentTime + .1;
  }
  noise(dur, type, f0, f1, vol, q = 1, at = 0, dest) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; const b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b).connect(g).connect(dest || this.sfx); s.start(t, Math.random() * 2); s.stop(t + dur); }
  tone(type, f0, f1, dur, vol, at = 0, dest, lp) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(12, f1), t + dur); g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); let n = o; if (lp) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; n = o.connect(b); } n.connect(g).connect(dest || this.sfx); o.start(t); o.stop(t + dur + .02); }
  loops(jet, hum, speed = 0) { if (!this.ctx) return; const t = this.ctx.currentTime; this.jetL.g.gain.setTargetAtTime(jet * .5, t, .05); this.jetL.b.frequency.setTargetAtTime(280 + jet * 420, t, .08); this.humG.gain.setTargetAtTime(hum * .085, t, .04); this.hum.frequency.setTargetAtTime(92 + Math.min(speed, 1) * 120, t, .03); }
  /** Cabin ambience. o: { on, old, turn 0..1, load 0..1, nerve 0..1, t } */
  cabin(o) {
    if (!this.ctx) return; const t = this.ctx.currentTime, k = o.on ? 1 : 0; this.hull.frequency.setTargetAtTime(o.on ? (o.old ? 5200 : 7000) : 18000, t, .08); this.eng.frequency.setTargetAtTime((o.old ? 37 : 58) * (1 + .35 * o.load), t, .12); this.lfo.frequency.setTargetAtTime(o.old ? 8 + 9 * o.load : 1.5, t, .2); this.engG.gain.setTargetAtTime(k * (o.old ? .3 : .13) * (1 + o.load), t, .1);
    this.sv.frequency.setTargetAtTime((o.old ? 130 : 210) * (1 + o.turn * 1.3), t, .05); this.svG.gain.setTargetAtTime(k * o.turn * .16, t, .04); const b = o.t * (1.5 + 2.6 * o.nerve) % 2, inn = b < .8; this.br.b.frequency.setTargetAtTime(inn ? 1500 : 750, t, .08); this.br.g.gain.setTargetAtTime(k * Math.max(0, o.nerve - .25) * .16 * (inn ? .6 : b < 1.6 ? 1 : 0), t, .09);
  }
  /** Sub-bass body blow under every big sound. */
  thump(f = 60, dur = .6, vol = 1, at = 0) { this.tone('sine', f * 2.4, f * .42, dur, vol, at); this.tone('triangle', f * 1.2, f * .3, dur * 1.3, vol * .55, at + .012, 0, 220); }
  /** Struck armour: inharmonic partials that ring and die at different speeds. */
  clang(f = 180, vol = .3, dur = .9, at = 0) { [1, 1.52, 2.31, 3.17, 4.43].forEach((k, i) => this.tone(i % 2 ? 'triangle' : 'square', f * k, f * k * .985, dur / (1 + i * .45), vol / (1 + i * .7), at, 0, 2600)); }
  stepS(v = 1) { v *= .62; this.thump(44, .42, .95 * v); this.noise(.3, 'lowpass', 420, 60, .5 * v); this.clang(92, .1 * v, .35, .02); this.noise(.16, 'bandpass', 1500, 500, .06 * v, 4, .1); }
  land(v = 1) { this.thump(46, 1, 1.1 * v); this.noise(.9, 'lowpass', 800, 45, .85 * v); this.clang(74, .22 * v, .8, .03); this.noise(.5, 'bandpass', 900, 260, .14 * v, 2, .18); }
  dash() { this.thump(52, .5, .7); this.noise(.75, 'bandpass', 220, 1500, .75, .7); this.noise(.9, 'lowpass', 500, 80, .5); }
  burst(v = 1) { this.thump(50, .4, .5 * v); this.noise(.5, 'bandpass', 260, 1300, .6 * v, .7); }
  charge(d) { this.tone('sawtooth', 90, 520, d, .2, 0, 0, 1100); this.tone('sine', 180, 1040, d, .1); this.noise(d, 'bandpass', 400, 2400, .16, 3); }
  /** The rifle: breech crack, a body of torn air, a sub-bass blow, the echo off the mesas, then the bolt cycling. */
  beam(v = 1) {
    this.noise(.05, 'highpass', 2500, 1800, .9 * v); this.thump(48, 1.15, 1.25 * v); this.tone('sawtooth', 900, 48, .6, .5 * v, 0, 0, 1900); this.tone('square', 310, 30, .75, .34 * v, 0, 0, 700); this.noise(.75, 'bandpass', 2300, 160, .95 * v, .8); this.noise(1.7, 'lowpass', 1100, 38, .9 * v, .7, .02);
    this.noise(1.1, 'lowpass', 520, 60, .3 * v, .7, .42); this.thump(38, .8, .28 * v, .43); if (v >= 1) { this.clang(150, .12, .25, .5); this.noise(.1, 'bandpass', 900, 500, .35, 3, .5); this.noise(.32, 'highpass', 3200, 1800, .1, 1, .56); this.clang(210, .1, .2, .74); }
  }
  gun(v = 1) { this.noise(.09, 'bandpass', 1000, 240, .75 * v, .8); this.thump(74, .11, .5 * v); this.tone('square', 170, 50, .07, .2 * v, 0, 0, 1300); }
  empty() { this.clang(300, .12, .12); this.noise(.04, 'bandpass', 1800, 900, .25, 3); }
  ignite() { this.noise(.5, 'bandpass', 400, 3200, .4, 1.5); this.tone('sawtooth', 42, 165, .45, .34, 0, 0, 900); this.thump(50, .35, .45); }
  swing(k = 1) { this.noise(.42, 'bandpass', 330 * k, 1500 * k, .85, 1.1); this.tone('sawtooth', 165 * k, 52 * k, .4, .34, 0, 0, 800); this.thump(40 * k, .4, .45, .05); }
  clash() { this.clang(205, .42, 1.3); this.clang(118, .3, .8, .01); this.noise(.4, 'highpass', 3600, 1400, .5); this.noise(.5, 'lowpass', 1500, 90, .6); this.thump(56, .6, 1); }
  hit(k = 1) { this.thump(50, .75, 1.15 * k); this.noise(.55, 'lowpass', 1900, 80, 1 * k); this.clang(108, .32 * k, .7); this.noise(.3, 'bandpass', 1300, 380, .3 * k, 2, .07); }
  /** Heavy, resonant mecha explosion: shockwave crack, sustained sub-bass pressure wave, resonant fireball sweeps, metallic hull groan, and desert mesa echo. */
  boom(k = 1) {
    if (!this.ctx) return;
    const c = this.ctx, t0 = c.currentTime;
    // 1. Instantaneous detonation transient & shockwave punch
    this.noise(.07, 'bandpass', 2400, 320, .75 * k, 1.4);
    this.tone('sine', 165, 32, .22, 1.05 * k, 0);
    // 2. Deep sustained seismic sub-bass pressure wave (dual detuned oscillators)
    this.tone('sine', 68, 22, 2.2, 1.35 * k, .01);
    this.tone('triangle', 52, 18, 2.5, .85 * k, .02, 0, 140);
    // 3. Resonant lowpass fireball roar (high-Q sweeps create cavernous anime-mecha boom instead of flat hiss)
    const roar = (dur, f0, f1, q, vol, at = 0) => {
      const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true;
      const b = c.createBiquadFilter(), g = c.createGain();
      b.type = 'lowpass'; b.Q.value = q;
      b.frequency.setValueAtTime(f0, t0 + at);
      b.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + at + dur);
      g.gain.setValueAtTime(.001, t0 + at);
      g.gain.linearRampToValueAtTime(vol, t0 + at + .035);
      g.gain.exponentialRampToValueAtTime(.0008, t0 + at + dur);
      s.connect(b).connect(g).connect(this.sfx);
      s.start(t0 + at, Math.random() * 2); s.stop(t0 + at + dur + .02);
    };
    roar(2.4, 820, 58, 3.4, 1.15 * k, 0);
    roar(2.9, 260, 34, 2.6, 1.05 * k, .04);
    // 4. Dark metallic hull rupture & resonant cavity groan
    for (const [f, r, v] of [[58, 2.0, .38], [89, 1.65, .28], [137, 1.2, .18]]) {
      this.tone('sawtooth', f, f * .52, r, v * k, .015, 0, 320);
    }
    // 5. Secondary shockwave surge & distant canyon echo
    this.tone('sine', 54, 20, 1.7, .65 * k, .22);
    roar(2.2, 420, 42, 3.0, .62 * k, .24);
    roar(1.9, 240, 36, 2.2, .38 * k, .52);
    // 6. Textured debris & shrapnel crackle
    for (let i = 0; i < 4; i++) this.noise(.16 + i * .06, 'bandpass', 1400 - i * 180, 260, (.32 - i * .05) * k, 2.4, .06 + i * .11);
  }
  parry() { for (const f of [659, 988, 1318, 1976]) this.tone('triangle', f, f * .995, 1.1, .15); this.clash(); }
  reflex() { this.tone('square', 990, 990, .06, .1, 0, this.cab); this.tone('square', 1320, 1320, .1, .1, .07, this.cab); this.noise(.22, 'bandpass', 500, 1600, .5, 2); this.clang(140, .25, .4, .05); }
  glint(red) { red ? (this.tone('square', 880, 880, .09, .14, 0, this.cab), this.tone('square', 880, 880, .11, .14, .13, this.cab)) : this.tone('triangle', 2100, 2600, .24, .22); }
  lash() { this.noise(.36, 'bandpass', 500, 4600, .85, 1.5); this.noise(.09, 'highpass', 4200, 1800, 1, 1, .24); this.thump(70, .4, .8, .24); this.tone('sawtooth', 62, 110, .5, .3, 0, 0, 900); }
  zap() { this.tone('sawtooth', 58 + Math.random() * 60, 38, .16, .36, 0, 0, 1500); this.noise(.1, 'highpass', 2600, 4200, .24); }
  /** Garbled radio murmur under a subtitle. */
  radio(who, len) { if (!this.ctx) return; const b = { ops: 420, pilot: 250, rival: 330 }[who]; if (!b) return; this.noise(.05, 'bandpass', 2600, 1800, .12, 3, 0, this.cab); for (let i = 0; i < Math.min(26, len / 2.6); i++) if (Math.random() < .84) { const f = b * (.8 + Math.random() * .5); this.tone('sawtooth', f, f * (.85 + Math.random() * .3), .07, .045, .06 + i * .092, this.cab, 900 + Math.random() * 1300); } }
  heart() { this.tone('sine', 62, 34, .16, .7, 0, this.cab); this.tone('sine', 54, 30, .18, .5, .2, this.cab); }
  /** Systems coming up one after another behind the panels. */
  boot(old) { if (old) { this.noise(.3, 'bandpass', 700, 300, .5, 2); for (let i = 0; i < 7; i++) this.thump(40 + i * 3, .22, .35 + i * .07, .3 + 1.5 * (1 - (1 - i / 7) ** 1.6)); this.noise(1.6, 'lowpass', 200, 900, .6, 1, 1.5); } else { this.tone('sine', 60, 420, 1.9, .16, 0, this.cab); this.tone('triangle', 120, 1260, 1.9, .05, 0, this.cab); for (const [i, t] of [.25, .55, .8, 1.3].entries()) this.tone('triangle', 780 + i * 180, 780 + i * 180, .08, .13, t, this.cab); } this.clang(120, .2, .5, 1.9); this.thump(46, .7, .8, 1.9); }
  alarm() { this.tone('square', 740, 740, .11, .11, 0, this.cab); this.tone('square', 587, 587, .13, .11, .14, this.cab); }
  blip(f = 900) { this.tone('triangle', f, f * 1.1, .07, .13, 0, this.cab); }
  sever() { this.tone('sawtooth', 3200, 45, 1.4, .3, 0, 0, 5200); this.noise(1.6, 'bandpass', 6500, 150, .9, 1); this.thump(42, 2.2, 1.3, .03); this.clang(96, .4, 1.8, .02); }
  supply() { [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, .22, .16, i * .07)); }
  // -------- score: D-phrygian-ish 7+9 ostinato, layers fade in with intensity
  music() {
    if (!this.ctx || !this.on) return; const c = this.ctx, S = 60 / 138 / 4; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .15) {
      const at = this.next - c.currentTime, s = this.step % 16, bar = Math.floor(this.step / 16), I = this.intensity, m = this.mus, f = n => 73.42 * 2 ** (n / 12), root = [0, 0, -4, 1, 0, 0, 3, -2][bar % 8];
      if (I > .05) {
        if ([0, 3, 7, 10, 12].includes(s)) { this.tone('sine', 120, 36, .2, .75, at, m); }
        if (I > .2 && [0, 2, 3, 5, 7, 9, 10, 12, 14].includes(s)) this.tone('sawtooth', f(root + (s === 5 || s === 14 ? 12 : s === 9 ? 7 : 0)) / 1, f(root) , .15, .3, at, m, 420 + I * 700);
        if (I > .3 && (s === 4 || s === 12)) { this.noise(.17, 'highpass', 1500, 900, .4, 1, at, m); this.tone('triangle', 230, 130, .1, .3, at, m); }
        if (I > .4 && s % 2 === 0) this.noise(.035, 'highpass', 8500, 8000, s % 4 ? .1 : .18, 1, at, m);
        if (I > .55) { const mel = [[0, 7, 0, 0, 8, 0, 7, 0, 0, 3, 0, 5, 0, 0, 1, 0], [12, 0, 0, 10, 0, 0, 8, 0, 7, 0, 0, 0, 8, 0, 5, 0]][Math.floor(bar / 2) % 2][s]; if (mel) { this.tone('square', f(root + mel + 24), f(root + mel + 24), .24, .075, at, m, 2300); this.tone('sawtooth', f(root + mel + 24) * 1.006, f(root + mel + 24), .24, .07, at, m, 2100); } }
        if (I > .3 && s === 0 && bar % 2 === 0) for (const k of [0, 7, 15]) this.tone('sawtooth', f(root + k + 12), f(root + k + 12), S * 30, .05, at, m, 900);
      } else if (s === 0 && bar % 2 === 0) for (const k of [0, 7, 13]) this.tone('triangle', f(root + k + 12), f(root + k + 12), S * 34, .11, at, m, 800);
      this.step++; this.next += S;
    }
  }
}
