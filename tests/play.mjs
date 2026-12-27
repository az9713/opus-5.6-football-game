// A simple scripted "human" plays each difficulty: is the game winnable, and does difficulty matter?
// It dribbles round the nearest opponent, passes to an open team-mate when pressed, shoots in range. node tests/play.mjs <difficulty> <matches>
import { Match } from '../src/sim/match.js'; import { CLUBS } from '../src/sim/data.js';
const diff = +(process.argv[2] ?? 1), N = +(process.argv[3] ?? 6), DRIBBLE = process.argv[4] === 'dribble', H = Math.hypot; let w = 0, d = 0, gf = 0, ga = 0, sh = 0, sa = 0, ps = 0, dn = 0, own = 0, tot = 0, was = null; const zone = [], lost = {};
for (let s = 0; s < N; s++) {
  const m = new Match({ clubs: [CLUBS[0], CLUBS[1]], seed: 40 + s, human: 0, halfMin: 3, diff }); let n = 0, next = 0;
  while (m.state !== 'full' && n++ < 60 * 60 * 14) {
    const c = m.ctrl, b = m.ball, dir = m.dir[0], i = { mx: 0, mz: 0, release: {}, press: {} }; if (m.state === 'play' && m.owner) { tot++; own += m.owner.t === 0; }
    if (c) {
      const opp = m.teams[1].xi.filter(p => !p.out), near = opp.reduce((a, p) => H(p.x - c.x, p.z - c.z) < H(a.x - c.x, a.z - c.z) ? p : a), nd = H(near.x - c.x, near.z - c.z);
      if (m.owner === c || m.state === 'dead') {
        const D = H(52.5 * dir - c.x, c.z); i.mx = dir; i.mz = -c.z * .012 * (D < 40 ? 2 : 1); if (nd < 5 && (near.x - c.x) * dir > -1) i.mz += near.z > c.z ? -.8 : .8; i.sprint = nd > 4;
        if (n > next) { if (D < 20 && m.state === 'play') { next = n + 25; i.release.shoot = .45; i.mx = dir; i.mz = (s % 2 ? 2.8 : -2.8) / D - c.z / D; } else if (DRIBBLE ? m.state === 'dead' : D > 34 && (nd < 2.2 && (near.x - c.x) * dir > -1.5) || m.state === 'dead') { next = n + 25; let best = null, bs = -9; for (const q of m.teams[0].xi) { if (q === c || q.out || q.gk) continue; const l = H(q.x - c.x, q.z - c.z); if (l < 5 || l > 30) continue; const gap = Math.min(...opp.map(p => { const k = Math.max(0, Math.min(1, ((p.x - c.x) * (q.x - c.x) + (p.z - c.z) * (q.z - c.z)) / (l * l))); return H(p.x - c.x - k * (q.x - c.x), p.z - c.z - k * (q.z - c.z)) - k * l * .3; })), v = Math.min(gap, 2) * 3 + (q.x - c.x) * dir * .16 - (q.x * dir > m.line[0] ? 9 : 0); // the open lane a player sees on screen
          if (v > bs) { bs = v; best = q; } } if (best) { i.mx = best.x - c.x; i.mz = best.z - c.z; } i.release[best?.run > 0 && (best.x - c.x) * dir > 3 ? 'through' : 'pass'] = Math.max(.02, (best ? H(best.x - c.x, best.z - c.z) - 8 : 0) / 34 * .8); } }
      } else { const o = m.owner || b, lx = o.x + (m.owner ? -dir * -1.2 : b.vx * .4), lz = o.z + (m.owner ? 0 : b.vz * .4); i.mx = lx - c.x; i.mz = lz - c.z; const l = H(i.mx, i.mz); i.sprint = l > 3; if (m.owner && l < 1.8 && n > next) { next = n + 45; i.press.tackle = true; } else if (l > 12 && n > next && m.target !== c) { next = n + 30; i.press.switch = true; } }
      const l = H(i.mx, i.mz); if (l > 1) { i.mx /= l; i.mz /= l; }
    }
    m.step(i); if (m.owner?.t === 0) { const a = Math.floor((m.owner.x * dir + 52.5) / 21); zone[a] = (zone[a] || 0) + 1; } if (was && m.owner !== was) { const e = m.events.find(e => /^(pass|kick|shot)$/.test(e.type)); lost[e ? e.type : 'dispossessed'] = (lost[e ? e.type : 'dispossessed'] || 0) + 1; } was = m.owner?.t === 0 && !m.owner.gk ? m.owner : null; m.events.length = 0;
  }
  w += m.score[0] > m.score[1]; d += m.score[0] === m.score[1]; gf += m.score[0] / N; ga += m.score[1] / N; sh += m.stats[0].shots / N; sa += m.stats[1].shots / N; ps += m.stats[0].pass / N; dn += m.stats[0].done / N;
}
console.log(`difficulty ${diff}: won ${w} drew ${d} lost ${N - w - d}, goals ${gf.toFixed(1)}-${ga.toFixed(1)}, shots ${sh.toFixed(1)}-${sa.toFixed(1)}, passes ${ps.toFixed(0)} (${Math.round(100 * dn / ps)}% good), possession ${(100 * own / tot).toFixed(0)}%, time by fifth ${zone.map(z => Math.round(100 * z / own)).join('/')}, ball leaves by ${JSON.stringify(lost)}`);
