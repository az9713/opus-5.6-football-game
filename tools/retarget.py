"""CMU BVH -> compact clips for our own skeleton. Reads node rest poses straight from player.glb.
Usage: python retarget.py player.glb raw/bvh clips.json out_dir   (writes clips.bin + clips.json)"""
import sys, json, struct, re, os
import numpy as np
glb, bvhdir, spec, out = sys.argv[1:5]
# ---------- small quaternion kit (x,y,z,w)
def qm(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz], -1)
qi = lambda q: q * np.array([-1, -1, -1, 1.])
def qr(q, v):
    u = q[..., :3]; w = q[..., 3:]; t = 2 * np.cross(u, v); return v + w * t + np.cross(u, t)
def arc(a, b):
    if min(np.linalg.norm(a), np.linalg.norm(b)) < 1e-6: return np.array([0, 0, 0, 1.]) # CMU hands have zero-length offsets
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); q = np.append(np.cross(a, b), 1 + a @ b); return q / np.linalg.norm(q)
def axq(ax, deg):
    r = np.radians(deg) / 2; q = np.zeros(np.shape(deg) + (4,)); q[..., ax] = np.sin(r); q[..., 3] = np.cos(r); return q
# ---------- target skeleton
b = open(glb, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20+n]); N = J['nodes']
par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}
def world(i):
    q, p = np.array(N[i].get('rotation', [0, 0, 0, 1.])), np.array(N[i].get('translation', [0, 0, 0.]))
    if i in par: Q, P = world(par[i]); return qm(Q, q), P + qr(Q, p)
    return q, p
joints = J['skins'][0]['joints']; name = {N[i]['name']: i for i in joints}
order = [N[i]['name'] for i in joints]
REST = {k: world(i) for k, i in name.items()}
child = {'Hips': 'LowerBack', 'LowerBack': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Neck', 'Neck': 'Neck1', 'Neck1': 'Head'}
for s in ('Left', 'Right'):
    child.update({s+'Shoulder': s+'Arm', s+'Arm': s+'ForeArm', s+'ForeArm': s+'Hand', s+'Hand': s+'FingerBase', s+'UpLeg': s+'Leg', s+'Leg': s+'Foot', s+'Foot': s+'ToeBase'})
SKIP = re.compile('Finger|Thumb|ToeBase|HipJoint')
# ---------- BVH
def bvh(fn):
    t = open(fn).read().split(); i = 0; st = []; J = []; cur = None
    while t[i] != 'MOTION':
        k = t[i]
        if k in ('ROOT', 'JOINT'): J.append(dict(n=t[i+1], p=st[-1] if st else -1, ch=[])); cur = len(J) - 1; i += 2; continue
        if k == 'End': cur = -9; i += 2; continue
        if k == '{': st.append(cur)
        elif k == '}': st.pop()
        elif k == 'OFFSET' and st[-1] >= 0: J[st[-1]]['o'] = np.array(list(map(float, t[i+1:i+4])))
        elif k == 'CHANNELS': c = int(t[i+1]); J[st[-1]]['ch'] = t[i+2:i+2+c]
        i += 1
    nf = int(t[i+2]); dt = float(t[i+5]); D = np.array(t[i+6:], float).reshape(nf, -1)
    c = 0; Q = {}; P = {}
    for j in J:
        q = np.tile([0, 0, 0, 1.], (nf, 1)); p = np.tile(j['o'], (nf, 1))
        for ch in j['ch']:
            v = D[:, c]; c += 1; a = 'XYZ'.index(ch[0])
            if ch.endswith('position'): p[:, a] = v if j['p'] < 0 else p[:, a] + v
            else: q = qm(q, axq(a, v))
        if j['p'] >= 0: pn = J[j['p']]['n']; Q[j['n']] = qm(Q[pn], q); P[j['n']] = P[pn] + qr(Q[pn], p)
        else: Q[j['n']] = q; P[j['n']] = p
    off = {}; pos = {}
    for j in J: pos[j['n']] = j['o'] + (pos[J[j['p']]['n']] if j['p'] >= 0 else 0)
    return dt, Q, P, pos
def swap(n): return n.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right') if 'Left' in n or 'Right' in n else ('R'+n[1:] if n.startswith('LH') or n.startswith('LT') else 'L'+n[1:] if n.startswith('RH') or n.startswith('RT') else n)
FPS = 30; index = {'bones': order, 'fps': FPS, 'clips': {}}; blob = []; at = 0
S = json.load(open(spec))
for cname, c in S.items():
    if cname.startswith('_'): continue
    dt, Q, P, src = bvh(os.path.join(bvhdir, c['f'] + '.bvh'))
    nf = len(P['Hips']); t0, t1 = c.get('t', [dt, (nf - 1) * dt]); speed = c.get('speed', 1)
    if 'per' in c: # find the gait period whose end pose best matches the start pose
        ks = [x for x in Q if not SKIP.search(x)]; i0 = int(round(t0 / dt)); best = (9e9, 0)
        ref = [qm(qi(Q['Hips'][i0]), Q[x][i0]) for x in ks]
        for i1 in range(i0 + int(c['per'][0] / dt), min(nf - 1, i0 + int(c['per'][1] / dt))):
            e = sum(1 - abs(qm(qi(Q['Hips'][i1]), Q[x][i1]) @ r) for x, r in zip(ks, ref)); best = min(best, (e, i1))
        t1 = best[1] * dt; print('   period', round(t1 - t0, 3), 'err', round(best[0], 3))
    ts = np.arange(t0, t1 + 1e-6, speed / FPS); fi = np.clip((ts / dt).round().astype(int), 1, nf - 1)
    Q = {k: v[fi] for k, v in Q.items()}; P = {k: v[fi] for k, v in P.items()}
    if c.get('mirror'):
        Q = {swap(k): v * np.array([1, -1, -1, 1.]) for k, v in Q.items()}; P = {swap(k): v * np.array([-1, 1, 1.]) for k, v in P.items()}
    leg_s = src['Hips'][1] - min(src['LeftToeBase'][1], src['LeftFoot'][1]); leg_t = REST['Hips'][1][1] - REST['LeftToeBase'][1][1]
    k = leg_t / leg_s
    hip = P['Hips'] * k; feet = np.minimum(P['LeftToeBase'][:, 1], P['RightToeBase'][:, 1]) * k
    hip[:, 1] -= np.percentile(feet, 8) - REST['LeftToeBase'][1][1]
    # heading at first frame (or mean travel) turned to +Z
    fwd = qr(Q['Hips'], np.tile([0, 0, 1.], (len(ts), 1))); tr = hip[-1] - hip[0]
    h = np.arctan2(*(tr[[0, 2]] if c.get('head') == 'travel' else fwd[: max(1, len(ts) // 6)].mean(0)[[0, 2]] if c.get('head') != 'mean' else fwd.mean(0)[[0, 2]])) + np.radians(c.get('yaw', 0))
    Y = np.array([0, np.sin(-h / 2), 0, np.cos(-h / 2)]); hip = qr(np.tile(Y, (len(ts), 1)), hip); hip[:, [0, 2]] -= hip[0, [0, 2]]
    W = {}; AL = {}; L = np.zeros((len(ts), len(order), 4))
    for i, bn in enumerate(order):
        pn = N[par[name[bn]]]['name']; rq = np.array(N[name[bn]].get('rotation', [0, 0, 0, 1.])); PQ = W.get(pn, np.tile(world(par[name[bn]])[0], (len(ts), 1)))
        if SKIP.search(bn) or bn not in Q: q = np.tile(rq, (len(ts), 1)); W[bn] = qm(PQ, q)
        else:
            A = np.array([0, 0, 0, 1.]); ch = child.get(bn)
            if ch and bn not in ('Hips', 'LeftFoot', 'RightFoot', 'LeftShoulder', 'RightShoulder', 'Spine1', 'Neck', 'Neck1', 'LowerBack', 'Spine'): A = arc(REST[ch][1] - REST[bn][1], src[ch] - src[bn])
            if bn.endswith('Hand'): A = AL[bn.replace('Hand', 'ForeArm')] # CMU hands have no length: carry the forearm's alignment on
            AL[bn] = A
            if 'Foot' in bn: # keep soles flat: only remove yaw difference
                d = REST[ch][1] - REST[bn][1]; s = src[ch] - src[bn]; A = arc(np.array([d[0], 0, d[2]]), np.array([s[0], 0, s[2]]))
            W[bn] = qm(qm(np.tile(Y, (len(ts), 1)), Q[bn]), np.tile(qm(A, REST[bn][0]), (len(ts), 1)));
            if c.get('hang') and re.search('Arm|Hand', bn): # let the arms hang beside the body, palms in
                sd = 1 if 'Left' in bn else -1; el = bn[:-4] + 'ForeArm' if bn.endswith('Hand') else bn; g = np.array([.16 * sd, -1, .04]) if el.endswith('eftArm') or el.endswith('ightArm') else np.array([.02 * sd, -1, .24])
                T = qm(arc(REST[child[el]][1] - REST[el][1], g), REST[bn][0]); w = W[bn]; T = np.where((w @ T)[:, None] < 0, -T, T); w = w + (T - w) * c['hang']; W[bn] = w / np.linalg.norm(w, axis=1, keepdims=True)
            q = qm(qi(PQ), W[bn])
        for f in range(1, len(q)):
            if q[f] @ q[f-1] < 0: q[f] = -q[f]
        L[:, i] = q / np.linalg.norm(q, axis=1, keepdims=True)
    dur = len(ts) / FPS; travel = hip[-1] - hip[0]
    if c.get('loop'): # spread the start/end mismatch over the last part so the cycle closes
        m = max(3, int(len(ts) * c.get('blend', .25)))
        for f in range(m):
            w = (f + 1) / m; g = len(ts) - m + f
            tgt0 = L[0]; q = L[g] * (1 - w) + np.where((L[g] * tgt0).sum(-1, keepdims=True) < 0, -tgt0, tgt0) * w; L[g] = q / np.linalg.norm(q, axis=-1, keepdims=True)
            hip[g, 1] = hip[g, 1] * (1 - w) + hip[0, 1] * w
    root = hip.copy()
    if c.get('loop') or c.get('inplace'):
        lin = np.linspace(0, 1, len(ts))[:, None] * travel; hip[:, [0, 2]] -= lin[:, [0, 2]]
    assert np.isfinite(L).all(), cname
    data = np.concatenate([hip, L.reshape(len(ts), -1)], 1).astype('<f4'); blob.append(data.tobytes())
    index['clips'][cname] = dict(at=at, n=len(ts), dur=round(dur, 4), loop=bool(c.get('loop')), v=[round(float(x) / dur, 3) for x in travel], ev=c.get('ev'))
    at += data.size
    print(f"{cname:14s} {c['f']} n={len(ts)} dur={dur:.2f} travel={travel.round(2)} v={np.hypot(travel[0],travel[2])/dur:.2f} hipY={hip[:,1].min():.2f}-{hip[:,1].max():.2f}")
# ---------- moves authored with the IK rig in Blender (author_moves.py)
if len(sys.argv) > 5:
    b = open(sys.argv[5], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; A = json.loads(b[20:20+n]); B = b[28+n:]
    def acc(i):
        a = A['accessors'][i]; v = A['bufferViews'][a['bufferView']]; w = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(B, '<f4', a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
    EV = json.load(open(sys.argv[5].replace('.glb', '.json')))
    for a in A['animations']:
        ch = {(A['nodes'][c['target']['node']]['name'], c['target']['path']): a['samplers'][c['sampler']] for c in a['channels']}
        T = max((acc(s['input'])[:, 0] for s in ch.values()), key=len); nT = len(T)
        ex = lambda k, d: (lambda v: v if len(v) == nT else np.repeat(v[:1], nT, 0))(acc(ch[k]['output'])) if k in ch else np.tile(np.array(d, 'f4'), (nT, 1))
        pq, pp = world(par[name['Hips']]); hp = ex(('Hips', 'translation'), N[name['Hips']].get('translation')); hp = pp + qr(np.tile(pq, (nT, 1)), hp)
        L = np.stack([ex((k, 'rotation'), N[name[k]].get('rotation', [0, 0, 0, 1])) for k in order], 1).astype(float)
        for f in range(1, nT): L[f] *= np.where((L[f] * L[f-1]).sum(-1, keepdims=True) < 0, -1, 1)
        assert np.isfinite(L).all(), a['name']
        data = np.concatenate([hp, L.reshape(nT, -1)], 1).astype('<f4'); blob.append(data.tobytes()); e = EV[a['name']]
        index['clips'][a['name']] = dict(at=at, n=nT, dur=round(nT / FPS, 4), loop=e['loop'], v=[0, 0, 0], ev=e['ev'], authored=True); at += data.size
        print('authored', a['name'], nT, 'hipY %.2f-%.2f' % (hp[:, 1].min(), hp[:, 1].max()))
# ---------- mirrored copies (left foot, dives to the other side), done in world space so bone rolls do not matter
flat = np.concatenate([np.frombuffer(x, '<f4') for x in blob]); Mq = np.array([1, -1, -1, 1.])
for k in ('pass', 'cross', 'shot', 'shot2', 'dive_high', 'dive_low'):
    c = index['clips'][k]; d = flat[c['at']:c['at'] + c['n'] * (3 + 4 * len(order))].reshape(c['n'], -1).astype(float); L = d[:, 3:].reshape(c['n'], -1, 4); W = {}; T = lambda q: np.tile(q, (c['n'], 1))
    pn = {b: N[par[name[b]]]['name'] for b in order}; base = world(par[name['Hips']])[0]
    for i, b in enumerate(order): W[b] = qm(W.get(pn[b], T(base)), L[:, i])
    M = {swap(b): qm(qm(W[b], T(qi(REST[b][0]))) * Mq, T(REST[swap(b)][0])) for b in order}
    L = np.stack([qm(qi(M.get(pn[b], T(base))), M[b]) for b in order], 1)
    for f in range(1, len(L)): L[f] *= np.where((L[f] * L[f-1]).sum(-1, keepdims=True) < 0, -1, 1)
    out_ = np.concatenate([d[:, :3] * [-1, 1, 1], L.reshape(len(L), -1)], 1).astype('<f4'); blob.append(out_.tobytes()); index['clips'][k + '_m'] = {**c, 'at': at}; at += out_.size
os.makedirs(out, exist_ok=True); open(os.path.join(out, 'clips.bin'), 'wb').write(b''.join(blob)); json.dump(index, open(os.path.join(out, 'clips.json'), 'w'), separators=(',', ':'))
print('floats', at)
