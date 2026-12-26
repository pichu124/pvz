// Chợ Nổi: ghe trôi, cây đi theo ghe, quái dưới sông, Sấu Chúa quẫy sóng.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/engine/battle.js';
import { boatAt, riverRow } from '../js/engine/river.js';
import { LEVELS, ENDLESS } from '../js/data/levels.js';
import { ENEMY } from '../js/data/enemies.js';
import { lab, plant, foe, dummy, run, lost, count } from './engine-lab.test.mjs';

const EVERY = 10;
const sea = (o = {}) => lab({ def: { river: [{ row: 2, cols: [1, 2, 3], swing: 2 }], riverEvery: EVERY, ...o } });
const slot = (s, id) => s.slots.findIndex((x) => x.id === id);

test('hàng sông chỉ trồng được trên ghe, hàng đất như thường', () => {
  const s = sea();
  assert.equal(B.canPlace(s, slot(s, 'ot'), 2, 0).reason, 'ghe');
  assert.equal(B.canPlace(s, slot(s, 'sen'), 2, 5).reason, 'ghe');
  assert.equal(B.canPlace(s, slot(s, 'ot'), 2, 1).ok, true);
  assert.equal(B.canPlace(s, slot(s, 'ot'), 1, 0).ok, true);
  assert.equal(riverRow(s, 2) && !riverRow(s, 1) && boatAt(s, 2, 3) && !boatAt(s, 2, 4), true);
  assert.equal(lab().river, null);
});

test('ghe trôi từng ô, tới đầu bến thì quay lại, cây đi theo và ô cũ trống ra', () => {
  const s = sea(), p = plant(s, 'saurieng', 2, 3), land = plant(s, 'saurieng', 1, 3), at = [];
  for (let i = 0; i < 6; i++) { const ev = run(s, EVERY); assert.equal(count(ev, 'drift'), 1); at.push(p.col); assert.ok(boatAt(s, 2, p.col)); }
  assert.deepEqual(at, [4, 5, 4, 3, 4, 5]);
  assert.equal(land.col, 3);
  assert.equal(B.canPlace(s, slot(s, 'ot'), 2, 5).reason, 'day');
  assert.equal(B.canPlace(s, slot(s, 'ot'), 2, 4).ok, true);
});

test('quái đang gặm cây trên ghe thì bị chở theo, trùm đè lên thì ghe kẹt lại', () => {
  const s = sea(), p = plant(s, 'saurieng', 2, 3); p.hp = p.maxHp = 1e6;
  const e = foe(s, 'sau', 2, 4.2, { hp: 1e6, maxHp: 1e6 }), walk = foe(s, 'sau', 2, 8, { hp: 1e6, maxHp: 1e6, sv: 0 });
  run(s, EVERY - 0.5); const x = e.x; run(s, 1);
  assert.ok(Math.abs(e.x - x - 1) < 0.1, `${x} -> ${e.x}`); assert.equal(walk.x, 8);
  const b = sea(), q = plant(b, 'saurieng', 2, 3); q.hp = q.maxHp = 1e6;
  foe(b, 'vuasau', 2, 4.4, { sv: 0, skT: 1e6 }); const ev = run(b, EVERY + 1);
  assert.equal(count(ev, 'drift'), 0); assert.equal(q.col, 3);
});

test('Cá Lóc lặn thì đạn bay qua, đòn ném vẫn trúng, gần cây mới trồi lên', () => {
  const s = sea(); plant(s, 'ot', 2, 1); const f = foe(s, 'caloc', 2, 7, { hp: 1e5, maxHp: 1e5, sv: 0 }); run(s, 5);
  assert.equal(f.under, true); assert.equal(lost(f), 0);
  const t = sea(); plant(t, 'dua', 2, 1); const g = foe(t, 'caloc', 2, 7, { hp: 1e5, maxHp: 1e5, sv: 0 }); run(t, 8); assert.ok(lost(g) > 0);
  const n = sea(); plant(n, 'ot', 2, 1); const h = foe(n, 'caloc', 2, 2.9, { hp: 1e5, maxHp: 1e5, sv: 0 }); run(n, 3); assert.ok(!h.under && lost(h) > 0);
  const d = sea(); plant(d, 'ot', 1, 1); const k = foe(d, 'caloc', 1, 7, { hp: 1e5, maxHp: 1e5, sv: 0 }); run(d, 3); assert.ok(!k.under && lost(k) > 0, 'trên cạn thì không lặn được');
});

test('Ếch Ộp nhảy sang hàng kề, không ra ngoài sân, sát nhà thì thôi', () => {
  const s = lab(), e = foe(s, 'ech', 0, 8, { hp: 1e6, maxHp: 1e6 }), rows = [0]; let jumps = 0;
  run(s, 20, (_, ev) => { jumps += count(ev, 'jump'); if (rows.at(-1) !== e.row) rows.push(e.row); return e.x < 1.5 ? false : undefined; });
  assert.ok(jumps >= 3, `${jumps}`); assert.ok(rows.every((r, i) => r >= 0 && r <= 4 && (!i || Math.abs(r - rows[i - 1]) === 1)), rows.join());
  const t = lab(), h = foe(t, 'ech', 2, 1.4, { hp: 1e6, maxHp: 1e6 }); run(t, 3); assert.equal(h.row, 2);
});

test('Đỉa Trâu hút máu tự hồi khi cắn, không vượt máu gốc', () => {
  const s = lab(), p = plant(s, 'saurieng', 2, 3); p.hp = p.maxHp = 1e6; const e = foe(s, 'dia', 2, 3.9); e.hp = 200;
  const ev = run(s, 2, (_, q) => (count(q, 'heal') ? false : undefined)); assert.ok(count(ev, 'heal') === 1 && e.hp > 200);
  e.hp = e.maxHp - 1; run(s, 2); assert.ok(e.hp <= e.maxHp);
  const t = lab(), w = plant(t, 'saurieng', 2, 3); w.hp = w.maxHp = 1e6; const d = foe(t, 'dia', 2, 3.9, { hp: 1e4, maxHp: 1e5 }); run(t, 60, () => { d.hp = Math.min(d.hp, 5e4); });
  assert.ok(d.fed >= 0.6 * d.maxHp && d.fed < 0.75 * d.maxHp, `no ở ${d.fed}`);
});

test('Khóm bay tới rồi vòng về: trúng hai lần, lượt về không bị khiên trước chặn', () => {
  const s = lab(); plant(s, 'khom', 2, 0); const e = dummy(s, 2, 3); let shots = 0, hits = 0;
  run(s, 12, (_, ev) => { shots += count(ev, 'shoot'); hits += count(ev, 'hit'); });
  assert.ok(shots >= 3 && hits >= shots * 2 - 2, `${hits} trúng / ${shots} phóng`); assert.ok(lost(e) > 0);
  const t = lab(); plant(t, 'khom', 2, 0); const c = foe(t, 'cua', 2, 3, { sv: 0, hp: 1e6, maxHp: 1e6, shield: 1e6, maxShield: 1e6 }); run(t, 6);
  assert.ok(lost(c) > 0, 'đánh trúng lưng cua');
});

test('Sấu Chúa quẫy đuôi: cây trên ghe đau, cây trên cạn không, ghe bị xô một ô', () => {
  const s = sea({ riverEvery: 1e6 }), a = plant(s, 'saurieng', 2, 1), b = plant(s, 'saurieng', 0, 1);
  foe(s, 'sauchua', 2, 8.4, { sv: 0, skT: 0.1 }); let hit = false;
  run(s, 25, (_, ev) => { if (ev.some((e) => e.t === 'bossSkill' && e.kind === 'wave')) { hit = true; return false; } return undefined; });
  assert.ok(hit); assert.equal(a.maxHp - a.hp, ENEMY.sauchua.skill.wash); assert.equal(b.hp, b.maxHp); assert.equal(a.col, 2);
});

test('mọi dãy ghe trong dữ liệu nằm trong sân suốt đường trôi', () => {
  const defs = [...LEVELS.filter((l) => l.river), ENDLESS.cells.cho]; assert.equal(defs.length, 6);
  for (const d of defs) for (const b of d.river) for (const c of b.cols) assert.ok(c - (b.off || 0) >= 0 && c - (b.off || 0) + b.swing <= 11 && (d.rows || [0, 1, 2, 3, 4]).includes(b.row), `${d.id} hàng ${b.row}`);
});

test('lưu giữa trận rồi tải lại vẫn trôi y hệt', () => {
  const s = sea(); plant(s, 'khom', 2, 2); foe(s, 'caloc', 2, 8); run(s, 7);
  const t = JSON.parse(JSON.stringify(s)); run(s, 20); run(t, 20); assert.deepEqual(JSON.parse(JSON.stringify(t)), JSON.parse(JSON.stringify(s)));
});

test('Vô Tận ở Chợ Nổi có sông và ghe', () => { const s = B.createBattle({ mode: 'endless', def: ENDLESS, garden: 'cho', loadout: ['sen', 'ot'], seed: 3 }); assert.ok(s.river?.boats.length > 0); assert.equal(B.createBattle({ mode: 'endless', def: ENDLESS, garden: 'vuon', loadout: ['sen'], seed: 3 }).river, null); });
