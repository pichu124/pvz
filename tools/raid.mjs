// Tìm cách phá rẻ nhất từng hàng của các màn Làm quái: node tools/raid.mjs [màn] [số luồng]
// Mỗi hàng xét riêng: thử mọi chuỗi tối đa 4 con, thả dồn hoặc cách nhau vài giây. "vốn" là nắng phải có trong tay, "lời" là nắng Sen cướp được.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { RAIDS, RAID } from '../js/data/raid.js';
import { createBattle, step, place } from '../js/engine/battle.js';

export function tryRow(def, row, seq, gap, wait = 0) {
  const s = createBattle({ mode: 'raid', def, meta: {}, seed: def.seed + Math.round(wait * 1000) });
  s.sun = 1e5; let i = 0, next = wait;
  for (let t = 0; t < 2400 && s.status === 'play' && !s.raid.done.includes(row); t++) {
    if (i < seq.length && s.time >= next) { const k = s.slots.findIndex((x) => x.id === seq[i]); s.slots[k].cd = 0; place(s, k, row, RAID.line); i++; next = s.time + gap; }
    step(s, 1 / 20);
    if (i >= seq.length && !s.enemies.length) break;
  }
  return { ok: s.raid.done.includes(row), gain: s.stats.sunEarned };
}
const LATE = [1.1, 2.3, 4.6, 7.7, 11.9, 17.3]; // lời giải phải thắng cả khi thả lệch nhịp và đổi vận may, không thì người chơi khó mà làm theo
export function solveRow(def, row, max = 4) {
  const price = (q) => q.reduce((n, f) => n + RAID.price[f], 0), all = [];
  const grow = (q) => { if (q.length) all.push(q); if (q.length < max) for (const f of def.raid.foes) grow([...q, f]); };
  grow([]);
  all.sort((a, b) => price(a) - price(b));
  const good = [];
  for (const q of all) {
    if (price(q) > 450 || (good.length && price(q) > good[0].cost + 75)) break;
    for (const gap of q.length > 1 ? [0.6, 5] : [0]) { const r = tryRow(def, row, q, gap); if (r.ok && LATE.every((w) => tryRow(def, row, q, gap + w / 9, w).ok)) { good.push({ q, gap, cost: price(q), gain: r.gain }); break; } }
  }
  return good.sort((a, b) => a.cost - a.gain - b.cost + b.gain)[0] || null;
}
if (isMainThread && process.argv[1]?.endsWith('raid.mjs')) {
  const only = Number(process.argv[2]) || 0, jobs = Number(process.argv[3]) || 3, list = RAIDS.filter((r) => !only || r.n === only).flatMap((r) => r.rows.map((row) => [r.id, row])), out = {};
  let k = 0;
  await Promise.all(Array.from({ length: jobs }, () => new Promise((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: 1 }); const feed = () => { if (k < list.length) w.postMessage(list[k++]); else { w.terminate(); ok(); } }; w.on('message', ([id, row, r]) => { (out[id] ||= {})[row] = r; feed(); }); feed(); })));
  for (const r of RAIDS) if (out[r.id]) {
    const rows = r.rows.map((row) => out[r.id][row]), bad = rows.some((x) => !x), cost = rows.reduce((n, x) => n + (x?.cost || 0), 0), gain = rows.reduce((n, x) => n + (x?.gain || 0), 0);
    // Vốn nhỏ nhất để đi hết: phá hàng lời nhiều trước.
    const order = rows.filter(Boolean).sort((a, b) => (b.gain - b.cost) - (a.gain - a.cost)); let have = 0, low = 0; for (const x of order) { have -= x.cost; low = Math.min(low, have); have += x.gain; }
    console.log(`${r.n}. ${r.name}: ${bad ? 'CÓ HÀNG KHÔNG PHÁ ĐƯỢC' : `vốn ít nhất ${-low}, cho ${r.raid.sun}, dư ${r.raid.sun - cost + gain}, sao ${r.raid.par}`}`);
    rows.forEach((x, i) => console.log(`   ${r.raid.plan[i].padEnd(16)} ${x ? `${x.cost} (+${x.gain}) ${x.q.join(' ')}${x.gap > 1 ? ' cách nhau' : ''}` : 'BÍ'}`));
  }
} else if (!isMainThread && workerData === 1) parentPort.on('message', ([id, row]) => parentPort.postMessage([id, row, solveRow(RAIDS.find((r) => r.id === id), row)]));
