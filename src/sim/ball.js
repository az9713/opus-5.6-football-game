// Ball physics. ONE step function is used for the real ball, for aiming and for the landing marker.
export const G = 9.81, R = 0.11, L = 52.5, W = 34, GOAL_W = 3.66, GOAL_H = 2.44, POST = 0.06, DT = 1 / 60;
export const newBall = () => ({ x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0 });
export const copy = (a, b) => Object.assign(a, { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, wx: b.wx, wy: b.wy, wz: b.wz });
export const roll = 1.5; // m/s^2 lost to grass
export function step(b, dt = DT, hit, wet = 0) {
  const s = Math.hypot(b.vx, b.vy, b.vz), air = b.y > R + 0.02 || Math.abs(b.vy) > 0.6;
  const k = 0.013 * s, M = 0.0045; // drag, Magnus (spin x velocity)
  let ax = -k * b.vx + M * (b.wy * b.vz - b.wz * b.vy), ay = -k * b.vy + M * (b.wz * b.vx - b.wx * b.vz), az = -k * b.vz + M * (b.wx * b.vy - b.wy * b.vx);
  if (air) { b.vx += ax * dt; b.vy += (ay - G) * dt; b.vz += az * dt; const f = 1 - 0.35 * dt; b.wx *= f; b.wy *= f; b.wz *= f; }
  else {
    const h = Math.hypot(b.vx, b.vz), d = Math.min(h, (roll * (1 - 0.3 * wet) + 0.013 * h * h) * dt), f = h ? 1 - d / h : 0;
    b.vx *= f; b.vz *= f; b.vy = 0; b.y = R; b.wx = b.vz / R; b.wz = -b.vx / R; b.wy *= 0.96;
  }
  const px = b.x, py = b.y, pz = b.z;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.y < R) { // bounce: lose height, trade spin for speed
    b.y = R; const vy = -b.vy; b.vy = vy > 0.8 ? vy * 0.58 : 0; if (hit && vy > 1.5) hit('bounce', vy);
    if (vy > 0.8) { const f = 0.80 + 0.1 * wet; b.vx = b.vx * f - b.wz * R * (1 - f) * 0.6; b.vz = b.vz * f + b.wx * R * (1 - f) * 0.6; b.wx = b.vz / R; b.wz = -b.vx / R; }
  }
  if (hit) frame(b, px, py, pz, hit, dt);
  return b;
}
function frame(b, px, py, pz, hit, dt) { // posts, bar and net
  const s = Math.sign(b.x), gx = s * L, rr = R + POST;
  if (Math.abs(Math.abs(b.x) - L) < 0.6) {
    for (const pz0 of [-GOAL_W - POST, GOAL_W + POST]) if (b.y < GOAL_H + 0.1) bounce(b, b.x - gx, 0, b.z - pz0, rr, hit);
    if (Math.abs(b.z) < GOAL_W + 0.1) bounce(b, b.x - gx, b.y - GOAL_H - POST, 0, rr, hit);
  }
  const inside = o => o > 0 && o < 2.2, d = Math.abs(b.x) - L, pd = Math.abs(px) - L;
  if (inside(d) || inside(pd)) {
    const roof = GOAL_H - Math.max(0, d - 0.9) * 0.9; // net side profile
    const wasIn = Math.abs(pz) < GOAL_W && py < GOAL_H && (pd > 0 ? pd < 2.1 : true) , soft = () => { b.vx *= 0.35; b.vy *= 0.5; b.vz *= 0.35; };
    if (wasIn && d > 0) {
      if (Math.abs(b.z) > GOAL_W - R) { b.z = Math.sign(b.z) * (GOAL_W - R); b.vz *= -0.12; soft(); hit('net', 1); }
      if (d > 1.9) { b.x = s * (L + 1.9); const v = Math.abs(b.vx); b.vx *= -0.1; soft(); if (v > 1) hit('net', v); }
      if (b.y > roof - R && b.vy > -1) { b.y = roof - R; b.vy = -Math.abs(b.vy) * 0.1; }
    } else if (d > 0.05 && !wasIn && Math.abs(b.z) < GOAL_W + R && b.y < roof + R) { // from outside
      if (Math.abs(pz) >= GOAL_W) { b.z = Math.sign(pz) * (GOAL_W + R); b.vz *= -0.2; } else { b.y = Math.max(b.y, roof + R); b.vy = Math.abs(b.vy) * 0.2; }
      soft(); hit('net', 1);
    }
  }
}
function bounce(b, dx, dy, dz, r, hit) {
  const d = Math.hypot(dx, dy, dz); if (d >= r || d === 0) return;
  const nx = dx / d, ny = dy / d, nz = dz / d, vn = b.vx * nx + b.vy * ny + b.vz * nz;
  b.x += nx * (r - d); b.y += ny * (r - d); b.z += nz * (r - d);
  if (vn < 0) { const j = -1.62 * vn; b.vx += j * nx; b.vy += j * ny; b.vz += j * nz; hit('post', -vn); }
}
const tmp = newBall();
/** Path samples every `every` steps up to T seconds. */
export function path(b, T = 3, every = 6, wet = 0) {
  copy(tmp, b); const out = [];
  for (let i = 1; i <= T * 60; i++) { step(tmp, DT, null, wet); if (i % every === 0) out.push({ t: i * DT, x: tmp.x, y: tmp.y, z: tmp.z }); }
  return out;
}
/** Velocity so that the ball is at (tx,ty,tz) after T seconds, with drag and spin included (shoot, look, correct). */
export function solve(from, tx, ty, tz, T, spin = {}, wet = 0) {
  const w = { wx: 0, wy: 0, wz: 0, ...spin }; let vx = (tx - from.x) / T, vz = (tz - from.z) / T, vy = (ty - from.y) / T + G * T / 2;
  for (let k = 0; k < 5; k++) {
    copy(tmp, { ...from, vx, vy, vz, ...w }); const n = Math.round(T * 60);
    for (let i = 0; i < n; i++) { const y0 = tmp.y; step(tmp, DT, null, wet); if (tmp.y <= R + 1e-6 && i < n - 2 && y0 > R) { tmp.y = R - (n - i) * DT * 3; tmp.x += tmp.vx * (n - i) * DT; tmp.z += tmp.vz * (n - i) * DT; break; } }
    vx += (tx - tmp.x) / T; vy += (ty - tmp.y) / T; vz += (tz - tmp.z) / T;
  }
  return { vx, vy, vz, ...w };
}
/** Ground pass: start speed that arrives at distance d with speed vf, and its travel time. */
export function groundSpeed(d, vf = 7) {
  let v = vf, t = 0, s = 0; while (s < d && v < 30) { const a = roll + 0.013 * v * v, h = 0.05; v += a * h; s += v * h; t += h; }
  return { v, t };
}
