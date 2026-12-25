import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, step } from '../js/engine/battle.js';
import { spawnEnemy } from '../js/engine/waves.js';
import { turnSky, weatherAt } from '../js/engine/weather.js';
import { fireStraight } from '../js/engine/shots.js';
import { context } from '../js/engine/util.js';
import { LEVELS, LEVEL, ENDLESS, CHALLENGES, CHALLENGE } from '../js/data/levels.js';
import { WEATHER } from '../js/data/weather.js';
import { PLANT } from '../js/data/plants.js';

const mk = (kind, def = { ...LEVEL['1-4'], weather: [[1, kind]] }) => {
  const s = createBattle({ mode: 'campaign', def, loadout: ['sen', 'ot', 'saurieng'], seed: 5 });
  s.wave.timer = 1e6; s.sun = 9999; turnSky(context(s), 1);
  return s;
};
const plant = (s, id, row, col) => { const p = { uid: s.nextUid++, id, row, col, level: 1, branch: null, hp: 300, maxHp: 1000, age: 0, atkT: 99, atkAnim: 0, stunT: 0, flash: 0, haste: 0, load: false, spent: 0, revived: false }; s.plants.push(p); return p; };
const run = (s, t) => { const ev = []; for (let i = 0; i < t * 60; i++) ev.push(...step(s, 1 / 60)); return ev; };

test('màn ghi trời gì ở đợt nào thì phải đúng tên và nằm trong số đợt', () => {
  for (const d of [...LEVELS, ...CHALLENGES]) for (const [w, k] of d.weather || []) assert.ok(WEATHER[k] && w >= 1 && w <= d.waves, d.id);
  const s = createBattle({ mode: 'endless', def: ENDLESS, garden: 'vuon', loadout: ['ot'], seed: 9 });
  assert.equal(weatherAt(s, 6), null); assert.equal(weatherAt(s, 8), null);
  assert.equal(new Set([7, 11, 15].map((i) => weatherAt(s, i))).size, 3);
  const b = createBattle({ mode: 'challenge', def: CHALLENGE['mua-bao'], loadout: ['ot'], seed: 9 });
  for (let i = 1; i <= 10; i++) assert.ok(weatherAt(b, i));
});

test('mưa hồi máu cây, ngưng nắng trời, tạnh đúng giờ', () => {
  const s = mk('mua'), p = plant(s, 'saurieng', 2, 4); s.skyT = 0.5;
  const ev = run(s, 5);
  assert.ok(Math.abs(p.hp - 300 - 1000 * WEATHER.mua.heal * 5) < 2);
  assert.equal(s.suns.length, 0); assert.ok(ev.some((e) => e.t === 'heal'));
  assert.ok(run(s, WEATHER.mua.dur - 4.9).some((e) => e.t === 'weather' && !e.on)); assert.equal(s.weather, null);
  run(s, 1); assert.ok(s.suns.length > 0);
});

test('gió thổi dạt đạn bay xa sang hàng bên đúng một lần, không ra khỏi vườn; quái gần vẫn trúng', () => {
  const s = mk('gio'); s.weather.dir = 1;
  const shoot = (row) => { fireStraight(context(s), { id: 'ot', row, col: 0, level: 1 }, { ...PLANT.ot.stats }, row, 40); return s.shots.at(-1); };
  const a = shoot(2), edge = shoot(4);
  for (let i = 0; i < 90; i++) step(s, 1 / 60);
  assert.equal(a.row, 3); assert.equal(edge.row, 4);
  const e = spawnEnemy(s, 'sau', 2, 2.5), hp = e.hp; shoot(2); run(s, 0.4); assert.ok(e.hp < hp);
});

test('gió ngược làm quái bay chậm, quái bộ và trùm bay thì không', () => {
  const s = mk('gio'), q = spawnEnemy(s, 'qua', 1, 9), g = spawnEnemy(s, 'sau', 2, 9);
  step(s, 1 / 60); assert.ok(Math.abs(q.v / (0.34 * q.sv) - WEATHER.gio.airMul) < 1e-9); assert.ok(Math.abs(g.v / (0.22 * g.sv) - 1) < 1e-9);
});

test('sét báo trước rồi mới đánh, trúng cả quái lẫn cây; chép state giữa chừng vẫn y hệt', () => {
  const s = mk('sam'); s.weather.next = 99;
  const e = spawnEnemy(s, 'boxit', 2, 4.9), far = spawnEnemy(s, 'sau', 3, 4.5), p = plant(s, 'gung', 2, 4), hp = e.hp;
  s.weather.bolts.push({ row: 2, col: 4, t: 0, dur: 1 });
  run(s, 0.9); assert.equal(e.hp, hp);
  const t = JSON.parse(JSON.stringify(s)), ev = run(s, 0.2); run(t, 0.2);
  assert.deepEqual(t, JSON.parse(JSON.stringify(s)));
  assert.ok(ev.some((x) => x.t === 'bolt')); assert.equal(e.hp, hp - WEATHER.sam.dmg); assert.equal(far.hp, far.maxHp);
  assert.ok(p.stunT > 1.5 && p.hp < 300);
  const z = mk('sam'); assert.ok(run(z, 17).filter((x) => x.t === 'bolt').length >= 5);
});
