import test from 'node:test';
import assert from 'node:assert/strict';
import { RAIDS, RAID, planOf } from '../js/data/raid.js';
import { PLANT } from '../js/data/plants.js';
import { ENEMY } from '../js/data/enemies.js';
import { createBattle, step, place, canPlace, upgrade, sell, upgradeInfo, result } from '../js/engine/battle.js';
import { newSave, normalizeSave, applyResult, raidOpen } from '../js/meta.js';
import { checkBattle } from '../js/save.js';

// Lời giải do tools/raid.mjs tìm ra, hàng lời nhiều phá trước; '~' là thả cách nhau 5 giây. Đổi vườn thì tìm lại.
const SOLVE = {
  'quai-1': '2 sau, 1 kien, 3 sau kien',
  'quai-2': '1 sau, 0 caocao, 3 caocao, 4 sau sau, 2 caocao caocao',
  'quai-3': '1 kien, 0 qua, 3 qua, 4 qua, 2~ sau qua',
  'quai-4': '4 sau, 0 sau sau, 2 caocao, 3 caocao, 1~ oc sau',
  'quai-5': '1 oc, 2 kien kien, 0 kien cua, 3 oc oc, 4 oc cua',
  'quai-6': '3 caocao, 1 caocao caocao, 2 caocao caocao, 4 caocao caocao, 0 qua',
  'quai-7': '4 sau sau, 0 sau sau chuot, 1 sau chuot chuot, 2 oc oc oc, 3 oc oc oc',
  'quai-8': '3 qua, 4 qua, 1 heo, 0 kien qua, 2 kien qua',
  'quai-9': '0 sau sau, 2 caocao, 1 caocao, 3 caocao caocao, 4 caocao caocao',
  'quai-10': '2 qua, 3 qua, 1 oc oc oc, 4 buom buom, 0 kien qua qua',
};

const open = (def) => createBattle({ mode: 'raid', def, meta: {}, seed: def.seed });
/** Chơi trọn màn bằng lời giải từng hàng, hàng lời nhiều phá trước, đúng số nắng được phát. */
function play(def) {
  const s = open(def), rows = SOLVE[def.id].split(', ').map((x) => { const [r, ...q] = x.split(' '); return { row: Number(r[0]), q, gap: r[1] ? 5 : RAID.cd }; });
  for (const { row, q, gap } of rows) {
    let i = 0, next = s.time;
    for (let t = 0; t < 3000 && s.status === 'play' && (i < q.length || s.enemies.length); t++) {
      if (i < q.length && s.time >= next) { const r = place(s, s.slots.findIndex((x) => x.id === q[i]), row, RAID.line); if (r.ok) { i++; next = s.time + gap; } else if (r.reason === 'nang' || r.reason === 'xong') break; }
      step(s, 1 / 20);
    }
  }
  return s;
}

test('dữ liệu: cây, quái, giá, sao đều hợp lệ', () => {
  for (const r of RAIDS) {
    assert.equal(r.raid.plan.length, r.rows.length); assert.ok(r.raid.plan.every((l) => l.split(' ').length === RAID.line), r.id);
    assert.ok(planOf(r).every((p) => PLANT[p.id] && p.level <= 2) && r.raid.foes.every((f) => ENEMY[f] && RAID.price[f]));
    assert.ok(r.raid.par[0] < r.raid.par[1] && planOf(r).some((p) => p.id === 'sen'));
  }
});
for (const r of RAIDS) test(`${r.id} phá được bằng số nắng được phát, đủ 3 sao`, () => {
  const s = play(r); assert.equal(s.status, 'won', `còn ${s.sun} nắng, phá ${s.raid.done.length}`);
  const got = result(s); assert.equal(got.stars, 3, `dư ${s.sun}, cần ${r.raid.par[1]}`); assert.equal(got.coins, r.reward); assert.equal(got.kills, 0);
});
test('luật thả: đúng vạch, hàng phá rồi thì thôi, vườn của máy không đụng được', () => {
  const s = open(RAIDS[0]), uid = s.plants[0].uid;
  assert.equal(canPlace(s, 0, 1, 4).reason, 'vach'); assert.equal(canPlace(s, 0, 0, 6).reason, 'vach'); assert.equal(canPlace(s, 0, 9, 6).ok, false);
  assert.equal(upgrade(s, uid).ok, false); assert.equal(sell(s, uid).ok, false); assert.equal(upgradeInfo(s, uid), null);
  const n = s.sun; assert.ok(place(s, 0, 2, 5).ok); assert.equal(s.sun, n - RAID.price.sau); assert.equal(canPlace(s, 0, 2, 5).reason, 'hoi');
  for (let i = 0; i < 3000 && !s.raid.done.length; i++) step(s, 1 / 20);
  assert.deepEqual(s.raid.done, [2]); assert.equal(s.sun, n - RAID.price.sau + RAID.gain); assert.equal(canPlace(s, 0, 2, 5).reason, 'xong'); assert.equal(s.suns.length, 0);
  assert.ok(checkBattle({ mode: 'raid', id: 'quai-1', state: JSON.parse(JSON.stringify(s)) }));
  s.sun = 0; step(s, 1 / 20); assert.equal(s.status, 'lost');
});
test('thưởng, sao và thứ tự mở màn', () => {
  let s = { ...newSave(), levels: { [RAID.after]: 1 } };
  assert.ok(!raidOpen(newSave(), 'quai-1') && raidOpen(s, 'quai-1') && !raidOpen(s, 'quai-2') && !raidOpen(s, 'x'));
  const go = (stars, won = true) => applyResult(s, { mode: 'raid', id: 'quai-1', result: { won, stars, coins: won ? 100 : 0, waves: 3, kills: 0 } });
  assert.deepEqual(go(0, false).save.raids, {});
  const a = go(2); assert.equal(a.gained.coins, 140); s = a.save; assert.ok(raidOpen(s, 'quai-2')); assert.equal(s.raids['quai-1'], 2);
  const b = go(1); assert.equal(b.save.raids['quai-1'], 2); assert.equal(b.gained.coins, 40);
  assert.deepEqual(normalizeSave(JSON.parse(JSON.stringify(s))), s); assert.deepEqual(normalizeSave({ ...s, raids: { 'quai-1': 9, la: 2 } }).raids, { 'quai-1': 3 });
});
