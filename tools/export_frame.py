# Splits the CC0 "Shock Bot" (Teh_Bucket, OpenGameArt) into rigid pieces, one per game joint.
# blender -b --factory-startup --disable-autoexec -P tools/export_frame.py -- "Shock Bot.fbx" assets/frame.json
import bpy, sys, json
from mathutils import Vector, Matrix
from collections import defaultdict
src, out = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=src)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); body = bpy.data.objects['Body']
C = lambda v: Vector((v.x, v.z, -v.y))                       # game axes: +Y up, +Z forward, left = +X
H = {b.name: C(arm.matrix_world @ b.head_local) for b in arm.data.bones}
for k, v in H.items(): print('HEAD', k, tuple(round(c, 3) for c in v))
def limb(a, b, length, thick):                              # a->b becomes -Y with the given length
    d = H[b] - H[a]; r = d.normalized().rotation_difference(Vector((0, -1, 0))).to_matrix(); s = length / d.length
    return lambda p: (lambda q: Vector((q.x * thick, q.y * s, q.z * thick)))(r @ (p - H[a]))
sh, hip = H['Left arm'], H['Left leg']; pel = H['Hips']; T = 5.0
ky = 5.3 / (sh.y - hip.y - 0) ; base = hip.y
torso = lambda p: Vector((p.x * 3.0 / sh.x, (p.y - base) * 5.8 / (sh.y - base) - 1.3, p.z * 8))   # shoulder line at 4.5, hips at -1.3
pelvis = lambda p: Vector((p.x * 1.7 / hip.x, (p.y - base) * 8 - .5, p.z * 8))
M = {'Hips': ('pelvis', pelvis), 'Spine': ('torso', torso), 'Chest': ('torso', torso), 'Neck': ('torso', torso)}
for s, S in (('L', 'Left'), ('R', 'Right')):
    M[f'{S} shoulder'] = ('torso', torso)
    M[f'{S} arm'] = ('sh' + s, limb(f'{S} arm', f'{S} elbow', 3.2, 9.5)); M[f'{S} elbow'] = ('el' + s, limb(f'{S} elbow', f'{S} wrist', 3.3, 9.5))
    M[f'{S} leg'] = ('hip' + s, limb(f'{S} leg', f'{S} knee', 4.0, 9.5)); M[f'{S} knee'] = ('knee' + s, limb(f'{S} knee', f'{S} ankle', 3.7, 9.5))
names = {g.index: g.name for g in body.vertex_groups}; me = body.data; me.calc_loop_triangles(); W = body.matrix_world
dom = [max(((g.weight, names[g.group]) for g in v.groups), default=(0, None))[1] for v in me.vertices]
res = defaultdict(list); skipped = defaultdict(int)
for t in me.loop_triangles:
    ds = [dom[i] for i in t.vertices]; b = max(set(ds), key=ds.count)
    if b not in M: skipped[b] += 1; continue
    j, f = M[b]; ps = [f(C(W @ me.vertices[i].co)) for i in t.vertices]
    for p in ps: res[j] += [round(c, 3) for c in p]
for j, a in res.items():
    lo = [min(a[i::3]) for i in range(3)]; hi = [max(a[i::3]) for i in range(3)]; print('PIECE', j, len(a) // 9, lo, hi)
print('SKIPPED', dict(skipped)); json.dump(res, open(out, 'w'), separators=(',', ':'))
