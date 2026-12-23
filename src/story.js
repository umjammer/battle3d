// The rival on the radio. Lines are queued so that voices never talk over each other.
import { custom } from './models.js';
const title = s => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
export const ME = title(custom.player?.cfg.name || 'Heron');
export const VOICES = { ops: 'BASE', pilot: 'YOU', rival: 'ODILE MARREK' };
// key: { lines: [[ [who, text], ... ], ...], gap: seconds before the same key may fire again, urgent: replaces whatever is waiting }
const L = {
  start: { urgent: 1, lines: [[['rival', 'Another one from the company. How many wells do you people need?'], ['pilot', 'I am looking for a survey team. Nothing else.'], ['rival', 'So were the last three.']], [['rival', 'Back again. The answer has not changed.'], ['pilot', 'Neither has the question.']]] },
  hurt: { gap: 22, lines: [[['rival', 'You feel that? That is forty tons of no.']], [['rival', 'Go home. I will let you walk.']], [['rival', 'Your frame is newer. It does not help you.']]] },
  beam: { gap: 26, lines: [[['rival', 'Good eye. Now try it up close.']], [['rival', 'I have patched worse holes than that.']]] },
  slash: { gap: 24, lines: [[['rival', 'There you are. I wondered when you would stop shooting.']], [['rival', 'Not bad. Who taught you to step in like that?']]] },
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
export class Story {
  queue = []; count = {}; at = {}; idle = 0;
  constructor(g) { this.g = g; }
  /** Per-fight reset; the opening line varies across attempts because its counter is kept. */
  reset() { const n = this.count.start; this.queue = []; this.count = { start: n }; this.at = {}; this.idle = 0; }
  on(key) {
    const e = L[key], t = this.g.time; if (!e || t < (this.at[key] ?? -1)) return; if (!e.urgent && (this.queue.length || this.speaking())) return;
    this.at[key] = t + (e.gap ?? 0); const n = this.count[key] || 0; this.count[key] = n + 1; const set = e.lines[key === 'start' ? Math.min(n, e.lines.length - 1) : n % e.lines.length];
    if (e.urgent) { this.queue = []; this.g.lines = this.g.lines.filter(l => l.who === 'system'); } this.queue.push(...set); this.idle = 0;
  }
  speaking() { return this.g.lines.some(l => l.who !== 'system'); }
  update(dt) { if (this.speaking()) return; if (this.queue.length) { const [w, s] = this.queue.shift(); this.g.say(w, s, 1.1 + s.length * .042); this.idle = 0; } else if ((this.idle += dt) > 13) { this.idle = 0; this.on('quiet'); } }
}
