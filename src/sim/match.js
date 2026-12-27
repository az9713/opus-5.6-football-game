// The match: players, ball control, rules, set pieces. No drawing here, so Node can run it. Decisions live in ai.js.
import { R, L, W, GOAL_W, GOAL_H, DT, newBall, step, path, solve, groundSpeed } from './ball.js';
import { FORM, squad } from './data.js';
import * as AI from './ai.js';
export const BOX = 16.5, BOX_W = 20.16, CIRCLE = 9.15, SPOT = 11;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, dist = (a, b) => hyp(a.x - b.x, a.z - b.z);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// action: total seconds, seconds until contact, seconds the legs are busy
export const ACT = { pass: [.75, .14, .32], shot: [1, .24, .55], cross: [.95, .22, .5], header: [.95, .3, .8], volley: [1, .28, .8], bicycle: [2.3, .42, 2.2], slide: [1.6, .12, 1.45], tackle: [.7, .13, .45], throwin: [1.1, .5, .9], tumble: [2.4, 9, 2.3], stumble: [.9, 9, .6], catch: [.8, .15, .5], dive_high: [2.1, .1, 2], dive_low: [2.1, .1, 1.9], card: [1.9, 9, 1.9], cheer: [4, 9, 0], backflip: [1.35, 9, 1.35], throw: [.9, .3, .7] };

export class Match {
  constructor({ clubs, seed = 1, halfMin = 4, diff = 1, human = -1, mustWin = false, wet = 0, auto = false }) {
    Object.assign(this, { auto, lock: 0, clubs, halfLen: halfMin * 60, diff, human, mustWin, wet, rnd: rng(seed), t: 0, tick: 0, half: 1, clock: 0, added: 0, state: 'dead', score: [0, 0], ball: newBall(), owner: null, hold: false, last: null, events: [], off: new Set(), pens: null, noTouch: null, target: null, ctrl: null, adv: null, ways: [], line: [0, 0] });
    this.dir = [1, -1]; this.kick1 = this.rnd() < .5 ? 0 : 1;
    this.stats = [0, 1].map(() => ({ shots: 0, on: 0, pass: 0, done: 0, corners: 0, fouls: 0, offs: 0, yellow: 0, red: 0, saves: 0, poss: 0, xg: 0, throws: 0, tackles: 0 }));
    this.teams = clubs.map((c, t) => { const s = squad(c, this.rnd); return { club: c, t, bench: s.bench, subs: 0, form: FORM[c.form], xi: s.xi.map((a, i) => this.mk(a, t, i)) }; });
    this.all = [...this.teams[0].xi, ...this.teams[1].xi]; this.goals = [];
    this.ref = { x: 0, z: 8, vx: 0, vz: 0, h: 0, act: null };
    this.restart('kickoff', this.kick1, 0, 0); this.place();
  }
  mk(a, t, i) { return { a, t, i, id: t * 11 + i, gk: i === 0, x: 0, z: 0, vx: 0, vz: 0, h: 0, sta: 1, yellow: 0, out: false, act: null, tx: 0, tz: 0, sp: 5, think: this.rnd() * .3, run: 0, plan: null, buf: null, own: 0, err: this.rnd() }; }
  // ---- small helpers
  ev(type, o = {}) { this.events.push({ type, t: this.t, clock: this.clock, ...o }); }
  live(t) { return this.teams[t].xi.filter(p => !p.out); }
  af(p) { return p.x * this.dir[p.t]; } // distance up the pitch, own goal = -52.5
  vmax(p) { return (6.7 + (p.a.pace - 60) * .055) * (.86 + .14 * p.sta) * (this.isAI(p) ? .94 + .045 * this.diff - .1 * this.ease : 1); }
  get ease() { return Math.max(0, 1 - this.diff) * 1.5; } // how far below Professional: slower legs, looser marking, heavier touches
  isAI(p) { return this.human < 0 || p.t !== this.human; }
  busy(p) { return p.act && p.act.t < ACT[p.act.n][2]; }
  start(p, n, o = {}) { p.act = { n, t: 0, done: false, ...o }; return p.act; }
  inBox(x, z, t) { return x * this.dir[t] < -(L - BOX) && Math.abs(z) < BOX_W; } // t's own penalty area
  pressure(p) { let m = 9; for (const o of this.live(1 - p.t)) m = Math.min(m, dist(o, p)); return clamp((3.2 - m) / 3, 0, 1); }
  // ---- offside: judged at the moment the ball is played (Law 11)
  offLine(t) { const d = this.dir[t], xs = this.live(1 - t).map(p => p.x * d).sort((a, b) => b - a); return Math.max(xs[1] ?? L, this.ball.x * d, 0); }
  isOff(p, line = this.offLine(p.t)) { return this.af(p) > line + .05; }
  snapOff(t, by, exempt) { this.off.clear(); if (exempt) return; const l = this.offLine(t); for (const p of this.live(t)) if (p !== by && this.isOff(p, l)) this.off.add(p); }
  // ---- main step
  step(input) {
    this.t += DT; this.tick++; const b = this.ball;
    if (this.state === 'full') return;
    for (const p of this.all) if (p.act) { p.act.t += DT; if (p.act.t > ACT[p.act.n][0]) p.act = null; }
    if (this.ref.act && (this.ref.act.t += DT) > 1.9) this.ref.act = null;
    if (this.state === 'play') this.clock += DT * this.rate;
    if (this.tick % 6 === 0) AI.team(this);
    if (this.human >= 0) this.control(input || {});
    AI.players(this);
    this.move(); this.acts();
    if (this.owner) this.dribble(); else { const px = b.x; step(b, DT, (k, v) => this.ev(k, { v, x: b.x, z: b.z }), this.wet); this.px = px; }
    if (this.state === 'play') { if (!this.owner) this.touch(); this.keeperPlane(); this.lines(); this.stats[this.owner ? this.owner.t : this.last?.t ?? 0].poss += DT; if (this.adv) this.advantage(); this.periods(); }
    else this.dead();
    AI.referee(this);
  }
  get rate() { return 45 * 60 / this.halfLen; }
  // ---- movement: limited acceleration, limited turning, no overlap
  move() {
    for (const p of this.all) {
      if (p.out) { if (Math.abs(p.z) < W + 4) p.z += 2.2 * DT * (p.z < 0 ? -1 : 1); continue; }
      const own = this.owner === p; let dx = p.tx - p.x, dz = p.tz - p.z, d = hyp(dx, dz), sp = Math.min(p.sp, this.vmax(p), d * 3), a = own ? 9.5 : 11.5;
      if (this.busy(p)) { const n = p.act.n;
        if (n === 'slide') { const k = p.act.t < .55 ? 7.6 * (1 - p.act.t * .9) : 0; p.vx = Math.cos(p.h) * k; p.vz = Math.sin(p.h) * k; p.x += p.vx * DT; p.z += p.vz * DT; continue; }
        if (n.startsWith('dive')) { const k = p.act.t < .55 ? 1 : p.act.t < .8 ? .35 : 0; p.vx = 0; p.vz = p.act.v * k; p.z += p.vz * DT; continue; }
        sp *= /tumble|throwin|bicycle|catch|card/.test(n) ? 0 : .45; a = 7; }
      const wx = d > .02 ? dx / d * sp : 0, wz = d > .02 ? dz / d * sp : 0, ex = wx - p.vx, ez = wz - p.vz, e = hyp(ex, ez), m = Math.min(e, a * DT);
      if (e > 1e-6) { p.vx += ex / e * m; p.vz += ez / e * m; }
      p.x += p.vx * DT; p.z += p.vz * DT;
      const s = hyp(p.vx, p.vz); p.sta = clamp(p.sta - (s > 6.3 ? 2.1e-5 : s > 3 ? 6e-6 : -1e-5) * this.rate / 10, .3, 1);
      let want = p.face != null && s < 5.2 ? p.face : s > .5 ? Math.atan2(p.vz, p.vx) : p.face ?? p.h;
      if (p.act?.face != null) want = p.act.face;
      p.h = wrap(p.h + clamp(wrap(want - p.h), -(own ? 7.5 : 10) * DT, (own ? 7.5 : 10) * DT));
    }
    for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) { const p = this.all[i], q = this.all[j]; if (p.out || q.out) continue; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d < .62 && d > 1e-4) { const k = (.62 - d) / d * .5; p.x -= dx * k; p.z -= dz * k; q.x += dx * k; q.z += dz * k; } }
  }
  // ---- the ball at a player's feet: pushed ahead in touches, never welded
  dribble() {
    const p = this.owner, b = this.ball; p.own += DT; let tx, tz, ty = R;
    if (this.hold) { tx = p.x + Math.cos(p.h) * .34; tz = p.z + Math.sin(p.h) * .34; ty = 1.22; }
    else { const s = hyp(p.vx, p.vz), touch = .5 + .5 * Math.cos(p.own * (4.5 + s * .7)), k = .42 + s * .035 + touch * s * (.045 + (100 - p.a.touch) * .0012); tx = p.x + Math.cos(p.h) * k; tz = p.z + Math.sin(p.h) * k; }
    const f = Math.min(1, DT * (this.hold ? 14 : 11)), ox = b.x, oz = b.z;
    b.x += (tx - b.x) * f + p.vx * DT * (1 - f); b.z += (tz - b.z) * f + p.vz * DT * (1 - f); b.y += (ty - b.y) * Math.min(1, DT * 14);
    b.vx = (b.x - ox) / DT; b.vz = (b.z - oz) / DT; b.vy = 0; b.wx = b.vz / R; b.wz = -b.vx / R; b.wy = 0;
    if (!this.hold && hyp(b.x - p.x, b.z - p.z) > 1.7) this.release();
  }
  release() { this.owner = null; this.hold = false; }
  gain(p, hands = false) {
    const prev = this.last; if (this.off.has(p)) return this.offside(p);
    if (prev && this.passing && prev.t === this.passing.t) { if (p.t === prev.t && p !== prev) this.stats[p.t].done++; }
    this.passing = null; this.owner = p; this.hold = hands; this.last = p; p.own = 0; this.target = null; this.shot = null; this.off.clear(); p.think = .12 + this.rnd() * .2;
    if (this.human === p.t && !p.gk) this.ctrl = p; this.ev('trap', { p });
    if (p.buf && this.t - p.buf.at < .7) { const f = p.buf; p.buf = null; this.humanKick(p, f.kind, f.power, f.dx, f.dz, f.to); }
  }
  // ---- loose ball: who can trap, block or be hit by it
  touch() {
    const b = this.ball, v = hyp(b.vx, b.vy, b.vz); let best = null, bd = 9; if (this.target && this.off.has(this.target) && this.t > this.noTouch.until) return this.offside(this.target); // they go for the ball: flag up
    for (const p of this.all) {
      if (p.out || (this.noTouch && this.noTouch.p === p && this.t < this.noTouch.until)) continue; if (p.act && /slide|tumble|dive|header|volley|bicycle/.test(p.act.n)) continue;
      const d = hyp(b.x - p.x, b.z - p.z), reach = p === this.target ? 1 : .8; if (d < reach && b.y < 1.45 && d < bd) { best = p; bd = d; }
    }
    if (!best) return; const p = best, rel = hyp(b.vx - p.vx, b.vz - p.vz, b.vy);
    if (p.gk && this.inBox(b.x, b.z, p.t) && !(this.backpass === p.t)) { if (this.shot && this.shot.t !== p.t) return this.save(p, v); if (rel < 24) { this.start(p, 'catch'); return this.gain(p, true); } }
    if (this.off.has(p)) return this.offside(p);
    const skill = 8 + p.a.touch * .13 + (p === this.target ? 5 : 0) - (this.isAI(p) ? (1 - this.diff) * 2 + this.ease * 5 : 0);
    if (rel < skill && b.y < 1.25) return this.gain(p);
    if (bd > .5) return; // too quick to control: it hits the body and drops
    const nx = (b.x - p.x) / (bd || 1), nz = (b.z - p.z) / (bd || 1), vn = b.vx * nx + b.vz * nz; if (vn >= 0) return;
    b.vx = (b.vx - 1.5 * vn * nx) * .55; b.vz = (b.vz - 1.5 * vn * nz) * .55; b.vy = Math.abs(b.vy) * .3 + this.rnd() * 2; this.last = p; this.noTouch = { p, until: this.t + .25 }; if (this.shot) { this.shot.block = true; } this.passing = null; this.off.clear(); this.ev('block', { p, v });
  }
  // ---- kicking
  kick(p, kind, o = {}) { // starts the swing; the ball leaves at the contact time
    const act = kind === 'shot' || kind === 'clear' ? 'shot' : kind === 'cross' || kind === 'lob' || kind === 'long' ? 'cross' : kind === 'throwin' ? 'throwin' : this.hold ? (kind === 'gkthrow' ? 'throw' : 'cross') : 'pass';
    const tgt = o.mate || o.aim; const face = tgt ? Math.atan2(tgt.z - p.z, (tgt.x ?? 0) - p.x) : p.h;
    this.start(p, act, { kind, o, face, mirror: !!p.a.look.left });
  }
  aimPass(p, mate, kind, lead) {
    const b = this.ball; let tx = mate.x, tz = mate.z, T = 1, v = 10; const d1 = this.dir[p.t];
    for (let k = 0; k < 4; k++) {
      const d = hyp(tx - b.x, tz - b.z); if (kind === 'pass' || kind === 'through') { const g = groundSpeed(d, kind === 'pass' ? 6.5 : 5); v = g.v; T = g.t; } else T = .55 + d * .034;
      const mvx = mate.vx * .85, mvz = mate.vz * .85, lx = kind === 'through' || lead ? d1 * (3 + T * 3.4) : 0; tx = clamp(mate.x + mvx * T + lx, -L + 1, L - 1.5); tz = clamp(mate.z + mvz * T + (lx ? -Math.sign(mate.z) * Math.min(2, Math.abs(mate.z) * .1) : 0), -W + .8, W - .8);
    } return { tx, tz, T, v };
  }
  strike(p) { // contact
    const { kind, o } = p.act, b = this.ball, r = () => (this.rnd() + this.rnd() + this.rnd() - 1.5) / 1.5, pr = this.pressure(p), st = this.stats[p.t], free = this.state !== 'play';
    if (kind === 'throwin' || this.hold) { b.x = p.x + Math.cos(p.h) * .35; b.z = p.z + Math.sin(p.h) * .35; b.y = kind === 'throwin' ? 2.05 : 1; }
    this.release(); this.last = p; this.noTouch = { p, until: this.t + .45 }; this.backpass = null; this.shot = null; this.passing = null; let ex = kind === 'throwin' || (free && /goalkick|corner/.test(this.rs?.type));
    this.snapOff(p.t, p, ex);
    const seterr = s => { const c = Math.cos(s), n = Math.sin(s), x = b.vx; b.vx = x * c - b.vz * n; b.vz = x * n + b.vz * c; };
    const ai = this.isAI(p) ? (2 - this.diff) * .012 + this.ease * .05 : 0;
    if (kind === 'shot') {
      const a = o.aim, d = hyp(a.x - b.x, a.z - b.z), sp = o.speed ?? 25, T = d / sp * 1.1, curl = o.curl ?? 0; Object.assign(b, solve(b, a.x, a.y, a.z, T, { wy: curl }, this.wet));
      const e = (o.pen ? .012 : .048 + (100 - p.a.shot) * .0026 + pr * .05 + ai) * (o.err ?? 1); seterr(r() * e * 2.3); b.vy += r() * e * sp * 1.25; const xg = o.pen ? .76 : AI.xg(this, p, b.x, b.z); st.shots++; st.xg += xg;
      const cz = b.z + b.vz * (a.x - b.x) / b.vx; this.shot = { t: p.t, p, at: this.t, xg, z: cz, x: b.x }; this.ev('shot', { p, v: sp, xg });
    } else if (kind === 'clear') { const d = this.dir[p.t], z = clamp(p.z + r() * 14 + Math.sign(p.z || 1) * 8, -W + 2, W - 2); Object.assign(b, solve(b, clamp(p.x + d * 38, -L + 4, L - 4), R, z, 2.2, {}, this.wet)); this.ev('kick', { p, v: 22 }); }
    else {
      let q = o.mate, A; const lob = !/pass|through/.test(kind); st.pass++; this.passing = { t: p.t }; if (kind === 'throwin') st.throws++;
      if (q) A = this.aimPass(p, q, kind, o.lead); else { A = { tx: clamp(o.aim.x, -L - 3, L + 3), tz: clamp(o.aim.z, -W - 6, W + 6) }; const d = hyp(A.tx - b.x, A.tz - b.z), g = groundSpeed(d, 6); A.v = g.v; A.T = lob ? .55 + d * .034 : g.t; }
      const e = .016 + (100 - p.a.pass) * .0018 + pr * .05 + ai;
      if (kind === 'throwin' || kind === 'gkthrow') { const d = Math.min(26, hyp(A.tx - b.x, A.tz - b.z)); Object.assign(b, solve(b, A.tx, .3, A.tz, .35 + d * .045, {}, this.wet)); }
      else if (lob) { Object.assign(b, solve(b, A.tx, kind === 'cross' ? 1.9 : R, A.tz, A.T, { wy: o.curl ?? 0 }, this.wet)); seterr(r() * e * 1.8); b.vy *= 1 + r() * e * 2; }
      else { const d = hyp(A.tx - b.x, A.tz - b.z) || 1, v = Math.min(27, A.v * (1 + r() * .08)); b.vx = (A.tx - b.x) / d * v; b.vz = (A.tz - b.z) / d * v; b.vy = v > 14 ? .5 : 0; b.y = Math.max(R, b.y); seterr(r() * e * 2.4); }
      this.target = q || null; this.lead = q && kind === 'through' ? { x: A.tx, z: A.tz } : null; if (q && this.human === p.t && !q.gk) this.ctrl = q; if (q?.gk && kind !== 'throwin') this.backpass = p.t; this.ev(lob ? 'kick' : 'pass', { p, v: hyp(b.vx, b.vy, b.vz), to: q });
    }
    if (free) { this.state = 'play'; this.rs = null; }
  }
  headBall(p, volley) {
    const b = this.ball, d = this.dir[p.t], gx = d * L, dg = hyp(gx - b.x, b.z), att = this.af(p) > L - (volley ? 26 : 15) && Math.abs(b.z) < 14, r = () => this.rnd() - .5, st = this.stats[p.t]; const was = this.last;
    if (this.off.has(p)) return this.offside(p); if (this.passing && was?.t === p.t) st.done++; this.passing = null; this.shot = null; this.last = p; this.noTouch = { p, until: this.t + .5 }; this.backpass = null; this.snapOff(p.t, p);
    if (att) { const sp = volley ? 23 + this.rnd() * 5 : 13 + p.a.head * .05, sk = (volley ? p.a.shot : p.a.head), T = dg / sp * 1.05, az = (this.rnd() < .5 ? -1 : 1) * (1.4 + this.rnd() * 1.9); Object.assign(b, solve(b, gx, .4 + this.rnd() * 1.6, az, T)); const e = .06 + (100 - sk) * .003; b.vx *= 1; b.vz += r() * e * sp * 2; b.vy += r() * e * sp * 1.8; const xg = AI.xg(this, p, b.x, b.z) * .6; st.shots++; st.xg += xg; this.shot = { t: p.t, p, at: this.t, xg, z: b.z + b.vz * (gx - b.x) / (b.vx || 1), x: b.x, head: !volley }; this.ev('shot', { p, v: sp, xg, head: !volley }); }
    else { const m = AI.headTarget(this, p); st.pass += m ? 1 : 0; if (m) { this.passing = { t: p.t }; this.target = m; Object.assign(b, solve(b, m.x + m.vx * .8, .4, m.z + m.vz * .8, .5 + dist(p, m) * .05)); if (m.gk) this.backpass = null; } else Object.assign(b, solve(b, clamp(p.x + d * 20, -L, L), R, clamp(p.z + r() * 20, -W, W), 1.5)); b.vx += r() * 2; b.vz += r() * 2; this.ev('head', { p }); }
  }
  acts() { // things that happen at an action's contact time
    const b = this.ball;
    for (const p of this.all) { const a = p.act; if (!a || p.out) continue; const c = ACT[a.n][1];
      if (a.kind) { if (!a.done && a.t >= c) { a.done = true; if (this.owner === p || (this.state !== 'play' && this.rs?.taker === p)) this.strike(p); else if (!this.owner && hyp(b.x - p.x, b.z - p.z) < 1.4 && b.y < 1.3 && this.state === 'play') this.strike(p); } continue; }
      if (/header|volley|bicycle/.test(a.n)) { if (!a.done && a.t >= c - .08 && a.t < c + .14 && !this.owner && this.state === 'play') { const y = b.y, lo = a.n === 'header' ? 1.2 : .35, hi = a.n === 'header' ? 2.75 : 2.3; if (hyp(b.x - p.x, b.z - p.z) < 1.05 && y > lo && y < hi) { a.done = true; this.headBall(p, a.n !== 'header'); } } continue; }
      if (a.n === 'tackle' && !a.done && a.t >= c) { a.done = true; this.challenge(p, 1.35, false); }
      if (a.n === 'slide' && !a.done && a.t >= .1 && a.t < .7) this.challenge(p, 1.25, true); }
  }
  challenge(p, reach, slide) {
    const b = this.ball, o = this.owner, a = p.act; if (this.state !== 'play') return; if (o && (o.t === p.t || this.hold)) return;
    const fx = p.x + Math.cos(p.h) * (slide ? .75 : .45), fz = p.z + Math.sin(p.h) * (slide ? .75 : .45), db = hyp(b.x - fx, b.z - fz), dm = o ? hyp(o.x - fx, o.z - fz) : 9;
    if (db > reach && dm > .7) return; a.done = true; const behind = o ? Math.cos(p.h - o.h) > .45 : false;
    const clean = db < reach * .75 && b.y < .8, win = .42 + (p.a.tackle - (o ? o.a.touch : 60)) * .008 + (slide ? .12 : 0) - (behind ? .22 : 0) + (reach - db) * .22;
    if (clean && this.rnd() < win) { this.stats[p.t].tackles++; this.ev('tackle', { p, slide }); this.release(); this.last = p; this.off.clear(); this.passing = null; this.noTouch = o ? { p: o, until: this.t + .5 } : null; const edge = Math.abs(b.z) > W - 15 && this.rnd() < .7, s = (slide ? 7 + this.rnd() * 5 : 3 + this.rnd() * 3) + (edge ? 4 : 0), h = edge ? Math.sign(b.z) * Math.PI / 2 + (this.rnd() - .5) * 1.8 : p.h + (this.rnd() - .5) * 1.6; b.vx = Math.cos(h) * s; b.vz = Math.sin(h) * s; b.vy = slide ? 1.5 : .3; if (o && this.rnd() < (slide ? .55 : .25)) this.start(o, slide ? 'tumble' : 'stumble'); return; }
    if (o && dm < (slide ? 1.15 : .95) && this.rnd() < (slide ? .62 : .2) + (behind ? .25 : 0)) this.foul(p, o, slide, behind);
  }
  // ---- fouls, cards, advantage
  foul(p, o, slide, behind) {
    const x = o.x, z = o.z, pen = this.inBox(x, z, p.t); this.stats[p.t].fouls++; const q = this.rnd(), dogso = !pen && this.af(o) > 20 && this.live(p.t).filter(d => !d.gk && this.af(o) < -this.af(d) + 0 && Math.abs(d.z - o.z) < 14).length === 0;
    let card = null; if (slide && behind && q < .08 || dogso && q < .45) card = 'red'; else if (slide ? q < .42 : behind ? q < .22 : q < .07) card = 'yellow';
    this.start(o, slide || q < .5 ? 'tumble' : 'stumble'); this.ev('foul', { p, o, pen, x, z });
    if (!pen && !card && !slide && this.af(o) > 0) { this.adv = { t: o.t, until: this.t + 1.4, p, o, x, z }; this.start(o, 'stumble'); return; }
    this.whistleFoul(p, o, x, z, pen, card);
  }
  advantage() { const a = this.adv; const lost = (this.owner && this.owner.t !== a.t); if (lost) { this.adv = null; this.whistleFoul(a.p, a.o, a.x, a.z, false, null); } else if (this.t > a.until) { this.adv = null; this.ev('advantage', { t: a.t }); } }
  whistleFoul(p, o, x, z, pen, card) {
    this.adv = null; this.ev('whistle', { why: pen ? 'penalty' : 'foul' });
    if (card) { if (card === 'yellow' && ++p.yellow === 2) card = 'second'; this.stats[p.t][card === 'yellow' ? 'yellow' : 'red']++; this.ev('card', { p, card }); this.ref.act = { n: 'card', t: 0, card: card === 'yellow' ? 'yellow' : 'red' }; this.ref.at = p; if (card !== 'yellow') this.sendOff(p); }
    if (pen) this.restart('penalty', o.t, this.dir[o.t] * (L - SPOT), 0); else this.restart('freekick', o.t, x, z); if (card) this.rs.min = 3.2;
  }
  sendOff(p) { p.out = true; if (p.gk) { const k = this.teams[p.t].bench.find(b => b.role === 'GK'), v = this.live(p.t).find(q => /ST|W/.test(q.a.role)); if (k && v) { p.out = false; v.out = true; this.swap(p, k); p.yellow = 0; } } if (this.ctrl === p) this.ctrl = this.live(p.t)[5]; }
  offside(p) { this.stats[p.t].offs++; this.ev('offside', { p }); this.ev('whistle', { why: 'offside' }); this.restart('freekick', 1 - p.t, p.x, p.z); }
  // ---- substitutions: up to 5 each, at a stoppage
  swap(p, b) { const T = this.teams[p.t]; T.bench.splice(T.bench.indexOf(b), 1); this.ev('sub', { t: p.t, off: p.a, on: b, p }); b.role = p.a.role; p.a = b; p.sta = 1; p.yellow = 0; T.subs++; }
  subs(t, n = 1) { const T = this.teams[t]; for (; n > 0 && T.subs < 5; n--) { const c = this.live(t).filter(p => !p.gk).sort((a, b) => a.sta - b.sta)[0], grp = /B/.test(c.a.role) ? /B/ : /M/.test(c.a.role) ? /M/ : /W|T/, b = T.bench.find(q => grp.test(q.role)) || T.bench.find(q => q.role !== 'GK'); if (!b) return false; this.swap(c, b); } return true; }
  // ---- goalkeeper: does the hand meet the ball as it passes the keeper's plane?
  keeperPlane() {
    const b = this.ball; if (this.owner) return;
    for (const T of this.teams) { const k = T.xi[0]; if (k.out || !k.act?.n.startsWith('dive') || k.act.met) continue; const s = -this.dir[k.t]; if ((b.x - k.x) * s < -.35 || Math.abs(b.x - k.x) > .55) continue;
      const pr = clamp(k.act.t / .42, 0, 1), side = Math.sign(k.act.v), a = k.z - side * .3, e = k.z + side * (.35 + 1.25 * pr), lo = Math.min(a, e), hi = Math.max(a, e), dz = Math.max(0, lo - b.z, b.z - hi), top = k.act.n === 'dive_high' ? 2.5 : 1.3; if (dz < .16 + k.a.gk * .002 && b.y < top) { k.act.met = true; return this.save(k, hyp(b.vx, b.vy, b.vz)); } }
  }
  save(k, v) {
    const b = this.ball, sh = this.shot, p = clamp(1.08 + (k.a.gk - 80) * .006 - Math.max(0, v - 17) * .018 - (sh && this.t - sh.at < .4 ? .12 : 0) + (this.isAI(k) ? (this.diff - 1) * .06 : 0), .3, .97);
    if (this.rnd() > p) { this.noTouch = { p: k, until: this.t + .6 }; b.vx *= .82; b.vz *= .85; this.ev('block', { p: k, v }); return; } // gets a hand to it, not enough
    const on = sh && Math.abs(sh.z) < GOAL_W + .1 && b.y < GOAL_H + .1; if (on) { this.stats[k.t].saves++; this.stats[sh.t].on++; this.ev('save', { p: k, v }); this.parry = { sh, k, at: this.t }; } this.shot = null; this.passing = null; this.off.clear(); this.backpass = null;
    if (v < 19 && this.rnd() < .72 && b.y < 2) { if (!k.act) this.start(k, 'catch'); return this.gain(k, true); }
    const o = Math.sign(b.z - k.z || 1); b.vx = this.dir[k.t] * (1.5 + this.rnd() * 4) * (this.rnd() < .55 ? -1 : 1); b.vz = o * (5 + this.rnd() * 6); b.vy = 1.5 + this.rnd() * 3.5; this.last = k; this.noTouch = { p: k, until: this.t + .5 };
  }
  // ---- lines: goal, throw-in, corner, goal kick
  lines() {
    const b = this.ball; if (Math.abs(b.x) <= L + R && Math.abs(b.z) <= W + R) return;
    if (this.owner) this.release(); const t = this.last?.t ?? 0; this.adv = null; if (this.pens) return this.penDone(Math.abs(b.z) < GOAL_W && b.y < GOAL_H && b.x > L);
    if (Math.abs(b.x) > L + R) { const s = Math.sign(b.x), att = this.dir[0] === s ? 0 : 1;
      if (Math.abs(b.z) < GOAL_W && b.y < GOAL_H) return this.goal(att);
      if (this.shot) this.ev('miss', { p: this.shot.p, xg: this.shot.xg, near: Math.abs(b.z) < 6 && b.y < 4 });
      if (t === att) return this.restart('goalkick', 1 - att, s * (L - 5.5), Math.sign(b.z) * 5); this.stats[att].corners++; return this.restart('corner', att, s * (L - .35), Math.sign(b.z) * (W - .35)); }
    this.restart('throwin', 1 - t, clamp(b.x, -L + 1, L - 1), Math.sign(b.z) * (W + .1));
  }
  goal(t) {
    const y = !this.shot && this.parry, in2 = y && y.sh.t === t && y.k === this.last && this.t - y.at < 2 ? y : null, sh = this.shot || in2?.sh, p = sh && sh.t === t ? sh.p : this.last, own = p.t !== t; this.score[t]++; // in2: the keeper touched the shot and it still went in: the shooter's goal, not a save
    if (in2) this.stats[1 - t].saves--; else if (!own) this.stats[t].on++; if (!own && !sh) this.stats[t].shots++;
    this.goals.push({ t, p: p.a.name, own, min: this.minute() }); this.ev('goal', { t, p, own, xg: sh?.xg }); this.state = 'goal'; this.gt = 0; this.shot = null; this.scorer = own ? null : p; this.target = null; this.passing = null;
  }
  minute() { return Math.min(this.half * 45, Math.floor(this.clock / 60) + 1); }
  restart(type, t, x, z) {
    this.state = 'dead'; this.release(); this.target = null; this.shot = null; this.passing = null; this.off.clear(); this.adv = null; this.backpass = null;
    const xi = this.live(t), near = f => xi.filter(p => !p.gk && f(p)).sort((a, b) => hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z))[0]; let k;
    if (type === 'goalkick') k = xi.find(p => p.gk); else if (type === 'penalty') k = [...xi].filter(p => !p.gk).sort((a, b) => b.a.shot - a.a.shot)[this.pens ? this.pens.n[t] % 10 : 0] || xi[1]; else if (type === 'kickoff') k = near(p => p.a.role === 'ST'); else if (type === 'corner') k = near(p => /W|M/.test(p.a.role)); else if (type === 'freekick' && x * this.dir[t] < -30) k = xi.find(p => p.gk); else k = near(() => true);
    this.rs = { type, t, x, z, at: 0, taker: k || xi[xi.length - 1], min: type === 'kickoff' ? 1.2 : type === 'penalty' ? 2.6 : type === 'throwin' ? 1 : 1.5, set: false }; if (this.human === t) this.ctrl = this.rs.taker; if (type !== 'kickoff') this.ev('restart', { kind: type, team: t });
    if (type !== 'kickoff' && !this.pens) for (const T of [0, 1]) if (this.clock > 57 * 60 && T !== this.human && this.live(T).some(p => !p.gk && p.sta < .8) && this.teams[T].subs < 5 && this.rnd() < .5) this.subs(T);
  }
  place() { for (const p of this.all) { const s = AI.shape(this, p); p.x = p.tx = s.x; p.z = p.tz = s.z; p.vx = p.vz = 0; p.h = this.dir[p.t] > 0 ? 0 : Math.PI; p.act = null; } Object.assign(this.ball, newBall()); }
  dead() {
    const b = this.ball;
    if (this.state === 'goal') { this.gt += DT; if (this.gt > 6.5) { const t = this.goals.at(-1).t; if (this.half === 2 && this.clock >= 90 * 60 + this.added || this.half === 1 && this.clock >= 45 * 60 + this.added) return this.endHalf(); this.restart('kickoff', 1 - t, 0, 0); this.place(); } return; }
    if (this.state === 'pwait') { if ((this.gt += DT) > 1.8) this.nextPen(); return; }
    if (this.state === 'half') { this.gt += DT; if (this.gt > 3) { this.half = 2; this.clock = 45 * 60; this.added = 0; this.dir = [-1, 1]; this.restart('kickoff', 1 - this.kick1, 0, 0); this.place(); this.ev('whistle', { why: 'start' }); } return; }
    const r = this.rs; if (!r) return; r.at += DT;
    if (r.at > .7 || r.type === 'penalty') { if (!r.set) { r.set = true; } b.x = r.x; b.z = r.z; b.y = R; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; } if (r.type === 'throwin' && r.set) { b.x = r.taker.x + Math.cos(r.taker.h) * .25; b.z = r.taker.z + Math.sin(r.taker.h) * .25; const a = r.taker.act; b.y = a ? 2.05 : 1.15; }
    const k = r.taker; const d = hyp(k.x - r.x, k.z - r.z); if (r.at > 7 && d > 1.2) { k.x = r.x - this.dir[k.t] * .5; k.z = r.z; } r.ready = r.set && r.at > r.min && d < 1.3; if (r.ready && !r.told) { r.told = true; r.readyAt = r.at; this.ev('ready', { kind: r.type }); if (r.type === 'kickoff') this.ev('whistle', { why: 'start' }); }
    if (r.ready && !k.act && (this.human !== k.t || r.at - r.readyAt > 12)) AI.takeRestart(this, r);
  }
  periods() {
    if (this.pens) return this.penStep(); const end = this.half * 45 * 60; if (!this.added && this.clock >= end) { this.added = 60 * (1 + Math.floor(this.rnd() * 3)); this.ev('added', { min: this.added / 60 }); }
    if (this.added && this.clock >= end + this.added) { const b = this.ball, deep = Math.abs(b.x) > L - 20 && (this.shot || this.owner); if (!deep || this.clock > end + this.added + 60) this.endHalf(); }
  }
  endHalf() { this.release(); this.gt = 0; this.ev('whistle', { why: this.half === 1 ? 'half' : 'full' }); if (this.half === 1) { this.state = 'half'; this.ev('half'); } else if (this.mustWin && this.score[0] === this.score[1]) { this.pens = { n: [0, 0], s: [0, 0], log: [[], []], turn: this.kick1, wait: 0 }; this.ev('shootout'); this.nextPen(); } else this.finish(); }
  finish() { this.state = 'full'; this.ev('full'); }
  // ---- penalty shoot-out: best of five, then sudden death
  nextPen() { const P = this.pens, [a, b] = P.s, [m, n] = P.n; if (Math.max(m, n) <= 5 ? a > b + 5 - n || b > a + 5 - m : m === n && a !== b) return this.finish(); const t = P.turn; this.dir = t === 0 ? [1, -1] : [-1, 1]; this.restart('penalty', t, L - SPOT, 0); this.place(); P.from = null; if (this.human === 1 - t) this.ctrl = this.teams[1 - t].xi[0]; }
  penStep() { const P = this.pens; P.from ??= this.t; const b = this.ball; if (this.t - P.from > 3.2 || this.owner || this.t - P.from > .5 && b.vx < 0 || Math.abs(b.x) > L + 2.3) this.penDone(false); }
  penDone(ok) { const P = this.pens, t = P.turn; P.n[t]++; if (ok) P.s[t]++; P.log[t].push(ok); this.ev('pen', { t, ok }); P.turn = 1 - t; this.release(); this.state = 'pwait'; this.gt = 0; }
  // ---- player input. i = {mx,mz,sprint,press:{},release:{name:heldSeconds},held:{}}
  control(i) {
    i = { mx: 0, mz: 0, ...i }; const press = i.press || {}, rel = i.release || {}; let c = this.ctrl; if (!c || c.out || c.t !== this.human) c = this.ctrl = AI.bestSwitch(this, this.human); const mag = hyp(i.mx || 0, i.mz || 0); c.input = mag > .15 ? { x: i.mx / Math.max(1, mag), z: i.mz / Math.max(1, mag), sprint: i.sprint } : null; this.jockey = i.held?.jockey; if (!c.input) this.stick = null;
    if (this.state === 'dead') { const r = this.rs, q = r?.taker === c && !r.ready && ['pass', 'through', 'lob', 'shoot'].find(n => rel[n] != null); if (q) r.early = { k: q, held: rel[q], x: c.input?.x, z: c.input?.z, to: i.to }; // pressed too soon: keep it until the referee is ready
      if (r?.taker === c && r.ready && !c.act && r.early) { const e = r.early; r.early = null; this.humanKick(c, e.k, e.held, e.x, e.z, e.to); }
      if (r?.taker === c && r.ready && !c.act) { if (c.input) c.aimH = Math.atan2(c.input.z, c.input.x); for (const k of ['pass', 'through', 'lob', 'shoot']) if (rel[k] != null) this.humanKick(c, k, rel[k], c.input?.x, c.input?.z, i.to); } return; }
    if (this.state !== 'play') return; const o = this.owner;
    if (o && o.t === this.human) { if (o !== c && !this.hold) this.ctrl = o; const k = this.ctrl = o; if (k.act?.kind) return; for (const n of ['pass', 'through', 'lob', 'shoot']) if (rel[n] != null) return this.humanKick(k, n, rel[n], c.input?.x, c.input?.z, i.to); return; }
    if (i.to && this.target !== c) { if (!i.to.gk && !i.to.out) { this.ctrl = i.to; this.lock = this.t + 1.5; this.ev('switch', { p: i.to }); } return; } // tapped a team-mate without the ball: take over that player
    if (press.switch || (press.pass && !(this.target === c))) { const n = AI.bestSwitch(this, this.human, c); if (n) { this.ctrl = n; this.lock = this.t + 1.5; this.ev('switch', { p: n }); } return; }
    if (this.auto && this.t > this.lock && this.target?.t !== this.human && !this.busy(c) && AI.reach(this, c) > .8) { const n = AI.bestSwitch(this, this.human, c); if (n && AI.reach(this, n) + .4 < AI.reach(this, c)) { this.ctrl = c = n; c.input = null; this.lock = this.t + .9; this.ev('switch', { p: n }); return; } }
    if (this.busy(c)) return; const b = this.ball, near = hyp(b.x - c.x, b.z - c.z);
    if (this.target === c || (!o && near < 3)) { for (const n of ['pass', 'through', 'lob', 'shoot']) if (rel[n] != null) { if (n === 'shoot' && b.y > .9 && near < 3.2) return this.start(c, AI.aerial(this, c)); c.buf = { kind: n, power: rel[n], dx: c.input?.x, dz: c.input?.z, to: i.to, at: this.t }; return; } }
    else if (press.shoot || press.slide) { const h = c.input ? Math.atan2(c.input.z, c.input.x) : c.h; c.h = h; this.start(c, 'slide', { face: h }); } else if (press.tackle || press.lob) this.start(c, 'tackle', { face: Math.atan2(b.z - c.z, b.x - c.x) });
  }
  humanKick(p, k, held = 0, dx, dz, to) { // to = a tapped team-mate
    const d = this.dir[p.t], pw = clamp(held / .8, 0, 1), h = dx != null ? Math.atan2(dz, dx) : p.aimH ?? p.h, r = this.state === 'dead' ? this.rs : null; p.aimH = null; this.stick = dx != null ? h : null;
    if (to && (to === p || to.out || r?.type === 'penalty')) return; if (to) return this.kick(p, r?.type === 'throwin' ? 'throwin' : this.hold && k === 'pass' ? 'gkthrow' : k === 'lob' && r?.type === 'corner' ? 'cross' : k, { mate: to });
    if (r?.type === 'throwin') { const m = AI.pickMate(this, p, h, 24, pw); return this.kick(p, 'throwin', m ? { mate: m } : { aim: { x: p.x + Math.cos(h) * 12, z: p.z + Math.sin(h) * 12 } }); }
    if (k === 'shoot') { const gx = d * L, side = dz != null && Math.abs(dz) > .25 ? Math.sign(dz) : Math.sign(Math.sin(h)) * (Math.abs(Math.sin(h)) > .2 ? 1 : 0), z = side * (r?.type === 'penalty' ? 3.1 * Math.min(1, Math.abs(dz || 0) * 1.1) : 2.9), D = hyp(gx - p.x, p.z);
      if (D > 42 || Math.cos(h) * d < -.5 && D > 22) return this.kick(p, 'clear', { aim: { x: gx, z: p.z } }); return this.kick(p, 'shot', { pen: r?.type === 'penalty', aim: { x: gx, y: .35 + pw * 2.3 + Math.max(0, pw - .85) * 6, z }, speed: 19 + pw * 11, curl: r?.type === 'freekick' ? -Math.sign(z - p.z || 1) * d * 45 : -side * d * 14 }); }
    const cross = k === 'lob' && this.af(p) > 22 && Math.abs(p.z) > 12, m = cross ? AI.crossTarget(this, p) : AI.pickMate(this, p, h, k === 'lob' ? 60 : 42, pw, k); const kind = k === 'lob' ? (cross || r?.type === 'corner' ? 'cross' : 'lob') : k;
    if (m) this.kick(p, this.hold && k === 'pass' ? 'gkthrow' : kind, { mate: m }); else { const D = k === 'lob' ? 18 + pw * 28 : 10 + pw * 22; this.kick(p, kind, { aim: { x: p.x + Math.cos(h) * D, z: p.z + Math.sin(h) * D } }); }
  }
}
export { path };
