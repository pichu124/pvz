import test from 'node:test';
import assert from 'node:assert/strict';
import { ticketOf, normalizeTicket, duelLink, readLink, duelBattle, duelScore, duelKey, cleanName, pack } from '../js/duel.js';
import { newSave, normalizeSave, applyResult, DUEL_COINS } from '../js/meta.js';
import { checkBattle } from '../js/save.js';
import { createBattle, step } from '../js/engine/battle.js';
import { planWave } from '../js/engine/waves.js';
import { LEVEL, ENDLESS, CHALLENGES } from '../js/data/levels.js';
import { dailyDef } from '../js/data/daily.js';

const res = (o = {}) => ({ won: true, kills: 30, waves: 8, stars: 2, time: 200, plantsLost: 3, coins: 40, gone: [], ...o });
const from = (mode, id, def, garden) => { const s = createBattle({ mode, def, garden, loadout: ['sen', 'ot', 'tre'], meta: { plants: { ot: 4 }, home: { gui: 1 } }, seed: 987654321 }); return { s, t: ticketOf(s, mode, id, res()) }; };
const ALL = [['campaign', '2-3', LEVEL['2-3']], ['endless', 'endless', ENDLESS, 'ruong'], ['daily', '2026-12-25', dailyDef('2026-12-25')], ...CHALLENGES.map((c) => ['challenge', c.id, c, 'vuon'])];

test('link đi một vòng vẫn y nguyên, mở ra đúng trận: cùng đợt quái, cùng cây, cùng cấp', () => {
  for (const [mode, id, def, garden] of ALL) {
    const { s, t } = from(mode, id, def, garden);
    assert.ok(t, id);
    const link = duelLink({ ...t, name: 'Chị Bảy 🌶️' }), got = readLink(`Có giỏi thì vượt qua đi! ${link}`).ticket;
    assert.deepEqual(got, { ...t, name: 'Chị Bảy 🌶️' }); assert.ok(link.length < 700, `${link.length}`);
    const b = createBattle(duelBattle(got));
    for (let i = 1; i <= 12; i++) assert.deepEqual(planWave(b, i), planWave(s, i), `${id} đợt ${i}`);
    assert.deepEqual(b.slots.map((x) => x.id), s.slots.map((x) => x.id)); assert.deepEqual(b.meta, s.meta); assert.equal(b.garden, s.garden);
    for (let i = 0; i < 100; i++) step(b, 1 / 60);
    assert.ok(checkBattle({ mode: 'duel', id: 'x', state: JSON.parse(JSON.stringify(b)) }));
    assert.deepEqual(normalizeTicket(ticketOf(b, 'duel', 'x', res({ kills: 99 }))).seed, t.seed); // thách lại vẫn là trận đó
  }
});

test('link hỏng, cụt, bịa thì không mở, không ném lỗi', () => {
  const { t } = from('campaign', '1-3', LEVEL['1-3']), link = duelLink(t);
  for (const bad of ['', null, 'xin chào', link.slice(0, -4), link.replace('thach=', 'thach=A'), '#thach=.', `#thach=${pack({})}`, `#thach=${pack([1])}`, `#thach=${pack([1, 'campaign', '__proto__', 'vuon', ['ot'], {}, {}, 1, 1, 1, ''])}`, `#thach=${pack([1, 'campaign', '1-3', 'dem', ['ot'], {}, {}, 1, 1, 1, ''])}`, `#thach=${pack([1, 'run', 'chuyen', 'vuon', ['ot'], {}, {}, 1, 1, 1, ''])}`, `#thach=${pack([1, 'campaign', '1-3', 'vuon', ['toString'], {}, {}, 1, 1, 1, ''])}`]) assert.equal(readLink(bad), null, String(bad));
  const wild = normalizeTicket({ ...t, plants: { ot: 999, la: 3, constructor: 2 }, home: { gui: 99 }, score: -5, stars: 9, seed: -1, name: `a\u202eb\n${'x'.repeat(50)}` });
  assert.ok(wild.plants.ot < 20 && !('la' in wild.plants) && wild.home.gui < 10 && wild.score === 0 && wild.stars === 3 && wild.seed === 0 && [...wild.name].length === 16);
  assert.equal(cleanName('  \u0000 '), '');
});

test('thắng lời thách thì được thưởng một lần, nhớ điểm cao, thua không mất gì', () => {
  const { t } = from('campaign', '1-3', LEVEL['1-3']), { id, def } = duelBattle({ ...t, score: 3000 }), s0 = newSave();
  const play = (s, r) => applyResult(s, { mode: 'duel', id, result: r, def });
  const low = play(s0, res({ won: false, waves: 2 })); assert.equal(low.gained.duel.beat, false); assert.equal(low.save.duels.wins, 0); assert.equal(low.save.levels['1-3'], undefined);
  const hi = play(low.save, res()); assert.ok(hi.gained.duel.beat); assert.equal(hi.gained.coins, 40 + DUEL_COINS); assert.equal(hi.save.duels.best[id], duelScore(res()));
  const again = play(hi.save, res()); assert.equal(again.gained.coins, 40); assert.equal(again.save.duels.wins, 1);
  assert.deepEqual(normalizeSave(JSON.parse(JSON.stringify(hi.save))), hi.save); assert.equal(id, duelKey({ ...t, score: 3000 }));
  assert.deepEqual(normalizeSave({ ...s0, duels: { best: { 'a b': 3, x: 'z' }, done: [1, 'ok'] } }).duels, { wins: 0, best: {}, done: ['ok'] });
});
