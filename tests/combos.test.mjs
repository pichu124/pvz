import test from 'node:test';
import assert from 'node:assert/strict';
import { COMBOS, COMBO, COMBO_COINS, comboOf } from '../js/data/combos.js';
import { PLANT, PLANTS } from '../js/data/plants.js';
import { createBattle, step, place, sell, upgrade, upgradeInfo, effective } from '../js/engine/battle.js';
import { spawnEnemy } from '../js/engine/waves.js';
import { LEVEL } from '../js/data/levels.js';
import { newSave, normalizeSave, findCombo } from '../js/meta.js';

const mk = (loadout = PLANTS.map((p) => p.id)) => {
  const s = createBattle({ mode: 'campaign', def: { ...LEVEL['1-3'], garden: 'vuon', water: [], blocked: [], rows: [0, 1, 2, 3, 4], waves: 50 }, loadout, seed: 4 });
  s.sun = 1e6; s.wave.timer = 1e6;
  return s;
};
const put = (s, id, row, col) => { const i = s.slots.findIndex((x) => x.id === id); s.slots[i].cd = 0; const r = place(s, i, row, col); assert.ok(r.ok, `${id} ${r.reason}`); return { r, p: s.plants.at(-1) }; };
const run = (s, sec) => { const ev = []; for (let i = 0; i < sec * 60; i++) ev.push(...step(s, 1 / 60)); return ev; };
const foe = (s, id, row, x) => { const e = spawnEnemy(s, id, row); e.x = x; e.hp = e.maxHp = 1e6; if (e.speed) e.speed = 0; return e; };

test('dữ liệu ghép cây: cặp có thật, không trùng, không đụng máu tối đa, cây nào cũng ghép được', () => {
  const pairs = new Set(), used = new Set();
  for (const c of COMBOS) {
    assert.ok(c.pair.length === 2 && c.pair.every((id) => PLANT[id]) && c.pair[0] !== c.pair[1], c.id);
    pairs.add([...c.pair].sort().join()); c.pair.forEach((id) => used.add(id));
    for (const [id, m] of Object.entries(c.to)) { assert.ok(c.pair.includes(id)); for (const part of Object.values(m)) assert.ok(!('hp' in part), c.id); }
    assert.equal(comboOf(...c.pair), c); assert.equal(comboOf(c.pair[1], c.pair[0]), c);
  }
  assert.equal(pairs.size, COMBOS.length);
  assert.equal(used.size, PLANTS.length);
  assert.equal(comboOf('sen', 'sen'), undefined);
});

test('chỉ sát cạnh mới ghép, chéo góc thì không; bán một cây là chiêu tắt', () => {
  const s = mk(), a = put(s, 'ot', 2, 2);
  assert.ok(!put(s, 'gung', 1, 3).r.events.some((e) => e.t === 'combo'));
  const b = put(s, 'gung', 2, 3);
  const ev = b.r.events.filter((e) => e.t === 'combo');
  assert.deepEqual(ev.map((e) => [e.id, e.row, e.x]), [['dan-no-lua', 2, 3]]);
  assert.equal(a.p.mix, 'dan-no-lua');
  assert.ok(effective(s, a.p).splash > 0 && effective(s, a.p).burn > 0);
  assert.ok(!run(s, 1).some((e) => e.t === 'combo'), 'không báo lại');
  const hp = a.p.hp;
  sell(s, b.p.uid);
  assert.equal(a.p.mix, ''); assert.equal(a.p.hp, hp);
  assert.equal(effective(s, a.p).splash, undefined);
});

test('nhánh mạnh hơn chiêu ghép thì giữ nguyên phần mạnh', () => {
  const s = mk(), { p } = put(s, 'ot', 0, 0);
  upgrade(s, p.uid); upgrade(s, p.uid, 'b');
  const alone = effective(s, p).burn;
  put(s, 'gung', 0, 1);
  assert.equal(effective(s, p).burn, alone);
});

test('đạn đang ghép nổ lan, đốt cháy thật', () => {
  const s = mk(); put(s, 'ot', 2, 1); put(s, 'gung', 2, 0);
  const a = foe(s, 'sau', 2, 5), b = foe(s, 'sau', 2, 5.4);
  const ev = run(s, 4);
  assert.ok(ev.some((e) => e.t === 'splash') && ev.some((e) => e.t === 'burn'));
  assert.ok(a.hp < 1e6 && b.hp < 1e6);
});

test('mưa axit: đúng nhịp, phá giáp, làm chậm; không có quái thì chờ', () => {
  const s = mk(); put(s, 'bacha', 2, 1); put(s, 'chanh', 2, 0);
  assert.ok(!run(s, 12).some((e) => e.t === 'cast'));
  const e = foe(s, 'cua', 3, 7);
  let ev = step(s, 1 / 60);
  assert.equal(ev.filter((x) => x.t === 'cast').length, 1);
  assert.ok(e.slowT > 0 && e.vulnT > 0);
  ev = run(s, 7); assert.ok(!ev.some((x) => x.t === 'cast'));
  ev = run(s, 2); assert.equal(ev.filter((x) => x.t === 'cast').length, 1);
});

test('măng không đâm tới quái bay', () => {
  const s = mk(); put(s, 'tre', 2, 1); put(s, 'mit', 2, 0);
  const bird = foe(s, 'qua', 1, 5), hp = bird.hp;
  const ev = run(s, 6).filter((x) => x.t === 'cast');
  assert.ok(ev.length);
  assert.equal(bird.hp, hp);
});

test('trận chép ra JSON rồi mở lại chạy y như cũ khi có ghép cây', () => {
  const s = mk(); for (const [id, r, c] of [['ot', 0, 1], ['bacha', 0, 2], ['chanh', 0, 3], ['tre', 1, 2], ['mit', 1, 1]]) put(s, id, r, c);
  foe(s, 'sau', 0, 8); foe(s, 'sau', 1, 8);
  run(s, 3);
  const t = JSON.parse(JSON.stringify(s));
  run(s, 6); run(t, 6);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), JSON.parse(JSON.stringify(t)));
});

test('bảng nâng cấp chỉ chứa số, kể cả cây đang có chiêu tự tung', () => {
  const s = mk(), { p } = put(s, 'bacha', 2, 1); put(s, 'chanh', 2, 0);
  for (const n of upgradeInfo(s, p.uid).next) for (const v of [...Object.values(n.now), ...Object.values(n.after)]) assert.ok(Number.isFinite(v));
});

test('tìm ra chiêu ghép: ghi sổ, thưởng một lần; bản lưu cũ và dữ liệu lạ', () => {
  const a = findCombo(newSave(), 'soc-nhiet');
  assert.deepEqual(a.combos, ['soc-nhiet']); assert.equal(a.coins, COMBO_COINS);
  assert.equal(findCombo(a, 'soc-nhiet'), a); assert.equal(findCombo(a, 'la'), a);
  const { combos, ...old } = newSave();
  assert.deepEqual(normalizeSave(old).combos, []);
  assert.deepEqual(normalizeSave({ ...old, combos: ['soc-nhiet', 'x', 'soc-nhiet', 3] }).combos, ['soc-nhiet']);
  assert.ok(COMBO['soc-nhiet']);
});
