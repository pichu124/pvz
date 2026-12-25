import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, step, ram, canRam, result } from '../js/engine/battle.js';
import { spawnEnemy, planWave } from '../js/engine/waves.js';
import { hurt } from '../js/engine/combat.js';
import { context } from '../js/engine/util.js';
import { LEVEL, CHALLENGE } from '../js/data/levels.js';
import { ENEMY, RAM } from '../js/data/enemies.js';

const mk = (def = LEVEL['1-4']) => { const s = createBattle({ mode: 'campaign', def, loadout: ['sen', 'ot'], seed: 3 }); s.wave.timer = 1e6; return s; };
const slay = (s, e) => { const c = context(s); hurt(c, e, 1e9, 'splash', null, 'ot'); return c.ev; };

test('hạ hết quái một đợt thì thanh húc lên đúng một phần, đợt nào cũng vậy', () => {
  for (const w of [2, 5, 7]) {
    const s = mk(); s.wave.index = w;
    for (const u of planWave(s, w)) { const e = spawnEnemy(s, u.id, u.row); slay(s, e); }
    assert.ok(s.rage > RAM.perWave * 0.6 && s.rage <= RAM.perWave + 1e-9, `${w}: ${s.rage}`);
  }
});

test('thanh chưa đầy thì không húc được; đầy thì báo một lần, húc xong về 0', () => {
  const s = mk();
  assert.equal(ram(s, 2).ok, false);
  s.rage = 0.999;
  assert.ok(slay(s, spawnEnemy(s, 'sau', 2)).some((e) => e.t === 'ramReady'));
  assert.ok(!slay(s, spawnEnemy(s, 'sau', 2)).some((e) => e.t === 'ramReady'));
  assert.ok(canRam(s)); assert.equal(ram(s, 9).ok, false);
  assert.ok(ram(s, 2).ok); assert.equal(s.rage, 0); assert.equal(canRam(s), false);
});

test('cú húc dọn sạch đúng một hàng, trâu giữ nhà vẫn còn, quái bị húc không làm đầy thanh', () => {
  const s = mk(); s.rage = 1;
  for (const [id, x] of [['sau', 3], ['cua', 5], ['qua', 6], ['heo', 8]]) spawnEnemy(s, id, 2, x);
  const other = spawnEnemy(s, 'sau', 1, 5);
  ram(s, 2);
  for (let i = 0; i < 120; i++) step(s, 1 / 60);
  assert.deepEqual(s.enemies.map((e) => e.uid), [other.uid]);
  assert.equal(s.ram, null); assert.equal(s.rage, 0);
  assert.ok(s.buffalo.every((b) => b.st === 'ready')); assert.equal(result(s).buffaloUsed, 0); assert.equal(result(s).bestRam, 4);
});

test('trùm chỉ mất một mảng máu; chép state giữa lúc húc vẫn chạy y hệt', () => {
  const s = mk(); s.rage = 1;
  const b = spawnEnemy(s, 'vuasau', 2, 6); ram(s, 1);
  for (let i = 0; i < 20; i++) step(s, 1 / 60);
  const t = JSON.parse(JSON.stringify(s));
  for (let i = 0; i < 90; i++) { step(s, 1 / 60); step(t, 1 / 60); }
  assert.deepEqual(t, JSON.parse(JSON.stringify(s)));
  assert.equal(b.hp, ENEMY.vuasau.hp - RAM.bossDmg);
});

test('màn không có trâu thì không có húc; trận dở từ bản cũ không có thanh vẫn chạy', () => {
  const s = mk(CHALLENGE['khong-trau']); s.wave.index = 1;
  slay(s, spawnEnemy(s, 'sau', 2)); assert.equal(s.rage, 0);
  s.rage = 1; assert.equal(canRam(s), false);
  const old = mk(); delete old.rage; delete old.ram; delete old.stats.bestRam;
  slay(old, spawnEnemy(old, 'sau', 2)); step(old, 1 / 60); assert.ok(old.rage > 0);
});
