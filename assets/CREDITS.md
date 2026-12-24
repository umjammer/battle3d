# Third-party assets

`frame.json` - inner mechanical frame, adapted from **Shock Bot** by **Teh_Bucket**
https://opengameart.org/node/114183 - licence CC0 1.0 (public domain), checked 2026-12-23

Split into one rigid piece per joint and resized with `tools/export_frame.py`. Head, hands, guns and textures are not used.

`models/player.glb` - adapted from **MS Gundam RX-78-2 Stand to Crouch Animation** by **EggMan28**
https://sketchfab.com/3d-models/ms-gundam-rx-78-2-stand-to-crouch-animation-42eb6e70ce024c4c9b6ab24118c737b3 - licence CC Attribution (CC-BY 4.0)
Reset to its bind pose and configured via `models/player.json`.

`models/enemy.glb` - **Gundam Gouf** by **Nommoc**
https://sketchfab.com/3d-models/gundam-gouf-ac8c7d2d3fcc468dabb3ac0dc6e8fe76 - licence CC Attribution (CC-BY 4.0)
Configured with per-joint part mappings, pivots, and breakable shoulder pads via `models/enemy.json`.
