// Đo độ khó: cho người chơi giả đi hết chiến dịch theo thứ tự, mua Vườn ươm bằng đúng số xu kiếm được.
//
//   node tools/balance.mjs [--seeds 24] [--no-upgrades] [--no-nursery] [--only campaign,hard,challenge,endless]
//                          [--patch thu.mjs] [--jobs 4] [--first 1] [--json]
//
// --patch: file mjs có export default (data) => {...}; sửa thẳng LEVELS, PLANTS... trong bộ nhớ để thử số mới,
//          không đụng tới js/data.
// --first: số hiệu người chơi đầu tiên; đổi đi để kiểm lại số vừa chỉnh trên nhóm người chơi khác.
// Cột "thắng" là tỉ lệ thắng ngay lần chơi đầu của màn; "lượt" là số lần chơi trung bình cho tới khi qua.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import * as plants from '../js/data/plants.js';
import * as enemies from '../js/data/enemies.js';
import * as levels from '../js/data/levels.js';
import * as hard from '../js/data/hard.js';
import * as cards from '../js/data/cards.js';
import * as nursery from '../js/data/nursery.js';
import { newSave, applyResult, unlocked, plantState, slotCount, buyPlant, upPlant, upHome } from '../js/meta.js';
import { playBattle, chooseLoadout } from './bot.mjs';

const { LEVELS, CHALLENGES, ENDLESS } = levels;
const TRIES = 8;

function options(argv) {
  const o = { seeds: 24, upgrades: true, nursery: true, only: 'campaign,challenge,endless', patch: null, first: 1, jobs: Math.min(4, availableParallelism()), json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--no-upgrades') o.upgrades = false;
    else if (a === '--no-nursery') o.nursery = false;
    else if (a === '--json') o.json = true;
    else if (['--seeds', '--jobs', '--first'].includes(a)) o[a.slice(2)] = Number(argv[++i]);
    else if (['--only', '--patch'].includes(a)) o[a.slice(2)] = argv[++i];
    else throw new Error(`Không hiểu tham số ${a}`);
  }
  if (!(o.seeds > 0) || !(o.jobs > 0)) throw new Error('--seeds và --jobs phải là số dương');
  return o;
}

// --- Người mua hàng bình thường: thích món rẻ mà dùng nhiều, để dành một nửa cho cây mới. ---
const WANT_HOME = { 'o-cay': 4, gui: 1.4, giong: 1.3, phan: 0.9, nghe: 1.8, chuong: 1.6, 'cua-lim': 1.8, cho: 1.1, 'boc-the': 0.9 };
const WANT_PLANT = { ot: 1.3, sen: 1, saurieng: 0.9 };

export function shop(save, bag, used) {
  const goal = ['mit', 'dua'].find((id) => { const st = plantState(save, id); return st !== 'open' && st.ready; });
  if (goal) { const r = buyPlant(save, goal); if (r.ok) { save = r.save; bag.kept = 0; } }
  const locked = goal && plantState(save, goal) !== 'open' ? bag.kept : 0;
  for (let guard = 0; guard < 60; guard++) {
    const list = [];
    for (const id of unlocked(save)) {
      const lv = save.plants[id] || 0;
      if (lv < nursery.PLANT_META.max && (used.includes(id) || lv === 0)) list.push([(WANT_PLANT[id] || 0.7) * (used.includes(id) ? 1 : 0.4) / nursery.PLANT_META.cost(lv), nursery.PLANT_META.cost(lv), () => upPlant(save, id)]);
    }
    for (const h of nursery.HOME) { const lv = save.home[h.id] || 0; if (lv < h.max) list.push([WANT_HOME[h.id] / h.cost[lv], h.cost[lv], () => upHome(save, h.id)]); }
    list.sort((a, b) => b[0] - a[0]);
    const go = list.slice(0, 6).find((x) => x[1] <= save.coins - locked);
    if (!go) break;
    const r = go[2]();
    if (!r.ok) break;
    save = r.save;
  }
  return save;
}

function journey(seed, o) {
  let save = newSave();
  const bag = { kept: 0 }, out = { seed, levels: {}, hard: {}, challenges: {}, endless: {} };
  let used = ['sen', 'ot'];
  const battle = (mode, def, garden, at) => {
    const loadout = chooseLoadout(def, unlocked(save), slotCount(save));
    if (mode === 'campaign' || mode === 'hard') used = loadout;
    return playBattle({ mode, def, garden, loadout, meta: { plants: save.plants, home: save.home }, seed: seed * 1009 + at }, { upgrades: o.upgrades });
  };
  const only = o.only.split(',');
  const sides = (id) => {
    if (only.includes('challenge')) CHALLENGES.forEach((c, i) => { if (c.after === id) out.challenges[c.id] = battle('challenge', c, c.garden, 5000 + i * 17); });
    if (only.includes('endless')) for (const [tag, at] of [['sau khu 1', '1-5'], ['sau khu 2', '2-5'], ['sau khu 4', '4-5']]) if (at === id) out.endless[tag] = battle('endless', ENDLESS, 'vuon', 7000 + at.charCodeAt(0));
  };
  const camp = (mode, book, field, base) => (def, li) => {
    const rec = { tries: 0, first: false, stuck: false, plays: [] };
    for (let t = 0; t < TRIES; t++) {
      if (o.nursery) save = shop(save, bag, used);
      const r = battle(mode, def, def.garden, base + li * 31 + t);
      const got = applyResult(save, { mode, id: def.id, result: r });
      save = got.save;
      bag.kept += got.gained.coins * 0.5;
      rec.tries++;
      rec.plays.push({ won: r.won, stars: r.stars, buffalo: r.buffaloUsed, minutes: r.minutes, coins: got.gained.coins, wave: r.wave, lost: r.plantsLost, ups: r.upgrades, sun: r.sunEarned });
      if (t === 0) rec.first = r.won;
      if (r.won) break;
    }
    if (!save[field][def.id]) { rec.stuck = true; save = { ...save, [field]: { ...save[field], [def.id]: 1 } }; } // kẹt hẳn thì vẫn cho đi tiếp để đo màn sau
    rec.nursery = Object.values(save.plants).reduce((a, b) => a + b, 0);
    out[book][def.id] = rec;
    if (mode === 'campaign') sides(def.id);
  };
  LEVELS.forEach(camp('campaign', 'levels', 'levels', 0));
  if (only.includes('hard')) hard.HARD_LEVELS.forEach(camp('hard', 'hard', 'hard', 9000));
  out.end = { coins: save.coins, plants: save.plants, home: save.home, bought: save.bought };
  return out;
}

async function applyPatch(o) {
  if (!o.patch) return;
  const mod = await import(pathToFileURL(resolve(o.patch)).href);
  mod.default({ ...plants, ...enemies, ...levels, ...hard, ...cards, ...nursery });
}

const direct = isMainThread && process.argv[1] === fileURLToPath(import.meta.url);
if (workerData && workerData.balance) {
  await applyPatch(workerData.o);
  for (const seed of workerData.seeds) parentPort.postMessage(journey(seed, workerData.o));
} else if (direct) {
  const o = options(process.argv.slice(2));
  await applyPatch(o);
  const seeds = Array.from({ length: o.seeds }, (_, i) => i + o.first), runs = [];
  await Promise.all(Array.from({ length: Math.min(o.jobs, o.seeds) }, (_, j) => new Promise((ok, fail) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { balance: true, o, seeds: seeds.filter((_, i) => i % o.jobs === j) } });
    w.on('message', (m) => runs.push(m)); w.on('error', fail); w.on('exit', (c) => (c ? fail(new Error(`worker ${c}`)) : ok()));
  })));
  runs.sort((a, b) => a.seed - b.seed);
  if (o.json) console.log(JSON.stringify(runs)); else report(runs, o);
}

function report(runs, o) {
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), pct = (v) => `${Math.round(v * 100)}%`;
  const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const pad = (v, n) => String(v).padStart(n), line = (...c) => console.log(c.join(' '));
  console.log(`\n${o.seeds} người chơi giả, nâng cấp trong trận: ${o.upgrades ? 'có' : 'KHÔNG'}, vườn ươm: ${o.nursery ? 'có' : 'KHÔNG'}${o.patch ? `, số thử: ${o.patch}` : ''}`);
  for (const [name, list, book] of [['campaign', LEVELS, 'levels'], ['hard', hard.HARD_LEVELS, 'hard']]) if (o.only.includes(name)) {
    line('màn ', pad('thắng', 6), pad('lượt', 5), pad('kẹt', 4), pad('sao', 4), pad('trâu', 5), pad('mất cây', 8), pad('phút', 5), pad('xu', 5), pad('nâng', 5), pad('nắng', 6), pad('ươm', 4));
    let g = [];
    list.forEach((def, i) => {
      const rs = runs.map((r) => r[book][def.id]), firsts = rs.map((r) => r.plays[0]), wins = rs.flatMap((r) => r.plays.filter((p) => p.won));
      g.push(avg(rs.map((r) => +r.first)));
      line(def.id.padEnd(4), pad(pct(g.at(-1)), 6), pad(avg(rs.map((r) => r.tries)).toFixed(1), 5), pad(rs.filter((r) => r.stuck).length || '', 4), pad(avg(wins.map((p) => p.stars)).toFixed(1), 4), pad(avg(firsts.map((p) => p.buffalo)).toFixed(1), 5),
        pad(avg(firsts.map((p) => p.lost)).toFixed(1), 8), pad(avg(wins.length ? wins.map((p) => p.minutes) : firsts.map((p) => p.minutes)).toFixed(1), 5), pad(Math.round(avg(rs.map((r) => r.plays.reduce((a, p) => a + p.coins, 0)))), 5), pad(avg(firsts.map((p) => p.ups)).toFixed(0), 5), pad(avg(firsts.map((p) => p.sun)).toFixed(0), 6), pad(avg(rs.map((r) => r.nursery)).toFixed(0), 4));
      if (i % 5 === 4) { line(`     khu ${Math.floor(i / 5) + 1}: thắng lần đầu ${pct(avg(g))}`); g = []; }
    });
  }
  if (o.only.includes('challenge')) {
    console.log('\nthử thách (chơi ngay khi vừa mở)');
    for (const c of CHALLENGES) { const rs = runs.map((r) => r.challenges[c.id]).filter(Boolean); if (rs.length) line(c.id.padEnd(10), pad(pct(avg(rs.map((r) => +r.won))), 5), 'đợt', `${median(rs.map((r) => r.wave))}/${c.waves}`, 'phút', avg(rs.map((r) => r.minutes)).toFixed(1), 'sao', avg(rs.filter((r) => r.won).map((r) => r.stars)).toFixed(1)); }
  }
  if (o.only.includes('endless')) {
    console.log('\nvô tận (số đợt qua được)');
    for (const tag of ['sau khu 1', 'sau khu 2', 'sau khu 4']) { const rs = runs.map((r) => r.endless[tag]).filter(Boolean); if (rs.length) line(tag, 'giữa', median(rs.map((r) => r.waves)), 'ít nhất', Math.min(...rs.map((r) => r.waves)), 'nhiều nhất', Math.max(...rs.map((r) => r.waves)), 'phút', avg(rs.map((r) => r.minutes)).toFixed(1)); }
  }
  const home = {};
  for (const r of runs) for (const k in r.end.home) home[k] = (home[k] || 0) + r.end.home[k] / runs.length;
  if (o.nursery) console.log('\nnhà vườn cuối chiến dịch:', Object.entries(home).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '), '; cây:', plants.PLANTS.map((p) => `${p.id} ${avg(runs.map((r) => r.end.plants[p.id] || 0)).toFixed(1)}`).join(', '));
}
