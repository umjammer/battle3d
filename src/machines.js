// The two machines and the people inside them. Either one can be flown by you or by the computer.
import { custom } from './models.js';
const face = (id, jp, name, sub) => { const c = custom[id === 'heron' ? 'player' : 'enemy']; return c ? { jp: '', name: (c.cfg.name || name).toUpperCase(), sub: '' } : { jp, name, sub }; };
export const MACHINES = {
  /** Brand new and very strong. Its pilot has never fought before. */
  heron: { id: 'heron', ...face('heron', '白鷺', 'HERON', 'frame type 07, white crane'), about: ['New machine, first-day pilot.', 'Heavy beam rifle. The machine shields itself; the pilot shakes.'], stats: { MACHINE: .95, PILOT: .25, RANGE: 1, BLADE: .6 },
    hp: 1000, ehp: 2200, eye: '#6ff6ff', hurtEye: '#ff5a3c', scrap: ['#f6f7fd', '#26305e', '#e8402c'], trail: '#39c8ff', cut: 'heron', arms: { R: 'SABER ARM', L: 'SHIELD ARM' },
    run: 21, boost: 66, dash: 106, turn: 2.7, use: 23, regen: 48, overheat: 1.2, main: 'rifle', rifle: { dmg: 170, cd: .95, n: 12 }, gun: { name: 'VULCAN', kind: 'bullet', n: 240, cd: .055, dmg: 4, speed: 420, regen: 11, lead: .7 },
    shield: 400, guardRegen: 0, parry: .26, auto: 9, rookie: true, blade: { dmg: 58, heavy: 85, charge: 75, reach: 20.5, hreach: 23, len: .42 },
    ai: { read: .6, feint: 0, spread: 1.7, near: [['slashA', 2.2], ['slashB', 1.4], ['heavy', .8], ['guard', 1.6], ['back', 2.2]], mid: [['beam', 2.6], ['rush', 1.6], ['gun', 1.3], ['strafe', 1.6], ['leap', .3]], far: [['beam', 2.8], ['strafe', 1.6], ['approach', 1.2], ['gun', .5]] } },
  /** Old, hot and smoky. Its pilot has seen everything. */
  thresher: { id: 'thresher', ...face('thresher', '鬼刈', 'THRESHER', 'field machine, armoured for war'), about: ['Old machine, veteran pilot.', 'Long arc lash and a heavy blade. Steady hands, wide parry, hot engine.'], stats: { MACHINE: .5, PILOT: 1, RANGE: .55, BLADE: 1 },
    hp: 1150, ehp: 2200, eye: '#9dffb0', hurtEye: '#ff5a3c', scrap: ['#c0222f', '#e0aa3a', '#2b2439'], trail: '#ff6a2a', cut: 'rival', arms: { R: 'BLADE ARM', L: 'LASH ARM' },
    run: 19, boost: 62, dash: 108, turn: 2.3, use: 29, regen: 40, overheat: 1.9, main: 'lash', lash: { cd: 3.2 }, gun: { name: 'REPEATER', kind: 'ebullet', n: 120, cd: .09, dmg: 9, speed: 340, regen: 7, lead: .9 },
    shield: 300, guardRegen: 26, parry: .38, auto: 0, rookie: false, blade: { dmg: 78, heavy: 115, charge: 90, reach: 22.5, hreach: 25.5, len: .5 },
    ai: { read: 1.7, feint: .16, spread: 1, near: [['slashA', 3], ['slashB', 1.4], ['heavy', 1.2], ['guard', 1.1], ['back', .8], ['circle', 1.2]], mid: [['lash', 2.7], ['rush', 2.4], ['gun', .9], ['strafe', .7], ['circle', 1], ['leap', .8]], far: [['gun', 1.5], ['strafe', .8], ['approach', 3], ['leap', .9]] } },
};
export const other = id => id === 'heron' ? 'thresher' : 'heron';
export const LASH = { len: 112, wide: 7.5, dmg: 80, burn: 46, drain: 34, pull: 38 };
