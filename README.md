# RUSTWAKE

<img alt="thumbnail" src="assets/thumbnail.jpg" width="320" />

A cockpit-view mech duel in the style of Japanese robot animation. Break the other machine's balance, get in close, and
take its arm. Either machine can be yours; the computer flies the other. Exchange them on the title or results screen.

| | *Heron* | *Thresher* |
|---|---|---|
| Machine | brand new, very strong | old, hot, smoky |
| Pilot | a beginner: aim shakes, worse after a hit, steadier with every success | a veteran: steady hands, wide parry |
| Main weapon | heavy beam rifle | arc lash, 110 m: hooks the opponent and drags it in |
| Defence | shield; the machine raises it by itself every 9 s if the pilot is late | blade guard that recovers over time |

Machine designs, names, armour, weapons, textures, sound and music are original and generated in code. The inner
mechanical frame under the armour is adapted from the CC0 model in `assets/CREDITS.md`.

## Run

    npm install
    npm start        # serves http://localhost:8123 and opens Chrome

Press any button on the DualShock 4 (USB or Bluetooth) once so that the browser exposes it.
`PORT=9000 npm start` changes the port.

## Controls

| Action | DualShock 4 | Keyboard / mouse |
|---|---|---|
| Move | L stick | WASD |
| Look / shift aim while locked | R stick | Mouse |
| Jump, hold for thrusters | ✕ | Space |
| Quick dash, hold to boost | ○ | Shift |
| Beam rifle / arc lash | R2 | Left click / F |
| Vulcans / repeater | R1 | Q |
| Saber combo | □ | E / right click |
| Charged lunge (hold, release) | △ | R |
| Shield; just before impact = parry | L2 | C |
| Target lock | L1 | Tab |
| Exchange machines (title, results) | D-pad up / down, L1 | Up / down, Tab |
| Level the view | R3 | V |
| Pause / quit to title | OPTIONS / SHARE | Esc / Backspace |

## How the duel works

1. Shots, lash catches, slashes, parries and won blade locks fill the opponent's **balance** gauge.
2. When it is full the opponent is **open**: slash to break a shoulder. Hold left or right to choose the side.
3. It fights harder from then on. Open it a second time and the exposed arm comes off.

- White flash: can be guarded or parried. Red flash: evade.
- Caught by the arc lash: slash to cut it. Blades crossed: mash slash.
- The shield cracks, then loses pieces, as it wears out. Supply crates mend it.
- The Thresher's pilot reads your shots and slashes: side bursts, hops, slips past the line of fire, feints. Each burst
  heats the engine; when it vents, it cannot dodge. The Heron's pilot reads you far less well, but its beam hits hard.
- The state of the opponent is on the right hanging screen, your own machine's on the left one and the console. Hits knock
  out parts of the main monitor, and one side starts to fail when your armour is low.
- Teal beacons mark one-use supply crates (ammunition, shield, repairs).

## Animation style

The look follows how Japanese television and film robot animation is *made*, not Japanese cultural imagery.

- **Background and cel are different pictures.** Scenery is poster-colour painting: soft light, brushwork, aerial haze, no
  outlines (`paintMat` in `src/toon.js`). Machines and effects are cels: flat paint, hard two-step shadows, and a thin line
  tinted by the paint beside it (`toonMat`, `outlineMat`).
- **Limited animation.** Poses are held drawings, 12 a second and 24 for strikes: fast snap, small overshoot, trembling
  wind-up (`Rig` in `src/mech.js`). The camera and the ground movement stay smooth.
- **Camera stage.** Diffusion filter, light spilling in from the sun side, cool falloff, film grain, two-frame impact
  flashes and the painted freeze frame on the results screen (`FINAL` in `src/main.js`).
- Eye cut-ins, captions and the radio window are in `src/hud.js`; the rival's portrait is in `src/portrait.js`.

## Using your own models

Put `player.glb` and / or `enemy.glb` in `models/`; see `models/README.md`. Preview them at `/viewer.html`.

## Source

`src/main.js` game flow, cameras, rendering · `models.js` loader for your own models · `frame.js` inner frame and armour shapes · `machines.js` both machines and their pilots in numbers · `player.js` `enemy.js` combat · `mech.js` models and poses ·
`world.js` terrain and sky · `toon.js` cel shading · `fx.js` effects · `cockpit.js` first-person layers ·
`damage.js` scars and shards · `story.js` radio dialogue · `hud.js` overlay · `audio.js` synthesised sound and score · `input.js` controller mapping

Difficulty values are in the `DIFF` table at the top of `src/main.js`; machine, weapon and pilot values in `src/machines.js`. Adding `?test` to the URL exposes `window.game`.
