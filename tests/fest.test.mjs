// Trung Thu và mùa hè: mùa theo ngày, đèn kéo quân, lân, diều.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/engine/battle.js';
import * as M from '../js/meta.js';
import { FEST_LEVELS, SEASONS, seasonsOn, moonSeason, summerSeason, MOON, DEN, LAN, DIEU } from '../js/data/fest.js';
import { CHALLENGE, CHALLENGES } from '../js/data/levels.js';
import { ITEM_ART } from '../js/art/index.js';
import { checkBattle } from '../js/save.js';
import { lab, dummy, foe, run, lost, count } from './engine-lab.test.mjs';

const add = (key, n) => new Date(Date.parse(`${key}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const nha = (fest, o = {}) => lab({ def: { fest, blocked: fest.den || [], ...o } });

test('mùa mở đóng đúng ngày; bảng rằm khớp lịch âm có sẵn trong máy', () => {
  assert.equal(moonSeason(add('2027-09-15', -MOON.before - 1)), null); assert.equal(moonSeason(add('2027-09-15', -MOON.before)).left, MOON.before); assert.equal(moonSeason(add('2027-09-15', MOON.after)).left, -MOON.after); assert.equal(moonSeason(add('2027-09-15', MOON.after + 1)), null); assert.equal(moonSeason('hỏng'), null);
  assert.equal(moonSeason('2027-09-15').until, '20/9');
  assert.equal(summerSeason('2027-05-31'), null); assert.ok(summerSeason('2027-06-01') && summerSeason('2027-08-31')); assert.equal(summerSeason('2027-09-01'), null); assert.equal(summerSeason('x'), null);
  assert.deepEqual(seasonsOn('2026-11-01').map((s) => s.id), []); assert.deepEqual(seasonsOn('2027-01-20').map((s) => s.id), ['tet']); assert.deepEqual(seasonsOn('2027-08-20').map((s) => s.id), ['trang', 'he']);
  const f = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
  for (let y = 2026; y <= 2040; y++) { let day; for (let i = 0; i < 40 && !day; i++) if (moonSeason(add(`${y}-09-01`, i))?.left === 0) day = add(`${y}-09-01`, i); assert.equal(f.format(Date.parse(day)), '8/15', day); }
});
test('đèn soi lần lượt từng hàng: quái trong hàng sáng đi chậm, đau hơn', () => {
  const s = nha({ den: [[2, 4]] }), a = foe(s, 'oc', 0, 8), b = foe(s, 'oc', 3, 8); run(s, 3); assert.ok(a.x > b.x + 0.05); assert.equal(a.vuln, DEN.vuln); assert.equal(b.vulnT, 0);
  const ev = run(s, DEN.every * 5 - 3 + 0.2); assert.equal(count(ev, 'den'), 5); assert.equal(s.fest.den.row, 0); assert.equal(B.canPlace(s, 0, 2, 4).reason, 'chan');
});
test('đợt cờ lân ra múa ở hàng đông nhất, mỗi con trúng một lần, múa xong để lại nắng', () => {
  const s = nha({ lan: true }, { waves: 3, flags: [1] }); s.wave.timer = 0.01; run(s, 0.1); assert.ok(s.fest.lanT > 0); s.enemies.length = 0; s.queue.length = 0;
  const a = dummy(s, 3, 5), b = dummy(s, 3, 6.5), far = dummy(s, 1, 5); const ev = run(s, LAN.wait + 9); assert.equal(count(ev, 'lan'), 1); assert.equal(count(ev, 'lanHit'), 2); assert.ok(lost(a) >= LAN.dmg && lost(b) > 0); assert.equal(lost(far), 0); assert.equal(s.fest.lan, null); assert.equal(count(ev, 'sunSpawn'), 1);
});
test('diều quắp con đi đầu thả ngược ra, không quắp trùm', () => {
  const s = nha({ dieu: true }), boss = foe(s, 'vuasau', 2, 3), e = foe(s, 'oc', 0, 4), far = foe(s, 'oc', 4, 8); s.fest.dieu.cd = 0; const x = e.x, ev = run(s, DIEU.dur + 0.2); assert.equal(count(ev, 'dieu'), 1); assert.equal(count(ev, 'tha'), 1); assert.ok(e.x > x + DIEU.back - 0.3); assert.ok(boss.x < 3.01 && far.x < 8.01);
  const t = nha({ dieu: true }), dead = foe(t, 'sau', 1, 3); t.fest.dieu.cd = 0; run(t, 0.3); dead.hp = 0; dead.dead = true; run(t, 0.3); assert.equal(t.fest.dieu.uid, 0);
});
test('màn theo mùa: thử thách riêng, có hình, thưởng một lần, lưu dở được', () => {
  for (const s of SEASONS) { assert.ok(ITEM_ART[s.item]); assert.ok(s.levels.length >= 2); }
  let s = { ...M.newSave(), levels: { '1-5': 3, '2-5': 3, '3-5': 3 } };
  for (const l of FEST_LEVELS) { assert.equal(CHALLENGE[l.id].name, l.name); assert.ok(!CHALLENGES.includes(l)); assert.equal(M.challengeOpen(M.newSave(), l.id), false); s = M.applyResult(s, { mode: 'challenge', id: l.id, result: { won: true, stars: 2, coins: l.reward } }).save; }
  assert.ok(s.badges.includes('pha-co') && s.badges.includes('nghi-he')); assert.deepEqual(M.normalizeSave(JSON.parse(JSON.stringify(s))).challenges, s.challenges);
  for (const id of ['trang-2', 'he-1']) { const b = B.createBattle({ mode: 'challenge', def: CHALLENGE[id], loadout: ['sen', 'ot'], seed: 5 }); run(b, 60); const t = JSON.parse(JSON.stringify(b)); assert.ok(checkBattle({ mode: 'challenge', id, state: t })); run(b, 20); run(t, 20); assert.deepEqual(JSON.parse(JSON.stringify(t)), JSON.parse(JSON.stringify(b))); }
  assert.equal(lab().fest, null);
});
