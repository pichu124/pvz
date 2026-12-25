import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/run.js';
import { RUN, CHARMS, CHARM, TALES, STOPS, ACTS, ROAD } from '../js/data/run.js';
import { PLANT } from '../js/data/plants.js';
import { ENEMY } from '../js/data/enemies.js';
import { newSave, normalizeSave, startRun, applyResult, tripOpen, closeRun } from '../js/meta.js';
import { checkBattle } from '../js/save.js';
import { createBattle, step, result } from '../js/engine/battle.js';
import { baseStats, derived } from '../js/engine/stats.js';

const seeds = Array.from({ length: 60 }, (_, i) => i * 7919 + 1);
const win = (o = {}) => ({ won: true, kills: 9, gone: [], waves: 5, coins: 0, stars: 3, ...o });
/** Đi tới lui theo số seed, gọi see() ở mỗi bước. */
function walk(seed, see = () => {}, tier = 0) {
  let r = R.newRun(seed, tier);
  for (let n = 0; n < 200; n++) {
    see(r);
    if (r.stage === 'duong') { const w = R.waysOf(r); r = R.enter(r, w[(seed + n) % w.length]).run; }
    else if (r.stage === 'qua') r = R.take(r, n % 7 === 3 && r.at ? null : (seed + n) % r.offers[0].length).run;
    else if (r.stage === 'cho') { for (let i = 0; i < r.shop.length; i++) { const b = R.buy(r, i); if (b.ok) r = b.run; } r = R.leave(r).run; }
    else if (r.stage === 'nghi') r = R.rest(r, n % 2 ? null : Object.keys(r.plants).find((id) => r.plants[id] < RUN.maxLv) ?? null).run;
    else if (r.stage === 'la') { const t = [0, 1, 2].map((i) => R.answer(r, (i + n) % 3)).find((x) => x.ok); r = t.run; }
    else { const x = R.afterBattle(r, win({ gone: n % 3 ? [n % 5] : [] })); r = x.run; if (x.over) return { r, ...x }; }
  }
  assert.fail('đi mãi không tới');
}

test('đường nào cũng tới được trùm, bến nào cũng có lối vào, cùng seed thì y nhau', () => {
  for (const s of seeds) {
    const end = walk(s, (r) => {
      assert.equal(r.road.length, ROAD.length);
      r.road.forEach((row, f) => { if (f < 4) for (const x of row) assert.ok(x.to.length && x.to.every((j) => r.road[f + 1][j])); if (f) row.forEach((_, j) => assert.ok(r.road[f - 1].some((x) => x.to.includes(j)))); });
      assert.ok(Object.keys(r.plants).length <= RUN.maxPlants && r.money >= 0 && new Set(r.charms).size === r.charms.length);
      assert.deepEqual(R.normalizeRun(JSON.parse(JSON.stringify(r))), r, r.stage);
    });
    assert.ok(end.won && end.r.stops === R.TOTAL_STOPS && end.r.bosses === 3);
  }
  assert.deepEqual(walk(5), walk(5));
});

test('đề trận ở mọi bến đều dựng được, mang đúng cây, thẻ, bùa và trâu vắng', () => {
  for (const s of seeds.slice(0, 25)) walk(s, (r) => {
    if (r.stage !== 'tran') return;
    const b = R.battleOf(r), st = createBattle({ mode: 'run', ...b });
    assert.deepEqual(b, R.battleOf(r));
    assert.deepEqual(st.cards.owned, r.cards); assert.deepEqual(st.slots.map((x) => x.id), Object.keys(r.plants));
    assert.deepEqual(st.buffalo.filter((x) => x.st === 'gone').map((x) => x.row), [...r.tired].sort());
    for (const id of Object.keys(b.def.pool)) assert.ok(ENEMY[id]);
    for (let i = 0; i < 120; i++) step(st, 1 / 60);
    assert.ok(checkBattle({ mode: 'run', id: 'chuyen', state: JSON.parse(JSON.stringify(st)) }));
    assert.ok(result(st).gone.length === r.tired.length);
  });
});

test('bùa nào cũng có tác dụng, chuyện lạ nào cũng luôn có lối thoát', () => {
  const r0 = { ...R.newRun(3), stage: 'tran', at: [0, 0], plants: Object.fromEntries(['sen', 'ot', 'saurieng', 'bacha', 'tre', 'mit', 'dua', 'khom'].map((k) => [k, 0])) };
  const look = (r) => { const b = R.battleOf(r), s = createBattle({ mode: 'run', ...b }); return JSON.stringify([s.sun, s.def.rules, derived(s).sp, s.slots, Object.keys(r.plants).map((id) => baseStats(s, derived(s), id, 1, null))]); };
  for (const c of CHARMS) { assert.ok(!c.need || c.need.every((id) => PLANT[id])); if (!c.shop && !c.back) assert.notEqual(look({ ...r0, charms: [c.id] }), look(r0), c.id); }
  for (const t of TALES) assert.ok(t.choices.some((c) => !c.cost), t.id);
  assert.ok(R.priceOf({ ...r0, charms: ['loi-khoe'] }, { t: 'up', id: 'ot' }) < R.priceOf(r0, { t: 'up', id: 'ot' }));
  assert.deepEqual(R.afterBattle({ ...r0, charms: ['chuong-dong'] }, win({ gone: [1, 2] })).run.tired, [2]);
  assert.ok(ACTS.flat().every((a) => ENEMY[a.boss].boss) && Object.keys(CHARM).length === CHARMS.length && STOPS.trum);
});

test('không đi tắt, không mua chịu, không lấy hai lần', () => {
  let r = R.newRun(9);
  assert.equal(R.enter(r, 0).ok, false); assert.equal(R.take(r, 7).ok, false);
  r = R.take(r, 0).run; assert.equal(R.take(r, 0).ok, false); assert.equal(R.enter(r, 5).ok, false);
  assert.equal(R.leave(r).ok, false); assert.equal(R.rest(r).ok, false); assert.equal(R.answer(r, 0).ok, false);
  const shop = { ...r, at: [1, 0], stage: 'cho', money: 0, shop: [{ t: 'up', id: 'ot', sold: false }, { t: 'trau', sold: false }] };
  assert.equal(R.buy(shop, 0).reason, 'dong'); assert.equal(R.buy({ ...shop, money: 999 }, 1).reason, 'du');
  const b = R.buy({ ...shop, money: 999 }, 0); assert.ok(b.ok); assert.equal(R.buy(b.run, 0).ok, false); assert.equal(b.run.plants.ot, 2);
});

test('nối với bản lưu: thắng thì đi tiếp, thua hay trọn chuyến thì khép và trả xu', () => {
  assert.equal(tripOpen(newSave()), false);
  let s = startRun({ ...newSave(), levels: { [RUN.after]: 1 } }, 4, 5);
  assert.equal(s.run.tier, 0); // chưa mở cấp cao thì không nhận
  s.run = R.enter(R.take(s.run, 0).run, 0).run;
  assert.deepEqual(normalizeSave(JSON.parse(JSON.stringify(s))), s);
  const def = R.battleOf(s.run).def, go = applyResult(s, { mode: 'run', id: 'chuyen', result: win(), def });
  assert.equal(go.gained.trip.over, false); assert.equal(go.save.run.stage, 'qua'); assert.equal(go.save.run.stops, 1);
  const lose = applyResult(s, { mode: 'run', id: 'chuyen', result: win({ won: false }), def });
  assert.equal(lose.save.run, null); assert.equal(lose.save.trip.runs, 1); assert.equal(lose.save.trip.tier, 0);
  const full = closeRun(s, walk(8).r, true); assert.equal(full.save.trip.tier, 1); assert.ok(full.gained.coins > 500);
  for (const bad of [1, {}, { ...s.run, plants: { la: 1 } }, { ...s.run, at: [9, 9] }, { ...s.run, stage: 'bay' }, { ...s.run, charms: ['x'] }, { ...s.run, road: [] }, { ...s.run, money: -5 }, { ...s.run, stage: 'cho' }]) assert.equal(normalizeSave({ ...s, run: bad }).run, null);
});
