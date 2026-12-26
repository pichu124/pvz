// Đổi vai làm quái: dựng vườn của máy, thả quái, cướp nắng, tính thắng thua.
import { RAID, planOf } from '../data/raid.js';
import { ENEMY } from '../data/enemies.js';
import { baseStats, derived } from './stats.js';
import { spawnEnemy } from './waves.js';
import { COLS, newUid } from './util.js';

export function openRaid(s) {
  const d = derived(s);
  s.raid = { done: [], idle: 0, x: 0 };
  s.wave.total = 0; // không có đợt nào
  s.sun = s.def.raid.sun;
  s.slots = s.def.raid.foes.map((id) => ({ id, foe: true, cost: RAID.price[id], cd: 0, cdMax: RAID.cd }));
  for (const { id, row, col, level } of planOf(s.def)) {
    const { hp } = baseStats(s, d, id, level, null);
    s.plants.push({ uid: newUid(s), id, row, col, level, branch: null, hp, maxHp: hp, atkT: 0.5, atkAnim: 0, stunT: 0, age: 0, flash: 0, haste: 0, spent: 0, load: false });
  }
}
export function canRelease(s, slot, row, col) {
  if (!s.rows.includes(row) || !Number.isInteger(col) || col < RAID.line || col >= COLS) return { ok: false, reason: 'vach' };
  if (s.raid.done.includes(row)) return { ok: false, reason: 'xong' };
  if (slot.cd > 0) return { ok: false, reason: 'hoi' };
  return s.sun < slot.cost ? { ok: false, reason: 'nang' } : { ok: true, reason: null };
}
export function release(s, slot, row, col) {
  s.sun -= slot.cost; s.stats.sunSpent += slot.cost; slot.cd = slot.cdMax;
  const n = ENEMY[slot.id].group || 1;
  for (let i = 0; i < n; i++) spawnEnemy(s, slot.id, row, col + 0.5 + i * 0.32, 1, 0);
  return [{ t: 'release', id: slot.id, row, x: col + 0.5 }];
}
/** Quái lọt tới nhà ở hàng nào thì hàng đó coi như phá xong. */
export function breakRow(c, e) {
  const { s } = c;
  e.dead = true; c.dirty = true;
  if (!s.raid.done.includes(e.row)) s.raid.done.push(e.row);
  c.ev.push({ t: 'breach', uid: e.uid, row: e.row, x: e.x, lives: s.rows.length - s.raid.done.length });
}
export function loot(c, p) {
  if (p.id !== 'sen') return;
  c.s.sun += RAID.gain; c.s.stats.sunEarned += RAID.gain;
  c.ev.push({ t: 'loot', amount: RAID.gain, row: p.row, x: p.col + 0.5 });
}
export function stepRaid(c) {
  const { s, dt } = c, r = s.raid;
  // Dấu hiệu còn chuyển động: tổng vị trí quái và máu cây có đổi.
  const sig = Math.round(s.enemies.reduce((n, e) => n + e.x * 20 + e.hp, 0) + s.plants.reduce((n, p) => n + p.hp, 0));
  if (sig !== r.x) { r.x = sig; r.idle = 0; } else r.idle += dt;
  if (r.done.length >= s.rows.length) { s.status = 'won'; c.ev.push({ t: 'win' }); return; }
  if ((!s.enemies.length && s.sun < Math.min(...s.slots.map((x) => x.cost))) || (s.enemies.length && r.idle > RAID.linger)) { s.status = 'lost'; c.ev.push({ t: 'lose', row: s.rows[0], x: 0 }); }
}
export const raidStars = (s) => 1 + s.def.raid.par.filter((n) => s.sun >= n).length;
