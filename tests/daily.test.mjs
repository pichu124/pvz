import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY, TWISTS, dailyDef, dailyScore, dayKey, dayNumber } from '../js/data/daily.js';
import { PLANT } from '../js/data/plants.js';
import { ENEMY } from '../js/data/enemies.js';
import { newSave, normalizeSave, applyResult, dailyState, dailyOpen } from '../js/meta.js';
import { checkBattle } from '../js/save.js';
import { createBattle, step, canPlace } from '../js/engine/battle.js';
import { baseStats, derived, plantCost, seedCooldown } from '../js/engine/stats.js';
import { spawnEnemy, hpMulAt } from '../js/engine/waves.js';

const keyAt = (n) => new Date(n * 864e5).toISOString().slice(0, 10), start = dayNumber('2026-12-25');
const days = Array.from({ length: 400 }, (_, i) => keyAt(start + i));
const win = (o = {}) => ({ won: true, stars: 2, coins: DAILY.reward + 30, waves: 9, kills: 60, plantsLost: 2, buffaloUsed: 1, time: 240, reward: DAILY.reward, killCoins: 30, ...o });
const lose = (waves) => ({ won: false, stars: 0, coins: 10, waves, kills: 10, plantsLost: 9, buffaloUsed: 5, time: 100, reward: 0, killCoins: 10 });
const play = (save, id, result) => applyResult(save, { mode: 'daily', id, result });

test('ngày hỏng thì không có đề, ngày đúng thì đọc được số thứ tự', () => {
  for (const bad of ['', '2026-13-01', '2026-02-30', '26-1-1', 'abc', '2026-12-25x', undefined]) { assert.equal(dayNumber(bad), null); assert.equal(dailyDef(bad), null); }
  assert.equal(dayNumber('2027-01-01') - dayNumber('2026-12-31'), 1);
  assert.equal(dayKey(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
});

test('đề nào cũng chơi được: đủ cây, đủ quái, có cây bắn chim, mười ngày liền không trùng luật', () => {
  const seen = new Set();
  for (const key of days) {
    const d = dailyDef(key);
    seen.add(d.twist);
    assert.equal(new Set(d.loadout).size, d.loadout.length);
    assert.ok(d.loadout.length >= 5 && d.loadout.every((id) => PLANT[id] && !(d.rules.ban || []).includes(id)), key);
    assert.ok(Object.entries(d.pool).every(([id, w]) => ENEMY[id] && w >= 1), key);
    if (d.pool.qua || d.pool.buom) assert.ok(d.loadout.some((id) => ['shot', 'lance', 'spray'].includes(PLANT[id].attack)), key);
    if (d.rules.belt) assert.ok(Object.keys(d.rules.belt.pool).length >= 4);
    const s = createBattle({ mode: 'daily', def: d, loadout: d.loadout, meta: DAILY.meta, seed: d.seed });
    assert.ok(s.slots.length > 0 && s.sun >= 0, key);
    if (!d.rules.belt) assert.ok(s.rows.some((r) => canPlace(s, 0, r, 4).ok), key);
  }
  assert.equal(seen.size, TWISTS.length);
  const n0 = Math.ceil(start / TWISTS.length) * TWISTS.length;
  assert.equal(new Set(Array.from({ length: TWISTS.length }, (_, i) => dailyDef(keyAt(n0 + i)).twist)).size, TWISTS.length);
  for (const key of days) assert.equal(!!dailyDef(key).boss, new Date(`${key}T00:00Z`).getUTCDay() === 0, key);
});

test('điểm danh: một lần mỗi ngày, liền ngày thì thưởng to dần, bỏ một ngày thì tính lại từ đầu', () => {
  let s = newSave(), r;
  for (let i = 0; i < 9; i++) {
    r = play(s, days[i], lose(DAILY.minWaves)); s = r.save;
    assert.equal(r.gained.coins, 10 + DAILY.streak * Math.min(DAILY.streakMax, i + 1));
    assert.equal(dailyState(s, days[i]).streak, i + 1);
    r = play(s, days[i], lose(DAILY.minWaves)); s = r.save;
    assert.equal(r.gained.coins, 10, 'chơi lại trong ngày không điểm danh lần nữa');
  }
  assert.equal(dailyState(s, days[9]).streak, 9);
  assert.equal(dailyState(s, days[10]).streak, 0);
  r = play(s, days[10], lose(5));
  assert.equal(r.gained.streak, 1);
  assert.equal(r.save.daily.days, 10);
  assert.equal(play(newSave(), days[0], lose(DAILY.minWaves - 1)).gained.streak, undefined, 'bỏ cuộc sớm thì chưa tính là đi chợ');
});

test('thưởng thắng chỉ một lần mỗi ngày, chỉnh lùi ngày cũng không nhận lại', () => {
  const a = play(newSave(), days[5], win());
  assert.equal(a.gained.coins, 30 + DAILY.reward + DAILY.streak);
  assert.ok(a.gained.first && a.gained.record);
  const b = play(a.save, days[5], win({ kills: 1 }));
  assert.equal(b.gained.coins, 30); assert.ok(!b.gained.first && !b.gained.record);
  assert.equal(b.save.daily.score, a.gained.score, 'giữ điểm cao nhất');
  const c = play(b.save, days[3], win({ kills: 900 }));
  assert.equal(c.gained.coins, 30); assert.deepEqual(c.save.daily, b.save.daily);
  // Thua trước rồi mới thắng thì vẫn được đủ thưởng thắng.
  const d = play(play(newSave(), days[1], lose(4)).save, days[1], win());
  assert.equal(d.gained.coins, 30 + DAILY.reward);
});

test('điểm: thắng hơn thua, nhanh hơn, nhiều sao hơn thì cao hơn', () => {
  assert.ok(dailyScore(win()) > dailyScore({ ...win(), won: false, stars: 0 }));
  assert.ok(dailyScore(win({ time: 200 })) > dailyScore(win()));
  assert.ok(dailyScore(win({ stars: 3 })) > dailyScore(win()));
  assert.ok(dailyScore(win({ plantsLost: 99, kills: 0, waves: 0 })) >= 0);
});

test('bản lưu cũ chưa có phiên chợ vẫn đọc được, dữ liệu bậy được nắn lại', () => {
  const { daily, ...old } = newSave();
  assert.deepEqual(normalizeSave(old).daily, daily);
  assert.deepEqual(normalizeSave({ ...old, daily: { day: 'x', streak: 9 } }).daily, daily);
  assert.equal(normalizeSave({ ...old, daily: { day: days[0], streak: -4, score: 'a', went: 1 } }).daily.streak, 0);
  assert.equal(dailyOpen(newSave()), false);
  assert.ok(dailyOpen({ ...newSave(), levels: { [DAILY.after]: 1 } }));
  const s = play(newSave(), days[2], win()).save;
  assert.deepEqual(normalizeSave(JSON.parse(JSON.stringify(s))), s);
});

test('trận chợ dở mở lại được, ngày hỏng thì không', () => {
  const d = dailyDef(days[0]), state = createBattle({ mode: 'daily', def: d, loadout: d.loadout, meta: DAILY.meta, seed: d.seed });
  assert.ok(checkBattle({ mode: 'daily', id: days[0], state }));
  for (const id of ['2026-99-99', null, 5]) assert.equal(checkBattle({ mode: 'daily', id, state }), null);
});

test('luật lạ của chợ có tác dụng đúng như lời ghi', () => {
  const base = { ...dailyDef(days[0]), rules: {}, garden: 'vuon', water: [], blocked: [], boss: undefined };
  const mk = (rules) => createBattle({ mode: 'daily', def: { ...base, rules }, loadout: ['sen', 'ot'], meta: DAILY.meta, seed: 3 }), a = mk({});
  assert.equal(plantCost(mk({ costMul: 0.5 }), 'ot'), plantCost(a, 'ot') / 2);
  assert.ok(Math.abs(seedCooldown(mk({ cdMul: 0.34 }), 'ot') - seedCooldown(a, 'ot') * 0.34) < 1e-9);
  const soft = mk({ plantHp: 0.5, plantDmg: 1.5 }), st = (s) => baseStats(s, derived(s), 'ot', 1, null);
  assert.equal(st(soft).hp, st(a).hp / 2); assert.equal(st(soft).dmg, st(a).dmg * 1.5);
  assert.equal(hpMulAt(mk({ hpMul: 2 }), 1, false), 2); assert.equal(hpMulAt(mk({ hpMul: 2 }), 1, true), 1);
  const suns = (s) => { let n = 0; for (let i = 0; i < 60 * 13; i++) n += step(s, 1 / 60).filter((e) => e.t === 'sunSpawn').length; return n; };
  assert.ok(suns(mk({ skyMul: 3 })) >= 2 * suns(a));
  assert.ok(spawnEnemy(a, 'sau', 1));
});
