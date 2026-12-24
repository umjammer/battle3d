// The rival on the radio. Lines are queued so that voices never talk over each other.
import { MACHINES } from './machines.js';
const title = s => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
export const ME = title(MACHINES.heron.name);
/** Names on the radio, by the machine you fly. */
export const VOICES = { heron: { ops: 'BASE', pilot: 'YOU', rival: 'ODILE MARREK' }, thresher: { ops: 'WELLHOUSE', pilot: 'ODILE (YOU)', rival: 'COMPANY PILOT' } };
// key: { lines: [[ [who, text], ... ], ...], gap: seconds before the same key may fire again, urgent: replaces whatever is waiting }
const HERON = {
  start: { urgent: 1, lines: [[['ops', `${ME}, all green. That is the best frame ever built. Just stay calm.`], ['pilot', 'I have nine hours in the simulator. I am calm. I am calm.'], ['rival', 'New machine. Shaky hands. Go home, child.']], [['rival', 'Back again. The answer has not changed.'], ['pilot', 'Neither has the question.']]] },
  hurt: { gap: 22, lines: [[['pilot', 'It got through? It is not supposed to get through!']], [['rival', 'Go home. I will let you walk.']], [['rival', 'Your frame is newer. It does not help you.']]] },
  beam: { gap: 26, lines: [[['rival', 'Good eye. Now try it up close.']], [['rival', 'That rifle... one shot did all this?']], [['pilot', 'It hit. It actually hit!']]] },
  slash: { gap: 24, lines: [[['rival', 'There you are. I wondered when you would stop shooting.']], [['rival', 'Not bad. Who taught you to step in like that?']]] },
  reflex: { gap: 30, lines: [[['pilot', 'I did not touch anything. It moved on its own!']], [['rival', 'The machine is saving you. It will not do that every time.']]] },
  vent: { gap: 24, lines: [[['ops', 'Its engine is venting! It cannot dodge now, shoot!']], [['rival', 'Breathe, old girl. Breathe.']]] },
  parry: { gap: 16, lines: [[['rival', 'You read that? Nobody reads that.']], [['rival', 'Quick hands.']]] },
  lash: { gap: 18, urgent: 1, lines: [[['rival', 'Caught you. Come here.']], [['rival', 'The lash was for cattle, once.']]] },
  cut: { gap: 18, lines: [[['rival', 'Do you know how long that takes to splice?']], [['rival', 'Fine. The blade, then.']]] },
  clash: { gap: 14, urgent: 1, lines: [[['rival', 'Push, then! Push!']], [['pilot', 'Hold... hold!']], [['rival', 'My town drinks from that well!']]] },
  clashWin: { gap: 10, lines: [[['pilot', 'Too slow!']], [['rival', 'Hah... strong.']]] },
  clashLose: { gap: 10, lines: [[['rival', 'You hesitated.']], [['rival', 'Learn from that, if you live.']]] },
  shield1: { gap: 99, lines: [[['ops', 'Cracks across the shield. It will not take many more.']]] },
  shield3: { gap: 99, lines: [[['ops', 'The shield is coming apart! Stop leaning on it!']]] },
  shieldGone: { urgent: 1, gap: 30, lines: [[['ops', `The shield is gone! Stay mobile, ${ME}!`], ['rival', 'Nothing to hide behind now. Good.']]] },
  open1: { urgent: 1, gap: 5, lines: [[['ops', 'It lost its footing! Get in there!']]] },
  open2: { urgent: 1, gap: 5, lines: [[['pilot', 'Now! That arm is mine!']]] },
  shoulder: { urgent: 1, lines: [[['rival', 'My shoulder... You are really going to do this.'], ['pilot', 'Put the blade down and I will not have to.'], ['rival', 'I have buried friends to keep it up.']]] },
  recover: { gap: 12, lines: [[['ops', 'It is moving again! Break its balance once more!']], [['rival', 'Not yet. Not yet...']]] },
  low: { urgent: 1, gap: 40, lines: [[['ops', 'Armour is critical! One more like that and you are done!'], ['rival', 'Eject. Please. I am asking.']]] },
  worn: { gap: 99, lines: [[['rival', 'Come on, old girl. Furnace is still lit.']]] },
  supply: { gap: 30, lines: [[['rival', 'Those crates are ours too, you know.']]] },
  quiet: { gap: 28, lines: [[['rival', 'Forty families. One well. That is all this is.'], ['pilot', 'Then tell me where the survey team is.'], ['rival', 'Alive. Fed. Not drilling.']], [['rival', 'You could have reported me from the ridge. Why come down?'], ['pilot', 'I wanted to hear it from you.']], [['rival', 'Wind is picking up. It always does before the end of something.']]] },
};
/** The same duel from the other cockpit. */
const THRESHER = {
  start: { urgent: 1, lines: [[['ops', 'Odile, it is one of the new ones. It is so bright.'], ['pilot', 'Bright, and standing like a fence post. That pilot is green.'], ['rival', 'Unknown frame, I... please stand down. Please.']], [['rival', 'You again! I have practised!'], ['pilot', 'Good. Show me.']]] },
  hurt: { gap: 22, lines: [[['pilot', 'That rifle bites. Keep moving, old girl.']], [['ops', 'Odile! Your armour!']], [['rival', 'I hit it? I hit it!']]] },
  slash: { gap: 24, lines: [[['rival', 'It is too close, it is too close!']], [['pilot', 'You are watching my blade. Watch my feet.']]] },
  snare: { gap: 18, urgent: 1, lines: [[['pilot', 'Caught you. Come here.']], [['rival', 'It has my arm! Let go!']], [['pilot', 'The lash was for cattle, once.']]] },
  parry: { gap: 16, lines: [[['pilot', 'Too honest. I saw that yesterday.']], [['rival', 'How? How did it stop that?']]] },
  clash: { gap: 14, urgent: 1, lines: [[['pilot', 'Push, then! Push!']], [['rival', 'The output is higher! Why am I not winning?']]] },
  clashWin: { gap: 10, lines: [[['pilot', 'Strength is not the same as weight.']]] },
  clashLose: { gap: 10, lines: [[['pilot', 'Hah... what do they put in those things?']]] },
  wallGone: { urgent: 1, gap: 30, lines: [[['rival', 'My shield! Base, my shield is gone!'], ['pilot', 'Now you have to learn.']]] },
  vent: { gap: 40, lines: [[['pilot', 'You have run it hot. Rookie mistake.']]] },
  open1: { urgent: 1, gap: 5, lines: [[['pilot', 'There. Off your feet.']]] },
  open2: { urgent: 1, gap: 5, lines: [[['pilot', 'I am sorry about the arm.']]] },
  shoulder: { urgent: 1, lines: [[['rival', 'It broke... It is brand new, it cannot break!'], ['pilot', 'Walk away. I will let you.'], ['rival', 'I have to find them. I have to!']]] },
  recover: { gap: 12, lines: [[['ops', 'It is getting up!']], [['rival', 'Get up. Get up. Please get up!']]] },
  low: { urgent: 1, gap: 40, lines: [[['ops', 'Odile, come back! The well is not worth you!'], ['pilot', 'It is worth forty families.']]] },
  worn: { gap: 99, lines: [[['rival', 'Red lights. Everything is red lights.']]] },
  supply: { gap: 30, lines: [[['pilot', 'Our crates. Our oil. Good.']]] },
  quiet: { gap: 28, lines: [[['rival', 'Where is the survey team? Tell me where they are!'], ['pilot', 'Fed, and asleep. Did nobody tell you that?']], [['pilot', 'How old are you, in there?'], ['rival', 'Old enough! ...Seventeen.']], [['pilot', 'Wind is picking up. It always does before the end of something.']]] },
};
export const SIDES = {
  heron: { L: HERON, sub: 'Close in and take its arm', intro: [['ops', 'Survey team went quiet by the old well. One frame on the sand, and it is not ours.'], ['pilot', 'It looks like a farm machine. Then why can I not stop shaking?'], ['pilot', `${ME}, standing up. I hope.`]], lost: [['ops', `${ME}! ${ME}, respond!`], ['rival', 'Leave the frame. I will bring the pilot in.']],
    end: [['rival', 'Clean cut... So that is it. The well is yours.'], ['pilot', 'I never came to drill it. Show me where they are, and we both go home.'], ['rival', '...Huh. You could have led with that.']] },
  thresher: { L: THRESHER, sub: 'Drag it in and take its arm', intro: [['ops', 'Odile. The company sent another machine.'], ['pilot', 'White paint. Not a scratch on it. They sent a child.'], ['pilot', 'Up, old girl. One more time.']], lost: [['ops', 'Odile? Odile! Somebody get out there!'], ['rival', 'I... I won? Is the pilot all right?']],
    end: [['rival', 'My arm... I only wanted to find them.'], ['pilot', 'The survey team? They are in my kitchen. Come and eat.'], ['rival', '...What?']] },
};
export class Story {
  queue = []; count = {}; at = {}; idle = 0;
  constructor(g) { this.g = g; }
  /** Per-fight reset; the opening line varies across attempts because its counter is kept. */
  reset() { const n = this.side === this.g.side ? this.count.start : 0; this.side = this.g.side; this.queue = []; this.count = { start: n }; this.at = {}; this.idle = 0; }
  on(key) {
    const e = SIDES[this.g.side].L[key], t = this.g.time; if (!e || t < (this.at[key] ?? -1)) return; if (!e.urgent && (this.queue.length || this.speaking())) return;
    this.at[key] = t + (e.gap ?? 0); const n = this.count[key] || 0; this.count[key] = n + 1; const set = e.lines[key === 'start' ? Math.min(n, e.lines.length - 1) : n % e.lines.length];
    if (e.urgent) { this.queue = []; this.g.lines = this.g.lines.filter(l => l.who === 'system'); } this.queue.push(...set); this.idle = 0;
  }
  speaking() { return this.g.lines.some(l => l.who !== 'system'); }
  update(dt) { if (this.speaking()) return; if (this.queue.length) { const [w, s] = this.queue.shift(); this.g.say(w, s, 1.1 + s.length * .042); this.idle = 0; } else if ((this.idle += dt) > 13) { this.idle = 0; this.on('quiet'); } }
}
