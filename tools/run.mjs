// Đo Chuyến Đi Buôn: người chơi giả đi hết chuyến.   node tools/run.mjs [số chuyến] [cấp chuyến] [số luồng]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import * as R from '../js/run.js';
import { CARD } from '../js/data/cards.js';
import { playBattle } from './bot.mjs';

const LIKE = { saurieng: 9, sen: 8, tre: 7, ot: 6.5, mit: 7, bacha: 6, chanh: 5, khom: 6, thanhlong: 6, dua: 5, macco: 4, gung: 3 };
const worth = (r, it) => (it.t === 'plant' ? 6 + (LIKE[it.id] || 4) - Object.keys(r.plants).length : it.t === 'up' ? (LIKE[it.id] || 4) * 0.9 : it.t === 'charm' ? 7 : it.t === 'card' ? { thuong: 5, hiem: 6, quy: 8 }[CARD[it.id].rarity] : 0);
export function walk(seed, tier = 0) {
  let r = R.newRun(seed, tier), min = 0, fights = 0;
  const dice = { v: seed * 7 + 3 }, rand = () => (dice.v = (dice.v * 16807) % 2147483647) / 2147483647;
  for (let guard = 0; guard < 200; guard++) {
    if (r.stage === 'duong') {
      const f = r.at ? r.at[0] + 1 : 0, w = { danh: 3, la: 4, cho: r.money > 60 ? 5 : 1, du: r.tired.length < 2 ? 4 : 1, nghi: r.tired.length ? 5 : 3, trum: 1 };
      r = R.enter(r, R.waysOf(r).map((i) => [w[r.road[f][i].k] + rand(), i]).sort((a, b) => b[0] - a[0])[0][1]).run;
    } else if (r.stage === 'qua') r = R.take(r, r.offers[0].map((it, i) => [worth(r, it) + rand() * 2, i]).sort((a, b) => b[0] - a[0])[0][1]).run;
    else if (r.stage === 'cho') {
      const go = r.shop.map((it, i) => [it.t === 'trau' ? (r.tired.length ? 9 : -1) : it.sold ? -1 : worth(r, it), i]).sort((a, b) => b[0] - a[0]).find(([v, i]) => v > 0 && R.buy(r, i).ok);
      r = go ? R.buy(r, go[1]).run : R.leave(r).run;
    } else if (r.stage === 'nghi') r = R.rest(r, r.tired.length > 1 ? null : Object.keys(r.plants).filter((id) => r.plants[id] < 10).sort((a, b) => LIKE[b] - LIKE[a])[0] ?? null).run;
    else if (r.stage === 'la') { let a; for (const i of [0, 1, 2]) { a = R.answer(r, i); if (a.ok) break; } r = a.run; } else {
      const b = R.battleOf(r), d = R.depthOf(r), got = playBattle({ mode: 'run', ...b });
      min += got.minutes; fights++;
      const x = R.afterBattle(r, got);
      if (x.over) return { won: x.won, d, k: R.stopOf(r).k, garden: b.garden, min, fights, plants: Object.keys(r.plants).length, charms: r.charms, seed };
      r = x.run;
    }
  }
  throw new Error('đi mãi không tới');
}
if (!isMainThread) for (const s of workerData.seeds) parentPort.postMessage(walk(s, workerData.tier));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [n = 24, tier = 0, jobs = 3] = process.argv.slice(2).map(Number), out = [];
  await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((ok, fail) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { tier, seeds: Array.from({ length: n }, (_, i) => i + 1).filter((i) => i % jobs === j) } }); w.on('message', (m) => out.push(m)); w.on('error', fail); w.on('exit', ok); })));
  const avg = (f) => out.reduce((a, x) => a + f(x), 0) / out.length, end = {};
  for (const x of out) if (!x.won) { const k = `${x.d} ${x.k} ${x.garden}`; end[k] = (end[k] || 0) + 1; }
  console.log(`cấp ${tier}: thắng ${Math.round(avg((x) => +x.won) * 100)}%, tới bến ${(avg((x) => x.d) + 1).toFixed(1)}/15, ${avg((x) => x.fights).toFixed(1)} trận, chuyến thắng ${(out.filter((x) => x.won).reduce((a, x) => a + x.min, 0) / Math.max(1, out.filter((x) => x.won).length)).toFixed(0)} phút`);
  console.log('thua ở:', Object.entries(end).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([k, v]) => `${k} x${v}`).join(', '));
}
