// Fast AI v AI matches. node tests/batch.mjs [matches] [seed0]
import { Match } from '../src/sim/match.js'; import { CLUBS } from '../src/sim/data.js';
const N = +process.argv[2] || 6, S = +process.argv[3] || 1, sum = {}; const t0 = Date.now(); let ticks = 0;
for (let k = 0; k < N; k++) { const m = new Match({ clubs: [CLUBS[k % 6], CLUBS[(k + 1 + k % 4) % 6]], seed: S + k, halfMin: 4 }); let n = 0, tr = {};
  while (m.state !== 'full' && n < 60 * 60 * 25) { m.step(); n++; for (const e of m.events) tr[e.type + (e.kind ? ':' + e.kind : '')] = (tr[e.type + (e.kind ? ':' + e.kind : '')] || 0) + 1; m.events.length = 0; if (!Number.isFinite(m.ball.x)) throw Error('NaN ball ' + n); }
  ticks += n; const a = {}; for (const q of ['shots', 'on', 'pass', 'done', 'corners', 'fouls', 'offs', 'yellow', 'red', 'saves', 'throws', 'tackles', 'xg']) a[q] = m.stats[0][q] + m.stats[1][q]; a.goals = m.score[0] + m.score[1]; a.pct = a.done / a.pass; a.real = n / 3600; a.pens = tr['restart:penalty'] || 0; a.gk = tr['restart:goalkick'] || 0; a.header = tr.head || 0; a.block = tr.block || 0; a.post = tr.post || 0;
  for (const q in a) sum[q] = (sum[q] || 0) + a[q] / N; console.log(m.state, m.score.join('-'), 'xg', a.xg.toFixed(1), 'sh', a.shots, 'on', a.on, 'pass', a.pass, (a.pct * 100).toFixed(0) + '%', 'cor', a.corners, 'foul', a.fouls, 'off', a.offs, 'yc', a.yellow, 'rc', a.red); }
console.log('MEAN', Object.entries(sum).map(([k, v]) => k + ' ' + v.toFixed(2)).join('  ')); console.log('speed', (ticks / 60 / ((Date.now() - t0) / 1000)).toFixed(0) + 'x real time');
