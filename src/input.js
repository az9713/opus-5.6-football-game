// Keyboard and gamepad -> one input object per simulation step.
const KEY = { Space: 'pass', KeyJ: 'pass', KeyK: 'shoot', KeyL: 'lob', KeyI: 'through', KeyU: 'tackle', KeyQ: 'switch', KeyE: 'jockey' }, PAD = { 0: 'pass', 1: 'shoot', 2: 'lob', 3: 'through', 5: 'switch', 6: 'jockey' };
const down = {}, held = {}; let press = {}, release = {}; export const taps = new Set();
export const stick = { x: 0, z: 0, s: false }; // written by the touch controls
export const on = (n, t = performance.now()) => { if (held[n] == null) { held[n] = t; press[n] = true; } }, off = n => { if (held[n] != null) { release[n] = (performance.now() - held[n]) / 1000; delete held[n]; } };
addEventListener('keydown', e => { if (e.repeat || /INPUT|SELECT|BUTTON/.test(e.target.tagName)) return; down[e.code] = 1; taps.add(e.code); if (KEY[e.code]) on(KEY[e.code]); if (/Space|Arrow/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => { delete down[e.code]; if (KEY[e.code]) off(KEY[e.code]); }); addEventListener('blur', () => { for (const k in down) delete down[k]; for (const k in held) delete held[k]; });
const pb = {};
export function read() { // the camera looks along -z, so screen right = +x and screen up = -z
  let x = (down.KeyD || down.ArrowRight ? 1 : 0) - (down.KeyA || down.ArrowLeft ? 1 : 0), z = (down.KeyS || down.ArrowDown ? 1 : 0) - (down.KeyW || down.ArrowUp ? 1 : 0), sprint = !!(down.ShiftLeft || down.ShiftRight); const p = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (p) { if (Math.hypot(p.axes[0], p.axes[1]) > .2) { x = p.axes[0]; z = p.axes[1]; } sprint ||= p.buttons[7]?.pressed; for (const b in PAD) { const v = p.buttons[b]?.pressed; if (v && !pb[b]) on(PAD[b]); if (!v && pb[b]) off(PAD[b]); pb[b] = v; } if (p.buttons[9]?.pressed && !pb[9]) taps.add('Escape'); pb[9] = p.buttons[9]?.pressed; }
  if (stick.x || stick.z) { x = stick.x; z = stick.z; sprint ||= stick.s; }
  const h = {}; for (const k in held) h[k] = (performance.now() - held[k]) / 1000; const r = { mx: x, mz: z, sprint, press, release, held: h }; press = {}; release = {}; return r; }
