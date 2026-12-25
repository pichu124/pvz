// Đồ dùng chung cho các bài kiểm engine: sân trống, không đợt nào tự tới.
import { createBattle, step, place, upgrade } from '../js/engine/battle.js';
import { spawnEnemy } from '../js/engine/waves.js';
import { PLANTS } from '../js/data/plants.js';

export const ALL = PLANTS.map((p) => p.id);

export const defOf = (o = {}) => ({
  id: 'lab', garden: 'vuon', name: 'Lab', startSun: 5000, gap: 24, flags: [], cardsAfter: [], water: [], blocked: [],
  rows: [0, 1, 2, 3, 4], waves: 3, budget: 2, growth: 1.2, pool: { sau: 1 }, reward: 50, ...o,
});

export const fresh = (o = {}) => createBattle({
  mode: 'campaign', def: defOf(o.def), loadout: ALL, meta: { plants: {}, home: {} }, seed: 7, ...o, ...(o.def ? { def: defOf(o.def) } : {}),
});

/** Sân thí nghiệm: không đợt, không nắng trời, nhiều nắng. */
export function lab(o = {}) {
  const s = fresh(o);
  s.wave.timer = 1e6;
  s.skyT = 1e6;
  s.sun = 1e5;
  return s;
}

export function plant(s, id, row, col, level = 1, branch = null) {
  const i = s.slots.findIndex((x) => x.id === id);
  s.slots[i].cd = 0;
  const r = place(s, i, row, col);
  if (!r.ok) throw new Error(`không trồng được ${id}: ${r.reason}`);
  const p = s.plants.find((q) => q.row === row && q.col === col);
  if (level >= 2 && !upgrade(s, p.uid).ok) throw new Error('không lên cấp 2');
  if (level >= 3 && !upgrade(s, p.uid, branch).ok) throw new Error('không lên cấp 3');
  return p;
}

/** Thả quái, bỏ chênh lệch tốc độ ngẫu nhiên để phép đo ổn định. */
export function foe(s, id, row, x, o = {}) {
  const e = spawnEnemy(s, id, row, x);
  e.sv = 1;
  return Object.assign(e, o);
}

/** Quái đứng yên, trâu bò, để đo sát thương. */
export const dummy = (s, row, x, o = {}) => foe(s, 'sau', row, x, { hp: 1e6, maxHp: 1e6, sv: 0, ...o });

export function run(s, sec, each) {
  const all = [];
  const n = Math.round(sec * 60);
  for (let i = 0; i < n; i++) {
    const ev = step(s, 1 / 60);
    all.push(...ev);
    if (each && each(s, ev) === false) break;
  }
  return all;
}

export const clone = (s) => JSON.parse(JSON.stringify(s));
export const lost = (e) => e.maxHp - e.hp;
export const count = (ev, t) => ev.filter((e) => e.t === t).length;
