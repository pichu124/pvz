// Mỗi nhánh cấp 3 phải thật sự tạo ra hiệu ứng của nó trong trận.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/engine/battle.js';
import { PLANTS, PLANT } from '../js/data/plants.js';
import { ENEMY } from '../js/data/enemies.js';
import { lab, plant, foe, dummy, run, lost, count } from './engine-lab.test.mjs';

const near = (a, b, tol = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= tol, `${m} ${a} khác ${b}`);
const T = (id, br, name, fn) => { covered.add(id + br); test(`${id} ${br}: ${name}`, fn); };
const covered = new Set();
/** Sát thương cấp 3 tính tay từ bảng số: gốc x cấp 2 x nhánh. */
const dmg3 = (id, br) => PLANT[id].stats.dmg * PLANT[id].l2.mul.dmg * (PLANT[id][br].mul?.dmg || 1);
const until = (t) => (_, ev) => count(ev, t) ? false : undefined;

T('sen', 'a', 'nhiều nắng hơn', () => { const s = lab(); plant(s, 'sen', 2, 0, 3, 'a'); run(s, 6.1); assert.equal(s.suns[0].amount, 70); });
T('sen', 'b', 'hồi máu cây xung quanh, không hồi cây xa', () => {
  const s = lab(); plant(s, 'sen', 2, 2, 3, 'b'); const a = plant(s, 'ot', 1, 3), far = plant(s, 'ot', 2, 5); a.hp = far.hp = 100;
  const ev = run(s, 5); near(a.hp, 170, 1); assert.equal(far.hp, 100); assert.ok(count(ev, 'heal') >= 4);
});
T('ot', 'a', 'bắn nhanh gấp đôi', () => {
  const n = (br) => { const s = lab(); plant(s, 'ot', 2, 0, 3, br); dummy(s, 2, 5); return count(run(s, 30), 'shoot'); };
  near(n('a') / n('b'), 2, 0.1);
});
T('ot', 'b', 'đạn nổ lan và đốt cháy', () => {
  const s = lab(); plant(s, 'ot', 2, 0, 3, 'b'); const a = dummy(s, 2, 5), side = dummy(s, 2, 5.7), far = dummy(s, 2, 6.5);
  const ev = run(s, 3, until('hit')); assert.equal(count(ev, 'splash'), 1); assert.equal(count(ev, 'burn'), 2); const d = dmg3('ot', 'b'), b = PLANT.ot.b.set; near(lost(a), d, 0.5); near(lost(side), d * b.splashMul, 0.5); assert.equal(lost(far), 0);
  s.plants = []; const h = lost(a); run(s, 4); near(lost(a) - h, b.burn * b.burnTime, 1);
});
T('saurieng', 'a', 'tự hồi máu', () => { const s = lab(); const p = plant(s, 'saurieng', 2, 3, 3, 'a'); assert.equal(p.maxHp, 6144); p.hp = 1000; run(s, 4); near(p.hp, 1140, 2); });
T('saurieng', 'b', 'gai gấp ba, gây bỏng, làm chậm quanh đó', () => {
  const s = lab(); plant(s, 'saurieng', 2, 3, 3, 'b'); const e = foe(s, 'sau', 2, 3.9, { hp: 1e5, maxHp: 1e5 }), side = foe(s, 'sau', 1, 4.3), far = foe(s, 'sau', 2, 8);
  const ev = run(s, 1.4, until('bite')); near(lost(e), 63, 0.5); assert.ok(e.burnT > 3.5); assert.equal(count(ev, 'burn'), 1); assert.equal(side.slow, 0.3); assert.ok(side.slowT > 0); assert.equal(far.slowT, 0);
});
T('bacha', 'a', 'cứ 5 phát đóng băng một lần', () => {
  const s = lab(); plant(s, 'bacha', 2, 0, 3, 'a'); const e = dummy(s, 2, 4); let max = 0; const ev = run(s, 16.5, () => { max = Math.max(max, e.stunT); });
  assert.equal(count(ev, 'freeze'), Math.floor(count(ev, 'hit') / 5)); assert.ok(count(ev, 'freeze') >= 1); near(max, 1.6, 0.03);
});
T('bacha', 'b', 'bắn cùng lúc 3 hàng', () => {
  const s = lab(); plant(s, 'bacha', 2, 0, 3, 'b'); const es = [1, 2, 3].map((r) => dummy(s, r, 5)), out = dummy(s, 4, 5); run(s, 1.8); es.forEach((e) => { assert.ok(lost(e) > 0); assert.equal(e.slow, 0.5); }); assert.equal(lost(out), 0);
  const t = lab(); plant(t, 'bacha', 0, 0, 3, 'b'); dummy(t, 1, 5); run(t, 2); assert.ok(t.shots.every((x) => x.row >= 0)); assert.ok(lost(t.enemies[0]) > 0, 'chỉ cần quái ở hàng bên');
});
T('macco', 'a', 'khép lá giữ chân quái', () => {
  const s = lab(); plant(s, 'macco', 2, 5, 3, 'a'); const e = foe(s, 'sau', 2, 5.9, { hp: 1e5, maxHp: 1e5 }); let held = 0, px = e.x; run(s, 6, () => { if (e.stunT > 0) held += 1 / 60; px = e.x; }); near(held, 1.6, 0.1); assert.ok(px > 4.5);
});
T('macco', 'b', 'hạ quái được 10 nắng', () => { const s = lab(); plant(s, 'macco', 2, 5, 3, 'b'); s.sun = 0; foe(s, 'sau', 2, 5.5, { hp: 20 }); run(s, 1); assert.equal(s.stats.kills, 1); assert.equal(s.sun, 10); });
T('tre', 'a', 'phá giáp gấp đôi và đẩy lùi', () => {
  const s = lab(); plant(s, 'tre', 2, 0, 3, 'a'); const e = foe(s, 'cua', 2, 5, { sv: 0 }); run(s, 3, until('block')); near(e.shield, ENEMY.cua.shield - dmg3('tre', 'a') * 2, 0.01); near(e.x, 5.35, 0.001);
  const b = lab(); plant(b, 'tre', 2, 0, 3, 'a'); const boss = foe(b, 'vuasau', 2, 5, { sv: 0, skT: 1e6 }); run(b, 3); near(boss.x, 5, 0.001, 'trùm không bị đẩy');
  const f = lab(); plant(f, 'tre', 2, 0, 3, 'a'); plant(f, 'tre', 2, 1, 3, 'a'); const d = dummy(f, 2, 8); run(f, 30); assert.ok(d.x <= 9.3 && lost(d) > 1000, 'không đẩy ra khỏi tầm nhìn');
});
T('tre', 'b', 'phóng nhanh gần gấp đôi', () => { const n = (lv, br) => { const s = lab(); plant(s, 'tre', 2, 0, lv, br); dummy(s, 2, 5); return count(run(s, 40), 'shoot'); }; near(n(3, 'b') / n(2), 1 / 0.55, 0.12); });
T('chanh', 'a', 'tầm 3,6 ô, quái dễ bị thương thêm', () => { const s = lab(); plant(s, 'chanh', 2, 2, 3, 'a'); const e = dummy(s, 2, 6), far = dummy(s, 2, 6.2); run(s, 1); assert.ok(lost(e) > 0); assert.equal(e.vuln, 0.35); assert.equal(lost(far), 0); });
T('chanh', 'b', 'xịt cả 3 hàng', () => { const s = lab(); plant(s, 'chanh', 2, 2, 3, 'b'); const es = [1, 2, 3].map((r) => dummy(s, r, 4)), out = dummy(s, 0, 4); const ev = run(s, 1); es.forEach((e) => assert.ok(lost(e) > 0)); assert.equal(lost(out), 0); assert.deepEqual(ev.find((e) => e.t === 'spray').rows, [1, 2, 3]); });
T('gung', 'a', 'cây xung quanh gây thêm 35% sát thương', () => {
  const s = lab(); plant(s, 'gung', 1, 1, 3, 'a'); /* chéo góc: chỉ hào quang, không ghép cây */ const p = plant(s, 'ot', 2, 0); const e = dummy(s, 2, 5); run(s, 3, until('hit')); near(lost(e), 27); near(p.haste, 0.35);
  const n = (g) => { const t = lab(); if (g) plant(t, 'gung', 2, 1); plant(t, 'ot', 2, 0); dummy(t, 2, 5); return count(run(t, 40), 'shoot'); }; near(n(1) / n(0), 1.2, 0.05, 'Gừng cấp 1 tăng nhịp 20%');
  const m = (g) => { const t = lab(); if (g) plant(t, 'gung', 2, 1, 2); plant(t, 'sen', 2, 0); return count(run(t, 120), 'sunSpawn'); }; assert.ok(m(1) > m(0));
});
T('gung', 'b', 'phủ 2 ô và hồi máu', () => { const s = lab(); plant(s, 'gung', 2, 4, 3, 'b'); const p = plant(s, 'ot', 0, 2), far = plant(s, 'ot', 2, 1); p.hp = far.hp = 100; run(s, 5); near(p.hp, 150, 1); near(p.haste, 0.35); assert.equal(far.hp, 100); assert.equal(far.haste, 0); });
T('mit', 'a', 'nổ thêm 3 múi con', () => {
  const blast = (br) => { const s = lab(); plant(s, 'mit', 2, 0, 3, br); const es = [[1, 5], [2, 5], [3, 5], [2, 4], [2, 6]].map(([r, x]) => dummy(s, r, x)); const ev = run(s, 2.6); return [count(ev, 'splash'), es.reduce((a, e) => a + lost(e), 0)]; };
  const [na, da] = blast('a'), [nb, db] = blast('b'); assert.equal(na, 4); assert.equal(nb, 1); assert.ok(da > 0 && db > 0);
  const s = lab(); plant(s, 'mit', 2, 0, 3, 'a'); const e = dummy(s, 2, 5); run(s, 2.6); assert.ok(lost(e) > dmg3('mit', 'a') * 1.3, `múi con cũng trúng con chính ${lost(e)}`);
});
T('mit', 'b', 'để lại nhựa làm chậm 50%', () => {
  const s = lab(); plant(s, 'mit', 2, 0, 3, 'b'); const e = dummy(s, 2, 5); run(s, 3, until('splash')); assert.equal(s.puddles.length, 1); const q = foe(s, 'chuot', 2, 5.4, { hp: 1e5 }), fly = foe(s, 'qua', 2, 5.4); run(s, 0.1); assert.equal(q.slow, 0.5); assert.equal(e.slow, 0.5); assert.equal(fly.slowT, 0);
  s.plants = []; s.shots = []; run(s, 3.6); assert.equal(s.puddles.length, 0);
});
T('dua', 'a', 'vỡ lan, choáng 1,5 giây', () => { const s = lab(); plant(s, 'dua', 2, 0, 3, 'a'); const a = dummy(s, 2, 5, { hp: 2e6, maxHp: 2e6 }), b = dummy(s, 2, 5.8); run(s, 3, until('splash')); near(lost(a), dmg3('dua', 'a')); near(lost(b), dmg3('dua', 'a') * 0.55); near(a.stunT, 1.5, 0.03); assert.ok(b.stunT > 0); });
T('dua', 'b', 'ném nhanh hơn, gấp đôi sát thương lên trùm', () => {
  const s = lab(); const p = plant(s, 'dua', 2, 0, 3, 'b'); near(B.effective(s, p).every, 4.5 * 0.75); const b = foe(s, 'vuasau', 2, 5, { sv: 0, skT: 1e6 }); run(s, 3, until('hit')); near(lost(b), dmg3('dua', 'b') * 2);
  const t = lab(); plant(t, 'dua', 2, 0, 3, 'b'); const d = dummy(t, 2, 5); run(t, 3, until('hit')); near(lost(d), dmg3('dua', 'b'));
});

T('khom', 'a', 'phóng nhanh hơn', () => { const n = (lv, br) => { const s = lab(); plant(s, 'khom', 2, 0, lv, br); dummy(s, 2, 4); return count(run(s, 40), 'shoot'); }; assert.ok(n(3, 'a') > n(2) * 1.2, `${n(3, 'a')} so với ${n(2)}`); });
T('khom', 'b', 'bay hết sân, lượt về đau gấp đôi', () => {
  const s = lab(); plant(s, 'khom', 2, 0, 3, 'b'); const near1 = dummy(s, 2, 3), far = dummy(s, 2, 8.5), hits = []; let shots = 0;
  run(s, 9, (_, ev) => { shots += count(ev, 'shoot'); for (const e of ev) if (e.t === 'hit' && e.uid === near1.uid) hits.push(e.dmg); return hits.length >= 2 ? false : undefined; });
  assert.ok(lost(far) > 0); near(hits[1] / hits[0], 2, 0.05);
});
T('thanhlong', 'a', 'phà xa 5 ô', () => { const s = lab(); plant(s, 'thanhlong', 2, 0, 3, 'a'); const e = dummy(s, 2, 5.4), far = dummy(s, 2, 6.2); run(s, 3); assert.ok(lost(e) > 0); assert.equal(lost(far), 0); assert.ok(e.burnT > 0); });
T('thanhlong', 'b', 'trâu hơn, tự hồi, cây bên cạnh đánh đau hơn', () => {
  const s = lab(); const p = plant(s, 'thanhlong', 1, 1, 3, 'b'), o = lab(), q = plant(o, 'thanhlong', 1, 1, 2); assert.ok(p.maxHp > q.maxHp * 1.2);
  p.hp = 100; run(s, 2); near(p.hp, 150, 3);
  const hit = (br) => { const t = lab(); if (br) plant(t, 'thanhlong', 1, 1, 3, br); plant(t, 'ot', 2, 0); const e = dummy(t, 2, 5); run(t, 3, until('hit')); return lost(e); }; near(hit('b') / hit(), 1.25, 0.02);
});

test('đủ bài kiểm cho cả 24 nhánh', () => { for (const p of PLANTS) for (const b of ['a', 'b']) assert.ok(covered.has(p.id + b), p.id + b); });
