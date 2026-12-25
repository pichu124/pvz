import test from 'node:test';
import assert from 'node:assert/strict';
import { BADGES, BADGE, DECOR_NAME, decorOf } from '../js/data/badges.js';
import { newSave, normalizeSave, applyResult, award, badgeProgress } from '../js/meta.js';
import { createBattle, place, upgrade, result, callWave, step } from '../js/engine/battle.js';
import { spawnEnemy } from '../js/engine/waves.js';
import { LEVELS, LEVEL, ENDLESS } from '../js/data/levels.js';
import { ICON } from '../js/ui/icons.js';
import { WEAR_BY_ID } from '../js/data/wear.js';
import { PLANT_ART, ENEMY_ART, ITEM_ART, PET_ART } from '../js/art/index.js';

const R = { won: true, stars: 3, coins: 50, waves: 8, kills: 20, plantsLost: 0, buffaloUsed: 0, time: 99, upgrades: 3, bosses: 0, calls: 0, used: ['sen', 'ot', 'tre', 'saurieng'], mixes: [], maxed: 0 };
const got = (mode, id, r, save = newSave()) => applyResult(save, { mode, id, result: { ...R, ...r } }).gained.badges;

test('dữ liệu huy hiệu: khoảng 30 cái, id và tên không trùng, hình và đồ trang trí có thật', () => {
  assert.ok(BADGES.length >= 30);
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  assert.equal(new Set(BADGES.map((b) => b.name)).size, BADGES.length);
  const pics = { plant: PLANT_ART, enemy: ENEMY_ART, item: ITEM_ART, wear: WEAR_BY_ID, pet: PET_ART, icon: ICON };
  for (const b of BADGES) {
    assert.ok(pics[b.pic[0]][b.pic[1]], b.id);
    assert.ok(!!b.of !== !!b.when && b.coins > 0 && ['dong', 'bac', 'vang'].includes(b.tier), b.id);
    if (b.decor) assert.ok(DECOR_NAME[b.decor], b.id);
  }
  assert.deepEqual([...decorOf(BADGES.map((b) => b.id))].sort(), Object.keys(DECOR_NAME).sort());
});

test('bản lưu mới chưa có huy hiệu nào, xét ngoài trận cũng không tự có', () => {
  assert.deepEqual(award(newSave()).got, []);
});

test('huy hiệu của một trận: đúng điều kiện mới có, chỉ trao một lần', () => {
  assert.ok(got('campaign', '1-2', {}).includes('khong-trau'));
  assert.ok(!got('campaign', '1-1', {}).includes('khong-trau'));
  assert.ok(!got('challenge', 'khong-trau', {}).includes('khong-trau'));
  assert.ok(got('campaign', '2-1', {}).includes('nguyen-vuon'));
  assert.ok(!got('campaign', '1-2', {}).includes('nguyen-vuon'));
  assert.ok(got('campaign', '1-5', { bosses: 1, used: ['sen', 'tre', 'saurieng'] }).includes('chi-tre'));
  assert.ok(!got('campaign', '1-5', { bosses: 1, used: ['tre', 'ot'] }).includes('chi-tre'));
  assert.ok(!got('campaign', '1-5', { won: false, bosses: 1, used: ['tre'] }).includes('chi-tre'));
  assert.ok(got('campaign', '1-3', { used: ['ot'] }).includes('khong-sen'));
  assert.ok(!got('challenge', 'nang-han', { used: ['ot'] }).includes('khong-sen'));
  assert.ok(got('campaign', '3-1', { upgrades: 0, buffaloUsed: 4, maxed: 8, calls: 5, mixes: ['1', '2', '3', '4', '5'] }).join().includes('khong-nang'));
  const a = applyResult(newSave(), { mode: 'campaign', id: '1-2', result: R });
  assert.ok(!applyResult(a.save, { mode: 'campaign', id: '1-2', result: R }).gained.badges.length);
  assert.equal(a.save.coins, a.gained.coins + a.gained.badges.reduce((n, id) => n + BADGE[id].coins, 0));
});

test('trận dở từ bản cũ thiếu sổ ghi: không lỗi, không trao nhầm', () => {
  const old = { used: undefined, mixes: undefined, bosses: undefined, calls: undefined, upgrades: undefined, maxed: undefined };
  assert.deepEqual(got('campaign', '2-1', { ...old, plantsLost: 3, buffaloUsed: 1 }), []);
});

test('huy hiệu đếm dần: cộng quái hạ được, có tiến độ, đủ sao và màn thì trao', () => {
  let s = newSave();
  for (let i = 0; i < 5; i++) s = applyResult(s, { mode: 'endless', id: ENDLESS.id, result: { ...R, won: false, waves: 2, bosses: 2 } }).save;
  assert.deepEqual(s.tally, { kills: 100, bosses: 10 });
  assert.ok(s.badges.includes('diet-100') && s.badges.includes('trum-10'));
  assert.deepEqual(badgeProgress(s, BADGE['diet-1000']), [100, 1000]);
  assert.equal(badgeProgress(s, BADGE['khong-trau']), null);
  const all = { ...newSave(), levels: Object.fromEntries(LEVELS.map((l) => [l.id, 3])) };
  assert.ok(['chu-vuon', 'lao-nong', 'thuc-dem', 'ke-giu-rung', 'du-sao'].every((id) => award(all).got.includes(id)));
});

test('bản lưu cũ và bản lưu bị sửa được nắn lại', () => {
  const { badges, tally, ...old } = newSave();
  assert.deepEqual(normalizeSave(old), newSave());
  assert.deepEqual(normalizeSave({ ...newSave(), badges: ['mo-hang', 'mo-hang', 'la'], tally: { kills: -4, bosses: 'x' } }).badges, ['mo-hang']);
});

test('engine ghi đủ chuyện trong trận để xét huy hiệu', () => {
  const s = createBattle({ mode: 'campaign', def: LEVEL['1-3'], loadout: ['sen', 'ot', 'gung'], seed: 2 });
  s.sun = 1e5;
  const put = (i, r, c) => { s.slots[i].cd = 0; assert.ok(place(s, i, r, c).ok); };
  put(1, 2, 3); put(1, 0, 3); put(2, 2, 4);
  const p = s.plants[0]; upgrade(s, p.uid); upgrade(s, p.uid, 'a');
  assert.ok(callWave(s).ok);
  const boss = spawnEnemy(s, 'vuasau', 2, 6); boss.hp = 1;
  for (let i = 0; i < 300; i++) step(s, 1 / 60);
  const r = result(s);
  assert.deepEqual(r.used, ['ot', 'gung']);
  assert.equal(r.mixes.length, 1);
  assert.deepEqual([r.upgrades, r.calls, r.bosses, r.maxed], [2, 1, 1, 1]);
});
