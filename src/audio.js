// Everything is synthesised at runtime: effects and an original, intensity-driven battle score.
export class Sound {
  ctx = null; intensity = 0; step = 0; next = 0; on = true;
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 6; this.master = c.createGain(); this.master.gain.value = .75; this.out.connect(this.master).connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.out); this.mus = c.createGain(); this.mus.gain.value = .5; this.mus.connect(this.out);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = n;
    const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * (1 - i / e.length) ** 3; } this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .22; this.sfx.connect(this.rev).connect(rg).connect(this.out);
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(this.sfx); s.start(); return { b, g }; };
    this.jetL = loop('bandpass', 420, .6); this.wind = loop('bandpass', 300, 1.2); this.wind.g.gain.value = .05;
    this.hum = c.createOscillator(); this.hum.type = 'sawtooth'; this.hum.frequency.value = 92; const hf = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 520; this.humG = c.createGain(); this.humG.gain.value = 0; this.hum.connect(hf).connect(this.humG).connect(this.sfx); this.hum.start(); this.next = c.currentTime + .1;
  }
  noise(dur, type, f0, f1, vol, q = 1, at = 0, dest) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(); s.buffer = this.nb; const b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b).connect(g).connect(dest || this.sfx); s.start(t, Math.random()); s.stop(t + dur); }
  tone(type, f0, f1, dur, vol, at = 0, dest, lp) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(12, f1), t + dur); g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); let n = o; if (lp) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; n = o.connect(b); } n.connect(g).connect(dest || this.sfx); o.start(t); o.stop(t + dur + .02); }
  loops(jet, hum, speed = 0) { if (!this.ctx) return; const t = this.ctx.currentTime; this.jetL.g.gain.setTargetAtTime(jet * .5, t, .05); this.jetL.b.frequency.setTargetAtTime(280 + jet * 420, t, .08); this.humG.gain.setTargetAtTime(hum * .085, t, .04); this.hum.frequency.setTargetAtTime(92 + Math.min(speed, 1) * 120, t, .03); }
  stepS(v = 1) { this.tone('sine', 78, 28, .28, .7 * v); this.noise(.18, 'lowpass', 500, 90, .35 * v); this.noise(.1, 'bandpass', 1900, 900, .05 * v, 5, .05); }
  land() { this.tone('sine', 95, 22, .5, 1); this.noise(.5, 'lowpass', 900, 70, .7); }
  dash() { this.noise(.45, 'bandpass', 300, 2200, .6, .8); this.tone('sine', 120, 45, .3, .4); }
  beam() { this.tone('sawtooth', 1900, 140, .38, .3, 0, 0, 3800); this.tone('square', 720, 60, .3, .16); this.noise(.4, 'bandpass', 4200, 500, .5, 1.3); this.tone('sine', 130, 34, .3, .6); }
  vulcan() { this.noise(.06, 'bandpass', 1500, 500, .5, 1); this.tone('square', 210, 70, .05, .16); }
  empty() { this.tone('square', 480, 430, .05, .1); }
  ignite() { this.noise(.35, 'bandpass', 700, 5200, .35, 2); this.tone('sawtooth', 60, 240, .3, .2, 0, 0, 1500); }
  swing(k = 1) { this.noise(.26, 'bandpass', 650 * k, 2700 * k, .6, 1.6); this.tone('sawtooth', 280 * k, 110 * k, .24, .2, 0, 0, 1400); }
  clash() { this.tone('square', 1750, 1580, .3, .13); this.tone('sawtooth', 2660, 1900, .36, .1); this.noise(.3, 'highpass', 4600, 1800, .55); this.tone('sine', 170, 38, .28, .7); }
  hit(k = 1) { this.tone('sine', 150, 28, .35, .9 * k); this.noise(.3, 'lowpass', 2600, 160, .8 * k); this.tone('square', 340, 90, .12, .14 * k); }
  boom(k = 1) { this.tone('sine', 92, 18, 1.1, k); this.noise(1.2, 'lowpass', 1700, 50, k); }
  parry() { for (const f of [1318, 1976, 2637]) this.tone('triangle', f, f * .995, .8, .16); this.clash(); }
  glint(red) { red ? (this.tone('square', 880, 880, .09, .14), this.tone('square', 880, 880, .11, .14, .13)) : this.tone('triangle', 2100, 2600, .24, .22); }
  lash() { this.noise(.22, 'bandpass', 900, 5800, .7, 2); this.noise(.07, 'highpass', 6000, 3000, .8, 1, .18); }
  zap() { this.tone('sawtooth', 100 + Math.random() * 90, 60, .09, .22, 0, 0, 2600); this.noise(.07, 'highpass', 3000, 5000, .25); }
  /** Garbled radio murmur under a subtitle. */
  radio(who, len) { if (!this.ctx) return; const b = { ops: 420, pilot: 250, rival: 330 }[who]; if (!b) return; this.noise(.05, 'bandpass', 2600, 1800, .12, 3); for (let i = 0; i < Math.min(26, len / 2.6); i++) if (Math.random() < .84) { const f = b * (.8 + Math.random() * .5); this.tone('sawtooth', f, f * (.85 + Math.random() * .3), .07, .045, .06 + i * .092, 0, 900 + Math.random() * 1300); } }
  heart() { this.tone('sine', 62, 34, .16, .6); this.tone('sine', 54, 30, .18, .42, .2); }
  alarm() { this.tone('square', 740, 740, .11, .09); this.tone('square', 587, 587, .13, .09, .14); }
  blip(f = 900) { this.tone('triangle', f, f * 1.1, .07, .13); }
  sever() { this.tone('sawtooth', 3200, 45, 1.4, .3, 0, 0, 5200); this.noise(1.6, 'bandpass', 6500, 150, .9, 1); this.tone('sine', 72, 15, 1.9, 1, .04); }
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
