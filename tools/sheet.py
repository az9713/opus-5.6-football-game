"""Stick-figure contact sheet: python tools/sheet.py out.png 10_01 10_02[:t0:t1] ..."""
import sys, numpy as np
from PIL import Image, ImageDraw
src = open('tools/retarget.py').read(); a = src.index('# ---------- small'); b = src.index('# ---------- target'); c = src.index('# ---------- BVH'); d = src.index('def swap')
exec(src[a:b] + src[c:d])
LK = [('Hips','Spine1'),('Spine1','Neck1'),('Neck1','Head')] + [(s+x, s+y) for s in ('Left','Right') for x, y in (('UpLeg','Leg'),('Leg','Foot'),('Foot','ToeBase'),('Arm','ForeArm'),('ForeArm','Hand'))] + [('LeftArm','RightArm'),('LeftUpLeg','RightUpLeg')]
N = 14; W = 120; H = 130; rows = sys.argv[2:]; im = Image.new('RGB', (N*W, len(rows)*H), 'white'); dr = ImageDraw.Draw(im)
for r, spec in enumerate(rows):
    f, *t = spec.split(':'); dt, Q, P, _ = bvh(f'raw/bvh/{f}.bvh'); n = len(P['Hips']); t0, t1 = map(float, t) if t else (dt, n*dt)
    tr = P['Hips'][-1] - P['Hips'][1]; fw = qr(Q['Hips'][1:2], np.array([[0,0,1.]]))[0]; u = tr if np.hypot(tr[0], tr[2]) > 20 else fw; u = np.array([u[0], u[2]]) / np.hypot(u[0], u[2])
    for k in range(N):
        tt = t0 + (t1-t0)*k/(N-1); i = min(n-1, max(1, int(tt/dt))); h = P['Hips'][i]
        def pt(j): p = P[j][i]; x = (p[0]-h[0])*u[0] + (p[2]-h[2])*u[1]; return (k*W + W/2 + x*2.8, (r+1)*H - 12 - p[1]*2.9)
        for x, y in LK: dr.line([pt(x), pt(y)], fill='red' if 'Right' in x and 'Left' not in y else 'blue' if 'Left' in x and 'Right' not in y else 'black', width=2)
        dr.text((k*W+2, r*H+2), (f+' ' if k == 0 else '') + '%.2f' % tt, fill='black')
    dr.line([(0,(r+1)*H-12),(N*W,(r+1)*H-12)], fill='#ccc')
im.save(sys.argv[1])
