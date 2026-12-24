// The rival / communicator, drawn in a kawaii Japanese anime cel style: three-quarter view, warm coloured line, sparkling moe eyes.
// Units: the face is about 160 high, eyes near y = 14. Held drawings only: lids and mouth are swapped, never tweened.
const P = s => new Path2D(s);
const LINE = '#6a394b', HLINE = '#6b3150', SKIN = '#fff0e6', SHADE = '#f5cabf', HAIR = '#ff9eb8', HDARK = '#de6d92', HLIGHT = '#ffe0ec', LASH = '#331a2c';
const RIBBON = '#ff4c7c', RIBDARK = '#cc2958', GOLD = '#ffe066', NAVY = '#2e386d', SUIT = '#ffffff', SUITSH = '#dce2f5';

const S = {
  // fluffy twin-tails (right main tail + left peeking tail)
  tailR: P('M36,-86 C86,-118 134,-84 128,-22 C124,24 144,68 122,126 C112,96 106,82 98,70 C102,104 90,132 72,148 C80,104 70,60 76,18 C80,-24 72,-56 32,-68 Z'),
  tailRDark: P('M58,-72 C92,-62 104,-20 100,20 C98,46 104,60 108,74 C108,102 96,126 78,144 C84,102 74,60 80,18 C84,-22 76,-54 48,-66 Z'),
  tailL: P('M-46,-76 C-92,-96 -124,-58 -114,-4 C-108,34 -120,70 -96,112 C-92,86 -86,74 -80,62 C-82,88 -72,110 -56,122 C-66,86 -62,48 -68,14 C-72,-20 -68,-46 -42,-60 Z'),
  tailLDark: P('M-58,-62 C-84,-52 -94,-16 -88,18 C-86,40 -90,56 -92,72 C-88,92 -76,108 -60,118 C-68,86 -64,48 -70,14 C-74,-18 -70,-44 -50,-56 Z'),
  // crisp twin ribbon bows (separate loops + center knot + trailing tails)
  bowRLoop1: P('M46,-82 C28,-102 18,-88 26,-74 C34,-66 42,-72 46,-82 Z'),
  bowRLoop2: P('M50,-80 C66,-102 82,-90 74,-74 C68,-64 56,-70 50,-80 Z'),
  bowRKnot: P('M43,-85 C46,-88 52,-88 54,-83 C55,-78 51,-74 46,-75 C42,-76 40,-81 43,-85 Z'),
  bowRFold: P('M43,-82 L31,-86 M53,-81 L67,-84'),
  bowREnds: P('M47,-77 C64,-66 74,-48 70,-28 L61,-36 C63,-52 54,-62 44,-70 Z M45,-74 C52,-56 50,-40 42,-24 L37,-34 C42,-48 40,-60 38,-68 Z'),
  bowLLoop1: P('M-48,-72 C-68,-92 -80,-78 -70,-64 C-62,-56 -52,-64 -48,-72 Z'),
  bowLLoop2: P('M-44,-72 C-34,-90 -22,-82 -28,-68 C-34,-60 -42,-64 -44,-72 Z'),
  bowLKnot: P('M-50,-75 C-47,-78 -42,-77 -41,-72 C-40,-68 -44,-65 -48,-66 C-52,-67 -53,-72 -50,-75 Z'),
  bowLFold: P('M-51,-72 L-64,-74 M-41,-72 L-33,-74'),
  // back skull, neck, ear, and softer rounder kawaii face
  skull: P('M-64,6 C-78,-54 -52,-108 2,-110 C56,-110 82,-68 74,-14 C72,14 66,34 56,50 L40,34 L-52,22 Z'),
  neck: P('M-10,60 C-8,78 -10,92 -18,106 L8,138 L46,108 C38,92 36,74 38,48 Z'),
  neckShade: P('M-9,64 C4,84 22,80 38,54 C36,74 38,88 42,98 C26,90 4,90 -12,92 C-9,84 -8,74 -9,64 Z'),
  ear: P('M52,2 C61,-8 72,-2 68,14 C65,28 57,35 50,32 Z'),
  face: P('M-56,-36 C-58,-12 -60,2 -56,16 C-59,28 -55,42 -46,54 C-37,65 -26,74 -16,78 C-10,80 -4,80 2,78 C20,71 40,56 48,38 C55,22 58,4 57,-20 L50,-70 L-40,-72 Z'),
  jawShade: P('M57,-20 C58,4 55,22 48,38 C40,56 20,71 2,78 C20,65 36,48 42,26 C46,10 46,-10 48,-24 Z'),
  fringeShade: P('M-58,-28 L-56,0 C-50,-6 -48,-14 -44,-22 C-40,-8 -32,0 -24,2 C-26,-6 -24,-18 -18,-24 C-10,-6 6,4 24,8 C20,0 20,-10 24,-18 C32,-6 40,6 46,22 L57,-10 L52,-60 L-50,-60 Z'),
  // soft wispy anime bangs
  fringe: P('M2,-110 C-40,-112 -70,-78 -68,-28 C-68,-4 -64,18 -55,42 C-57,20 -56,-2 -49,-24 C-46,-12 -40,-4 -32,0 C-36,-14 -32,-28 -24,-40 C-24,-18 -18,-2 -6,12 C-8,-6 -8,-20 -4,-34 C4,-14 16,-2 32,6 C26,-8 24,-20 26,-32 C34,-18 44,-8 50,12 C54,28 52,50 44,70 C60,54 70,26 75,-6 C83,-64 52,-110 2,-110 Z'),
  fringeDark: P('M-55,42 C-57,20 -56,-2 -49,-24 C-48,-40 -44,-54 -38,-64 C-54,-46 -62,-18 -60,12 Z M-6,12 C-8,-6 -8,-20 -4,-34 C-4,-46 -2,-58 2,-68 C-10,-54 -16,-36 -15,-12 Z M44,70 C60,54 70,26 75,-6 C76,-20 75,-34 72,-46 C70,-16 62,10 54,26 C53,42 50,56 44,70 Z M32,6 C26,-8 24,-20 26,-32 C24,-44 22,-54 18,-62 C16,-42 14,-24 20,-6 Z'),
  // glossy anime angel-ring highlight across the hair
  ring: P('M-54,-52 C-48,-68 -36,-76 -24,-80 C-30,-70 -32,-62 -34,-54 C-40,-60 -46,-58 -54,-52 Z M-20,-81 C-10,-85 0,-85 8,-84 C2,-76 0,-68 0,-58 C-6,-68 -14,-70 -22,-64 C-23,-70 -22,-76 -20,-81 Z M14,-83 C24,-82 34,-78 42,-72 C38,-66 38,-60 39,-52 C32,-62 22,-66 12,-60 C10,-68 11,-76 14,-83 Z M46,-68 C54,-62 60,-52 62,-42 C56,-48 50,-50 44,-46 C42,-54 43,-62 46,-68 Z'),
  strands: P('M-42,-88 C-54,-70 -58,-48 -56,-24 M-14,-104 C-30,-84 -36,-62 -34,-38 M6,-106 C0,-84 -2,-60 -6,-34 M28,-102 C24,-76 24,-54 26,-32 M50,-86 C60,-62 62,-32 54,4'),
  // bouncy heart-curve ahoge
  ahoge: P('M0,-108 C-8,-132 -28,-138 -40,-124 C-26,-126 -14,-118 -8,-106 Z'),
  sideLockL: P('M-58,-12 C-68,20 -64,58 -48,92 C-52,66 -48,44 -52,22 Z'),
  sideLockR: P('M54,4 C66,38 60,76 42,108 C46,80 42,54 46,28 Z'),
  // cute sailor-style mecha pilot suit with ribbon tie
  suit: P('M-116,190 C-110,138 -72,114 -30,106 L54,108 C98,116 134,138 140,190 Z'),
  suitDark: P('M54,108 C98,116 134,138 140,190 L66,190 C78,160 74,130 54,108 Z'),
  collarBack: P('M-24,94 C-8,86 32,86 54,96 L58,116 L-28,116 Z'),
  collar: P('M-38,96 C-28,112 -10,126 8,132 C30,128 48,114 60,94 L76,120 C58,144 34,158 10,162 C-18,154 -40,136 -50,116 Z'),
  collarTrim: P('M-46,112 C-36,130 -16,146 10,154 C34,150 56,136 72,116 L76,122 C58,144 34,158 10,162 C-18,154 -40,136 -50,116 Z'),
  neckBow: P('M8,136 C-6,126 -20,132 -14,146 C-8,156 2,150 8,144 C14,150 26,156 32,146 C38,132 22,126 8,136 Z'),
  neckBowTails: P('M4,144 L-6,174 L6,168 L10,146 Z M12,144 L24,174 L12,168 L8,146 Z'),
};

const EYE = {
  // bigger, rounder moe eye shapes
  white: P('M-18,4 C-15,-12 -4,-18 6,-17 C15,-16 21,-8 21,4 C19,14 11,18 2,18 C-7,18 -14,14 -16,9 Z'),
  lash: P('M-22,6 C-18,-13 -5,-22 7,-20.5 C17,-19 23,-11 29,-9 C26,-4 23,-1 22,5 C19,-7 13,-13 5,-13.5 C-5,-14 -14,-8 -18,5 Z'),
  fold: P('M-13,-20 C-4,-26 10,-26 19,-18'),
  low: P('M-2,18.8 C8,19.2 15,15.8 19.5,9'),
  half: P('M-21,3 C-14,-7 -4,-9 7,-8 C16,-7 22,-2 28,-1 C23,3 15,2 6,1.5 C-4,1 -13,2 -19,6 Z'),
  halfWhite: P('M-17,3 C-10,-4 15,-4 21,2 C19,14 11,18 2,18 C-7,18 -14,14 -16,9 Z'),
  // happy curved closed eye (classic anime smile blink)
  shut: P('M-19,6 C-9,-5 11,-5 22,6 C24,8 26,8 28,7 C18,-10 -8,-11 -19,6 Z'),
};

const fill = (g, p, c, line, w = 1.5) => { g.fillStyle = c; g.fill(p); if (line) stroke(g, p, line, w); };
const stroke = (g, p, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(p); };

/** Draw a 4-point kawaii sparkle. */
function sparkle(g, x, y, r, col = '#fff8d6') {
  g.save(); g.translate(x, y); g.fillStyle = col; g.beginPath();
  g.moveTo(0, -r); g.quadraticCurveTo(0, 0, r * .75, 0); g.quadraticCurveTo(0, 0, 0, r);
  g.quadraticCurveTo(0, 0, -r * .75, 0); g.quadraticCurveTo(0, 0, 0, -r); g.fill(); g.restore();
}

/** lid: 0 open, 1 half, 2 shut. m = -1 mirrors the lids only, so both catchlights stay on the same side. */
function eye(g, x, y, sx, sy, m, lid, tilt) {
  g.save(); g.translate(x, y); g.rotate(tilt * m); g.scale(sx * m, sy);
  if (lid === 2) { fill(g, EYE.shut, LASH); g.restore(); return; }
  const w = lid ? EYE.halfWhite : EYE.white;
  fill(g, w, '#ffffff');
  g.save(); g.clip(w); g.scale(m, 1);
  const i = -1.2;
  // jewel-like multi-stop moe iris (sapphire -> cerulean -> aqua -> pastel mint)
  const iris = g.createLinearGradient(0, -16, 0, 18);
  iris.addColorStop(0, '#1e2462');
  iris.addColorStop(.38, '#366fe0');
  iris.addColorStop(.72, '#6be4ff');
  iris.addColorStop(1, '#d8fff9');
  g.fillStyle = '#1b1d52'; g.beginPath(); g.ellipse(i, 0, 13.8, 17.5, 0, 0, 7); g.fill();
  g.fillStyle = iris; g.beginPath(); g.ellipse(i, .4, 12.6, 16.2, 0, 0, 7); g.fill();
  // luminous lower-iris crescent glow
  g.fillStyle = 'rgba(220,255,252,.78)'; g.beginPath(); g.ellipse(i, 9.5, 8.6, 5.4, 0, 0, 7); g.fill();
  // soft deep pupil
  g.fillStyle = '#1c184a'; g.beginPath(); g.ellipse(i, -.6, 4.6, 6.8, 0, 0, 7); g.fill();
  // upper eyelid shadow tint
  g.fillStyle = 'rgba(42,32,96,.32)'; g.fillRect(-26, -24, 54, lid ? 27 : 13);
  // glossy kawaii catchlights (main oval + secondary dot + tiny sparkle)
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(i - 5.2, -6.2, 4.2, 5.0, .25, 0, 7); g.fill();
  g.beginPath(); g.ellipse(i + 5.6, 7.6, 2.2, 2.5, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(i + 4.4, -7.8, 1.5, 0, 7); g.fill();
  g.restore();
  fill(g, lid ? EYE.half : EYE.lash, LASH);
  stroke(g, EYE.fold, 'rgba(130,66,86,.72)', 1.1);
  stroke(g, EYE.low, '#8f4c62', 1.2);
  g.restore();
}

const MOUTH = [
  // 0: gentle kawaii smile
  g => { stroke(g, P('M-26,56.5 C-22,60 -15,60 -10,56.5'), '#a34a60', 1.6); stroke(g, P('M-20,63 C-18,64 -16,64 -14,63'), 'rgba(255,140,165,.75)', 1.2); },
  // 1: cute small 'o' talking mouth
  g => { const p = P('M-22,54.5 C-19,53 -14,53 -12,55.5 C-12,60.5 -19,61.5 -22,57.5 Z'); fill(g, p, '#e06c84', '#9e3e56', 1.2); },
  // 2: bright cheerful open anime mouth with rosy tongue
  g => { const p = P('M-27,54 C-21,52.5 -13,52.5 -8,54.5 C-10,65.5 -23,66.5 -27,54 Z'); fill(g, p, '#a83858'); g.save(); g.clip(p); g.fillStyle = '#ffffff'; g.fillRect(-28, 51, 22, 3.8); g.fillStyle = '#ff8da6'; g.beginPath(); g.ellipse(-17, 64.5, 6.8, 4.2, 0, 0, 7); g.fill(); g.restore(); stroke(g, p, '#8f344d', 1.2); },
  // 3: determined cute grin with tiny yaeba fang (for fierce calm)
  g => { stroke(g, P('M-27,57 C-21,59.5 -14,59.2 -9,55.5'), '#9e3e56', 1.6); fill(g, P('M-13,57.2 L-11,60.2 L-9.5,56.5 Z'), '#ffffff', '#9e3e56', .8); },
];

/** o: { talk, fierce, sway } */
export function drawRival(g, t, { talk = false, fierce = false } = {}) {
  const f = Math.floor(t * 8), h = n => ((Math.sin(n * 127.1) * 43758.5) % 1 + 1) % 1, b = f % 29;
  const lid = fierce ? 0 : b === 0 || b === 2 ? 1 : b === 1 ? 2 : 0;
  const sway = Math.sin(Math.floor(t * 6) * .55) * .03;

  // back twin-tails
  g.save(); g.translate(40, -78); g.rotate(sway); g.translate(-40, 78); fill(g, S.tailR, HAIR, HLINE, 1.4); fill(g, S.tailRDark, HDARK); g.restore();
  g.save(); g.translate(-44, -68); g.rotate(-sway * .8); g.translate(44, 68); fill(g, S.tailL, HAIR, HLINE, 1.4); fill(g, S.tailLDark, HDARK); g.restore();

  // skull & pilot suit
  fill(g, S.skull, HDARK, HLINE, 1.4);
  fill(g, S.collarBack, NAVY, LINE, 1.3);
  fill(g, S.suit, SUIT, LINE, 1.5); fill(g, S.suitDark, SUITSH);
  fill(g, S.neck, SKIN, LINE, 1.3); fill(g, S.neckShade, SHADE);
  fill(g, S.collar, NAVY, LINE, 1.5); fill(g, S.collarTrim, '#ffffff');
  fill(g, S.neckBowTails, RIBDARK, LINE, 1.2); fill(g, S.neckBow, RIBBON, LINE, 1.3);
  // gold star brooch on collar bow
  sparkle(g, 8, 141, 6.5, GOLD);

  // ear & face
  fill(g, S.ear, SHADE, LINE, 1.3);
  fill(g, S.face, SKIN, LINE, 1.5);
  g.save(); g.clip(S.face);
  fill(g, S.jawShade, SHADE); fill(g, S.fringeShade, SHADE);
  // soft rosy anime cheek blush + cute diagonal hatch lines
  for (const [bx, rx] of [[-40, 12], [24, 15]]) {
    const bl = g.createRadialGradient(bx, 38, 1, bx, 38, rx);
    bl.addColorStop(0, fierce ? 'rgba(255,115,150,.55)' : 'rgba(255,130,165,.45)');
    bl.addColorStop(1, 'rgba(255,130,165,0)');
    g.fillStyle = bl; g.beginPath(); g.ellipse(bx, 38, rx, 8.5, 0, 0, 7); g.fill();
  }
  stroke(g, P('M-44,40 L-41,36 M-39,41 L-36,37 M20,41 L23,37 M25,41 L28,37 M30,40 L33,36'), 'rgba(235,95,130,.55)', 1.2);
  g.restore();

  // big sparkling moe eyes
  const E = fierce ? .88 : .96;
  eye(g, -35, 16, .84, E, -1, lid, -.06);
  eye(g, 15, 16, 1.06, E, 1, lid, -.06);

  // delicate tiny anime dot nose
  fill(g, P('M-21,39.5 C-22,41.5 -20,42.5 -18.5,41.5 C-19,40.5 -20,39.5 -21,39.5 Z'), '#d89a95');

  // expressive kawaii mouth
  const mi = talk ? Math.floor(h(f) * 3) : (fierce ? 3 : 0);
  MOUTH[mi](g);

  // hair locks, bangs, highlights, and bouncy ahoge
  fill(g, S.sideLockL, HAIR, HLINE, 1.3); fill(g, S.sideLockR, HAIR, HLINE, 1.3);
  g.save(); g.translate(0, -108); g.rotate(sway * 1.4); g.translate(0, 108); fill(g, S.ahoge, HAIR, HLINE, 1.2); g.restore();
  fill(g, S.fringe, HAIR, HLINE, 1.4); fill(g, S.fringeDark, HDARK); fill(g, S.ring, HLIGHT);
  stroke(g, S.strands, 'rgba(130,48,84,.28)', .9);

  // cute twin hairpins on the left bang
  stroke(g, P('M-58,-34 L-44,-38 M-56,-27 L-42,-31'), GOLD, 2.8);
  stroke(g, P('M-58,-34 L-44,-38 M-56,-27 L-42,-31'), '#fff6c2', 1.1);

  // twin ribbon bows
  g.save(); g.translate(48, -81); g.rotate(-sway); g.translate(-48, 81);
  fill(g, S.bowREnds, RIBDARK, HLINE, 1.2);
  fill(g, S.bowRLoop1, RIBBON, HLINE, 1.3); fill(g, S.bowRLoop2, RIBBON, HLINE, 1.3);
  stroke(g, S.bowRFold, RIBDARK, 1.2); fill(g, S.bowRKnot, RIBBON, HLINE, 1.2);
  g.restore();
  fill(g, S.bowLLoop1, RIBBON, HLINE, 1.3); fill(g, S.bowLLoop2, RIBBON, HLINE, 1.3);
  stroke(g, S.bowLFold, RIBDARK, 1.2); fill(g, S.bowLKnot, RIBBON, HLINE, 1.2);

  // sleek white & pink comms headset with glowing aqua LED
  stroke(g, P('M54,32 C46,54 22,68 4,67'), '#4c3e5c', 3.4);
  stroke(g, P('M54,32 C46,54 22,68 4,67'), '#ffe8f0', 1.5);
  fill(g, P('M-2,64.5 C1,63 7,63.5 8,66.5 C8,70 2,71 -2,69.5 Z'), '#ffffff', HLINE, 1.1);
  g.fillStyle = '#6be4ff'; g.beginPath(); g.arc(2, 67, 1.8, 0, 7); g.fill();

  // expressive anime eyebrows (drawn softly over the fringe)
  const d = fierce ? 5 : 0;
  g.globalAlpha *= .88;
  fill(g, P(`M-52,${-10 + d * .2} C-44,${-16 + d * .3} -34,${-15 + d} -26,${-9 + d} C-35,${-12 + d} -44,${-12 + d * .3} -52,${-10 + d * .2} Z`), HLINE);
  fill(g, P(`M-2,${-9 + d} C9,${-16 + d} 24,${-18 + d * .3} 36,${-10 - d * .2} C24,${-14 + d * .3} 10,${-12 + d} -2,${-9 + d} Z`), HLINE);
  g.globalAlpha /= .88;

  // floating kawaii sparkles
  const sp = .8 + .25 * Math.sin(t * 5);
  sparkle(g, -68, -46, 6.5 * sp, '#fff8c8');
  sparkle(g, 74, -26, 5.0 * (1.6 - sp), '#ffd8ec');
  if (talk) sparkle(g, -62, 42, 4.5 * sp, '#c8f8ff');
}
