// DualShock 4 (Gamepad API) with keyboard + mouse fallback, merged into one action state.
import { clamp } from './util.js';
const ACTIONS = ['jump', 'boost', 'slash', 'heavy', 'vulcan', 'rifle', 'guard', 'lock', 'pause', 'back', 'up', 'down', 'left', 'right', 'reset', 'volDown', 'volUp', 'mute'];
// index tables: W3C "standard" layout, and the raw HID order some browsers expose
const STD = { jump: 0, boost: 1, slash: 2, heavy: 3, lock: 4, vulcan: 5, guard: 6, rifle: 7, back: 8, pause: 9, reset: 11, up: 12, down: 13, left: 14, right: 15 };
const RAW = { slash: 0, jump: 1, boost: 2, heavy: 3, lock: 4, vulcan: 5, guard: 6, rifle: 7, back: 8, pause: 9, reset: 11 };
const KEYS = { Space: 'jump', ShiftLeft: 'boost', ShiftRight: 'boost', KeyE: 'slash', KeyR: 'heavy', KeyQ: 'vulcan', KeyF: 'rifle', KeyC: 'guard', Tab: 'lock', Escape: 'pause', KeyP: 'pause', Backspace: 'back', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyV: 'reset', Enter: 'jump', Minus: 'volDown', BracketLeft: 'volDown', Equal: 'volUp', BracketRight: 'volUp', KeyM: 'mute' };
const dz = (x, y) => { const m = Math.hypot(x, y); if (m < .14) return [0, 0]; const k = clamp((m - .14) / .82) / m; return [x * k, y * k]; };

export class Input {
  mx = 0; my = 0; lx = 0; ly = 0; mouseX = 0; mouseY = 0; pad = null; device = 'keys';
  held = {}; prev = {}; keys = new Set(); mouse = new Set(); tapped = new Set(); virtual = null;
  constructor(el) {
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if (KEYS[e.code] || /^Key[WASD]$/.test(e.code)) e.preventDefault(); if (!e.repeat && KEYS[e.code]) this.tapped.add(KEYS[e.code]); this.keys.add(e.code); this.device = 'keys'; });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouse.clear(); });
    addEventListener('mousedown', e => { this.mouse.add(e.button); this.tapped.add(e.button === 0 ? 'click' : 'rclick'); this.device = 'keys'; if (document.pointerLockElement !== el) el.requestPointerLock?.()?.catch?.(() => {}); });
    addEventListener('mouseup', e => this.mouse.delete(e.button));
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (document.pointerLockElement === el) { this.mouseX += e.movementX; this.mouseY += e.movementY; } });
  }
  findPad() {
    const all = [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected);
    return all.find(p => /054c|dualshock|dualsense|wireless controller/i.test(p.id)) || all.find(p => p.mapping === 'standard') || null;
  }
  update() {
    this.prev = this.held; const h = {}; const k = c => this.keys.has(c) ? 1 : 0;
    for (const a of ACTIONS) h[a] = this.tapped.has(a);
    for (const c of this.keys) if (KEYS[c]) h[KEYS[c]] = true;
    if (this.mouse.has(0) || this.tapped.has('click')) h.rifle = true;
    if (this.mouse.has(2) || this.tapped.has('rclick')) h.slash = true;
    this.tapped.clear();
    let mx = k('KeyD') - k('KeyA'), my = k('KeyW') - k('KeyS'), lx = 0, ly = 0;
    const p = this.pad = this.findPad();
    if (p) {
      const std = p.mapping === 'standard', T = std ? STD : RAW;
      const [ax, ay] = dz(p.axes[0] || 0, p.axes[1] || 0), [bx, by] = dz(p.axes[2] || 0, p.axes[std ? 3 : 5] || 0);
      for (const a in T) { const b = p.buttons[T[a]]; if (b && (b.pressed || b.value > .35)) { h[a] = true; this.device = 'pad'; } }
      if (ax || ay || bx || by) this.device = 'pad';
      mx += ax; my -= ay; lx = bx * Math.abs(bx) ** .6; ly = by * Math.abs(by) ** .6;
    }
    if (this.virtual) { mx += this.virtual.mx || 0; my += this.virtual.my || 0; lx += this.virtual.lx || 0; ly += this.virtual.ly || 0; for (const a of ACTIONS) if (this.virtual[a]) h[a] = true; }
    const m = Math.max(1, Math.hypot(mx, my)); this.mx = mx / m; this.my = my / m; this.lx = lx; this.ly = ly; this.held = h;
  }
  takeMouse() { const r = [this.mouseX, this.mouseY]; this.mouseX = this.mouseY = 0; return r; }
  down(a) { return !!this.held[a]; }
  hit(a) { return !!this.held[a] && !this.prev[a]; }
  released(a) { return !this.held[a] && !!this.prev[a]; }
  rumble(strong, weak, ms) {
    const v = this.pad?.vibrationActuator; if (!v?.playEffect || this.device !== 'pad') return;
    v.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong), weakMagnitude: clamp(weak) }).catch(() => {});
  }
}
