"""Blender: put an IK control rig on the player and key the moves that no free recording has.
Run: blender -b player.blend -P author_moves.py -- moves.glb player_rig.blend [preview_prefix]
Open player_rig.blend to edit: drag CTRL_hand.*, CTRL_foot.*, POLE_*, Hips; one Action per move."""
import bpy, sys, json, math
from mathutils import Vector, Matrix, Quaternion, Euler
OUT, BLEND, *PREV = sys.argv[sys.argv.index('--') + 1:]
D = math.radians; rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); sc = bpy.context.scene; sc.render.fps = 30
bpy.context.view_layer.objects.active = rig; rig.hide_set(False)
SIDE = {'L': 'Left', 'R': 'Right'}
# ---- control bones
bpy.ops.object.mode_set(mode='EDIT'); E = rig.data.edit_bones
for s, n in SIDE.items():
    for c, src in (('CTRL_hand.', 'Hand'), ('CTRL_foot.', 'Foot')):
        b = E.new(c + s); o = E[n + src]; b.head, b.tail, b.roll, b.use_deform = o.head, o.tail, o.roll, False
    k, e = E[n + 'Leg'].head, E[n + 'ForeArm'].head
    for c, p in (('POLE_knee.', k + Vector((0, -.6, 0))), ('POLE_elbow.', e + Vector((.15 if s == 'L' else -.15, .6, -.1)))):
        b = E.new(c + s); b.head, b.tail, b.use_deform = p, p + Vector((0, 0, .08)), False
bpy.ops.object.mode_set(mode='POSE'); PB = rig.pose.bones
for pb in PB: pb.rotation_mode = 'QUATERNION'
def ik(bone, ctrl, pole, mid):
    c = PB[bone].constraints.new('IK'); c.target = c.pole_target = rig; c.subtarget, c.pole_subtarget, c.chain_count = ctrl, pole, 2
    want = rig.data.bones[mid].head_local; best = (9, 0)
    for a in range(-180, 180, 5): # the pole angle that leaves the rest pose unchanged
        c.pole_angle = D(a); bpy.context.view_layer.update(); best = min(best, ((PB[mid].head - want).length, a))
    c.pole_angle = D(best[1]); print('IK', bone, 'pole', best[1], 'rest error %.4f m' % best[0])
for s, n in SIDE.items():
    ik(n + 'ForeArm', 'CTRL_hand.' + s, 'POLE_elbow.' + s, n + 'ForeArm'); ik(n + 'Leg', 'CTRL_foot.' + s, 'POLE_knee.' + s, n + 'Leg')
    r = PB[n + 'Foot'].constraints.new('COPY_ROTATION'); r.target, r.subtarget = rig, 'CTRL_foot.' + s
REST = {b.name: b.matrix_local.copy() for b in rig.data.bones}
# ---- posing. Units: metres and degrees. x = left, f = forward, z = up. 'b' prefix = in the hip's own frame.
def turn(pitch=0, roll=0, yaw=0): return Matrix.Rotation(D(yaw), 3, 'Z') @ Matrix.Rotation(D(roll), 3, 'Y') @ Matrix.Rotation(D(pitch), 3, 'X')
def delta(name, R):
    B = REST[name].to_3x3(); PB[name].rotation_quaternion = (B.inverted() @ R @ B).to_quaternion()
def key(t, hip, rot=(0, 0, 0), spine=(0, 0, 0), head=(0, 0, 0), hl=(.3, .1, -.05), hr=(-.3, .1, -.05), fl=(.12, 0, .074), fr=(-.12, 0, .074), feet='w', pitch=(0, 0)):
    fr_ = 1 + t * 30; H = Vector((hip[0], -hip[1], hip[2])); R = turn(*rot); body = lambda v: H + R @ Vector((v[0], -v[1], v[2]))
    M = lambda n, p, r: Matrix.Translation(p) @ (r @ REST[n].to_3x3()).to_4x4()
    PB['Hips'].matrix = M('Hips', H, R)
    for n in ('LowerBack', 'Spine', 'Spine1'): delta(n, turn(*[a / 3 for a in spine]))
    for n in ('Neck1', 'Head'): delta(n, turn(*[a / 2 for a in head]))
    keyed = ['Hips', 'LowerBack', 'Spine', 'Spine1', 'Neck1', 'Head']
    for s, sg, h, f, p in (('L', 1, hl, fl, pitch[0]), ('R', -1, hr, fr, pitch[1])):
        up = max(0, min(1, (h[2] - .35) / .5)); delta(SIDE[s] + 'Shoulder', turn(0, -28 * up * sg))
        Rf = turn(p) if feet == 'w' else R @ turn(p); Pf = Vector((f[0], -f[1], f[2])) if feet == 'w' else body(f)
        hipj = body((.1 * sg, 0, 0)); knee = (hipj + Pf) / 2 + R @ Vector((.12 * sg, -.6, 0))
        sho = body((.2 * sg, 0, .46)); Ph = body(h); el = (sho + Ph) / 2 + R @ Vector((.35 * sg, .35 if up < .5 else -.1, -.25 if up < .5 else 0))
        for n, m in (('CTRL_hand.', M('CTRL_hand.' + s, Ph, R)), ('CTRL_foot.', M('CTRL_foot.' + s, Pf, Rf)), ('POLE_knee.', M('POLE_knee.' + s, knee, R)), ('POLE_elbow.', M('POLE_elbow.' + s, el, R))): PB[n + s].matrix = m
        keyed += [SIDE[s] + 'Shoulder'] + [c + s for c in ('CTRL_hand.', 'CTRL_foot.', 'POLE_knee.', 'POLE_elbow.')]
    for n in keyed: PB[n].keyframe_insert('location', frame=fr_); PB[n].keyframe_insert('rotation_quaternion', frame=fr_)
STAND = dict(hip=(0, 0, .945)); KNEEL = dict(hip=(0, 0, .5), rot=(28, 6, 0), hl=(.3, .4, -.1), hr=(-.25, .35, 0), fl=(.16, .22, .074), fr=(-.14, -.38, .12), pitch=(0, 55))
SET = dict(hip=(0, 0, .84), rot=(16, 0, 0), hl=(.38, .34, .12), hr=(-.38, .34, .12), fl=(.24, .05, .074), fr=(-.24, .05, .074))
def dive(h1, h2, tz):
    air = dict(hl=(.1, .16, 1.0), hr=(-.06, .22, .97), feet='b')
    return [(0, SET), (.16, dict(hip=(0, 0, .68), rot=(14, 24, 0), hl=(.42, .32, .15), hr=(-.05, .42, .15), fl=(.32, .05, .074), fr=(-.3, .05, .074))),
      (.36, dict(hip=(0, 0, h1), rot=(4, tz - 14, 6), head=(0, -20, 10), fl=(.14, .08, -.72), fr=(-.12, -.1, -.86), **air)), (.55, dict(hip=(0, 0, h2), rot=(4, tz, 10), head=(0, -25, 10), fl=(.12, .02, -.8), fr=(-.14, -.05, -.84), **air)),
      (.8, dict(hip=(0, 0, .17), rot=(8, 90, 12), head=(0, -20, 0), hl=(.1, .32, .84), hr=(-.05, .34, .8), feet='b', fl=(.1, .15, -.72), fr=(-.1, .02, -.82))),
      (1.15, dict(hip=(0, 0, .16), rot=(12, 86, 12), hl=(.1, .4, .5), hr=(-.05, .42, .48), feet='b', fl=(.1, .3, -.55), fr=(-.1, .2, -.7))), (1.65, KNEEL), (2.1, SET)]
MOVES = {
 'dive_high': (False, .5, dive(.98, .86, 80)), 'dive_low': (False, .45, dive(.52, .28, 86)),
 'slide': (False, .32, [(0, dict(hip=(0, 0, .86), rot=(8, 0, 0), hl=(.3, .3, .1), hr=(-.35, -.2, .05), fl=(.1, .25, .074), fr=(-.1, -.4, .25), pitch=(0, 50))),
   (.16, dict(hip=(0, 0, .5), rot=(-22, 12, 0), spine=(15, 0, 0), hl=(.45, -.2, -.05), hr=(-.45, .15, .25), fl=(.2, -.12, .12), fr=(-.08, .62, .14), pitch=(35, -25))),
   (.32, dict(hip=(0, 0, .17), rot=(-42, 16, 0), spine=(24, 0, 0), head=(18, 0, 0), hl=(.4, -.28, .0), hr=(-.5, .2, .35), fl=(.2, .3, .09), fr=(-.1, .84, .12), pitch=(30, -35))),
   (.85, dict(hip=(0, 0, .16), rot=(-38, 16, 0), spine=(28, 0, 0), head=(15, 0, 0), hl=(.42, -.26, .0), hr=(-.42, .3, .3), fl=(.2, .28, .09), fr=(-.1, .8, .1), pitch=(30, -30))), (1.25, KNEEL), (1.6, STAND)]),
 'header': (False, .46, [(0, STAND), (.16, dict(hip=(0, 0, .74), rot=(18, 0, 0), spine=(10, 0, 0), hl=(.3, -.3, 0), hr=(-.3, -.3, 0))),
   (.36, dict(hip=(0, 0, 1.24), rot=(-10, 0, 0), spine=(-24, 0, 0), head=(-14, 0, 0), hl=(.48, .12, .42), hr=(-.48, .12, .42), feet='b', fl=(.12, -.26, -.76), fr=(-.12, -.3, -.7), pitch=(35, 40))),
   (.48, dict(hip=(0, 0, 1.3), rot=(8, 0, 0), spine=(28, 0, 0), head=(16, 0, 0), hl=(.42, -.12, .2), hr=(-.42, -.12, .2), feet='b', fl=(.12, .05, -.82), fr=(-.12, .02, -.8), pitch=(25, 25))),
   (.74, dict(hip=(0, 0, .8), rot=(12, 0, 0), hl=(.42, .15, .1), hr=(-.42, .15, .1))), (1.0, STAND)]),
 'throwin': (False, .56, [(0, dict(hip=(0, 0, .94), hl=(.12, .3, .25), hr=(-.12, .3, .25), fl=(.12, .18, .074), fr=(-.12, -.2, .1), pitch=(0, 25))),
   (.36, dict(hip=(0, -.05, .9), rot=(-8, 0, 0), spine=(-24, 0, 0), hl=(.11, -.12, .92), hr=(-.11, -.12, .92), fl=(.12, .18, .074), fr=(-.12, -.2, .1), pitch=(0, 25))),
   (.56, dict(hip=(0, .06, .93), rot=(8, 0, 0), spine=(12, 0, 0), hl=(.12, .36, .9), hr=(-.12, .36, .9), fl=(.12, .18, .074), fr=(-.12, -.2, .12), pitch=(0, 40))),
   (.78, dict(hip=(0, .1, .9), rot=(12, 0, 0), spine=(28, 0, 0), hl=(.18, .5, .35), hr=(-.18, .5, .35), fl=(.12, .18, .074), fr=(-.12, -.2, .14), pitch=(0, 48))), (1.15, STAND)]),
 'catch': (False, .2, [(0, SET), (.2, dict(hip=(0, 0, .88), rot=(4, 0, 0), hl=(.11, .48, .42), hr=(-.11, .48, .42), fl=(.16, .05, .074), fr=(-.16, -.05, .074))),
   (.42, dict(hip=(0, 0, .84), rot=(14, 0, 0), spine=(14, 0, 0), hl=(.1, .27, .2), hr=(-.1, .27, .2), fl=(.18, .08, .074), fr=(-.18, -.05, .074))), (.9, dict(hip=(0, 0, .93), hl=(.1, .27, .2), hr=(-.1, .27, .2)))]),
 'keepset': (True, None, [(0, SET), (.35, {**SET, 'hip': (.02, 0, .81), 'hl': (.4, .36, .16)}), (.7, SET), (1.05, {**SET, 'hip': (-.02, 0, .81), 'hr': (-.4, .36, .16)}), (1.4, SET)]),
 'bicycle': (False, .5, [(0, STAND), (.14, dict(hip=(0, 0, .74), rot=(-6, 0, 0), hl=(.35, .2, .1), hr=(-.35, .2, .1))),
   (.34, dict(hip=(0, 0, 1.12), rot=(-52, 0, 0), hl=(.5, .05, .4), hr=(-.5, .05, .4), feet='b', fl=(.12, .6, -.35), fr=(-.12, -.1, -.82), pitch=(0, 30))),
   (.5, dict(hip=(0, 0, 1.3), rot=(-98, 0, 0), spine=(18, 0, 0), hl=(.52, -.1, .3), hr=(-.52, -.1, .3), feet='b', fl=(.12, .1, -.82), fr=(-.1, .84, -.12), pitch=(30, 20))),
   (.72, dict(hip=(0, 0, .74), rot=(-84, 0, 0), spine=(25, 0, 0), hl=(.42, -.34, .1), hr=(-.42, -.34, .1), feet='b', fl=(.14, .35, -.62), fr=(-.12, .6, -.45))),
   (.92, dict(hip=(0, 0, .17), rot=(-80, 0, 0), spine=(25, 0, 0), hl=(.5, -.05, .1), hr=(-.5, -.05, .1), feet='b', fl=(.14, .45, -.5), fr=(-.12, .5, -.55))),
   (1.35, dict(hip=(0, 0, .16), rot=(-60, 0, 0), spine=(30, 0, 0), hl=(.35, -.25, .02), hr=(-.35, -.25, .02), fl=(.16, .5, .08), fr=(-.14, .55, .08))), (1.85, KNEEL), (2.3, STAND)]),
 'card': (False, .35, [(0, STAND), (.35, {**STAND, 'hr': (-.2, .26, .98)}), (1.5, {**STAND, 'hr': (-.2, .28, .97)}), (1.9, STAND)]),
 'cheer': (True, None, [(0, dict(hip=(0, 0, .9), spine=(-8, 0, 0), hl=(.36, .1, .9), hr=(-.36, .1, .9))), (.25, dict(hip=(0, 0, 1.12), spine=(-10, 0, 0), hl=(.3, .05, 1.0), hr=(-.3, .05, 1.0), feet='b', fl=(.13, -.1, -.86), fr=(-.13, -.1, -.86), pitch=(30, 30))), (.5, dict(hip=(0, 0, .9), spine=(-8, 0, 0), hl=(.36, .1, .9), hr=(-.36, .1, .9)))]),
}
meta = {}; rig.animation_data_create()
for name, (loop, ev, keys) in MOVES.items():
    act = bpy.data.actions.new(name); act.use_fake_user = True; rig.animation_data.action = act
    for t, k in keys: key(t, **k)
    act.use_frame_range = True; act.frame_start, act.frame_end = 1, 1 + round(keys[-1][0] * 30); meta[name] = dict(loop=loop, ev=ev)
json.dump(meta, open(OUT.replace('.glb', '.json'), 'w'))
bpy.ops.object.mode_set(mode='OBJECT')
if PREV:
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.color_type = 'MATERIAL'; sc.render.resolution_x, sc.render.resolution_y = 260, 260
    for n, c in (('kit', (.1, .25, .8)), ('skin', (.75, .5, .4)), ('boots', (.9, .8, .1))): bpy.data.materials[n].diffuse_color = (*c, 1)
    for o in bpy.data.objects:
        if o.name.startswith(('hair', 'gloves')) and o.name != 'hair_short02': o.hide_render = True
    cam = sc.camera or bpy.data.objects.new('c', bpy.data.cameras.new('c'));
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.7
    row = 0
    for name in [m for m in MOVES if m not in ('keepset', 'cheer')]:
        rig.animation_data.action = bpy.data.actions[name]; T = MOVES[name][2][-1][0]
        front = name.startswith('dive') or name == 'card'; cam.location, cam.rotation_euler = ((.8, -6, 1.25), (D(88), 0, D(8))) if front else ((6, -1.5, 1.25), (D(88), 0, D(76)))
        for i in range(8): sc.frame_set(1 + round(T * 30 * i / 8)); sc.render.filepath = f'{PREV[0]}_{row}_{i}.png'; bpy.ops.render.render(write_still=True)
        row += 1
for o in bpy.data.objects: o.select_set(o == rig)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_def_bones=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_optimize_animation_size=False, export_anim_slide_to_zero=True)
rig.animation_data.action = bpy.data.actions['dive_high']; bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True); print('DONE')
