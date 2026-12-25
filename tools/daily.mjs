// Đo phiên chợ mỗi ngày: cho người chơi giả đánh đề của nhiều ngày liền, xem luật nào quá dễ hay quá khó.
//   node tools/daily.mjs [số ngày, mặc định 140] [ngày đầu, mặc định 2027-01-01] [số luồng, mặc định 4]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { dailyDef, dayNumber, dailyScore, DAILY, TWISTS } from '../js/data/daily.js';
import { playBattle } from './bot.mjs';

const keyAt = (n) => new Date(n * 86_400_000).toISOString().slice(0, 10);
if (!isMainThread) {
  for (const key of workerData) {
    const def = dailyDef(key), r = playBattle({ mode: 'daily', def, loadout: def.loadout, meta: DAILY.meta, seed: def.seed });
    parentPort.postMessage({ key, twist: def.twist, garden: def.garden, boss: def.boss, won: r.won, stars: r.stars, waves: r.waves, minutes: r.minutes, score: dailyScore(r) });
  }
} else {
  const days = Number(process.argv[2] || 140), first = dayNumber(process.argv[3] || '2027-01-01'), jobs = Number(process.argv[4] || 4), all = [];
  const keys = Array.from({ length: days }, (_, i) => keyAt(first + i));
  await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((ok, fail) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: keys.filter((_, i) => i % jobs === j) });
    w.on('message', (m) => all.push(m)); w.on('error', fail); w.on('exit', ok);
  })));
  const avg = (a, f) => (a.length ? a.reduce((x, y) => x + f(y), 0) / a.length : 0);
  const row = (name, a) => a.length && console.log(name.padEnd(16), String(a.length).padStart(3), 'thắng', `${Math.round(avg(a, (r) => +r.won) * 100)}%`.padStart(4), 'đợt', avg(a, (r) => r.waves).toFixed(1), 'phút', avg(a, (r) => r.minutes).toFixed(1), 'sao', avg(a.filter((r) => r.won), (r) => r.stars).toFixed(1), 'điểm', Math.round(avg(a, (r) => r.score)));
  row('tất cả', all);
  for (const t of TWISTS) row(t.id, all.filter((r) => r.twist === t.id));
  for (const g of ['vuon', 'ruong', 'dem', 'rung']) row(g, all.filter((r) => r.garden === g));
  for (const b of ['vuasau', 'cuachua', 'quachua', 'heotinh']) row(b, all.filter((r) => r.boss === b));
}
