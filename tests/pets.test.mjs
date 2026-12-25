import test from 'node:test';
import assert from 'node:assert/strict';
import { PETS, PET, PET_MAX, PET_ACT, normalizePet } from '../js/data/pets.js';
import { PET_ART } from '../js/art/index.js';
import { createBattle, step } from '../js/engine/battle.js';
import { spawnEnemy } from '../js/engine/waves.js';
import { newSave, normalizeSave, upPet, pickPet, petOf, petOpen } from '../js/meta.js';
import { ticketOf, duelLink, readLink, duelBattle } from '../js/duel.js';
import { checkBattle } from '../js/save.js';
import { LEVEL } from '../js/data/levels.js';
import { RAIDS } from '../js/data/raid.js';

const mk = (pet, def = LEVEL['1-4']) => { const s = createBattle({ mode: 'campaign', def, loadout: ['sen', 'ot'], meta: { pet }, seed: 5 }); if (!s.raid) s.wave.timer = 1e9; return s; };
const go = (s, t) => { const ev = []; for (let i = 0; i < t * 20; i++) ev.push(...step(s, 1 / 20)); return ev; };

test('số liệu và hình đủ cho mọi cấp', () => {
  for (const p of PETS) { assert.ok(PET_ART[p.id] && LEVEL[p.after]); assert.equal(p.cost.length, PET_MAX); assert.ok(p.every.every((x, i) => x > PET_ACT.end && (!i || x < p.every[i - 1]))); for (let i = 0; i < PET_MAX; i++) assert.ok(!/undefined|NaN/.test(p.tell(p, i))); }
  for (const x of [null, {}, { id: 'heo', lv: 1 }, { id: 'constructor', lv: 1 }, { id: 'ga', lv: 0 }, { id: 'ga', lv: 'x' }]) assert.equal(normalizePet(x), null);
  assert.deepEqual(normalizePet({ id: 'ga', lv: 99 }), { id: 'ga', lv: PET_MAX });
});
test('gà nhặt nắng trời, cộng phần bới thêm', () => {
  const a = mk(null), b = mk({ id: 'ga', lv: 3 }); go(a, 40); const ev = go(b, 40);
  assert.equal(a.pet, null); assert.equal(a.sun, LEVEL['1-4'].startSun); const n = ev.filter((e) => e.t === 'sunPick').length;
  assert.ok(n >= 3); assert.equal(b.sun, LEVEL['1-4'].startSun + n * (25 + PET.ga.extra[2]));
});
test('chó chỉ cắn con tới sát nhà, mèo giết ngay con mồi, không đụng trùm quá tay', () => {
  const s = mk({ id: 'cho', lv: 1 }); const far = spawnEnemy(s, 'oc', 1, 6), e = spawnEnemy(s, 'heo', 2, 1.6); s.pet.cd = 0; const hp = e.hp; const ev = go(s, 0.6);
  assert.equal(ev.filter((x) => x.t === 'petBite').length, 1); assert.equal(e.hp, hp - PET.cho.dmg[0]); assert.ok(e.stunT > 0); assert.equal(far.hp + far.shell, 680);
  const m = mk({ id: 'meo', lv: 1 }); const o = spawnEnemy(m, 'oc', 0, 2), c = spawnEnemy(m, 'chuot', 3, 6, 9); m.pet.cd = 0; go(m, 0.6); assert.ok(c.dead); assert.equal(o.shell, 480); assert.equal(m.stats.kills, 1);
  const k = mk({ id: 'meo', lv: 5 }), b = spawnEnemy(k, 'vuasau', 2, 3); k.pet.cd = 0; const h0 = b.hp; go(k, 0.6); assert.equal(b.hp, h0 - 270);
});
test('trận có con vật lưu dở được, làm quái thì không có', () => {
  const s = mk({ id: 'meo', lv: 2 }); spawnEnemy(s, 'chuot', 1, 5); s.pet.cd = 0; go(s, 0.2); assert.ok(s.pet.act);
  const t = JSON.parse(JSON.stringify(s)); assert.ok(checkBattle({ mode: 'campaign', id: '1-4', state: t })); go(s, 5); go(t, 5); assert.deepEqual(JSON.parse(JSON.stringify(s)), JSON.parse(JSON.stringify(t)));
  assert.equal(mk({ id: 'ga', lv: 1 }, RAIDS[0]).pet, null); assert.equal(checkBattle({ mode: 'campaign', id: '1-4', state: { ...t, pet: { id: 'voi' } } }), null);
});
test('đón về, cho ăn, dắt theo; vé thách mang theo con vật, link cũ vẫn đọc được', () => {
  let s = { ...newSave(), coins: 1000 }; assert.equal(upPet(s, 'ga').reason, 'khoa'); assert.equal(upPet(s, 'x').reason, 'khoa'); s.levels = { '1-3': 1, '1-5': 1 };
  assert.ok(petOpen(s, 'cho')); s = upPet(s, 'ga').save; assert.deepEqual(petOf(s), { id: 'ga', lv: 1 }); assert.equal(s.coins, 920); s = upPet(s, 'cho').save; s = upPet(s, 'ga').save; assert.deepEqual(petOf(s), { id: 'cho', lv: 1 });
  assert.equal(petOf(pickPet(s, '')), null); assert.equal(pickPet(s, 'meo').pets.pick, ''); assert.equal(upPet({ ...s, coins: 1 }, 'ga').reason, 'xu'); assert.equal(upPet({ ...s, pets: { own: { ga: 5 }, pick: '' } }, 'ga').reason, 'max');
  assert.deepEqual(normalizeSave(JSON.parse(JSON.stringify(s))), s); assert.deepEqual(normalizeSave({ ...s, pets: { own: { ga: 99, voi: 2 }, pick: 'voi' } }).pets, { own: { ga: 5 }, pick: '' });
  const r = { won: true, kills: 9, waves: 8, stars: 3, time: 100, plantsLost: 0, coins: 5, gone: [] };
  for (const pet of [{ id: 'cho', lv: 3 }, null]) { const t = ticketOf(mk(pet), 'campaign', '1-4', r), got = readLink(duelLink(t)).ticket; assert.deepEqual(got.pet, pet); const b = createBattle(duelBattle(got)); assert.equal(b.pet?.lv, pet?.lv); }
});
