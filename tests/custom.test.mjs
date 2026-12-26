import test from 'node:test';
import assert from 'node:assert/strict';
import { COLS } from '../js/data/field.js';
import { normalizeMap, newMap, mapId, readMap, mapKey, mapLink, mapDef, paint, customDef } from '../js/custom.js';
import { MAKER } from '../js/data/maker.js';
import { readLink, ticketOf, duelLink, duelBattle } from '../js/duel.js';
import { pack } from '../js/link.js';
import { newSave, normalizeSave, applyResult, mapMine, mapWon } from '../js/meta.js';
import { checkBattle } from '../js/save.js';
import { createBattle, step } from '../js/engine/battle.js';
import { planWave } from '../js/engine/waves.js';
import { GARDENS, ENDLESS } from '../js/data/levels.js';
import { ENEMIES, BOSSES } from '../js/data/enemies.js';

const big = normalizeMap({ name: 'Sông Quái Vật 🌶️', by: 'Bảy', garden: 'dem', rivers: [1, 3], rock: [4, 40, 13, 22], water: [0, 1, 36], foes: ['sau', 'qua', 'heo', 'caloc', 'dia', 'cua'], boss: 'sauchua', waves: 15, hard: 4, sky: 'sam', seed: 4294967295 });
const res = (won, o = {}) => ({ won, kills: 20, waves: 8, stars: won ? 2 : 0, time: 200, plantsLost: 3, coins: 100, gone: [], ...o });

test('màn đi một vòng qua link vẫn y nguyên và đủ ngắn', () => {
  for (const m of [newMap(7, 'Tí'), big]) {
    assert.deepEqual(readMap(mapId(m)), m); const l = mapLink(m); assert.ok(l.length < 520, `${l.length}`);
    assert.deepEqual(readLink(`Qua nổi không? ${l}`), { map: mapId(m) });
  }
  assert.ok(!big.water.concat(big.rock).some((i) => [1, 3].includes(Math.floor(i / 9))), 'hàng sông không có ô khác');
});
test('link hỏng hay bịa thì null, không ném lỗi', () => {
  const id = mapId(big);
  for (const x of ['', null, id.slice(0, -3), `${id}a`, pack([2]), pack({}), pack([1, 'a', 'b', '__proto__', [], [], [], ['sau'], '', 8, 1, '', 1]), pack([1, 'a', 'b', 'vuon', [], [], [], ['constructor'], '', 8, 1, '', 1])]) { assert.equal(readMap(x), null); assert.equal(customDef(x), null); }
  assert.equal(readLink('#man=abc.def'), null);
  const wild = readMap(pack([1, {}, [], 'cho', [0, 1, 2, 3, 4, 9], [-1, 2.5, 99, 5], 'x', ['heo', 'sau', 'sau'], 'x', 1e9, -4, 'constructor', null]));
  assert.deepEqual([wild.rivers.length, wild.rock, wild.water, wild.foes, wild.boss, wild.waves, wild.hard, wild.sky, wild.seed], [3, [], [], ['sau', 'heo'], '', 15, 0, '', 1]);
});
test('màn nào dựng ra cũng đánh được, lưu dở được, hai máy gặp cùng đợt quái', () => {
  for (const g of GARDENS) for (const f of ENEMIES) {
    const m = normalizeMap({ ...big, garden: g.id, foes: [f.id], boss: BOSSES[f.id.length % BOSSES.length].id, waves: 5, hard: 0 }), id = mapId(m), def = customDef(id);
    const mk = () => createBattle({ mode: 'custom', def, garden: def.garden, loadout: ['sen', 'ot'], meta: { plants: {}, home: {} }, seed: def.seed }), a = mk(), b = mk();
    for (let i = 1; i <= 5; i++) { assert.ok(planWave(a, i).length); assert.deepEqual(planWave(a, i), planWave(b, i)); }
    for (let i = 0; i < 40; i++) step(a, 1 / 10);
    assert.ok(checkBattle({ mode: 'custom', id, state: JSON.parse(JSON.stringify(a)) }), f.id);
  }
});
test('bút vẽ: đặt, chạm lại thì bỏ, có giới hạn', () => {
  let m = newMap(3); const go = (...a) => { const r = paint(m, ...a); if (r.map) m = r.map; return r; };
  go('da', 0, 4); assert.deepEqual(m.rock, [4]); go('nuoc', 0, 4); assert.deepEqual([m.rock, m.water], [[], [4]]); go('nuoc', 0, 4); assert.deepEqual(m.water, []);
  go('da', 2, 2); go('song', 2, 0); assert.deepEqual([m.rivers, m.rock], [[2], []]); assert.ok(go('da', 2, 1).reason);
  go('song', 0, 0); go('song', 4, 0); assert.ok(go('song', 1, 0).reason); go('dat', 4, 3); assert.deepEqual(m.rivers, [0, 2]);
  for (let i = 0; i < 27; i++) go('da', [1, 3, 4][Math.floor(i / 9)], i % 9);
  assert.equal(m.rock.length, MAKER.maxCells);
});
test('thưởng, sổ màn đã qua, sửa màn thì phải qua lại, thách bạn được', () => {
  const id = mapId(big), own = { ...newSave(), maps: { mine: [id], won: [] } };
  assert.ok(mapMine(own, id) && mapMine(own, mapId({ ...big, by: 'Tèo' })) && !mapMine(newSave(), id));
  const lose = applyResult(own, { mode: 'custom', id, result: res(false) }); assert.equal(mapWon(lose.save, id), false); assert.equal(lose.gained.coins, 30);
  const a = applyResult(own, { mode: 'custom', id, result: res(true) }); assert.equal(a.gained.coins, 30); assert.ok(mapWon(a.save, id)); assert.ok(a.gained.badges.includes('tho-ve')); assert.equal(a.save.tally.kills, 0);
  assert.equal(mapWon(a.save, mapId({ ...big, waves: 9 })), false); assert.ok(mapWon(a.save, mapId({ ...big, name: 'Khác' })));
  const b = applyResult(newSave(), { mode: 'custom', id, result: res(true) }); assert.equal(b.gained.coins, 30 + MAKER.prize); assert.equal(applyResult(b.save, { mode: 'custom', id, result: res(true) }).gained.coins, 30);
  assert.deepEqual(normalizeSave(JSON.parse(JSON.stringify(a.save))), a.save); assert.deepEqual(normalizeSave({ ...newSave(), maps: { mine: ['x', id], won: ['__proto__', 5] } }).maps, { mine: [id], won: [] });
  const def = mapDef(big), s = createBattle({ mode: 'custom', def, garden: def.garden, loadout: ['sen', 'ot'], meta: { plants: {}, home: {} }, seed: 5 }), t = ticketOf(s, 'custom', id, res(true));
  const got = readLink(duelLink(t)).ticket; assert.deepEqual(got, t); assert.equal(duelBattle(got).def.name, big.name); assert.notEqual(mapKey(big), mapKey(newMap(1)));
});

test('link màn đời đầu (sân 9 cột) mở ra vẫn đúng hàng, đúng cột', () => {
  const old = pack([1, 'Cũ', '', 'rung', [], [9 + 4], [18, 44], ['sau'], '', 8, 1, '', 5]), m = readMap(old);
  assert.deepEqual(m.rock, [COLS + 4]); assert.deepEqual(m.water, [2 * COLS, 4 * COLS + 8]);
});

test('trận dở lưu từ sân 9 cột mở ra thành sân 12 cột', () => {
  const s = createBattle({ mode: 'endless', def: ENDLESS, garden: 'vuon', loadout: ['ot'], meta: {}, seed: 1 }); s.cols = 9;
  assert.equal(checkBattle(JSON.parse(JSON.stringify({ mode: 'endless', state: s }))).state.cols, COLS);
});
