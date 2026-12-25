import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, step } from '../js/engine/battle.js';
import { spawnEnemy, planWave, hpMulAt } from '../js/engine/waves.js';
import { HARD_LEVELS, HARD_LEVEL, HARD, FIERCE } from '../js/data/hard.js';
import { LEVELS, LEVEL } from '../js/data/levels.js';
import { ENEMY } from '../js/data/enemies.js';
import * as M from '../js/meta.js';
import { checkBattle } from '../js/save.js';

const done = () => ({ ...M.newSave(), levels: Object.fromEntries(LEVELS.map((l) => [l.id, 1])) });
const win = { won: true, stars: 3, coins: 0, waves: 11, kills: 0, plantsLost: 0, buffaloUsed: 0, used: [], mixes: [] };

test('20 màn dữ, màn nào cũng nặng hơn màn gốc và không đụng tới màn gốc', () => {
  assert.equal(HARD_LEVELS.length, 20);
  const total = (def) => { const s = createBattle({ mode: 'campaign', def, loadout: ['ot'], seed: 1 }); let n = 0; for (let i = 1; i <= def.waves; i++) for (const u of planWave(s, i)) n += ENEMY[u.id].boss ? 0 : ENEMY[u.id].cost * hpMulAt(s, i, false); return n; };
  for (const h of HARD_LEVELS) { assert.ok(total(h) > total(LEVEL[h.id]) * 1.15, h.id); assert.ok(!LEVEL[h.id].rules); for (const id in h.pool) assert.ok(ENEMY[id]); }
});

test('mở sau khi thắng 4-5, đi lần lượt, sao lưu riêng', () => {
  const none = M.newSave(), all = done();
  assert.equal(M.levelOpen(none, '1-1', 'hard'), false); assert.equal(M.levelOpen(all, '1-1', 'hard'), true); assert.equal(M.levelOpen(all, '1-2', 'hard'), false);
  const { save, gained } = M.applyResult(all, { mode: 'hard', id: '1-1', result: { ...win, coins: HARD_LEVEL['1-1'].reward } });
  assert.equal(save.hard['1-1'], 3); assert.equal(save.levels['1-1'], 1); assert.ok(gained.first); assert.equal(gained.coins, HARD.reward + 60);
  assert.equal(M.levelOpen(save, '1-2', 'hard'), true); assert.equal(M.nextLevel(save, 'hard').id, '1-2'); assert.equal(M.levelAfter('1-5', 'hard').id, '2-1'); assert.equal(M.levelAfter('4-5', 'hard'), null);
  assert.deepEqual(M.normalizeSave(JSON.parse(JSON.stringify(save))).hard, { '1-1': 3 });
  assert.deepEqual(M.normalizeSave({ ...save, hard: { la: 3, '1-1': 9 } }).hard, { '1-1': 3 });
  const old = JSON.parse(JSON.stringify(save)); delete old.hard; assert.deepEqual(M.normalizeSave(old).hard, {});
});

const boss = (id, lv, sun = 1000) => {
  const s = createBattle({ mode: 'hard', def: HARD_LEVEL[lv], loadout: ['ot'], seed: 5 }); s.wave.timer = 1e6; s.sun = sun; s.def.rules.noSky = true;
  for (let r = 0; r < 5; r++) s.plants.push({ uid: s.nextUid++, id: 'saurieng', row: r, col: 1, level: 1, branch: null, hp: 9e5, maxHp: 9e5, age: 0, atkT: 99, atkAnim: 0, stunT: 0, flash: 0, haste: 0, load: false, spent: 0, revived: false });
  const e = spawnEnemy(s, id, 2, 8.9); e.skT = 0.1; e.hp = e.maxHp = 1e7; return { s, e };
};
const run = (s, t) => { const ev = []; for (let i = 0; i < t * 60; i++) ev.push(...step(s, 1 / 60)); return ev; };
const kinds = (ev, k) => ev.filter((e) => e.t === 'bossSkill' && e.kind === k);

test('trùm Vườn Dữ ra chiêu mới, bản thường thì không', () => {
  let { s } = boss('vuasau', '1-5'); assert.equal(kinds(run(s, 1), 'bind').length, 3); assert.equal(s.plants.filter((p) => p.stunT > 3).length, 3);
  ({ s } = boss('cuachua', '2-5')); const f = spawnEnemy(s, 'sau', 0, 8); run(s, 1); assert.equal(f.shield, FIERCE.cuachua.shield);
  ({ s } = boss('quachua', '3-5')); assert.equal(kinds(run(s, 4), 'steal')[0].n, 200); assert.equal(s.sun, 800);
  ({ s } = boss('heotinh', '4-5')); assert.ok(kinds(run(s, 13), 'charge').length >= 2);
  ({ s } = boss('heotinh', '4-5')); delete s.def.rules.fierce; assert.equal(kinds(run(s, 11), 'charge').length, 1);
  const h = createBattle({ mode: 'hard', def: HARD_LEVEL['4-5'], loadout: ['ot'], seed: 5 }); assert.equal(hpMulAt(h, 11, true), HARD_LEVEL['4-5'].rules.bossHp); assert.ok(HARD_LEVEL['4-5'].rules.bossHp > 1.5);
  assert.ok(checkBattle({ mode: 'hard', id: '4-5', state: h })); assert.equal(checkBattle({ mode: 'hard', id: '9-9', state: h }), null);
});
