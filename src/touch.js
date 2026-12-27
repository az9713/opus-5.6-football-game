// Phone controls: floating thumb stick, three buttons whose job follows possession, and a tap on a team-mate.
import { on, off, stick, taps } from './input.js';
const REACH = 58, el = (id, t, p) => { const d = document.createElement(id === 'stk' ? 'div' : 'button'); d.id = id; d.innerHTML = t; p.append(d); return d; };
export const tapped = []; // finger taps on the pitch: { x, y, held }
let mine = null, B = {};
export function init() {
  const pad = document.createElement('div'); pad.id = 'pad'; document.getElementById('hud').append(pad); const st = el('stk', '<i></i>', pad), nub = st.firstChild;
  for (const [id, n] of [['bp', 'pass'], ['bs', 'shoot'], ['bt', 'through']]) { const b = B[id] = el(id, '', pad); let act = null; const up = e => { e.stopPropagation(); if (act) off(act); act = null; b.classList.remove('dn'); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); act = id === 'bt' && !mine ? 'tackle' : n; on(act); taps.add('Touch'); b.classList.add('dn'); }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
  for (const [id, t, code] of [['bz', 'II', 'Escape'], ['bc', 'View', 'KeyC']]) el(id, t, pad).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); taps.add(code); });
  const F = new Map(); let lead = null; // fingers on the pitch; one of them drives the stick
  const clear = () => { lead = null; stick.x = stick.z = 0; stick.s = false; st.style.display = 'none'; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); F.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), far: 0 }); if (lead == null && e.clientX < innerWidth * .45) lead = e.pointerId; });
  pad.addEventListener('pointermove', e => { const f = F.get(e.pointerId); if (!f) return; let dx = e.clientX - f.x, dy = e.clientY - f.y, d = Math.hypot(dx, dy); f.far = Math.max(f.far, d); if (lead !== e.pointerId || f.far < 8) return;
    if (d > REACH * 1.5) { const k = 1 - REACH * 1.5 / d; f.x += dx * k; f.y += dy * k; dx -= dx * k; dy -= dy * k; d = REACH * 1.5; } // the stick follows a thumb that slides away
    const k = Math.min(1, d / REACH) / (d || 1); stick.x = dx * k; stick.z = dy * k; stick.s = d > REACH * 1.12; st.style.cssText = `display:block;left:${f.x}px;top:${f.y}px`; st.className = stick.s ? 'run' : ''; nub.style.transform = `translate(${dx * k * REACH}px,${dy * k * REACH}px)`; });
  const end = e => { const f = F.get(e.pointerId); if (!f) return; F.delete(e.pointerId); if (lead === e.pointerId) clear(); if (e.type === 'pointerup' && f.far < 12) { taps.add('Touch'); tapped.push({ x: e.clientX, y: e.clientY, held: (performance.now() - f.t) / 1000 }); } };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); addEventListener('blur', () => { F.clear(); clear(); }); addEventListener('contextmenu', e => e.preventDefault()); label(false);
}
export function label(ours) { if (ours === mine) return; mine = ours; B.bp.textContent = ours ? 'Pass' : 'Switch'; B.bs.textContent = ours ? 'Shoot' : 'Slide'; B.bt.textContent = ours ? 'Through' : 'Tackle'; }
export function ping(x, y, hit) { const d = document.createElement('div'); d.className = 'ping' + (hit ? ' hit' : ''); d.style.cssText = `left:${x}px;top:${y}px`; document.getElementById('pad').append(d); setTimeout(() => d.remove(), 380); }
