// The rival, Odile Marrek, drawn like a TV animation cel: three-quarter view, thin coloured line, two-tone paint.
// Units: the face is about 160 high, eyes near y = 12. Held drawings only: lids and mouth are swapped, never tweened.
const P = s => new Path2D(s), LINE = '#5a2f3a', HLINE = '#15142a', SKIN = '#fde3d0', SHADE = '#eab3a6', HAIR = '#34355a', HDARK = '#222342', HLIGHT = '#6c76b4', LASH = '#2a1a2a';
const S = {
  tail: P('M34,-92 C78,-122 124,-92 122,-38 C121,8 142,48 126,108 C120,84 112,72 106,62 C110,92 100,118 86,136 C90,96 80,58 84,20 C87,-22 76,-58 30,-72 Z'),
  tailDark: P('M60,-78 C90,-70 100,-30 98,10 C97,34 104,48 106,62 C110,92 100,118 86,136 C90,96 80,58 84,20 C87,-22 80,-58 48,-70 Z'),
  cord: P('M34,-98 C44,-100 54,-88 54,-74 C50,-66 40,-64 32,-68 C26,-78 28,-92 34,-98 Z'), cordEnds: P('M48,-72 C64,-66 70,-50 68,-34 L62,-40 C62,-54 54,-62 44,-66 Z M46,-68 C54,-54 54,-42 48,-28 L44,-36 C46,-48 44,-58 38,-64 Z'),
  skull: P('M-62,6 C-76,-50 -52,-106 2,-108 C54,-108 80,-68 74,-18 C73,8 68,28 60,44 L44,30 L-52,20 Z'),
  neck: P('M-6,60 C-5,80 -8,92 -18,104 L6,140 L52,108 C42,92 40,72 42,42 Z'), neckShade: P('M-6,64 C6,84 26,78 42,48 C40,72 41,86 46,98 C30,92 6,92 -10,92 C-6,84 -5,76 -6,64 Z'),
  ear: P('M54,-2 C62,-12 72,-6 69,10 C67,24 60,32 53,30 Z'),
  face: P('M-57,-40 C-59,-16 -61,-4 -58,10 C-60,20 -57,32 -50,44 C-42,58 -30,72 -20,79 C-15,82 -9,82 -3,79 C14,72 38,56 47,38 C54,22 58,4 58,-20 L50,-70 L-40,-72 Z'),
  jawShade: P('M58,-20 C58,4 54,22 47,38 C38,56 14,72 -3,79 C14,66 34,48 40,26 C44,10 44,-10 46,-24 Z'),
  fringeShade: P('M-59,-30 L-57,0 C-52,-6 -50,-14 -46,-24 C-42,-10 -34,-2 -26,0 C-28,-8 -26,-20 -20,-26 C-12,-8 4,2 24,6 C20,-2 20,-12 24,-20 C32,-8 40,4 46,20 L58,-10 L52,-60 L-50,-60 Z'),
  // fringe: tapered tufts falling from one parting
  fringe: P('M2,-108 C-38,-110 -68,-78 -66,-30 C-66,-8 -64,14 -56,36 C-57,16 -56,-4 -50,-26 C-48,-16 -42,-8 -34,-4 C-37,-16 -34,-30 -26,-42 C-26,-22 -20,-6 -8,8 C-10,-8 -10,-22 -6,-36 C2,-18 14,-6 32,2 C26,-10 24,-22 26,-34 C34,-20 44,-10 50,8 C54,24 52,46 44,66 C60,50 70,24 74,-6 C82,-62 50,-108 2,-108 Z'),
  fringeDark: P('M-56,36 C-57,16 -56,-4 -50,-26 C-49,-42 -46,-54 -40,-64 C-54,-46 -62,-20 -60,8 Z M-8,8 C-10,-8 -10,-22 -6,-36 C-6,-48 -4,-58 0,-68 C-12,-54 -18,-36 -17,-14 Z M44,66 C60,50 70,24 74,-6 C75,-20 74,-32 71,-44 C70,-16 62,8 54,24 C53,40 50,54 44,66 Z M32,2 C26,-10 24,-22 26,-34 C24,-46 22,-56 18,-64 C16,-44 14,-26 20,-8 Z'),
  ring: P('M-55,-52 C-50,-66 -40,-74 -29,-78 C-34,-70 -36,-64 -37,-56 C-41,-62 -48,-60 -55,-52 Z M-26,-79 C-18,-82 -9,-83 -2,-83 C-7,-76 -9,-68 -9,-60 C-13,-68 -20,-70 -28,-64 C-29,-70 -28,-75 -26,-79 Z M3,-83 C14,-83 24,-80 31,-76 C28,-70 28,-64 29,-57 C22,-66 12,-69 3,-62 C1,-70 1,-77 3,-83 Z M35,-74 C44,-69 51,-61 54,-51 C49,-56 43,-58 37,-54 C34,-61 33,-68 35,-74 Z'),
  strands: P('M-42,-88 C-54,-70 -58,-48 -56,-26 M-14,-102 C-30,-84 -36,-62 -34,-40 M6,-104 C0,-84 -2,-60 -6,-36 M28,-100 C24,-76 24,-54 26,-34 M50,-86 C60,-62 62,-32 54,2'),
  stray: P('M-4,-107 C-14,-122 -28,-124 -38,-118 C-26,-120 -16,-114 -10,-104 Z'),
  sideLock: P('M-60,-14 C-68,16 -66,50 -54,82 C-55,58 -52,40 -54,20 Z'), sideLock2: P('M56,2 C66,34 62,70 46,100 C49,74 45,50 48,26 Z'),
  suit: P('M-120,190 C-116,140 -76,116 -32,106 L58,108 C104,118 140,140 146,190 Z'), suitDark: P('M58,108 C104,118 140,140 146,190 L70,190 C82,160 78,130 58,108 Z'),
  collarBack: P('M-24,92 C-8,84 34,84 58,96 L62,116 L-30,116 Z'), collar: P('M-36,94 C-26,108 -10,120 8,126 C30,122 50,110 62,92 L74,118 C58,138 34,150 10,154 C-16,146 -36,130 -46,112 Z'), collarRed: P('M-46,112 C-36,130 -16,146 10,154 C34,150 58,138 74,118 L77,126 C60,148 36,160 11,164 C-18,156 -40,138 -50,120 Z'),
  seam: P('M10,164 L12,190 M-76,130 C-66,146 -62,166 -62,190 M100,128 C92,146 88,166 88,190'),
};
const EYE = {
  white: P('M-17,3 C-14,-10 -5,-15 5,-14 C13,-13 18,-6 19,3 C17,11 10,14 2,14 C-6,14 -12,11 -14,7 Z'), lash: P('M-20,5 C-16,-11 -5,-18.5 6,-17 C15,-15.5 20,-9 26,-7 C23,-3 21,0 20,5 C17,-5 12,-10 4,-10.5 C-5,-11 -13,-6 -17,4 Z'),
  fold: P('M-12,-17 C-4,-23 9,-23 17,-16'), low: P('M0,15.2 C8,15.4 14,12.5 17.5,7'), half: P('M-19,7 C-13,-2 -4,-4 6,-3 C14,-2 20,2 25,3 C21,6 14,5 5,4.5 C-4,4 -12,5 -17,9 Z'), halfWhite: P('M-16,6 C-10,1 14,1 19,5 C17,11 10,14 2,14 C-6,14 -12,11 -14,7 Z'), shut: P('M-18,6 C-10,13 10,14 21,5 C22,7 24,8 26,8 C18,17 -8,18 -18,6 Z'),
};
const fill = (g, p, c, line, w = 1.5) => { g.fillStyle = c; g.fill(p); if (line) stroke(g, p, line, w); };
const stroke = (g, p, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(p); };
/** lid: 0 open, 1 half, 2 shut. m = -1 mirrors the lids only, so both catchlights stay on the same side. */
function eye(g, x, y, sx, sy, m, lid, tilt) {
  g.save(); g.translate(x, y); g.rotate(tilt * m); g.scale(sx * m, sy);
  if (lid === 2) { fill(g, EYE.shut, LASH); g.restore(); return; }
  const w = lid ? EYE.halfWhite : EYE.white; fill(g, w, '#fdfbff'); g.save(); g.clip(w); g.scale(m, 1); const i = -1.5;
  const iris = g.createLinearGradient(0, -13, 0, 14); iris.addColorStop(0, '#3b1722'); iris.addColorStop(.42, '#8f3a26'); iris.addColorStop(.75, '#e08a35'); iris.addColorStop(1, '#ffd98a');
  g.fillStyle = '#35151f'; g.beginPath(); g.ellipse(i, -.5, 12, 15.4, 0, 0, 7); g.fill(); g.fillStyle = iris; g.beginPath(); g.ellipse(i, -.2, 10.8, 14.2, 0, 0, 7); g.fill(); g.fillStyle = '#2a0f1b'; g.beginPath(); g.ellipse(i, -.5, 4.2, 6.6, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,236,180,.8)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(i, 1, 7, 10, 0, .5, 2.6); g.stroke();
  g.fillStyle = 'rgba(70,40,90,.34)'; g.fillRect(-24, -20, 50, lid ? 25 : 12); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(i - 4.6, -5.4, 3.3, 4.2, .2, 0, 7); g.fill(); g.beginPath(); g.ellipse(i + 5, 6.6, 1.6, 2.1, 0, 0, 7); g.fill(); g.restore();
  fill(g, lid ? EYE.half : EYE.lash, LASH); stroke(g, EYE.fold, 'rgba(120,58,66,.75)', 1); stroke(g, EYE.low, '#7a4048', 1.2); g.restore();
}
const CORD = g => { fill(g, S.cordEnds, '#c8283a', '#6a1428', 1.1); g.save(); g.translate(41, -83); g.rotate(-.35); g.scale(.62, .92); g.translate(-41, 83); fill(g, S.cord, '#e8404a', '#6a1428', 1.5); g.restore(); stroke(g, P('M35,-90 C40,-88 45,-89 49,-92 M34,-83 C39,-80 46,-81 50,-84 M35,-76 C40,-73 45,-74 49,-77'), '#8c1a2c', 1.1); };
const MOUTH = [g => { stroke(g, P('M-30,58.6 C-26,57.8 -18,58 -13,59'), '#8a3f48', 1.5); stroke(g, P('M-24,65 C-21,66 -19,66 -17,65'), 'rgba(200,120,115,.8)', 1.2); },
  g => fill(g, P('M-27,57.5 C-24,56.5 -19,56.5 -16,57.5 C-17,61 -25,61.5 -27,57.5 Z'), '#b65a60', '#8a3f48', 1),
  g => { const p = P('M-31,55 C-25,53 -17,53 -12,55 C-13,66 -27,68 -31,55 Z'); fill(g, p, '#8c2b40'); g.save(); g.clip(p); g.fillStyle = '#fff'; g.fillRect(-32, 52, 24, 4.4); g.fillStyle = '#e57f83'; g.beginPath(); g.ellipse(-21, 66, 7, 4, 0, 0, 7); g.fill(); g.restore(); stroke(g, p, '#7a3040', 1.2); }];

/** o: { talk, fierce, sway } */
export function drawRival(g, t, { talk = false, fierce = false } = {}) {
  const f = Math.floor(t * 8), h = n => ((Math.sin(n * 127.1) * 43758.5) % 1 + 1) % 1, b = f % 29, lid = fierce ? 0 : b === 0 || b === 2 ? 1 : b === 1 ? 2 : 0, sway = Math.sin(Math.floor(t * 6) * .55) * .025;
  g.save(); g.translate(40, -80); g.rotate(sway); g.translate(-40, 80); fill(g, S.tail, HAIR, HLINE, 1.4); fill(g, S.tailDark, HDARK); g.restore();
  fill(g, S.skull, HDARK, HLINE, 1.4); fill(g, S.collarBack, '#8d93b4', LINE, 1.3); 
  fill(g, S.suit, '#b52a3a', LINE, 1.6); fill(g, S.suitDark, '#84192f'); stroke(g, S.seam, '#6a1428', 1.4); fill(g, S.neck, SKIN, LINE, 1.3); fill(g, S.neckShade, SHADE); fill(g, S.collar, '#f4f3f8', LINE, 1.5); fill(g, S.collarRed, '#34355a', LINE, 1.3);
  fill(g, S.ear, SHADE, LINE, 1.3); fill(g, S.face, SKIN, LINE, 1.5); g.save(); g.clip(S.face); fill(g, S.jawShade, SHADE); fill(g, S.fringeShade, SHADE);
  g.fillStyle = 'rgba(244,140,130,.28)'; for (const [x, w] of [[-44, 9], [27, 13]]) { g.beginPath(); g.ellipse(x, 36, w, 5.5, 0, 0, 7); g.fill(); } g.restore();
  const E = fierce ? .8 : .88; eye(g, -37, 14, .76, E, -1, lid, -.1); eye(g, 14, 14, 1, E, 1, lid, -.1);
  fill(g, P('M-28,40 L-31.5,45 L-26,46 Z'), SHADE); stroke(g, P('M-31.5,44.6 C-30.5,46 -29,46.4 -27.5,46'), '#9a5a58', 1.2); // nose: a tick and a shadow
  stroke(g, P('M26,31 L37,41'), '#c9727a', 1.6); // old thin scar on the cheekbone
  MOUTH[talk ? Math.floor(h(f) * 3) : 0](g);
  fill(g, S.sideLock, HAIR, HLINE, 1.3); fill(g, S.sideLock2, HAIR, HLINE, 1.3); fill(g, S.stray, HAIR, HLINE, 1.2); fill(g, S.fringe, HAIR, HLINE, 1.4); fill(g, S.fringeDark, HDARK); fill(g, S.ring, HLIGHT); stroke(g, S.strands, 'rgba(21,20,42,.4)', .9);
  g.save(); g.translate(62, -74); g.rotate(-sway); g.translate(-40, 80); CORD(g); g.restore();
  stroke(g, P('M53,34 C46,56 22,72 2,70'), '#30324c', 3.4); stroke(g, P('M53,34 C46,56 22,72 2,70'), '#aab0cc', 1.4); fill(g, P('M-4,67 C-1,65.5 5,66 6,69 C6,73 0,74 -4,72.5 Z'), '#30324c', HLINE, 1); // headset microphone
  const d = fierce ? 5 : 0; g.globalAlpha *= .9; fill(g, P(`M-54,${-9 + d * .2} C-46,${-15 + d * .3} -36,${-14 + d} -28,${-8 + d} C-37,${-11 + d} -46,${-11 + d * .3} -54,${-9 + d * .2} Z`), LASH); fill(g, P(`M-3,${-8 + d} C8,${-15 + d} 24,${-17 + d * .3} 37,${-9 - d * .2} C24,${-13 + d * .3} 9,${-11 + d} -3,${-8 + d} Z`), LASH); g.globalAlpha /= .9; // brows read through the fringe
}
