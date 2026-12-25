// Lỗi luật chơi tìm ra khi soát độc lập; mỗi bài giữ một lỗi không quay lại.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/engine/battle.js';
import { spawnEnemy } from '../js/engine/waves.js';
import { LEVEL, LEVELS, ENDLESS, CHALLENGE, GARDENS } from '../js/data/levels.js';
import { ENEMY } from '../js/data/enemies.js';

const start = (id, o = {}) => B.createBattle({ mode: 'campaign', def: LEVEL[id], loadout: ['sen', 'ot', 'saurieng', 'boxit'], meta: {}, seed: 1, ...o });
const quiet = (id = '1-5') => { const s = start(id); s.wave.index = 1; s.wave.timer = 1e6; s.queue = []; return s; };
function run(s, sec, each) {
  const ev = [];
  for (let i = 0; i < sec * 60 && s.status === 'play'; i++) { if (s.cards.offer) B.pickCard(s, s.cards.offer[0]); each?.(s); ev.push(...B.step(s, 1 / 60)); }
  return ev;
}
const grow = (s, id, row, col, hp) => { const i = s.slots.findIndex((x) => x.id === id); s.slots[i].cd = 0; s.sun = 9999; assert.ok(B.place(s, i, row, col).ok); const p = s.plants.at(-1); if (hp) p.hp = p.maxHp = hp; return p; };

test('gọi sớm: đợt trước nữa còn quái thì chưa gọi được, giao diện hỏi trước bằng canCallWave', () => {
  const s = start('1-3');
  assert.ok(B.canCallWave(s)); assert.ok(B.callWave(s).ok);
  assert.equal(B.canCallWave(s), false, 'vừa gọi xong'); run(s, 4);
  assert.ok(B.canCallWave(s), 'được chồng tối đa hai đợt'); assert.ok(B.callWave(s).ok); run(s, 4);
  assert.equal(B.canCallWave(s), false);
  const r = B.callWave(s); assert.equal(r.ok, false); assert.equal(r.reason, 'con'); assert.equal(s.wave.index, 2);
  s.enemies = s.enemies.filter((e) => e.w === 2); s.queue = s.queue.filter((u) => u.w === 2);
  assert.ok(B.canCallWave(s)); assert.ok(B.callWave(s).ok);
});

test('không trồng cây nào mà bấm gọi sớm liên tục thì không thắng nổi màn nào', () => {
  for (const l of LEVELS) for (let seed = 1; seed <= 3; seed++) {
    const s = start(l.id, { seed });
    run(s, 900, (q) => { if (B.canCallWave(q)) B.callWave(q); });
    assert.equal(s.status, 'lost', `${l.id} hạt ${seed}`);
  }
});

test('vô tận chỉ tính đợt đã dọn sạch; một con quái sót chỉ trừ đúng đợt của nó', () => {
  const s = B.createBattle({ mode: 'endless', def: ENDLESS, garden: 'vuon', loadout: ['ot'], meta: {}, seed: 5 });
  B.callWave(s); run(s, 4); B.callWave(s);
  assert.equal(B.result(s).waves, 0, 'hai đợt mới gọi, chưa dọn đợt nào');
  s.queue = []; s.enemies = []; s.wave.index = 12;
  spawnEnemy(s, 'buom', 1, 5.5, 1, 4); spawnEnemy(s, 'sau', 1, 8, 1, 12);
  assert.equal(B.result(s).waves, 10);
});

test('Heo Tinh lao từ sát tường vẫn bị Sầu Riêng khỏe chặn, cây phía sau còn nguyên', () => {
  for (const x of [6.5, 6.13, 6.1, 5.9]) {
    const s = quiet('4-5'), wall = grow(s, 'saurieng', 2, 5, 2400), back = grow(s, 'ot', 2, 1), e = spawnEnemy(s, 'heotinh', 2, x);
    const hp = back.hp; e.skT = 0.01;
    const ev = run(s, 4, (q) => { wall.maxHp = 2400; q.wave.timer = 1e6; });
    if (e.trow !== 2) continue;
    assert.ok(ev.some((k) => k.t === 'bossSkill' && k.kind === 'dazed'), `x=${x} phải choáng`);
    assert.ok(back.hp === hp && !back.dead, `x=${x} cây sau`);
    assert.ok(wall.hp <= 2400 - ENEMY.heotinh.skill.chargeDmg && wall.hp > 0, `x=${x} tường chỉ ăn một cú`);
  }
});

test('trùm lọt cửa khi còn Cửa Gỗ Lim: mất một mạng, trùm bị đẩy lùi chứ không biến mất', () => {
  const s = quiet('3-5'); s.lives = 1; for (const b of s.buffalo) b.st = 'gone';
  const e = spawnEnemy(s, 'quachua', 2, 0.2); e.skT = 999;
  s.wave.index = s.wave.total;
  const ev = run(s, 200, () => { e.skT = 999; });
  assert.equal(ev.filter((k) => k.t === 'breach').length, 1);
  assert.equal(s.status, 'lost', 'lần thứ hai thì thua'); assert.ok(e.hp > 0);
});

test('đợt cuối không kẹt: Bọ Xít đứng phun mãi vào tường thì dần tiến lại gần', () => {
  const s = quiet('4-5'); s.wave.index = s.wave.total; s.wave.at = 0;
  const wall = grow(s, 'saurieng', 2, 5, 4000), e = spawnEnemy(s, 'boxit', 2, 7.5);
  run(s, 300, () => { wall.hp = 4000; });
  assert.ok(e.dead || e.x < 6.2, `còn đứng ở ${e.x}`);
});

test('quái trùm gọi ra trong vô tận trâu theo đợt; chiến dịch giữ máu gốc', () => {
  for (const [mode, def, want] of [['endless', ENDLESS, 1 + ENDLESS.hpPerWave * (20 - ENDLESS.hpFrom)], ['campaign', LEVEL['1-5'], 1]]) {
    const s = B.createBattle({ mode, def, garden: 'vuon', loadout: ['ot'], meta: {}, seed: 2 });
    s.wave.index = 20; s.wave.timer = 1e6; s.queue = [];
    const e = spawnEnemy(s, 'vuasau', 2, 7, 1, 20); e.skT = 0.01;
    run(s, 2);
    const kid = s.enemies.find((q) => !q.boss); assert.ok(kid); assert.equal(kid.maxHp, ENEMY[kid.id].hp * want); assert.equal(kid.w, 20);
  }
});

test('lời giới thiệu vườn đúng với ô thật: vô tận có ô ngập và gốc cây, mỗi hàng còn đủ chỗ', () => {
  for (const g of GARDENS) {
    const s = B.createBattle({ mode: 'endless', def: ENDLESS, garden: g.id, loadout: ['ot'], meta: {}, seed: 1 });
    assert.equal(s.def.water.length > 0, g.id === 'ruong'); assert.equal(s.def.blocked.length > 0, g.id === 'rung');
  }
  assert.equal(ENDLESS.water.length, 0, 'dữ liệu gốc không bị sửa');
});

test('Phiên Chợ có nắng rơi để nâng cấp như lời giới thiệu', () => {
  const s = B.createBattle({ mode: 'challenge', def: CHALLENGE['phien-cho'], loadout: [], meta: {}, seed: 1 });
  assert.ok(run(s, 40).some((e) => e.t === 'sunSpawn'));
});

test('cây đang choáng thì hào quang cũng tắt', () => {
  const s = B.createBattle({ mode: 'campaign', def: LEVEL['4-5'], loadout: ['ot', 'gung'], meta: {}, seed: 1 }); s.wave.timer = 1e6;
  const ot = grow(s, 'ot', 2, 2), g = grow(s, 'gung', 2, 3), on = B.effective(s, ot);
  g.stunT = 2; const off = B.effective(s, ot);
  assert.ok(off.every > on.every || off.dmg < on.dmg);
});
