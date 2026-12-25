import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/meta.js';
import { LEVELS, LEVEL, ENDLESS, CHALLENGE } from '../js/data/levels.js';
import { PLANTS } from '../js/data/plants.js';
import { PLANT_META, HOME, BASE_SLOTS } from '../js/data/nursery.js';

const withLevels = (n, stars = 1) => ({ ...M.newSave(), levels: Object.fromEntries(LEVELS.slice(0, n).map((l) => [l.id, stars])) });
const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
const win = (stars, coins) => ({ won: true, stars, coins, waves: 5, kills: 20, plantsLost: 0, buffaloUsed: 0, time: 100 });

test('bản lưu mới: có Sen và Ớt, mở màn 1-1, chưa mở vô tận và thử thách', () => {
  const s = M.newSave();
  assert.deepEqual(M.unlocked(s), ['sen', 'ot']);
  assert.equal(M.levelOpen(s, '1-1'), true);
  assert.equal(M.levelOpen(s, '1-2'), false);
  assert.equal(M.levelOpen(s, 'khong-co'), false);
  assert.equal(M.endlessOpen(s), false);
  assert.equal(M.challengeOpen(s, 'nang-han'), false);
  assert.equal(M.slotCount(s), BASE_SLOTS);
  assert.equal(M.nextLevel(s).id, '1-1');
});

test('plantState nói rõ còn thiếu gì', () => {
  const s = M.newSave();
  assert.equal(M.plantState(s, 'sen'), 'open');
  assert.deepEqual(M.plantState(s, 'saurieng'), { need: 'level', level: '1-1' });
  const mit = M.plantState(s, 'mit');
  assert.equal(mit.need, 'coins'); assert.equal(mit.coins, 500); assert.equal(mit.ready, false);
  assert.equal(M.plantState(withLevels(6), 'mit').ready, true);
});

test('thắng màn thì mở màn sau, mở vô tận và thử thách theo dữ liệu', () => {
  assert.equal(M.levelOpen(withLevels(1), '1-2'), true);
  assert.equal(M.levelOpen(withLevels(1), '1-3'), false);
  assert.equal(M.endlessOpen(withLevels(3)), true);
  assert.equal(M.challengeOpen(withLevels(5), 'nang-han'), true);
  assert.equal(M.challengeOpen(withLevels(4), 'nang-han'), false);
  assert.equal(M.nextLevel(withLevels(25)), null);
  assert.equal(M.levelAfter('4-5').id, '5-1');
  assert.equal(M.levelAfter('5-5'), null);
});

test('mua cây: đủ điều kiện mới bán, chỉ trừ xu một lần', () => {
  const s = freeze({ ...withLevels(6), coins: 900 });
  assert.equal(M.buyPlant({ ...M.newSave(), coins: 900 }, 'mit').reason, 'khoa');
  assert.equal(M.buyPlant({ ...s, coins: 499 }, 'mit').reason, 'xu');
  assert.equal(M.buyPlant(s, 'tre').ok, false);
  const r = M.buyPlant(s, 'mit');
  assert.equal(r.ok, true); assert.equal(r.save.coins, 400); assert.ok(M.unlocked(r.save).includes('mit'));
  const again = M.buyPlant(r.save, 'mit');
  assert.equal(again.ok, false); assert.equal(again.reason, 'co'); assert.equal(again.save.coins, 400);
});

test('nâng cây ở vườn ươm: đúng giá, dừng ở cấp tối đa, cây khóa thì không nâng', () => {
  let s = freeze({ ...M.newSave(), coins: 40 });
  assert.equal(M.upPlant(s, 'tre').reason, 'khoa');
  let r = M.upPlant(s, 'ot');
  assert.equal(r.ok, true); assert.equal(r.save.coins, 0); assert.equal(r.save.plants.ot, 1);
  assert.equal(M.upPlant(r.save, 'ot').reason, 'xu');
  s = { ...M.newSave(), coins: 1e5 };
  for (let i = 0; i < PLANT_META.max; i++) s = M.upPlant(s, 'ot').save;
  assert.equal(s.plants.ot, PLANT_META.max);
  assert.equal(M.upPlant(s, 'ot').reason, 'max');
});

test('nâng nhà vườn: thúng hạt thêm ô mang cây', () => {
  let s = { ...M.newSave(), coins: 1e5 };
  for (const h of HOME) for (let i = 0; i < h.max; i++) { const r = M.upHome(s, h.id); assert.equal(r.ok, true); assert.equal(s.coins - r.save.coins, h.cost[i]); s = r.save; }
  for (const h of HOME) assert.equal(M.upHome(s, h.id).reason, 'max');
  assert.equal(M.slotCount(s), BASE_SLOTS + 3);
  assert.equal(M.upHome(s, 'bay-ba').reason, 'la');
});

test('chỉ số vườn ươm: mỗi cấp 6%, mốc 5 rẻ hơn, mốc 10 hồi nhanh hơn, nhịp đánh giữ nguyên', () => {
  const a = M.nurseryStats('ot', 0), b = M.nurseryStats('ot', 5), c = M.nurseryStats('ot', 10);
  assert.equal(a.dmg, 20); assert.ok(Math.abs(b.dmg - 26) < 1e-9); assert.ok(Math.abs(c.dmg - 32) < 1e-9);
  assert.equal(b.cost, 90); assert.equal(a.cooldown, 5); assert.equal(c.cooldown, 4);
  assert.equal(c.every, a.every);
});

test('thắng lần đầu: đủ thưởng, 20 xu mỗi sao mới, mở cây mới', () => {
  const s = freeze(M.newSave()), lv = LEVEL['1-1'];
  const { save, gained } = M.applyResult(s, { mode: 'campaign', id: '1-1', result: win(2, 14 + lv.reward) });
  assert.deepEqual(gained, { coins: 14 + lv.reward + 40, stars: 2, plants: ['saurieng'], first: true, record: false, badges: ['mo-hang'] });
  assert.equal(save.coins, gained.coins + 30); assert.equal(save.levels['1-1'], 2);
});

test('thắng lại: 40% thưởng, chỉ tính sao mới, không hạ sao cũ', () => {
  const s = { ...M.newSave(), levels: { '1-1': 2 } }, lv = LEVEL['1-1'];
  let r = M.applyResult(s, { mode: 'campaign', id: '1-1', result: win(3, 10 + lv.reward) });
  assert.equal(r.gained.coins, 10 + lv.reward * 0.4 + 20); assert.equal(r.gained.stars, 1); assert.equal(r.gained.first, false);
  r = M.applyResult(r.save, { mode: 'campaign', id: '1-1', result: win(1, 10 + lv.reward) });
  assert.equal(r.gained.stars, 0); assert.equal(r.save.levels['1-1'], 3); assert.deepEqual(r.gained.plants, []);
});

test('thua: giữ xu nhặt từ quái, không mở gì', () => {
  const r = M.applyResult(M.newSave(), { mode: 'campaign', id: '1-1', result: { won: false, stars: 0, coins: 7, waves: 2, kills: 3 } });
  assert.equal(r.save.coins, 7); assert.deepEqual(r.save.levels, {}); assert.equal(r.gained.first, false);
});

test('vô tận: xu theo đợt và kỷ lục', () => {
  const s = { ...withLevels(3), endless: { best: 10, kills: 50 } };
  let r = M.applyResult(s, { mode: 'endless', id: ENDLESS.id, result: { won: false, stars: 0, coins: 30, waves: 12, kills: 80 } });
  assert.equal(r.gained.coins, 30 + 12 * ENDLESS.coinPerWave); assert.equal(r.gained.record, true); assert.deepEqual(r.save.endless, { best: 12, kills: 80 });
  r = M.applyResult(r.save, { mode: 'endless', id: ENDLESS.id, result: { won: false, coins: 0, waves: 5, kills: 10 } });
  assert.equal(r.gained.record, false); assert.equal(r.save.endless.best, 12);
});

test('thử thách: lần đầu đủ thưởng, sau đó 40%', () => {
  const s = withLevels(5), reward = CHALLENGE['nang-han'].reward;
  const r = M.applyResult(s, { mode: 'challenge', id: 'nang-han', result: win(3, reward) });
  assert.equal(r.gained.coins, reward); assert.equal(r.gained.first, true); assert.equal(r.save.challenges['nang-han'], true); assert.deepEqual(r.save.levels, s.levels);
  assert.equal(M.applyResult(r.save, { mode: 'challenge', id: 'nang-han', result: win(3, reward) }).gained.coins, reward * 0.4);
});

test('gợi ý bộ cây: chỉ cây đã mở, đủ ô, bỏ cây bị cấm', () => {
  for (const n of [0, 1, 5, 12, 20]) for (const def of LEVELS) {
    const s = withLevels(n), got = M.suggestLoadout(s, def, 5), open = M.unlocked(s);
    assert.ok(got.length === Math.min(5, open.length) && got.every((id) => open.includes(id)) && new Set(got).size === got.length);
    assert.ok(got.includes('sen') && got.includes('ot'));
  }
  assert.ok(!M.suggestLoadout(withLevels(25), CHALLENGE['nang-han'], 5).includes('sen'));
  assert.equal(M.suggestLoadout(withLevels(25), LEVEL['4-5'], 3).length, 3);
});

test('normalizeSave nắn dữ liệu bậy', () => {
  assert.equal(M.normalizeSave(null), null); assert.equal(M.normalizeSave([]), null); assert.equal(M.normalizeSave({ v: 9 }), null);
  const s = M.normalizeSave({ v: 1, coins: -5, levels: { '1-1': 9, la: 3, constructor: 2 }, plants: { ot: 99, x: 1 }, bought: ['mit', 'mit', 'sen', 4], home: { 'o-cay': 50 }, seen: null, loadout: 'x', settings: { music: 7, speed: 9, calm: 'có' } });
  assert.equal(s.coins, 0); assert.deepEqual(s.levels, { '1-1': 3 }); assert.deepEqual(s.plants, { ot: 10 }); assert.deepEqual(s.bought, ['mit']);
  assert.deepEqual(s.home, { 'o-cay': 3 }); assert.deepEqual(s.settings, { music: 1, sfx: 0.8, calm: false, speed: 1 });
  assert.deepEqual(M.normalizeSave(M.newSave()), M.newSave());
});

test('mọi cây đều mở được khi chơi hết chiến dịch', () => {
  let s = { ...withLevels(25), coins: 1e5 };
  for (const p of PLANTS) if (M.plantState(s, p.id) !== 'open') s = M.buyPlant(s, p.id).save;
  assert.equal(M.unlocked(s).length, PLANTS.length);
});

test('cây vừa mở tự vào ô trống của bộ cây đang dùng, đầy ô thì thôi', () => {
  const won = { won: true, stars: 3, coins: 0 }, base = { ...M.newSave(), loadout: ['sen', 'ot'] };
  const a = M.applyResult(base, { mode: 'campaign', id: '1-1', result: won });
  assert.deepEqual(a.gained.plants, ['saurieng']);
  assert.deepEqual(a.save.loadout, ['sen', 'ot', 'saurieng']);
  const full = Array.from({ length: M.slotCount(base) }, (_, i) => ['sen', 'ot', 'bacha', 'tre', 'macco', 'chanh', 'gung', 'mit'][i]);
  assert.deepEqual(M.applyResult({ ...base, loadout: full }, { mode: 'campaign', id: '1-1', result: won }).save.loadout, full);
  assert.deepEqual(M.applyResult({ ...base, loadout: [] }, { mode: 'campaign', id: '1-1', result: won }).save.loadout, []);
});
