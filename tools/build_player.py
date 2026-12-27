"""Headless Blender: make one footballer (body, kit, hair, faces, skeleton) -> player.glb
Run: blender -b -P build_player.py -- <asset_pack_dir or -> <out.glb> [preview.png]
Needs the MPFB extension (tool only, GPL; its exported bodies are CC0)."""
import bpy, bmesh, sys, os, glob, json, gzip
import numpy as np
from mathutils import Vector
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
from bl_ext.user_default.mpfb.services.locationservice import LocationService
args = sys.argv[sys.argv.index('--') + 1:]
PACK, OUT = args[0], args[1]
PREVIEW = args[2] if len(args) > 2 else None
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()

def human(rig=True, **kw):
    m = TargetService.get_default_macro_info_dict()
    m.update(gender=1.0, age=0.52, muscle=0.62, weight=0.44, proportions=0.75, height=0.56)
    race = kw.pop('race', dict(asian=.2, caucasian=.6, african=.2)); m.update(kw); m['race'] = race
    b = HumanService.create_human(macro_detail_dict=m)
    r = HumanService.add_builtin_rig(b, 'cmu_mb') if rig else None
    return b, r
def coords(b):
    k = b.shape_key_add(name='mix', from_mix=True)
    a = np.empty(len(k.data) * 3); k.data.foreach_get('co', a); b.shape_key_remove(k)
    return a.reshape(-1, 3)

base, rig = human(); V = coords(base)
bones = {x.name: (np.array(x.head_local), np.array(x.tail_local)) for x in rig.data.bones}
gname = [g.name for g in base.vertex_groups]
W = [[(gname[e.group], e.weight) for e in v.groups if gname[e.group] in bones and e.weight > 1e-3] for v in base.data.vertices]
F = [tuple(p.vertices) for p in base.data.polygons]
uvl = base.data.uv_layers[0].data
FUV = [[uvl[i].uv[:] for i in p.loop_indices] for p in base.data.polygons]
BODY, TIGHTS = range(0, 13380), range(15328, 18002)
EYES = list(range(14598, 14742))

def piece(name, keep, P=V):
    """New skinned bmesh from the faces whose vertices all lie in `keep`."""
    keep = set(keep); fs = [i for i, f in enumerate(F) if all(v in keep for v in f)]
    used = sorted({v for i in fs for v in F[i]}); mp = {v: k for k, v in enumerate(used)}
    bm = bmesh.new(); dl = bm.verts.layers.deform.verify(); ul = bm.loops.layers.uv.new('UVMap')
    oi = bm.verts.layers.int.new('orig'); vs = []
    for v in used:
        x = bm.verts.new(P[v]); x[oi] = v; vs.append(x)
        for n, w in W[v]: x[dl][BI[n]] = w
    for i in fs:
        f = bm.faces.new([vs[mp[v]] for v in F[i]]); f.smooth = True
        for l, uv in zip(f.loops, FUV[i]): l[ul].uv = uv
    return bm
BN = list(bones); BI = {n: i for i, n in enumerate(BN)}
def finish(bm, name, mat):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for n in BN: o.vertex_groups.new(name=n)
    me.materials.append(mat); o.parent = rig
    o.modifiers.new('Armature', 'ARMATURE').object = rig
    return o
def cut(bm, co, no, test, drop=True):
    """Clean straight cut; removes faces on the +normal side for which test(center) holds."""
    co, no = Vector(co), Vector(no).normalized()
    fs = [f for f in bm.faces if test(f.calc_center_median())]
    geom = list({e for f in fs for e in f.verts}) + list({e for f in fs for e in f.edges}) + fs
    bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=co, plane_no=no)
    if drop:
        dead = [f for f in bm.faces if test(f.calc_center_median()) and (f.calc_center_median() - co).dot(no) > 0]
        bmesh.ops.delete(bm, geom=dead, context='FACES')
def smooth(bm, n, fac=.5, test=lambda v: True):
    for _ in range(n):
        new = {}
        for v in bm.verts:
            if not test(v): continue
            nb = [e.other_vert(v) for e in v.link_edges if (not v.is_boundary or e.is_boundary)]
            if nb: new[v] = v.co.lerp(sum((x.co for x in nb), Vector()) / len(nb), fac)
        for v, c in new.items(): v.co = c
def puff(bm, fn):
    bm.normal_update(); d = [(v, v.normal.copy() * fn(v.co)) for v in bm.verts]
    for v, x in d: v.co += x
def drape(bm, lo, hi, xmax, amt=.9):
    """Pull hollows out to the convex cross-section, so cloth hangs instead of clinging."""
    vs = [v for v in bm.verts if lo < v.co.z < hi and abs(v.co.x) < xmax]
    P = np.array([v.co[:] for v in vs]); cy = -.01; r = np.hypot(P[:, 0], P[:, 1] - cy); th = np.arctan2(P[:, 1] - cy, P[:, 0])
    for i, v in enumerate(vs):
        n = np.abs(P[:, 2] - P[i, 2]) < .018; h = (r[n] * np.cos(np.clip(np.abs((th[n] - th[i] + np.pi) % (2 * np.pi) - np.pi), 0, 1.4))).max()
        k = amt * min(1, (hi - P[i, 2]) / .12) * (max(h, r[i]) / max(r[i], .01) - 1)
        v.co.x += P[i, 0] * k; v.co.y += (P[i, 1] - cy) * k
def subdiv(bm, n=1):
    for _ in range(n): bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True, smooth=.6)
def planar(bm, box, zr, wide):
    """Front/back planar UVs into atlas box (u0,v0,u1,v1); left half = front, right half = back."""
    ul = bm.loops.layers.uv.active; u0, v0, u1, v1 = box; hw = (u1 - u0) / 2
    bm.normal_update()
    for f in bm.faces:
        back = f.normal.y > 0
        for l in f.loops:
            c = l.vert.co; s = .5 + (c.x if not back else -c.x) / wide
            l[ul].uv = (u0 + hw * (min(max(s, .004), .996) + (1 if back else 0)), v0 + (v1 - v0) * min(max((c.z - zr[0]) / (zr[1] - zr[0]), .002), .998))
def hem(bm, inset=.012):
    """Fold open edges inwards so cloth has visible thickness."""
    ed = [e for e in bm.edges if e.is_boundary]
    r = bmesh.ops.extrude_edge_only(bm, edges=ed)['geom']; vs = [g for g in r if isinstance(g, bmesh.types.BMVert)]
    bm.normal_update()
    cen = {}
    for v in vs:
        src = [e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in vs]
        if src: v.co = v.co - src[0].normal * inset
def mat(name, rgb, rough=.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*rgb, 1); p.inputs['Roughness'].default_value = rough; m.use_backface_culling = False; return m
M = dict(skin=mat('skin', (.72, .48, .36), .55), kit=mat('kit', (.05, .2, .75)), boots=mat('boots', (.9, .9, .2), .35), gloves=mat('gloves', (.95, .95, .95)), eyes=mat('eyes', (.9, .9, .9), .15))

shoulder, elbow = bones['LeftArm']; axis = elbow - shoulder; axis /= np.linalg.norm(axis)
SL = shoulder + (elbow - shoulder) * .80          # sleeve end
HEM, SHORTS, SOCK, ANKLE = .885, .585, .455, .092
mir = lambda a, s: (a[0] * s, a[1], a[2])

# ---- shirt
bm = piece('shirt', TIGHTS); subdiv(bm)
cut(bm, (0, 0, HEM), (0, 0, -1), lambda c: abs(c.x) < .36 and c.z < 1.02 and not (abs(c.x) > .3 and c.z > .95))
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < HEM], context='FACES')
for s in (1, -1): cut(bm, mir(SL, s), mir(axis, s), lambda c, s=s: c.x * s > .24)
cut(bm, (0, -.03, 1.492), (0, -.38, 1), lambda c: abs(c.x) < .115 and c.z > 1.42)
arm = lambda c: min(max((abs(c.x) - .19) / .08, 0), 1)
smooth(bm, 6, .5)
def loose(c):
    t = min(max((1.38 - c.z) / .45, 0), 1)
    return (1 - arm(c)) * (.010 + .022 * t) + arm(c) * (.007 + .012 * min(max((abs(c.x) - .24) / .1, 0), 1))
drape(bm, .8, 1.36, .22); smooth(bm, 3, .5); puff(bm, loose); smooth(bm, 3, .4)
planar(bm, (0, .42, 1, 1), (.84, 1.54), .92); hem(bm); shirt = finish(bm, 'shirt', M['kit'])
# ---- shorts
bm = piece('shorts', TIGHTS); subdiv(bm)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.calc_center_median().x) > .235 and f.calc_center_median().z > .8 ], context='FACES')
cut(bm, (0, 0, SHORTS), (0, 0, -1), lambda c: c.z < .8); cut(bm, (0, 0, 1.0), (0, 0, 1), lambda c: c.z > .8)
smooth(bm, 5, .5)
hip, knee = bones['LeftUpLeg']
def flare(bm):
    for v in bm.verts:
        c = v.co; t = min(max((.93 - c.z) / (.93 - SHORTS), 0), 1); s = 1 if c.x > 0 else -1
        k = (hip[2] - c.z) / (hip[2] - knee[2]); ax = Vector((s * (hip[0] + (knee[0] - hip[0]) * k), hip[1] + (knee[1] - hip[1]) * k, c.z))
        d = c - ax; r = d.length or 1; inner = max(0, -d.x * s / r)
        v.co = ax + d * ((r + (.008 + .034 * t) * (1 - .75 * inner)) / r)
        if v.co.x * s < .003: v.co.x = .003 * s if abs(c.x) > .004 else c.x
drape(bm, .86, 1.1, .3); flare(bm); smooth(bm, 2, .4); planar(bm, (0, .2, 1, .41), (.57, 1.02), .62); hem(bm); shorts = finish(bm, 'shorts', M['kit'])
# ---- socks
bm = piece('socks', TIGHTS); subdiv(bm)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > .62], context='FACES')
cut(bm, (0, 0, SOCK), (0, 0, 1), lambda c: True); cut(bm, (0, 0, ANKLE - .02), (0, 0, -1), lambda c: True)
smooth(bm, 2, .4); puff(bm, lambda c: .0045 + (.004 if c.z > SOCK - .035 else 0)); planar(bm, (0, 0, .6, .19), (.06, .47), .62); hem(bm, .006); socks = finish(bm, 'socks', M['kit'])
# ---- boots: the foot sleeve, smoothed until toes vanish, then a flat sole
bm = piece('boots', TIGHTS); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > .3], context='FACES'); subdiv(bm)
cut(bm, (0, 0, ANKLE), (0, .3, 1), lambda c: True)
smooth(bm, 6, .5); puff(bm, lambda c: .011)
for v in bm.verts:
    if v.co.z < .014: v.co.z = .002
planar(bm, (.62, 0, 1, .19), (0, .12), .62)
hem(bm, .008); boots = finish(bm, 'boots', M['boots'])
# ---- gloves (keeper only)
wrist = bones['LeftHand'][0]; fax = wrist - bones['LeftForeArm'][0]; fax /= np.linalg.norm(fax)
bm = piece('gloves', [v for v in BODY if abs(V[v][0]) > .42])
for s in (1, -1): cut(bm, mir(wrist - fax * .05, s), mir(-fax, s), lambda c, s=s: c.x * s > 0)
smooth(bm, 2, .4); puff(bm, lambda c: .007); gloves = finish(bm, 'gloves', M['gloves'])
# ---- skin: drop what the kit hides
def hidden(c):
    along = (np.array((abs(c.x), c.y, c.z)) - SL) @ axis
    if abs(c.x) > .2 and c.z > .9: return along < -.07
    if c.z > 1.42 and abs(c.x) < .11: return False
    return c.z > SHORTS + .07 if c.z < 1.42 else True if abs(c.x) < .2 else along < -.07
bm = piece('skin', BODY)
dead = [f for f in bm.faces if (lambda c: hidden(c) and not c.z > 1.47 or c.z < SOCK - .03)(f.calc_center_median())]
bmesh.ops.delete(bm, geom=dead, context='FACES')
orig = [v[bm.verts.layers.int['orig']] for v in bm.verts]; skin = finish(bm, 'skin', M['skin'])
bm = piece('eyes', EYES); eyes = finish(bm, 'eyes', M['eyes'])
# ---- faces: head-only shape keys taken from differently built humans (same topology)
def tgt(*names):
    d = np.zeros_like(V)
    for n, w in names:
        fn = glob.glob(os.path.join(LocationService.get_mpfb_data('targets'), '*', n + '.target.gz'))
        if not fn: print('MISSING target', n); continue
        for ln in gzip.open(fn[0], 'rt'):
            p = ln.split()
            if len(p) == 4 and p[0][0] != '#': i = int(p[0]); d[i] += np.array((float(p[1]), -float(p[3]), float(p[2]))) * .1 * w
    return d
FACES = {
 'african': (dict(african=1., asian=0., caucasian=0.), []),
 'asian': (dict(african=0., asian=1., caucasian=0.), []),
 'european': (dict(african=0., asian=0., caucasian=1.), []),
 'square': (dict(african=.1, asian=.1, caucasian=.8), [('head-square', .8), ('head-scale-horiz-incr', .3)]),
 'long': (dict(african=.3, asian=.0, caucasian=.7), [('head-oval', .6), ('head-scale-vert-incr', .35), ('nose-hump-incr', .5)]),
 'round': (dict(african=.5, asian=.3, caucasian=.2), [('head-round', .7), ('head-fat-incr', .3), ('nose-scale-horiz-incr', .4)]),
}
nz = np.clip((V[:, 2] - 1.50) / .07, 0, 1) * (np.abs(V[:, 0]) < .16)
neck = bones['Head'][0]
head_anchor = [i for i in BODY if 1.50 < V[i][2] < 1.52 and abs(V[i][0]) < .08]
FD = {}
for name, (race, ts) in FACES.items():
    b2, _ = human(False, race=race); X = coords(b2) + tgt(*ts); X = X - (X[head_anchor].mean(0) - V[head_anchor].mean(0))
    FD[name] = (X - V) * nz[:, None]; bpy.data.objects.remove(b2)
def add_faces(o, idx):
    o.shape_key_add(name='Basis')
    for name, d in FD.items():
        k = o.shape_key_add(name=name)
        for j, i in enumerate(idx): k.data[j].co = Vector(V[i] + d[i]) if True else None
add_faces(skin, orig)
add_faces(eyes, sorted({v for f in F if all(x in set(EYES) for x in f) for v in f}))
from mathutils.kdtree import KDTree
SK = [i for i in orig if V[i][2] > 1.48]; KD = KDTree(len(SK)); [KD.insert(V[i], k) for k, i in enumerate(SK)]; KD.balance()
HC = np.array(V[[i for i in SK if V[i][2] > 1.6]].mean(0))
def follow(o, push):
    """Lift hair off the scalp and make it follow the face shapes of the nearest skin vertex."""
    for v in o.data.vertices:
        d = v.co - Vector(HC); v.co += d.normalized() * push
    near = [SK[KD.find(v.co)[1]] for v in o.data.vertices]; add_faces_near(o, near)
def add_faces_near(o, near):
    base_co = [v.co.copy() for v in o.data.vertices]; o.shape_key_add(name='Basis')
    for name, d in FD.items():
        k = o.shape_key_add(name=name)
        for j, i in enumerate(near): k.data[j].co = base_co[j] + Vector(d[i])
# ---- hair and brows from the CC0 pack
hair = []
if PACK != '-':
    for kind, pat in (('hair', 'hair/*/*.mhclo'), ('brow', 'eyebrows/*/*.mhclo'), ('lash', 'eyelashes/*/*.mhclo')):
        for f in sorted(glob.glob(os.path.join(PACK, pat))):
            n = os.path.basename(f)[:-6]
            if kind == 'hair' and not any(s in n for s in ('short', 'afro')) or kind == 'brow' and n not in ('eyebrow001', 'eyebrow009') or kind == 'lash' and n != 'eyelashes01': continue
            try: o = HumanService.add_mhclo_asset(f, base, asset_type={'hair': 'Hair', 'brow': 'Eyebrows', 'lash': 'Eyelashes'}[kind], subdiv_levels=0, material_type='MAKESKIN')
            except Exception as e: print('ASSET FAIL', f, repr(e)); continue
            o.name = kind + '_' + n; print('ASSET', o.name, len(o.data.vertices), [m.type for m in o.modifiers], [v.name for v in o.vertex_groups][:4]); hair.append(o); follow(o, {'hair': .0035, 'brow': .0015, 'lash': 0}[kind])
# ---- low-detail copies for the broadcast camera and for shadows
lods = []
for n, parts, ratio in (('lod_kit', (shirt, shorts, socks), .22), ('lod_boots', (boots,), .25), ('lod_skin', (skin,), .16), ('lod_gloves', (gloves,), .15)):
    cp = []
    for o in parts:
        c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); c.shape_key_clear(); cp.append(c)
    bpy.ops.object.select_all(action='DESELECT'); [c.select_set(True) for c in cp]; bpy.context.view_layer.objects.active = cp[0]
    if len(cp) > 1: bpy.ops.object.join()
    c = bpy.context.view_layer.objects.active; c.name = n; m = c.modifiers.new('dec', 'DECIMATE'); m.ratio = ratio; bpy.ops.object.modifier_move_to_index(modifier='dec', index=0); bpy.ops.object.modifier_apply(modifier='dec'); c.hide_render = True; lods.append(c)
print('LOD', {o.name: len(o.data.polygons) for o in lods})
print('PIECES', {o.name: (len(o.data.vertices), len(o.data.polygons)) for o in (shirt, shorts, socks, boots, gloves, skin, eyes, *hair)})
base.hide_render = True
if PREVIEW:
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'; sc.display.shading.show_cavity = True
    for o, c in ((shirt, (.1, .25, .8)), (gloves, (.9, .9, .9)), (skin, (.75, .5, .4)), (boots, (.9, .8, .1))): o.data.materials[0].diffuse_color = (*c, 1)
    for h in hair: h.hide_render = h.name not in ('hair_short01', 'brow_eyebrow001')
    gloves.hide_render = True
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
    sc.render.resolution_x, sc.render.resolution_y = 700, 1000
    for i, (loc, rot, sz) in enumerate((((0, -5, .92), (90, 0, 0), 1.95), ((3.5, -3.5, .92), (90, 0, 45), 1.95), ((0, 5, .92), (90, 0, 180), 1.95), ((.8, -5, 1.6), (90, 0, 9), .5))):
        cam.location = loc; cam.rotation_euler = [np.radians(a) for a in rot]; cam.data.ortho_scale = sz
        sc.render.filepath = f'{PREVIEW}_{i}.png'; bpy.ops.render.render(write_still=True)
bpy.ops.object.select_all(action='DESELECT')
for o in (rig, shirt, shorts, socks, boots, gloves, skin, eyes, *hair, *lods): o.hide_set(False); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=False, export_yup=True, export_morph=True, export_morph_normal=False, export_skins=True, export_image_format='NONE')
bpy.data.objects.remove(base)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT).replace('.glb', '.blend'), compress=True)
print('DONE', os.path.getsize(OUT))
