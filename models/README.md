# Your own machines

Put files here and reload the page. Anything missing falls back to the built-in machine. Git ignores everything in
this folder except this file.

| File | Replaces |
|---|---|
| `player.glb`, optional `player.json` | the machine you pilot (its forearms also appear in the cockpit view) |
| `enemy.glb`, optional `enemy.json` | the opponent |

Check a model at `http://localhost:8123/viewer.html?who=player` (or `who=enemy`): it lists every part name, the joint each
was matched to, any problems, and lets you try all the poses.

## The model

- Export from Blender with File > Export > glTF 2.0, format **glTF Binary (.glb)**, **compression off**. Blender imports
  FBX and OBJ, so those can be converted the same way.
- Upright, facing front, in a T-pose or with the arms down. Size does not matter; it is scaled to fit.
- Either **rigged with bones** or built from **separate named parts**. A single unrigged mesh cannot be animated.
- Each piece moves rigidly, so hard armour looks best. Soft, bendy joints will show gaps.
- Usual names are recognised (Mixamo, 3ds Max Biped, Rigify, Unreal, or plain names such as `Left forearm`, `thigh.R`).

## The .json (every entry is optional)

    {
      "name": "MY MACHINE",
      "height": 18,
      "yaw": 180,
      "joints": { "shL": "Arm_01", "elL": ["Arm_02", "Elbow_cover"] },
      "pivots": { "elL": [1.2, 5.4, 0] },
      "pads":   { "L": "Shoulder_armour_L", "R": "Shoulder_armour_R" },
      "hide":   ["Stand", "Old_gun"],
      "grip":   { "pos": [0, -0.5, 0], "rot": [0, 0, 0], "scale": 1 },
      "gameWeapon": true,
      "gameShield": true,
      "panelLines": true
    }

- `joints`: parts or bones for each joint: `pelvis torso head`, then `sh` (upper arm) `el` (forearm) `ha` (hand)
  `hip` (thigh) `knee` (shin) `foot`, each followed by `L` or `R`. Parts not listed follow their parent.
- `pivots`: where a joint turns, in the model's own coordinates (Y up), if it bends in the wrong place.
- `pads`: shoulder armour that flies off when the opponent's shoulder breaks. Works by part, bone or material name.
- `hide`: parts, bones or materials to leave out.
- `yaw`: degrees to turn the model so that it faces front. `height`: metres in the game.
- `grip`: moves, turns (degrees) and scales the weapon in the right hand.
- `gameWeapon: false` removes the opponent's cleaver, `gameShield: false` the player's shield in exterior shots.
- `panelLines: false` turns off the drawn panel lines on untextured materials.
