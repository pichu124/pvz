// Màn Tết: mùa theo ngày, lì xì, dây pháo, chậu mai.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/engine/battle.js';
import * as M from '../js/meta.js';
import { tetSeason, tetLine, TET_LEVELS, LIXI, PHAO, SEASON } from '../js/data/tet.js';
import { CHALLENGE, CHALLENGES, ENDLESS } from '../js/data/levels.js';

import { lab, plant, foe, dummy, run, lost, count } from './engine-lab.test.mjs';

const until = (type) => (_, ev) => (ev.some((e) => e.t === type) ? false : undefined);
const nha = (o = {}) => lab({ def: { tet: { mai: [[1, 4]], phao: 6 }, blocked: [[1, 4]], ...o } });
const add = (key, n) => new Date(Date.parse(`${key}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

test('mùa Tết mở và đóng đúng ngày, tên năm đúng', () => {
  const day = '2027-02-06';
  assert.equal(tetSeason(add(day, -SEASON.before - 1)), null); assert.equal(tetSeason(add(day, -SEASON.before)).left, SEASON.before);
  assert.deepEqual(tetSeason(day), { year: 2027, name: 'Tết Đinh Mùi', left: 0, until: '20/2' });
  assert.equal(tetSeason(add(day, SEASON.after)).left, -SEASON.after); assert.equal(tetSeason(add(day, SEASON.after + 1)), null);
  assert.equal(tetSeason('2026-02-17').name, 'Tết Bính Ngọ'); assert.equal(tetSeason('2028-01-26').name, 'Tết Mậu Thân'); assert.equal(tetSeason('2026-08-01'), null); assert.equal(tetSeason('hỏng'), null);
  assert.match(tetLine(tetSeason('2026-12-25')), /Còn 43 ngày/);
});

/** Ngày sóc thứ k (kể từ 1900) theo giờ Việt Nam, công thức Meeus rút gọn, sai số vài phút. */
function newMoon(k) {
  const T = k / 1236.85, d = Math.PI / 180, M = (359.2242 + 29.10535608 * k) * d, m = (306.0253 + 385.81691806 * k + 0.0107306 * T * T) * d, F = (21.2964 + 390.67050646 * k - 0.0016528 * T * T) * d;
  let jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * T * T + 0.00033 * Math.sin((166.56 + 132.87 * T) * d);
  jd += (0.1734 - 0.000393 * T) * Math.sin(M) + 0.0021 * Math.sin(2 * M) - 0.4068 * Math.sin(m) + 0.0161 * Math.sin(2 * m) - 0.0004 * Math.sin(3 * m) + 0.0104 * Math.sin(2 * F) - 0.0051 * Math.sin(M + m) - 0.0074 * Math.sin(M - m) + 0.0004 * Math.sin(2 * F + M) - 0.0004 * Math.sin(2 * F - M) - 0.0006 * Math.sin(2 * F + m) + 0.001 * Math.sin(2 * F - m) + 0.0005 * Math.sin(2 * m + M);
  const delta = -0.000278 + 0.000265 * T + 0.000262 * T * T;
  return new Date((jd - delta - 2440587.5 + 7 / 24) * 86400000).toISOString().slice(0, 10);
}
test('bảng mùng Một: đúng ngày sóc theo giờ Việt Nam, cách nhau 12 hoặc 13 tháng trăng', () => {
  let last = null;
  for (let y = 2026; y <= 2040; y++) {
    let day = null; for (let i = 0; i < 65 && !day; i++) { const k = add(`${y}-01-10`, i); if (tetSeason(k)?.left === 0) day = k; }
    assert.ok(day >= `${y}-01-21` && day <= `${y}-02-20`, day);
    const k0 = Math.round((Date.parse(day) - Date.parse('1900-01-01')) / 86400000 / 29.53058868), k = [k0 - 1, k0, k0 + 1].find((n) => newMoon(n) === day);
    assert.ok(k, `${day} không phải ngày sóc: ${newMoon(k0)}`); if (last) assert.ok([12, 13].includes(k - last), day); last = k;
  }
});

test('mỗi đợt mỗi chậu mai rơi một bao, đợt cờ treo lại hết pháo', () => {
  const s = nha({ waves: 3, flags: [2] }); s.tet.phao[0].on = false; s.wave.timer = 0.01;
  let ev = run(s, 0.1); assert.equal(count(ev, 'lixi'), 1); assert.equal(s.suns.filter((u) => u.lixi).length, 1); assert.equal(s.tet.phao[0].on, false);
  s.enemies.length = 0; s.queue.length = 0; s.wave.timer = 0.01; ev = run(s, 0.1); assert.equal(s.tet.phao[0].on, true); assert.equal(count(ev, 'phaoHang'), 1);
  assert.equal(B.canPlace(s, 0, 1, 4).reason, 'chan');
});

test('dây pháo nổ một lần, trúng cả cụm, hàng xa không sao', () => {
  const s = nha(), a = dummy(s, 2, 6.1), b = dummy(s, 3, 6.4), far = dummy(s, 0, 6.6), out = dummy(s, 2, 8.4);
  const ev = run(s, 1); assert.equal(count(ev, 'phao'), 1); assert.ok(lost(a) >= PHAO.dmg && lost(b) > 0); assert.equal(lost(far), 0); assert.equal(lost(out), 0);
  assert.equal(s.tet.phao[2].on, false); assert.equal(s.tet.phao[3].on, true); assert.equal(count(run(s, 1), 'phao'), 0);
});

test('mở lì xì: nắng, xu, pháo; pháo đủ rồi thì ra nắng', () => {
  const s = nha(), put = (lixi, o) => { const u = { uid: 900 + s.suns.length, x: 3, row: 2, amount: 0, age: 0, ttl: 9, from: 'mai', lixi, ...o }; s.suns.push(u); return u.uid; }, sun = s.sun;
  B.pickSun(s, put('nang', { amount: 75 })); assert.equal(s.sun, sun + 75);
  const r = B.pickSun(s, put('xu', { coins: 8 })); assert.equal(s.stats.coins, 8); assert.equal(s.sun, sun + 75); assert.ok(r.ok && count(r.events, 'coin') === 1);
  s.tet.phao[4].on = false; B.pickSun(s, put('phao')); assert.equal(s.tet.phao[4].on, true); assert.equal(s.sun, sun + 75);
  B.pickSun(s, put('phao')); assert.equal(s.sun, sun + 75 + LIXI.sun[1]); assert.equal(s.suns.length, 0);
});

test('hạ trùm rơi cả chùm lì xì trong sân, trận thường không có gì của Tết', () => {
  const s = nha(); foe(s, 'vuasau', 2, 8.9, { hp: 1 }); plant(s, 'ot', 2, 0); run(s, 6, until('die')); const l = s.suns.filter((u) => u.lixi); assert.equal(l.length, LIXI.boss); assert.ok(l.every((u) => u.x > 0 && u.x < 12));
  const t = lab(); assert.equal(t.tet, null); foe(t, 'vuasau', 2, 7, { hp: 1 }); plant(t, 'ot', 2, 0); run(t, 6, until('die')); assert.equal(t.suns.filter((u) => u.lixi).length, 0);
});

test('màn Tết là thử thách riêng: mở theo màn, thưởng lần đầu, không lẫn vào danh sách thường', () => {
  assert.equal(TET_LEVELS.length, 3);
  for (const l of TET_LEVELS) { assert.equal(CHALLENGE[l.id], l); assert.ok(!CHALLENGES.includes(l)); assert.equal(M.challengeOpen(M.newSave(), l.id), false); assert.deepEqual(l.blocked, l.tet.mai); }
  let s = { ...M.newSave(), levels: { '1-5': 3, '2-5': 3, '3-5': 3 } };
  for (const l of TET_LEVELS) { assert.equal(M.challengeOpen(s, l.id), true); s = M.applyResult(s, { mode: 'challenge', id: l.id, result: { won: true, stars: 2, coins: l.reward } }).save; }
  assert.ok(s.badges.includes('an-tet')); assert.deepEqual(M.normalizeSave(JSON.parse(JSON.stringify(s))).challenges, s.challenges);
});

test('lưu giữa trận Tết rồi tải lại vẫn y hệt', () => {
  const s = B.createBattle({ mode: 'challenge', def: CHALLENGE['tet-3'], loadout: ['sen', 'ot'], seed: 5 }); run(s, 40); const t = JSON.parse(JSON.stringify(s)); run(s, 20); run(t, 20);
  assert.deepEqual(JSON.parse(JSON.stringify(t)), JSON.parse(JSON.stringify(s)));
});
