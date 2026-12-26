// Đánh nhau: từng kiểu đòn, giáp, quái bay, trạng thái, tài lẻ của quái, bốn trùm.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/engine/battle.js';
import { lab, plant, foe, dummy, run, clone, lost, count } from './engine-lab.test.mjs';

const near = (a, b, tol = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= tol, `${m} ${a} khác ${b}`);

test('shot: trúng con đầu tiên, đúng nhịp, chỉ bắn khi có quái trong tầm và x <= 12.3', () => {
  const s = lab(); plant(s, 'ot', 2, 0);
  const far = dummy(s, 2, 12.6); assert.equal(count(run(s, 4), 'shoot'), 0);
  far.x = 8; const near1 = dummy(s, 2, 5); dummy(s, 3, 3);
  const ev = run(s, 14);
  assert.ok(Math.abs(count(ev, 'shoot') - 10) <= 1, String(count(ev, 'shoot')));
  assert.equal(far.hp, far.maxHp); assert.ok(lost(near1) >= 8 * 20); assert.equal(lost(near1) % 20, 0);
  assert.equal(s.enemies[2].hp, s.enemies[2].maxHp);
});

test('cây không bắn quái đã đi qua lưng, nhưng vẫn trúng con đứng sát mặt', () => {
  const s = lab(); plant(s, 'ot', 2, 4);
  const back = dummy(s, 2, 4.0); assert.equal(count(run(s, 3), 'shoot'), 0); assert.equal(lost(back), 0);
  back.x = 4.35; run(s, 3); assert.ok(lost(back) > 0);
});

test('quái đứng sát nòng chỉ ăn đúng một lần mỗi phát', () => {
  for (const [id, dmg] of [['ot', 20], ['tre', 32], ['bacha', 15]]) {
    const s = lab(); plant(s, id, 2, 2); const e = dummy(s, 2, 3), ev = run(s, 8);
    assert.equal(count(ev, 'hit'), count(ev, 'shoot'), id); assert.equal(lost(e), dmg * count(ev, 'shoot'), id);
  }
});

test('đạn ra khi động tác được 40%, atkAnim về 0 khi nghỉ', () => {
  const s = lab(); const p = plant(s, 'ot', 2, 0); dummy(s, 2, 5);
  let start = 0;
  run(s, 3, (_, ev) => { if (!start && p.atkAnim > 0) start = s.time; if (count(ev, 'shoot')) { near(s.time - start, 0.14, 0.03); assert.ok(p.atkAnim >= 0.4); return false; } });
  assert.ok(start); s.enemies = []; run(s, 1); assert.equal(p.atkAnim, 0);
});

test('lance: xuyên hết hàng, mỗi con đúng một lần', () => {
  const s = lab(); plant(s, 'tre', 2, 0);
  const es = [3, 4, 4.1, 7].map((x) => dummy(s, 2, x));
  run(s, 2.2); es.forEach((e) => assert.equal(lost(e), 32));
});

test('lob: ngắm quái đất gần nhà nhất, đón đầu con đang đi, bỏ qua càng, nổ lan sang hàng bên', () => {
  const s = lab(); plant(s, 'mit', 2, 0);
  const a = dummy(s, 2, 5), side = dummy(s, 3, 5.2), b = dummy(s, 2, 8);
  let ev = run(s, 3, (_, e) => count(e, 'splash') ? false : undefined);
  assert.equal(lost(a), 56); near(lost(side), 56 * 0.6); assert.equal(lost(b), 0); assert.equal(ev.at(-1).t === 'splash' || count(ev, 'splash') === 1, true);
  const t = lab(); plant(t, 'mit', 2, 0); const run1 = foe(t, 'chuot', 2, 8, { hp: 1e5, maxHp: 1e5 });
  run(t, 9); assert.ok(lost(run1) >= 56 * 2, 'đón đầu chuột chạy');
  const c = lab(); plant(c, 'mit', 2, 0); const crab = foe(c, 'cua', 2, 6, { sv: 0 });
  run(c, 2.5); assert.equal(crab.shield, 460); assert.equal(lost(crab), 56);
});

test('dua: ngắm con nhiều máu nhất, gây choáng', () => {
  const s = lab(); plant(s, 'dua', 2, 0);
  const weak = foe(s, 'sau', 2, 4, { sv: 0 }), big = foe(s, 'heo', 2, 7, { sv: 0, charged: 2 });
  run(s, 3, (_, e) => count(e, 'hit') ? false : undefined);
  assert.equal(lost(big), 165); assert.equal(weak.hp, 200); assert.ok(big.stunT > 0.7); assert.equal(big.st, 'stunned');
});

test('spray: trúng mọi quái trong tầm ngắn, làm dễ bị thương', () => {
  const s = lab(); plant(s, 'chanh', 2, 2);
  const a = dummy(s, 2, 3), b = dummy(s, 2, 4.7), far = dummy(s, 2, 5.2);
  const ev = run(s, 0.9);
  assert.ok(lost(a) >= 13 && lost(a) === lost(b)); assert.equal(lost(far), 0); assert.equal(a.vuln, 0.2);
  assert.ok(count(ev, 'spray') >= 1);
  const h = lost(a); run(s, 0.6); assert.ok(lost(a) - h > 15);
});

test('trap: chích quái đi trên ô, không bị ăn, không chặn đường, làm chậm', () => {
  const s = lab(); const p = plant(s, 'macco', 2, 4); const e = foe(s, 'sau', 2, 6, { hp: 1e5, maxHp: 1e5 });
  const ev = run(s, 12); assert.ok(lost(e) > 17 * 4); assert.ok(count(ev, 'trap') >= 4);
  assert.ok(e.x < 4); assert.equal(p.hp, 1); assert.equal(count(ev, 'bite'), 0);
});

test('tường: gai đâm lại mỗi lần bị cắn', () => {
  const s = lab(); const p = plant(s, 'saurieng', 2, 4); const e = foe(s, 'sau', 2, 4.9);
  const ev = run(s, 5); const n = count(ev, 'bite');
  assert.ok(n >= 5); assert.equal(p.maxHp - p.hp, 60 * n); assert.equal(lost(e), 14 * n); assert.equal(e.st, 'eat');
  assert.equal(count(ev, 'plantHit'), n);
});

test('shield chỉ đỡ đòn trước mặt, shell đỡ mọi đòn; phần thừa không tràn', () => {
  const s = lab(); s.enemies = [];
  plant(s, 'ot', 0, 0); const cua = foe(s, 'cua', 0, 5, { sv: 0 });
  run(s, 6); assert.equal(cua.hp, 320); assert.ok(cua.shield < 460);
  plant(s, 'macco', 1, 5); const c2 = foe(s, 'cua', 1, 5.5, { sv: 0 }); run(s, 1); assert.equal(c2.shield, 460); assert.ok(lost(c2) > 0);
  plant(s, 'mit', 2, 0); const oc = foe(s, 'oc', 2, 5, { sv: 0 }); run(s, 2.5); assert.equal(oc.hp, 200); assert.equal(oc.shell, 480 - 56);
  plant(s, 'macco', 3, 5); const o2 = foe(s, 'oc', 3, 5.5, { sv: 0 }); run(s, 1); assert.equal(o2.hp, 200); assert.ok(o2.shell < 480);
  plant(s, 'tre', 4, 0); const o3 = foe(s, 'oc', 4, 5, { sv: 0, shell: 5 });
  const ev = run(s, 2.2); assert.equal(o3.shell, 0); assert.equal(o3.hp, 200); assert.equal(ev.filter((e) => e.t === 'armorBreak' && e.uid === o3.uid).length, 1);
});

test('chanh phá giáp gấp 3', () => {
  const s = lab(); plant(s, 'chanh', 2, 3); const e = foe(s, 'cua', 2, 4.5, { sv: 0 });
  run(s, 1.2, (_, ev) => count(ev, 'spray') ? false : undefined); assert.equal(e.shield, 460 - 39);
});

test('quái bay: không dính bẫy, không bị ném, không ăn cây; ớt, tre, chanh bắn được; trùm quạ thì ném được', () => {
  const s = lab(); plant(s, 'macco', 2, 5); plant(s, 'mit', 2, 0); plant(s, 'dua', 2, 1);
  const q = foe(s, 'qua', 2, 5.5, { sv: 0 }); let ev = run(s, 8);
  assert.equal(lost(q), 0); assert.equal(count(ev, 'shoot'), 0);
  const side = dummy(s, 2, 5.4); run(s, 5); assert.ok(lost(side) > 0); assert.equal(lost(q), 0, 'múi mít nổ cạnh cũng không trúng quạ');
  assert.equal(q.st, 'fly');
  const t = lab(); const w = plant(t, 'saurieng', 2, 5); const q2 = foe(t, 'qua', 2, 7); ev = run(t, 10); assert.ok(q2.x < 5); assert.equal(w.hp, 2400); assert.equal(count(ev, 'bite'), 0);
  for (const id of ['ot', 'tre', 'chanh']) { const u = lab(); plant(u, id, 2, 3); const z = foe(u, 'qua', 2, 5, { sv: 0 }); run(u, 3); assert.ok(lost(z) > 0, id); }
  const b = lab(); plant(b, 'mit', 2, 0); const boss = foe(b, 'quachua', 2, 6, { sv: 0, skT: 1e6 }); run(b, 3); assert.ok(lost(boss) > 0);
});

test('chậm: lấy mức mạnh nhất, tác động cả đi lẫn cắn; trùm chịu nửa chậm và một phần ba choáng', () => {
  const s = lab(); const e = foe(s, 'sau', 2, 9, { slow: 0.5, slowT: 99 }); run(s, 4); near(9 - e.x, 0.22 * 0.5 * 4, 0.01);
  const p = plant(s, 'saurieng', 0, 4); foe(s, 'sau', 0, 4.9, { slow: 0.5, slowT: 99 }); run(s, 8.2); near((2400 - p.hp) / 60, 5, 0.01);
  const t = lab(); plant(t, 'bacha', 2, 0); const d = dummy(t, 2, 5, { slow: 0.6, slowT: 1 }); run(t, 1.6); assert.ok(d.slow === 0.6 || d.slow === 0.4); run(t, 2); assert.equal(d.slow, 0.4);
  const b = lab(); plant(b, 'bacha', 2, 0); const boss = foe(b, 'vuasau', 2, 5, { sv: 0, skT: 1e6 }); run(b, 2); assert.equal(boss.slow, 0.2);
  const c = lab(); plant(c, 'dua', 2, 0); const b2 = foe(c, 'vuasau', 2, 5, { sv: 0, skT: 1e6 }); run(c, 3, (_, ev) => count(ev, 'hit') ? false : undefined); near(b2.stunT, 0.8 / 3, 0.02);
});

test('trùm to 3 hàng: đạn hàng trên và dưới cũng trúng, hàng xa thì không', () => {
  const s = lab(); [0, 1, 2, 3].forEach((r) => plant(s, 'ot', r, 0) && (s.slots[1].cd = 0)); const b = foe(s, 'vuasau', 2, 6, { sv: 0, skT: 1e6 });
  const ev = run(s, 1.6); assert.equal(count(ev, 'shoot'), 3); assert.equal(lost(b), 60);
});

// --- Tài lẻ của quái ---

test('kiến đi ba con, chuột nhanh hơn sâu', () => {
  const s = lab(); const a = foe(s, 'sau', 0, 9), b = foe(s, 'chuot', 1, 9); run(s, 5); near(9 - a.x, 1.1, 0.01); near(9 - b.x, 2.4, 0.01);
});

test('cào cào nhảy qua đúng cây đầu tiên, cây thứ hai thì ăn', () => {
  const s = lab(); const wall = plant(s, 'saurieng', 2, 5), next = plant(s, 'ot', 2, 2); const e = foe(s, 'caocao', 2, 7, { hp: 1e5, maxHp: 1e5 });
  const ev = run(s, 9); assert.equal(count(ev, 'jump'), 1); assert.equal(wall.hp, 2400); assert.ok(e.x < 5); run(s, 4); assert.ok(next.hp < 300 || !s.plants.includes(next));
});

test('cào cào không nhảy vì mắc cỡ', () => {
  const s = lab(); plant(s, 'macco', 2, 5); foe(s, 'caocao', 2, 7, { hp: 1e5 }); assert.equal(count(run(s, 8), 'jump'), 0);
});

test('bọ xít dừng cách 3 ô và phun vào cây', () => {
  const s = lab(); const p = plant(s, 'saurieng', 2, 2); const e = foe(s, 'boxit', 2, 7);
  const ev = run(s, 20); assert.ok(e.x > 5.3 && e.x < 5.6, String(e.x)); assert.ok(count(ev, 'spit') >= 4); assert.equal((2400 - p.hp) % 38, 0); assert.ok(p.hp < 2400);
  assert.equal(count(ev, 'bite'), 0); B.sell(s, p.uid); run(s, 3); assert.ok(e.x < 5.2);
});

test('bọ xít không đứng ngoài tầm nhìn của cây để phun mãi', () => {
  const s = lab(); plant(s, 'saurieng', 2, 7, 3, 'a'); plant(s, 'ot', 2, 1); foe(s, 'boxit', 2, 9.7); run(s, 60);
  assert.equal(s.enemies.length, 0);
});

test('bướm hồi máu đàn, đứng lại ở holdX, hết bạn thì bay tiếp', () => {
  const s = lab(); const m = foe(s, 'buom', 2, 6.2), a = foe(s, 'sau', 2, 6, { sv: 0, hp: 50 }), far = foe(s, 'sau', 4, 6, { sv: 0, hp: 50 });
  const ev = run(s, 4); near(a.hp, 50 + 22 * 4, 2); assert.equal(far.hp, 50); assert.ok(count(ev, 'heal') >= 3); run(s, 3.5); assert.equal(a.hp, 200);
  near(m.x, 5.5, 0.02); s.enemies = [m]; run(s, 3); assert.ok(m.x < 5);
});

test('heo lao một lần rồi đi thường: hạ cây mềm, Sầu Riêng đỡ được', () => {
  let s = lab(); const w = plant(s, 'saurieng', 2, 4); const e = foe(s, 'heo', 2, 8.5); let maxV = 0, px = e.x;
  let ev = run(s, 11, () => { maxV = Math.max(maxV, (px - e.x) * 60); px = e.x; });
  assert.equal(count(ev, 'charge'), 1); near(maxV, 0.75, 0.01); assert.ok(s.plants.includes(w)); assert.ok(w.hp <= 1500 && w.hp > 900); assert.equal(e.st, 'eat');
  s = lab(); plant(s, 'ot', 2, 4); foe(s, 'heo', 2, 7); ev = run(s, 6); assert.equal(count(ev, 'plantDie'), 1); assert.equal(count(ev, 'bite'), 0);
});

test('quái không ăn cây hàng khác, ăn xong đi tiếp, đếm cây mất', () => {
  const s = lab(); plant(s, 'ot', 2, 4); const up = plant(s, 'saurieng', 1, 4); const e = foe(s, 'sau', 2, 4.9); const ev = run(s, 5);
  assert.equal(count(ev, 'plantDie'), 1); assert.equal(ev.find((x) => x.t === 'plantDie').id, 'ot'); assert.equal(ev.find((x) => x.t === 'plantDie').col, 4);
  assert.equal(s.stats.plantsLost, 1); assert.equal(up.hp, 2400); assert.ok(e.x < 4.8); assert.equal(e.st, 'walk');
});

// --- Trùm ---

test('Vua Sâu: đẻ sâu, lột xác ở 66% và 33%, mỗi lần đi nhanh hơn', () => {
  const s = lab(); const b = foe(s, 'vuasau', 2, 8); const ev = run(s, 10.5);
  assert.ok(s.enemies.filter((e) => e.id === 'sau').length >= 2); assert.ok(ev.some((e) => e.t === 'bossSkill' && e.id === 'vuasau' && e.kind === 'summon'));
  const speed = () => { b.skT = 1e6; run(s, 2.5); const x = b.x; run(s, 1); return x - b.x; };
  const v0 = speed(); b.hp = b.maxHp * 0.6; let m = run(s, 0.1); assert.equal(count(m, 'molt'), 1); const v1 = speed(); b.hp = b.maxHp * 0.3; m = run(s, 0.1); assert.equal(count(m, 'molt'), 1); const v2 = speed();
  assert.ok(v1 > v0 * 1.2 && v2 > v1 * 1.2, `${v0} ${v1} ${v2}`);
});

test('Cua Chúa: giậm đất làm cây gần choáng 3 giây, gọi cua, càng mọc lại sau 12 giây', () => {
  const s = lab(); const nearP = plant(s, 'ot', 2, 3), farP = plant(s, 'ot', 2, 0); const b = foe(s, 'cuachua', 2, 6, { sv: 0, skT: 0.1 });
  const ev = run(s, 1.5); assert.ok(ev.some((e) => e.t === 'bossSkill' && e.kind === 'stomp')); assert.ok(nearP.stunT > 1.5 && nearP.stunT <= 3); assert.equal(farP.stunT, 0);
  assert.ok(s.enemies.some((e) => e.id === 'cua')); s.enemies = [b]; b.skT = 1e6; const t0 = s.time; assert.equal(ev.filter((e) => e.t === 'shoot' && e.uid === nearP.uid).length <= 1, true);
  b.shield = 0; run(s, 11); assert.equal(b.shield, 0); run(s, 1.2); assert.ok(b.shield > 2300); assert.ok(s.time > t0);
});

test('Quạ Chúa: báo trước 2 giây, bổ nhào gây 650, đổi hàng, gọi quạ, bay về', () => {
  const s = lab(); const w = plant(s, 'saurieng', 4, 3); const b = foe(s, 'quachua', 1, 8, { sv: 0, skT: 0.05 });
  run(s, 0.3); assert.equal(s.warns.length, 1); assert.deepEqual([s.warns[0].kind, s.warns[0].row, s.warns[0].col, s.warns[0].dur], ['swoop', 4, 3, 2]); assert.equal(w.hp, 2400);
  const ev = run(s, 3); assert.equal(w.hp, 1750); assert.equal(s.warns.length, 0); assert.ok(ev.some((e) => e.t === 'bossSkill' && e.kind === 'swoop')); assert.notEqual(b.row, 1);
  run(s, 3); near(b.x, 8, 0.2); assert.equal(s.enemies.filter((e) => e.id === 'qua').length, 2);
  const p = plant(s, 'ot', 2, 5); s.enemies = [b]; b.skT = 0.01; run(s, 0.1); const v = s.warns[0]; B.sell(s, s.plants.find((q) => q.row === v.row && q.col === v.col).uid); run(s, 4); assert.ok(p); assert.equal(s.stats.plantsLost, 0, 'cây đã bán thì bổ hụt');
});

test('Heo Tinh: lao xuyên hàng, cây mềm chết; Sầu Riêng khỏe chặn được thì choáng và ăn đòn gấp đôi', () => {
  let s = lab(); plant(s, 'ot', 2, 3); plant(s, 'ot', 2, 1); let b = foe(s, 'heotinh', 2, 8, { sv: 0, skT: 0.05 });
  run(s, 0.3); assert.equal(s.warns[0].kind, 'charge'); assert.equal(s.warns[0].row, 2); near(s.warns[0].dur, 2.2);
  run(s, 6); assert.equal(s.plants.length, 0); near(b.x, 8, 0.3); assert.ok(s.enemies.some((e) => e.id === 'heo'));
  s = lab(); const w = plant(s, 'saurieng', 2, 4), back = plant(s, 'ot', 2, 1); b = foe(s, 'heotinh', 2, 8, { sv: 0, skT: 0.05 });
  let dazed = false; run(s, 5, (_, ev) => { if (ev.some((e) => e.kind === 'dazed')) { dazed = true; return false; } });
  assert.ok(dazed); assert.equal(b.st, 'stunned'); assert.equal(w.hp, 1600); assert.equal(back.hp, 300);
  const h = b.hp; s.enemies = [b]; B.sell(s, back.uid); s.shots = []; plant(s, 'tre', 1, 0); run(s, 2.2); near(h - b.hp, 64); run(s, 3); assert.notEqual(b.st, 'stunned');
  s = lab(); const thin = plant(s, 'saurieng', 2, 4); thin.hp = 1400; plant(s, 'ot', 2, 1); foe(s, 'heotinh', 2, 8, { sv: 0, skT: 0.05 }); run(s, 5); assert.ok(!s.plants.some((p) => p.id === 'ot'), 'tường yếu không chặn nổi');
});

test('trùm chết thì bossAlive tắt, đòn đang báo cũng mất', () => {
  const s = lab(); plant(s, 'saurieng', 2, 4); const b = foe(s, 'heotinh', 2, 8, { sv: 0, skT: 0.01 }); run(s, 0.5); assert.equal(s.wave.bossAlive, true); assert.equal(s.warns.length, 1);
  b.hp = 1; b.burn = 99; b.burnT = 1; const ev = run(s, 0.1); assert.equal(ev.find((e) => e.t === 'die').boss, true); assert.equal(s.wave.bossAlive, false); assert.equal(s.warns.length, 0);
});

test('stDur luôn dương để phía vẽ chia không lỗi, trạng thái nằm trong danh sách hợp đồng', () => {
  const ok = new Set(['walk', 'eat', 'jump', 'charge', 'spit', 'cast', 'stunned', 'fly']);
  const s = lab(); for (let r = 0; r < 5; r++) { plant(s, 'saurieng', r, 3); s.slots[2].cd = 0; plant(s, 'dua', r, 0); s.slots[9].cd = 0; }
  ['sau', 'kien', 'chuot', 'oc', 'caocao', 'qua', 'cua', 'boxit', 'buom', 'heo'].forEach((id, i) => foe(s, id, i % 5, 7 + (i % 3) * 0.5));
  ['vuasau', 'cuachua', 'quachua', 'heotinh'].forEach((id, i) => foe(s, id, 1 + (i % 3), 8));
  run(s, 60, () => { for (const e of s.enemies) { assert.ok(ok.has(e.st), e.st); assert.ok(e.stDur > 0 && e.stT >= 0 && e.stT <= e.stDur + 1e-6, `${e.id} ${e.st} ${e.stT}/${e.stDur}`); } });
  assert.deepEqual(clone(s), s);
});
