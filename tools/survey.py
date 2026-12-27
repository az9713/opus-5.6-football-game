"""Print foot-strike and kick timing for a clip, to choose cut points."""
import sys, runpy, numpy as np, re
src = open('tools/retarget.py').read(); a = src.index('# ---------- small'); b = src.index('# ---------- target'); c = src.index('# ---------- BVH'); d = src.index('def swap')
exec(src[a:b] + src[c:d])
for f in sys.argv[1:]:
    dt, Q, P, _ = bvh(f'raw/bvh/{f}.bvh'); K = .056; H = P['Hips'] * K; s = 12
    v = np.gradient(H, dt, axis=0); out = []
    for side in ('Left', 'Right'):
        t = P[side + 'ToeBase'] * K; sp = np.linalg.norm(np.gradient(t, dt, axis=0), axis=1); out.append((sp, t[:, 1]))
    print('==', f, 'dur %.2f' % (len(H) * dt), 'rows: t | hipspeed hipY | Lspd Ly | Rspd Ry')
    for i in range(1, len(H), s if len(H) < 420 else 24): print('%.2f|%.1f %.2f|%.1f %.2f|%.1f %.2f' % (i * dt, np.hypot(v[i, 0], v[i, 2]), H[i, 1], out[0][0][i], out[0][1][i], out[1][0][i], out[1][1][i]), end='  ')
    print()
