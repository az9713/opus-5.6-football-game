// Decisions for every player, both keepers and the referee. Values are in "chance of a goal" units.
import { L, W, GOAL_W, R, path, DT } from './ball.js';
import { ACT, BOX, BOX_W, CIRCLE, SPOT, clamp } from './match.js';
const hyp = Math.hypot, dist = (a, b) => hyp(a.x - b.x, a.z - b.z), sm = (v, a, b) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const eta = (m, p, x, z) => { const d = hyp(p.x + p.vx * .25 - x, p.z + p.vz * .25 - z); return .22 + Math.max(0, d - .45) / (m.vmax(p) * .95) + (p.act && m.busy(p) ? Math.max(0, ACT[p.act.n][2] - p.act.t) : 0); };
const threat = (af, z) => { const D = hyp(L - af, z * 1.1), an = clamp(1 - (Math.abs(z) / (L - af + 4)) * .35, .15, 1); return .004 + .055 * Math.exp(-D / 20) * an + .24 * Math.exp(-D / 7.5) * an; };
export function xg(m, p, x, z) {
  const gx = m.dir[p.t] * L, dx = Math.abs(gx - x), a = Math.abs(Math.atan2(z + GOAL_W, dx) - Math.atan2(z - GOAL_W, dx)); let v = .8 * (1 - Math.exp(-(a ** 1.9) * 1.1));
  for (const o of m.live(1 - p.t)) { if (o.gk) { if (Math.abs(o.x - gx) > 9 && Math.abs(o.x - gx) > dx) v = Math.min(.95, v * 2); continue; } const k = ((o.x - x) * (gx - x) - (o.z - z) * z) / (dx * dx + z * z); if (k > .02 && k < .95) { const px = x + (gx - x) * k, pz = z - z * k, w = .5 + GOAL_W * k * .6; if (hyp(o.x - px, o.z - pz) < w) v *= .62; } }
  return v * (1 - .3 * m.pressure(p));
}
function lane(m, t, ax, az, bx, bz, lob) { // chance that no opponent cuts out the pass
  const dx = bx - ax, dz = bz - az, d = hyp(dx, dz) || 1; let worst = 1;
  for (const o of m.live(1 - t)) { const k = clamp(((o.x - ax) * dx + (o.z - az) * dz) / (d * d), 0, 1), s = k * d; if (lob && k < .82) continue; const off = hyp(o.x - (ax + dx * k), o.z - (az + dz * k)), ta = lob ? .55 + d * .034 : s / 13, reach = .7 + Math.max(0, ta - .18) * (lob ? 4 : 5.2) * (k > .97 ? .8 : 1); worst = Math.min(worst, sm(off - reach, -2.2, 1.6)); }
  return worst;
}
const open = (m, p) => { let d = 12; for (const o of m.live(1 - p.t)) d = Math.min(d, dist(o, p)); return sm(d, 1, 7); };
// ---------------------------------------------------------------- shape
export function shape(m, p) {
  const T = m.teams[p.t], [, fx, fz] = T.form[p.i], d = m.dir[p.t], b = m.ball, r = m.state === 'dead' || m.state === 'play' ? m.rs : null;
  if (m.pens) { if (r?.taker === p) return { x: L - SPOT - 2.6, z: -1 }; if (p.gk) return p.t === m.pens.turn ? { x: L - 14, z: 24 } : { x: L - .15, z: 0 }; return { x: 0, z: (p.t ? 1 : -1) * (2 + p.i * 1.1) }; }
  if (r) { const near = r.t === p.t;
    if (r.taker === p) { const o = { throwin: [0, .2], corner: [-.5, 1.1], penalty: [-2.4, -.8], kickoff: [-.45, 0], goalkick: [-1.8, 0], freekick: [-1.6, -.5] }[r.type]; return { x: r.x + d * o[0], z: r.z + Math.sign(r.z || 1) * o[1], exact: true }; }
    if (r.type === 'kickoff') { let x = Math.min(-.8, fx * 40 - 6); const z = fz * W * .85 * d; if (!near && hyp(x, z) < CIRCLE + .5) x = -CIRCLE - .7; if (near && p.a.role === 'CM' || near && p.a.role === 'ST') x = Math.max(x, -9); return { x: x * d, z }; }
    if (r.type === 'penalty') { if (p.gk) return near ? { x: -d * (L - 8), z: 0 } : { x: r.x > 0 ? L - .15 : -L + .15, z: 0 }; const s = Math.sign(r.x), a = -8 + p.i * 1.7 + (near ? 0 : .8); return { x: s * (L - BOX - 1.6 - (p.i % 3) * 1.3), z: a * 1.2 }; }
    if (r.type === 'corner' && !p.gk) { const s = Math.sign(r.x), sz = Math.sign(r.z), order = m.live(p.t).filter(q => q !== r.taker && !q.gk).sort((u, v) => v.a.head - u.a.head).indexOf(p);
      const A = [[5.5, -2.5], [6.5, 1.5], [9.5, -4.5], [10.5, 3.5], [8, 5.5], [17, 0], [20, -9], [30, 6], [36, -5]], D = [[4.8, -2], [5.6, 1.8], [8.7, -4], [9.6, 3.2], [2, 3.4], [7, 5], [16, 1], [14, -8], [11, 9], [24, 0]]; const [ax, az] = (near ? A : D)[Math.min(order, (near ? A : D).length - 1)] || [20, 0]; return { x: s * (L - ax), z: az * sz }; }
    if (r.type === 'freekick' && !near && !p.gk) { const own = -m.dir[p.t] * L, D = hyp(own - r.x, r.z); if (D < 32) { const wall = m.live(p.t).filter(q => !q.gk).sort((u, v) => dist(u, r) - dist(v, r)).slice(0, D < 24 ? 4 : 2), i = wall.indexOf(p); if (i >= 0) { const ux = (own - r.x) / D, uz = -r.z / D, o = (i - (wall.length - 1) / 2) * .62; return { x: r.x + ux * CIRCLE - uz * o, z: r.z + uz * CIRCLE + ux * o, exact: true, face: Math.atan2(-uz, -ux) }; } } }
  }
  const own = m.owner ? m.owner.t : m.target ? m.target.t : m.last?.t ?? 0, att = r ? r.t === p.t : own === p.t, bx = b.x * d, bz = b.z;
  if (p.gk) { const g = -L * d, D = hyp(b.x - g, bz), out = clamp(D * .11, .7, 11); return { x: g + (b.x - g) / D * out, z: clamp(bz / D * out, -5, 5) }; }
  let x = att ? bx * .62 + fx * 27 + 5 : bx * .56 + fx * 23 - 9, z = fz * W * (att ? .84 : .6) * d + bz * (att ? .16 : .34);
  if (/B/.test(p.a.role)) x = Math.min(x, att ? Math.max(-6, bx - 6) : Math.min(bx - 3, 4)); x = clamp(x, -L + (att ? 8 : 5), L - 5);
  if (att && /LB|RB/.test(p.a.role) && Math.sign(bz) === Math.sign(z) && bx > -10) x += 9;
  if (r && !(r.t === p.t)) { const q = hyp(x * d - r.x, z - r.z), min = r.type === 'throwin' ? 2.4 : CIRCLE + .3; if (q < min) { const k = min / (q || 1); return { x: r.x + (x * d - r.x) * k - d * .5, z: r.z + (z - r.z) * k }; } }
  return { x: x * d, z: clamp(z, -W + 1.5, W - 1.5) };
}
// ---------------------------------------------------------------- team level, ten times a second
export function team(m) {
  const b = m.ball, own = m.owner; m.pathA = own ? null : path(b, 3.4, 6, m.wet); m.line = [m.offLine(0), m.offLine(1)];
  for (const p of m.all) { p.job = null; p.mark = null; p.hit = null; }
  if (m.state !== 'play') return; m.chase = [null, null];
  for (const t of [0, 1]) { const xi = m.live(t);
    if (!own) { for (const p of xi) { let h = null; for (const s of m.pathA) { if (Math.abs(s.z) > W + .4 || Math.abs(s.x) > L + .4) break; if (s.y < (p.gk ? 2.2 : 1.25) && eta(m, p, s.x, s.z) <= s.t + .04) { h = s; break; } } if (!h) { const e = m.pathA.at(-1); h = { x: clamp(e.x, -L, L), z: clamp(e.z, -W, W), t: Math.max(e.t, eta(m, p, e.x, e.z)) }; } p.hit = h; }
      const ok = xi.filter(p => !m.off.has(p) && (!p.gk || m.inBox(p.hit.x, p.hit.z, t) && m.backpass !== t || xi.length < 2)), c = ok.sort((u, v) => u.hit.t - (u === m.target ? .5 : 0) - v.hit.t + (v === m.target ? .5 : 0))[0]; m.chase[t] = c; if (c) c.job = 'ball'; const c2 = ok.find(p => p !== c && !p.gk); if (c2 && m.last?.t !== t) c2.job = 'cover'; }
    else if (own.t !== t && !m.hold) { const s = xi.filter(p => !p.gk && !m.busy(p)).map(p => [eta(m, p, own.x + own.vx * .4 - m.dir[t] * .8, own.z + own.vz * .4) + (m.af(p) > -own.x * m.dir[t] * -1 + 1 ? .5 : 0), p]).sort((u, v) => u[0] - v[0]); if (s[0]) s[0][1].job = 'press'; if (s[1]) s[1][1].job = 'cover'; const k = xi.find(p => p.gk), g = -m.dir[t] * L; if (k && hyp(own.x - g, own.z) < 17 && !xi.some(p => !p.gk && Math.abs(p.x - g) < Math.abs(own.x - g) - .5 && Math.abs(p.z - own.z * .6) < 4)) k.job = 'rush'; }
    if (!own || own.t !== t) { const opp = m.live(1 - t).filter(o => !o.gk && o !== own).sort((u, v) => m.af(v) - m.af(u)), free = xi.filter(p => !p.gk && !p.job && !/ST|W/.test(p.a.role)); for (const o of opp) { let bd = 11, bp = null; for (const p of free) if (!p.mark) { const s = shape(m, p), d = hyp(s.x - o.x, s.z - o.z) * .6 + dist(p, o) * .4; if (d < bd) { bd = d; bp = p; } } if (bp) bp.mark = o; } }
  }
}
// ---------------------------------------------------------------- each player, every tick
export function players(m) {
  const b = m.ball, st = m.state;
  for (const p of m.all) { if (p.out) continue; p.face = null; const ai = !(m.ctrl === p && m.human === p.t);
    if (st === 'goal' || st === 'half' || st === 'full' || st === 'pwait') { celebrate(m, p); continue; }
    if (p.gk && st === 'play' && keeperShot(m, p)) continue;
    if (!ai && st === 'play' && !(m.hold && m.owner === p) && !p.gk) { human(m, p); continue; }
    if (st === 'play' && m.owner === p) { if (!p.act?.kind) p.gk && m.hold ? keeperBall(m, p) : carry(m, p); continue; }
    if (st === 'play' && p.job === 'ball') { chase(m, p); continue; }
    const s = shape(m, p); let sp = 4.4, D = hyp(s.x - p.x, s.z - p.z); p.tx = s.x; p.tz = s.z;
    if (st === 'dead') { p.sp = s.exact ? (D > 6 ? 6.5 : 4) : D > 14 ? 6.2 : D > 4 ? 4 : 2; const h = Math.atan2(b.z - p.z, b.x - p.x); p.face = s.face ?? h; if (m.rs?.taker === p) { p.face = m.rs.type === 'throwin' ? Math.atan2(-Math.sign(m.rs.z), p.aimH != null ? Math.cos(p.aimH) : m.dir[p.t] * .6) : Math.atan2(-m.rs.z * .2, m.dir[p.t]); if (p.aimH != null && m.rs.type !== 'throwin') p.face = p.aimH; } continue; }
    p.face = Math.atan2(b.z - p.z, b.x - p.x); const own = m.owner?.t ?? m.target?.t ?? m.last?.t, d = m.dir[p.t];
    if (p.job === 'press' && m.owner) { press(m, p); continue; }
    if (p.job === 'rush' && m.owner) { const o = m.owner; p.tx = o.x - m.dir[p.t] * 1.2; p.tz = o.z * .9; p.sp = 7; if (dist(p, o) < 2.1 && hyp(b.x - p.x, b.z - p.z) < 1.5 && !m.busy(p) && m.rnd() < .06) { if (m.rnd() < .5 + (p.a.gk - 75) * .01) { m.release(); m.gain(p, true); m.start(p, 'catch'); } else { p.think = 1; m.start(p, 'tackle'); } } continue; }
    if (p.job === 'cover') { const g = -d * L, o = m.owner || p.hit || b; const k = clamp(5 / (hyp(g - o.x, o.z) || 1), 0, .6); p.tx = o.x + (g - o.x) * k; p.tz = o.z * (1 - k); p.sp = 6.3; continue; }
    if (p.gk) { p.sp = D > 3 ? 5.5 : 3; continue; }
    if (own === p.t) support(m, p, s); else if (p.mark) { const o = p.mark, g = -d * L, dg = hyp(g - o.x, o.z) || 1, deep = sm(-m.af(p), 5, 38), gap = 1.4 + (1 - deep) * 3 + m.ease * 3 * (m.isAI(p) ? 1 : 0); const mx = o.x + o.vx * .3 + (g - o.x) / dg * gap, mz = o.z + o.vz * .3 - o.z / dg * gap, w = (.35 + .55 * deep) * (m.isAI(p) ? 1 - m.ease * .6 : 1); p.tx = s.x + (mx - s.x) * w; p.tz = s.z + (mz - s.z) * w; }
    D = hyp(p.tx - p.x, p.tz - p.z); p.sp = p.run > 0 ? 9 : D > 9 ? 7.2 : D > 3 ? 5 : 2.4;
    if (!m.owner) air(m, p);
  }
}
function human(m, p) {
  const b = m.ball, i = p.input, own = m.owner === p; if (!m.owner) air(m, p);
  if (i && p === m.target && !m.owner && m.stick != null && Math.cos(Math.atan2(i.z, i.x) - m.stick) > .75) return chase(m, p); // the stick is still held from the pass: the receiver meets the ball until the player steers anew
  if (!i && (p === m.target || (!m.owner && p.job === 'ball'))) return chase(m, p); // no stick: collect the pass
  if (!i) { p.tx = p.x; p.tz = p.z; p.sp = 2; if (!own) p.face = Math.atan2(b.z - p.z, b.x - p.x); return; }
  p.sp = i.sprint && p.sta > .32 ? 9.5 : m.jockey ? 3.2 : 5.4 * (own ? .95 : 1); p.tx = p.x + i.x * 6; p.tz = p.z + i.z * 6; if (m.jockey) p.face = Math.atan2(b.z - p.z, b.x - p.x);
  if (!own && !m.owner && dist(p, b) < 3 && p.hit) { p.tx = p.tx * .4 + (p.x + clamp(p.hit.x - p.x, -6, 6)) * .6; p.tz = p.tz * .4 + (p.z + clamp(p.hit.z - p.z, -6, 6)) * .6; } // small magnet on a loose ball
}
function chase(m, p) { const run = m.lead && p === m.target && hyp(m.ball.vx, m.ball.vz) > 5 && (m.lead.x - p.x) * m.dir[p.t] > 1.5, h = run ? m.lead : p.hit || m.ball, // a through ball: run on to it, do not come back for it
    D = hyp(h.x - p.x, h.z - p.z); p.tx = h.x; p.tz = h.z; const late = (h.t ?? 1) - eta(m, p, h.x, h.z); p.sp = !run && late > .8 && D < 6 ? 4 : 9; if (D < 1.2) p.face = Math.atan2(m.ball.z - p.z, m.ball.x - p.x); if (p.gk && D < 3) p.face = Math.atan2(m.ball.z - p.z, m.ball.x - p.x); air(m, p); }
export function aerial(m, p) { const b = m.ball, gx = m.dir[p.t] * L, toGoal = Math.cos(p.h) * m.dir[p.t]; const s = m.pathA?.find(q => q.t >= .25) || b; return s.y > 1.5 && !(toGoal < -.3 && hyp(gx - p.x, p.z) < 16) ? 'header' : toGoal < -.3 && s.y > .9 ? 'bicycle' : 'volley'; }
function air(m, p) { // jump for a high ball that will be in reach at contact time
  if (p.act || p.gk || m.off.has(p) || !m.pathA) return; const c = ACT.header[1]; const s = m.pathA.find(q => q.t >= c - .02); if (!s) return; const d = hyp(p.x + p.vx * c * .6 - s.x, p.z + p.vz * c * .6 - s.z);
  if (d < .95 && s.y > 1.5 && s.y < 2.55 && m.noTouch?.p !== p) { const rival = m.live(1 - p.t).some(o => dist(o, s) < 2.5); if (rival || m.inBox(p.x, p.z, p.t) || m.af(p) > L - 14 || m.rnd() < .25) { const gx = m.dir[p.t] * L, bk = Math.cos(p.h) * m.dir[p.t] < -.4 && hyp(gx - p.x, p.z) < 13 && !rival && m.rnd() < .25; m.start(p, bk ? 'bicycle' : 'header', { face: m.af(p) > L - 16 ? Math.atan2(-p.z, gx - p.x) : null }); } }
  else if (d < .8 && s.y > .5 && s.y < 1.3 && m.af(p) > L - 19 && Math.abs(p.z) < 11 && m.rnd() < .3) m.start(p, 'volley', { face: Math.atan2(-p.z, m.dir[p.t] * L - p.x) });
}
function press(m, p) {
  const o = m.owner, b = m.ball, g = -m.dir[p.t] * L, D = dist(p, o), gd = hyp(g - o.x, o.z) || 1, goalside = Math.abs(p.x - g) < Math.abs(o.x - g), stand = goalside && D < 3 ? 1.15 : .2;
  p.tx = o.x + o.vx * .35 + (g - o.x) / gd * stand; p.tz = o.z + o.vz * .35 - o.z / gd * stand; p.sp = D < 2.6 && goalside ? Math.max(4.6, hyp(o.vx, o.vz) + 1) : 8.6 - (m.isAI(p) ? m.ease * 4 : 0); p.face = Math.atan2(b.z - p.z, b.x - p.x);
  if (m.busy(p) || p.act) return; const db = hyp(b.x - p.x, b.z - p.z), eager = (m.isAI(p) ? .5 + .5 * m.diff : 1) * (m.inBox(p.x, p.z, p.t) ? .7 : 1); p.think -= DT; if (p.think > 0) return;
  if (db < 1.35) { p.think = .35 + m.rnd() * .5; if (m.rnd() < .62 * eager) m.start(p, 'tackle', { face: p.face }); }
  else if (db < 2.6 && !goalside && hyp(o.vx, o.vz) > 5 && m.rnd() < .035 * eager) { p.think = 1.5; p.h = Math.atan2(b.z + b.vz * .25 - p.z, b.x + b.vx * .25 - p.x); m.start(p, 'slide', { face: p.h }); }
}
function support(m, p, s) { // off the ball in attack: hold shape, find an angle, or run behind
  const d = m.dir[p.t], line = m.line[p.t], fw = /ST|W/.test(p.a.role), o = m.owner; p.run -= DT;
  p.think -= DT; if (p.think <= 0) { p.think = .45 + m.rnd() * .4; p.err = m.rnd(); let best = -1; const c = o || m.ball; for (let k = 0; k < 7; k++) { const a = k * 1.047 + m.rnd(), r = k ? 4.5 + m.rnd() * 3 : 0, x = clamp(s.x + Math.cos(a) * r, -L + 2, L - 2), z = clamp(s.z + Math.sin(a) * r, -W + 2, W - 2); let near = 9; for (const q of m.live(1 - p.t)) near = Math.min(near, hyp(q.x - x, q.z - z)); for (const q of m.live(p.t)) if (q !== p) near = Math.min(near, hyp(q.x - x, q.z - z) * .7); const v = lane(m, p.t, c.x, c.z, x, z) * .6 + near / 9 + (k ? 0 : .12); if (v > best) { best = v; p.sx = x - s.x; p.sz = z - s.z; } }
    if (p.run <= 0 && o && o !== p && o.t === p.t && m.af(p) > line - 9 && m.af(p) < line + .4 && dist(p, o) < 38 && m.rnd() < (fw ? .24 : /M/.test(p.a.role) ? .07 : .01) * (m.pressure(o) < .7 ? 1.3 : .4)) p.run = 1.6 + m.rnd() * 1.2; }
  p.tx = clamp(s.x + (p.sx || 0), -L + 1, L - 1); p.tz = clamp(s.z + (p.sz || 0), -W + 1, W - 1);
  const lim = line - .5 + (p.err > .72 ? 1.7 : 0); // some runs are mistimed: that is where offsides come from
  if (p.run > 0) { const ax = m.af(p); if (ax < lim - .2 || m.target === p || !m.owner) { p.tx = d * Math.min(L - 5, ax + 12); p.tz = p.z * .82; } else { p.tx = d * (lim - .3); p.tz = p.z + Math.sign(p.z || 1) * -3; } if (m.owner?.t !== p.t && m.target?.t !== p.t) p.run = 0; } else if (p.tx * d > lim) p.tx = d * lim;
  if (m.af(m.ball) > L - 24 && Math.abs(m.ball.z) > 13 && fw && m.owner?.t === p.t) { p.tx = d * Math.min(L - 6 - p.err * 5, Math.max(lim, m.ball.x * d - .5)); p.tz = -Math.sign(m.ball.z) * (p.a.role === 'ST' ? -1.5 : 5) + (p.err - .5) * 4; p.run = Math.max(p.run, .3); }
}
// ---------------------------------------------------------------- on the ball
function options(m, p, from = m.ball) { const out = []; const line = m.offLine(p.t), risk = .011 + .05 * Math.exp(-(m.af(p) + L) / 14);
  for (const q of m.live(p.t)) { if (q === p) continue; const D = dist(q, p); if (D < 4 || D > 58) continue; const off = m.isOff(q, line + (q.err > .72 ? 1.8 : 0)); if (off) continue;
    const bk = q.gk ? .5 : 1, op = open(m, q); const v = threat(m.af(q), q.z) * (.65 + .6 * op) * bk;
    if (D < 34) { const s = lane(m, p.t, from.x, from.z, q.x + q.vx * D / 15, q.z + q.vz * D / 15) * (1 - D * .004); out.push({ q, kind: 'pass', s, ev: s * v - (1 - s) * risk }); }
    if (D > 17 && !q.gk) { const s = lane(m, p.t, from.x, from.z, q.x + q.vx * 1.3, q.z + q.vz * 1.3, true) * (.72 - D * .003); out.push({ q, kind: 'lob', s, ev: s * v - (1 - s) * risk * .6 - .002 }); }
    if (q.run > 0 && D < 32) { const lx = q.x + m.dir[p.t] * 8, s = lane(m, p.t, from.x, from.z, lx, q.z) * .85; out.push({ q, kind: 'through', s, ev: s * threat(Math.min(L - 6, m.af(q) + 8), q.z) * 1.35 - (1 - s) * risk }); } }
  return out; }
function shoot(m, p, extra = {}) { const k = m.teams[1 - p.t].xi[0], gx = m.dir[p.t] * L, far = Math.sign(-(k.z) || 1), side = m.rnd() < .72 ? far : -far, D = hyp(gx - p.x, p.z); m.kick(p, 'shot', { aim: { x: gx, y: .3 + m.rnd() ** 1.5 * 1.8, z: side * (2.2 + m.rnd() * 1.15) }, speed: clamp(21 + D * .25 + m.rnd() * 4, 20, 31), curl: -side * m.dir[p.t] * m.rnd() * 25, ...extra }); }
function carry(m, p) {
  const d = m.dir[p.t], pr = m.pressure(p), diff = m.isAI(p) ? m.diff : 1; p.think -= DT;
  if (p.think <= 0) { p.think = .2 + m.rnd() * .16 + (1 - diff) * .08; const n = () => 1 + (m.rnd() + m.rnd() - 1) * (.35 + (1 - diff) * .3), here = threat(m.af(p), p.z), D = hyp(L - m.af(p), p.z);
    let best = { ev: -1 }; if (D < 31 && m.af(p) < L - .5) { const g = xg(m, p, m.ball.x, m.ball.z); if (g > .035) best = { kind: 'shot', ev: (g * 1.05 + .006) * n() }; }
    for (const o of options(m, p)) { const e = o.ev * n() + (pr > .5 ? .004 : 0) + (p.own > 2.2 ? .004 : 0); if (e > best.ev) best = { ...o, ev: e }; }
    if (m.af(p) > L - 22 && Math.abs(p.z) > 11) { const q = crossTarget(m, p); if (q) { const e = (.018 + .05 * open(m, q)) * n(); if (e > best.ev) best = { kind: 'cross', q, ev: e }; } }
    let go = null, gb = -1; for (let k = 0; k < 9; k++) { const a = (d > 0 ? 0 : Math.PI) + (k - 4) * .55, x = p.x + Math.cos(a) * 6, z = p.z + Math.sin(a) * 6; if (Math.abs(z) > W - 1 || Math.abs(x) > L - 1.5) continue; let near = 9; for (const o of m.live(1 - p.t)) { near = Math.min(near, hyp(o.x + o.vx * .4 - x, o.z + o.vz * .4 - z), hyp(o.x - (p.x + x) / 2, o.z - (p.z + z) / 2) + .8); } const s = sm(near, .8, 5.5), e = (s * threat(x * d, z) * 1.02 - (1 - s) * .016) * (1 + (m.rnd() - .5) * .1); if (e > gb) { gb = e; go = { x, z, s }; } }
    if (pr > .4 && Math.abs(p.z) > W - 11 && m.af(p) < 20 && best.ev < .012 && m.rnd() < .5) return m.kick(p, 'pass', { aim: { x: p.x + d * 14, z: Math.sign(p.z) * (W + 6) }, out: true });
    if (m.af(p) < -L + 24 && pr > .75 && best.ev < .002) return m.kick(p, 'clear', { aim: { x: d * L, z: p.z } });
    if (best.ev > gb * (p.own < .5 ? 1.35 : 1.02) && p.own > .12) { if (best.kind === 'shot') return shoot(m, p); if (best.q) return m.kick(p, best.kind, { mate: best.q, curl: best.kind === 'cross' ? Math.sign(p.z) * -d * 18 : 0 }); }
    p.plan = go || { x: p.x, z: p.z * .8, s: .3 }; }
  const g = p.plan || { x: p.x + d * 4, z: p.z, s: 1 }; const k = hyp(g.x - p.x, g.z - p.z) || 1; p.tx = p.x + (g.x - p.x) / k * 5; p.tz = p.z + (g.z - p.z) / k * 5; p.sp = g.s > .85 && m.af(p) > -10 ? 7.6 : pr > .6 ? 4.6 : 5.6;
}
export function crossTarget(m, p) { let best = null, bv = 0; for (const q of m.live(p.t)) { if (q === p || q.gk || m.af(q) < L - 19 || Math.abs(q.z) > 12 || m.isOff(q)) continue; const v = .4 + open(m, q) + q.a.head * .006 + m.rnd() * .5 - (L - m.af(q)) * .02; if (v > bv) { bv = v; best = q; } } return best; }
export function headTarget(m, p) { let best = null, bv = .3; for (const q of m.live(p.t)) { const D = dist(p, q); if (q === p || D < 4 || D > 22 || m.isOff(q)) continue; const v = open(m, q) + (m.af(q) - m.af(p)) * .01; if (v > bv) { bv = v; best = q; } } return best; }
export function pickMate(m, p, h, max, pw = 0, kind) { // the team-mate nearest to the stick direction; a longer press looks further
  let best = null, bv = -9; const wantD = 8 + pw * (max - 8); for (const q of m.live(p.t)) { if (q === p) continue; const D = dist(p, q); if (D > max + 6 || D < 2) continue; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(q.z - p.z, q.x - p.x) - h), Math.cos(Math.atan2(q.z - p.z, q.x - p.x) - h))); if (a > .8) continue; const v = 1.6 - a * 2.4 - Math.abs(D - wantD) * (pw > .2 ? .028 : .014) + .75 * lane(m, p.t, p.x, p.z, q.x, q.z, kind === 'lob') + (kind === 'through' && q.run > 0 ? .4 : 0) - (q.gk ? .4 : 0); if (v > bv) { bv = v; best = q; } } return best; }
export function reach(m, p) { const b = m.owner || m.ball, g = m.dir[p.t] * L; return p.hit && !m.owner ? p.hit.t : eta(m, p, b.x + b.vx * .4, b.z + b.vz * .4) + (Math.abs(p.x + g) > Math.abs(b.x + g) + 1 ? .6 : 0); } // seconds to the ball, longer when beaten
export function bestSwitch(m, t, not) { // least time to the ball, goal-side preferred; never the keeper
  const s = m.live(t).filter(p => !p.gk && p !== not).map(p => [reach(m, p), p]).sort((x, y) => x[0] - y[0]); return s[0]?.[1]; }
// ---------------------------------------------------------------- goalkeepers
function keeperShot(m, k) {
  const b = m.ball, d = m.dir[k.t], v = hyp(b.vx, b.vz); if (k.act?.n.startsWith('dive')) return true; if (m.owner || b.vx * d > -6 || v < 8 || m.last?.t === k.t && !m.shot) return false;
  const since = m.shot ? m.t - m.shot.at : 1, pen = m.pens || m.shot && m.shot.xg > .7, react = pen ? .05 : .17 + (100 - k.a.gk) * .004 + (m.isAI(k) ? (1 - m.diff) * .08 : 0); if (since < react) { k.tx = k.x; k.tz = k.z; k.sp = 1; k.face = Math.atan2(b.z - k.z, b.x - k.x); return true; }
  const s = m.pathA?.length ? m.pathA : path(b, 2, 3), tc = (k.x + d * .1 - b.x) / b.vx; if (tc < 0 || tc > 1.6) return false; const zc = b.z + b.vz * tc, y = (s.find(q => q.t >= tc) || s.at(-1)).y; if (Math.abs(zc) > GOAL_W + 1.3 || y > 2.9) return false;
  k.face = Math.atan2(b.z - k.z, b.x - k.x); let dz = zc - k.z; if (pen && !k.guess) { k.guess = m.rnd() < .46 ? 1 : -1; } if (pen) { if (k.input && m.ctrl === k) dz = Math.sign(k.input.z || 1) * 2.4; else if (k.guess < 0) dz = Math.abs(dz) < 1 ? 2 : -dz; } else k.guess = 0;
  k.tx = k.x; k.tz = zc; k.sp = 5; if (Math.abs(dz) < .7) return true; const need = Math.max(0, Math.abs(dz) - 1.35); if (tc < Math.max(.42, need / 4 + .1) || need > 1) { k.guess = 0; const n = y > 1.05 ? 'dive_high' : 'dive_low'; m.start(k, n, { v: Math.sign(dz) * clamp(need / Math.max(.12, Math.min(tc, .55)) + .5, .5, 4.4 + k.a.gk * .012), face: d > 0 ? 0 : Math.PI, mirror: Math.sign(dz) * d > 0 }); k.h = d > 0 ? 0 : Math.PI; }
  return true;
}
function keeperBall(m, k) { // holding it: wait, then give it to someone
  const d = m.dir[k.t]; k.tx = clamp(k.x + d * 3, -L + 2, L - 2); if (Math.abs(k.x + d * L) > 11) k.tx = k.x; k.tz = k.z; k.sp = 2; k.face = d > 0 ? 0 : Math.PI; if (k.own < 1.6 + k.err * 1.6) return; const o = options(m, k).filter(o => o.kind === 'pass' && o.s > .8 && dist(o.q, k) > 9).sort((a, b) => b.s - a.s + (m.rnd() - .5) * .3)[0]; if (o && m.rnd() < .7) return m.kick(k, 'gkthrow', { mate: o.q }); const t = m.live(k.t).filter(q => /ST|W|M/.test(q.a.role)).sort((a, b) => m.af(b) - m.af(a) + (m.rnd() - .5) * 20)[0]; m.kick(k, 'long', { mate: t }); }
// ---------------------------------------------------------------- set pieces taken by the computer
export function takeRestart(m, r) {
  const k = r.taker, d = m.dir[k.t], O = options(m, k, r).filter(o => o.kind !== 'through').sort((a, b) => b.ev - a.ev), D = hyp(d * L - r.x, r.z);
  if (r.type === 'throwin') { const c = m.live(k.t).filter(q => q !== k && !q.gk && dist(q, k) < 24 && dist(q, k) > 3).map(q => [lane(m, k.t, k.x, k.z, q.x, q.z) + open(m, q) * .8 + (m.af(q) - m.af(k)) * .012 + m.rnd() * .3, q]).sort((a, b) => b[0] - a[0])[0]; return m.kick(k, 'throwin', c ? { mate: c[1] } : { aim: { x: k.x + d * 9, z: k.z * .7 } }); }
  if (r.type === 'penalty') { const s = m.rnd() < .5 ? -1 : 1; return m.kick(k, 'shot', { pen: true, aim: { x: d * L, y: .3 + m.rnd() * 1.6, z: s * (2 + m.rnd() * 1.3) }, speed: 23 + m.rnd() * 5 }); }
  if (r.type === 'freekick' && D < 29 && Math.abs(r.z) < 17) { const s = m.rnd() < .5 ? -1 : 1; return m.kick(k, 'shot', { aim: { x: d * L, y: 1.5 + m.rnd() * .7, z: s * 2.9 }, speed: 21 + m.rnd() * 3, curl: -s * d * 45, err: 1.15 }); }
  if (r.type === 'corner' || r.type === 'freekick' && D < 42 && Math.abs(r.z) > 12) { const q = crossTarget(m, k); if (q) return m.kick(k, 'cross', { mate: q, curl: Math.sign(r.z) * -d * 25 }); }
  if (r.type === 'kickoff') { const q = m.live(k.t).filter(q => /M/.test(q.a.role)).sort((a, b) => dist(a, k) - dist(b, k))[0]; return m.kick(k, 'pass', { mate: q }); }
  if (r.type === 'goalkick' && m.rnd() < .5 || !O.length || O[0].s < .5) { const q = m.live(k.t).filter(q => /ST|W|M/.test(q.a.role) && dist(q, k) < 58).sort((a, b) => open(m, b) - open(m, a))[0]; if (q) return m.kick(k, 'long', { mate: q }); }
  const o = O[0]; if (o) m.kick(k, o.kind, { mate: o.q }); else m.kick(k, 'clear', { aim: { x: d * L, z: 0 } });
}
function celebrate(m, p) {
  const s = m.scorer, b = m.ball; p.sp = 1.8; if (m.state !== 'goal' || !s) { p.tx = p.x; p.tz = p.z; p.face = Math.atan2(-p.z, -p.x); return; }
  if (p === s) { const cx = m.dir[p.t] * (L - 4), cz = Math.sign(p.z || 1) * (W - 5), D = hyp(cx - p.x, cz - p.z); p.tx = cx; p.tz = cz; p.sp = D > 1.5 ? 7 : 1; if (m.gt > .6 && !p.act && (D < 3 || m.gt > 3)) m.start(p, m.gt < 3.4 && p.a.look.hair % 2 ? 'backflip' : 'cheer'); }
  else if (p.t === s.t && !p.gk) { const a = p.i * 1.3; p.tx = s.x + Math.cos(a) * 2.4; p.tz = clamp(s.z + Math.sin(a) * 2.4, -W, W); p.sp = 6.2; if (dist(p, s) < 3.4 && !p.act && m.gt > 1.5) m.start(p, 'cheer'); } else { p.tx = p.x * .97; p.tz = p.z; p.sp = 1.4; }
}
export function referee(m) { const r = m.ref, b = m.ball; let tx = b.x * .85 - Math.sign(b.x || 1) * 5, tz = b.z * .6 + 9 * (b.z > 0 ? -1 : 1); if (r.act && r.at) { tx = r.at.x - 1.6; tz = r.at.z + 1; } if (m.rs?.type === 'penalty') { tx = m.rs.x + Math.sign(m.rs.x) * 1.5; tz = 9; } if (hyp(tx - b.x, tz - b.z) < 5 && !r.act) tz += 5; const dx = tx - r.x, dz = tz - r.z, D = hyp(dx, dz), sp = Math.min(D > 12 ? 7 : D > 4 ? 4.5 : D * .9, 7), k = Math.min(1, DT * 4); r.vx += ((D ? dx / D * sp : 0) - r.vx) * k; r.vz += ((D ? dz / D * sp : 0) - r.vz) * k; r.x += r.vx * DT; r.z += r.vz * DT; const s = hyp(r.vx, r.vz), w = s > 1 ? Math.atan2(r.vz, r.vx) : Math.atan2(b.z - r.z, b.x - r.x); r.h += Math.atan2(Math.sin(w - r.h), Math.cos(w - r.h)) * Math.min(1, DT * 6); }
