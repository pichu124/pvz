// Khung trận: tạo trận, tất định, trồng, nắng, băng chuyền, thẻ, đợt, thắng thua.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LONG } from '../js/data/field.js';
import * as B from '../js/engine/battle.js';
import { planWave, waveBudget } from '../js/engine/waves.js';
import { LEVELS, LEVEL, ENDLESS, CHALLENGE, CHALLENGES } from '../js/data/levels.js';
import { ENEMY } from '../js/data/enemies.js';
import { PLANT } from '../js/data/plants.js';
import { CARD, CARDS } from '../js/data/cards.js';
import { ALL, defOf, fresh, lab, plant, foe, dummy, run, clone, count } from './engine-lab.test.mjs';

test('API công khai đủ tên theo hợp đồng', () => {
  for (const k of ['createBattle', 'step', 'place', 'upgrade', 'sell', 'pickSun', 'pickCard', 'rerollCards', 'callWave', 'canPlace', 'upgradeInfo', 'effective', 'result']) assert.equal(typeof B[k], 'function', k);
});

test('state đúng hình dạng và là JSON thuần cho mọi màn, vô tận, thử thách', () => {
  const all = [...LEVELS.map((d) => ['campaign', d]), ['endless', ENDLESS], ...CHALLENGES.map((d) => ['challenge', d])];
  for (const [mode, def] of all) {
    const s = B.createBattle({ mode, def, garden: 'dem', loadout: ['sen', 'ot', 'saurieng', 'bacha', 'tre'], meta: { plants: {}, home: {} }, seed: 3 });
    for (let i = 0; i < 60 * 40; i++) { B.step(s, 1 / 60); if (s.cards.offer) B.pickCard(s, s.cards.offer[0]); }
    assert.deepEqual(clone(s), s, def.id);
    for (const k of ['v', 'mode', 'defId', 'def', 'garden', 'time', 'status', 'rows', 'cols', 'sun', 'lives', 'slots', 'plants', 'enemies', 'shots', 'suns', 'puddles', 'warns', 'buffalo', 'wave', 'cards', 'stats']) assert.ok(k in s, `${def.id} thiếu ${k}`);
    assert.equal(s.defId, def.id);
    assert.equal(s.garden, def.garden || 'dem');
  }
});

// Người chơi giả rất đơn giản, tất định, để khuấy đủ mọi loại hành động.
function poke(s, i) {
  if (s.cards.offer) return B.pickCard(s, s.cards.offer[i % s.cards.offer.length]);
  if (i % 20 === 0 && s.suns[0]) B.pickSun(s, s.suns[0].uid);
  if (i % 45 === 0) B.place(s, (i / 45) % s.slots.length | 0, (i / 45) % 5 | 0, (i / 225) % 6 | 0);
  if (i % 200 === 0 && s.plants.length) { const p = s.plants[(i / 200) % s.plants.length | 0]; B.upgrade(s, p.uid, p.level === 2 ? (i % 400 ? 'a' : 'b') : undefined); }
  if (i % 2500 === 0 && i) B.callWave(s);
}

test('cùng seed và cùng thao tác thì ra kết quả y hệt, seed khác thì khác', () => {
  const go = (seed) => {
    const s = B.createBattle({ mode: 'campaign', def: LEVEL['4-4'], loadout: ALL, meta: { plants: { ot: 5 }, home: { giong: 4 } }, seed });
    s.sun = 3000;
    for (let i = 0; i < 60 * 150; i++) { poke(s, i); B.step(s, 1 / 60); }
    return s;
  };
  const a = go(11);
  assert.deepEqual(a, go(11));
  assert.notDeepEqual(clone(a.enemies), clone(go(12).enemies));
});

test('chép JSON giữa trận rồi chạy tiếp cho kết quả y hệt', () => {
  for (const [mode, def] of [['campaign', LEVEL['4-5']], ['campaign', LEVEL['3-5']], ['campaign', LEVEL['2-5']], ['endless', ENDLESS], ['challenge', CHALLENGE['phien-cho']]]) {
    let a = B.createBattle({ mode, def, garden: 'vuon', loadout: ALL, meta: { plants: { mit: 3 }, home: { gui: 1, chuong: 1, 'boc-the': 2 } }, seed: 5 });
    a.sun = 6000;
    a.lives = 50; // sống đủ lâu để chạm mặt trùm
    let b = null;
    for (let i = 0; i < 60 * 300; i++) {
      if (i % 60 === 0) { if (b) assert.equal(JSON.stringify(b), JSON.stringify(a), `${def.id} lệch ở giây ${i / 60}`); b = clone(a); }
      poke(a, i); poke(b, i);
      const ea = B.step(a, 1 / 60), eb = B.step(b, 1 / 60);
      if (i % 30 === 0) assert.deepEqual(eb, ea);
    }
  }
});

test('step kẹp dt ở 1/20 giây, bỏ qua dt không hợp lệ', () => {
  const s = lab();
  B.step(s, 5); assert.ok(Math.abs(s.time - 0.05) < 1e-9);
  for (const d of [0, -1, NaN, undefined]) assert.deepEqual(B.step(s, d), []);
  assert.ok(Math.abs(s.time - 0.05) < 1e-9);
});

test('trồng: đủ mọi lý do từ chối, trừ nắng và tính hồi', () => {
  const s = lab({ def: { rows: [1, 2, 3], water: [[1, 0]], blocked: [[2, 4]] } });
  const ot = s.slots.findIndex((x) => x.id === 'ot'), sen = s.slots.findIndex((x) => x.id === 'sen');
  assert.equal(B.canPlace(s, 99, 1, 1).reason, 'het');
  assert.equal(B.canPlace(s, ot, 0, 1).reason, 'hang');
  assert.equal(B.canPlace(s, ot, 1, 12).reason, 'hang');
  assert.equal(B.canPlace(s, ot, 1, -1).reason, 'hang');
  assert.equal(B.canPlace(s, ot, 2, 4).reason, 'chan');
  assert.equal(B.canPlace(s, ot, 1, 0).reason, 'nuoc');
  assert.ok(B.canPlace(s, sen, 1, 0).ok);
  s.sun = 230;
  assert.ok(B.place(s, ot, 1, 1).ok);
  assert.equal(s.sun, 130);
  assert.equal(s.stats.sunSpent, 100);
  assert.equal(B.canPlace(s, sen, 1, 1).reason, 'day');
  assert.equal(B.canPlace(s, ot, 1, 2).reason, 'hoi');
  const before = clone(s);
  assert.equal(B.place(s, ot, 1, 2).ok, false);
  assert.deepEqual(clone(s), before);
  run(s, 5.1);
  assert.ok(B.place(s, ot, 1, 2).ok);
  run(s, 5.1);
  assert.equal(B.canPlace(s, ot, 1, 3).reason, 'nang');
  assert.equal(B.canPlace(s, sen, 2, 4).reason, 'chan', 'gốc cây chắn cả Sen');
});

test('chỉ số đi đúng thứ tự: gốc, l2, nhánh, vườn ươm, thẻ, hào quang', () => {
  const s = lab({ meta: { plants: { ot: 5, sen: 10, saurieng: 3 }, home: {} } });
  const p = plant(s, 'ot', 2, 2, 3, 'b');
  const O = PLANT.ot, l3 = O.stats.dmg * O.l2.mul.dmg * O.b.mul.dmg;
  assert.ok(Math.abs(B.effective(s, p).dmg - l3 * 1.3) < 1e-9);
  s.cards.owned = { 'dat-tot': 2, 'tuoi-deu': 1, 'lua-to': 1, 'dai-thu': 1, 'moc-lai': 2 };
  const base = l3 * 1.3 * 1.15 ** 2 * 1.3 * 1.4;
  let e = B.effective(s, p);
  assert.ok(Math.abs(e.dmg - base) < 1e-9);
  assert.equal(e.regen, 12);
  assert.ok(Math.abs(e.every - 1.4 * 0.9) < 1e-9);
  assert.equal(e.splash, 0.9);
  plant(s, 'gung', 2, 3, 3, 'a'); plant(s, 'gung', 1, 2, 1);
  e = B.effective(s, p);
  assert.ok(Math.abs(e.dmg - base * 1.35) < 1e-9);
  assert.ok(Math.abs(e.every - (1.4 * 0.9) / 1.35) < 1e-9, 'hào quang lấy cái mạnh nhất, không cộng');
  const far = plant(s, 'ot', 4, 7);
  assert.ok(Math.abs(B.effective(s, far).every - 1.4 * 0.9) < 1e-9);
  assert.ok(Math.abs(B.effective(s, far).dmg - 20 * 1.3 * 1.15 ** 2 * 1.3) < 1e-9, 'Đại Thụ chỉ cho cây cấp 3');
  const sen = plant(s, 'sen', 0, 0, 2);
  assert.ok(Math.abs(B.effective(s, sen).sunAmount - 25 * 1.6 * 1.6) < 1e-9);
  assert.equal(s.slots.find((x) => x.id === 'sen').cost, 45);
  assert.ok(Math.abs(s.slots.find((x) => x.id === 'sen').cdMax - 4) < 1e-9);
  const w = plant(s, 'saurieng', 4, 4);
  assert.ok(Math.abs(B.effective(s, w).reflect - 14 * 1.18) < 1e-9);
});

test('thẻ chỉ nhắm cây hoặc tag thì không đụng cây khác', () => {
  const s = lab();
  const mit = plant(s, 'mit', 0, 0), dua = plant(s, 'dua', 1, 0), ot = plant(s, 'ot', 2, 0), chanh = plant(s, 'chanh', 3, 0);
  s.cards.owned = { 'tay-nem': 1, 'chua-loet': 1 };
  assert.equal(B.effective(s, mit).dmg, 70);
  assert.equal(B.effective(s, dua).dmg, 165 * 1.25);
  assert.equal(B.effective(s, ot).dmg, 20);
  assert.ok(Math.abs(B.effective(s, chanh).range - 3.3) < 1e-9);
});

test('nâng cấp: hồi đầy máu, bắt buộc nhánh ở cấp 3, gọi hai lần liền không tính tiền sai', () => {
  const s = lab();
  const p = plant(s, 'ot', 2, 2);
  p.hp = 10;
  s.sun = 1000;
  assert.equal(B.upgrade(s, p.uid, 'a').ok, false, 'cấp 2 không nhận nhánh');
  assert.ok(B.upgrade(s, p.uid).ok);
  const O = PLANT.ot, after2 = 1000 - O.l2.cost, after3 = after2 - O.a.cost;
  assert.equal(s.sun, after2); assert.equal(p.level, 2); assert.equal(p.hp, 360); assert.equal(p.maxHp, 360);
  assert.equal(B.upgrade(s, p.uid).ok, false, 'chạm đúp nút cấp 2');
  assert.equal(B.upgrade(s, p.uid, 'c').ok, false);
  assert.equal(B.upgrade(s, p.uid, 'constructor').ok, false);
  assert.equal(s.sun, after2);
  assert.ok(B.upgrade(s, p.uid, 'a').ok);
  assert.equal(s.sun, after3); assert.equal(p.branch, 'a');
  assert.equal(B.upgrade(s, p.uid, 'a').ok, false, 'chạm đúp nút nhánh');
  assert.equal(B.upgrade(s, p.uid, 'b').ok, false);
  assert.equal(s.sun, after3);
  assert.equal(s.stats.upgrades, 2);
  assert.equal(B.upgrade(s, 12345).ok, false);
  const q = plant(s, 'tre', 1, 1); s.sun = 3;
  assert.equal(B.upgrade(s, q.uid).reason, 'nang');
  assert.equal(q.level, 1);
});

test('upgradeInfo cho giá, chỉ số trước và sau, giá bán; Tay Nghề và Thợ Vườn giảm giá', () => {
  const s = lab({ meta: { plants: {}, home: { nghe: 3 } } });
  const p = plant(s, 'bacha', 2, 2);
  let i = B.upgradeInfo(s, p.uid);
  assert.equal(i.level, 1); assert.equal(i.next.length, 1); assert.equal(i.next[0].branch, null);
  assert.equal(i.next[0].cost, Math.round(PLANT.bacha.l2.cost * 0.82));
  assert.deepEqual(i.next[0].now, { hp: 300, dmg: 15, slow: 0.4 });
  assert.deepEqual(i.next[0].after, { hp: 360, dmg: 15 * PLANT.bacha.l2.mul.dmg, slow: 0.5 });
  assert.equal(i.sell, 75);
  s.cards.owned = { 'tho-lanh-nghe': 1 };
  assert.equal(B.upgradeInfo(s, p.uid).next[0].cost, Math.round(PLANT.bacha.l2.cost * 0.82 * 0.8));
  B.upgrade(s, p.uid);
  i = B.upgradeInfo(s, p.uid);
  assert.deepEqual(i.next.map((n) => n.branch), ['a', 'b']);
  assert.equal(i.next[0].name, 'Bạc Hà Băng');
  s.sun = 0;
  assert.equal(B.upgradeInfo(s, p.uid).next[0].afford, false);
  s.sun = 9999;
  B.upgrade(s, p.uid, 'b');
  assert.deepEqual(B.upgradeInfo(s, p.uid).next, []);
  assert.equal(B.upgradeInfo(s, 999), null);
});

test('bán cây hoàn một nửa số nắng đã bỏ, bán hai lần không được', () => {
  const s = lab();
  const p = plant(s, 'ot', 2, 2, 2);
  s.sun = 0;
  const r = B.sell(s, p.uid);
  assert.ok(r.ok); const half = (PLANT.ot.cost + PLANT.ot.l2.cost) / 2;
  assert.equal(r.refund, half); assert.equal(s.sun, half); assert.equal(s.plants.length, 0);
  assert.equal(s.stats.plantsLost, 0);
  assert.equal(B.sell(s, p.uid).ok, false);
  assert.equal(s.sun, half);
});

test('nắng: trời rơi theo khu vườn, tan sau 10 giây, nhặt một lần, Gùi tự nhặt', () => {
  const s = fresh(); s.wave.timer = 1e6; s.sun = 0;
  const ev = run(s, 9);
  assert.equal(count(ev, 'sunSpawn'), 1);
  const u = s.suns[0];
  assert.equal(u.from, 'sky'); assert.equal(u.amount, 25); assert.equal(u.ttl, 10);
  assert.ok(B.pickSun(s, u.uid).ok); assert.equal(s.sun, 25);
  assert.equal(B.pickSun(s, u.uid).ok, false); assert.equal(s.sun, 25);
  assert.equal(count(run(s, 20), 'sunGone') >= 1, true);
  const g = lab({ meta: { plants: {}, home: { gui: 2 } } }); g.sun = 0;
  g.sun = 50; plant(g, 'sen', 0, 0);
  run(g, 6.1); assert.equal(g.suns.length, 1); assert.equal(g.sun, 0);
  run(g, 2); assert.equal(g.suns.length, 0); assert.equal(g.sun, 25);
  const dem = fresh({ def: { garden: 'dem' } }); dem.wave.timer = 1e6;
  const vuon = fresh(); vuon.wave.timer = 1e6;
  assert.equal(count(run(vuon, 180), 'sunSpawn'), 20); assert.equal(count(run(dem, 180), 'sunSpawn'), 10);
});

test('Sen tạo nắng theo nhịp, thẻ và nhánh Sen Vàng tăng lượng', () => {
  const s = lab(); const p = plant(s, 'sen', 2, 1);
  run(s, 6.1); assert.equal(s.suns[0].amount, 25); assert.equal(s.suns[0].from, 'plant');
  B.upgrade(s, p.uid); B.upgrade(s, p.uid, 'a'); s.suns = [];
  run(s, 17); assert.equal(s.suns.at(-1).amount, 70);
  s.cards.owned = { 'nang-som': 1 }; s.suns = [];
  run(s, 17); assert.equal(s.suns.at(-1).amount, 84);
});

test('nhà vườn: Lu Nắng, Phân Xanh, Cửa Gỗ Lim, Mát Tay, Quen Mối Chợ', () => {
  const s = fresh({ def: { startSun: 150 }, meta: { plants: {}, home: { giong: 4, phan: 3, 'cua-lim': 2, 'boc-the': 3, cho: 3 } } });
  assert.equal(s.sun, 250); assert.equal(s.lives, 2); assert.equal(s.cards.rerolls, 3);
  assert.ok(Math.abs(s.slots.find((x) => x.id === 'saurieng').cdMax - 16 * 0.79) < 1e-9);
  foe(s, 'heo', 2, 5, { hp: 1, burn: 100, burnT: 1 }); run(s, 0.1);
  assert.equal(s.stats.kills, 1); assert.equal(B.result(s).coins, Math.floor(12 * 1.3));
});

// --- Thẻ ---

const offerNow = (s) => { s.def.cardsAfter = [1]; s.wave.index = 1; s.wave.timer = 0.01; const ev = B.step(s, 1 / 60); return ev; };

test('thẻ đưa ra trước đợt kế, dừng trận tới khi chọn, chọn hai lần chỉ tính một', () => {
  const s = fresh();
  const ev = offerNow(s);
  assert.equal(count(ev, 'cardOffer'), 1);
  assert.equal(s.cards.offer.length, 3); assert.equal(new Set(s.cards.offer).size, 3);
  assert.equal(s.wave.index, 1);
  const before = clone(s);
  assert.deepEqual(B.step(s, 1 / 60), []); assert.deepEqual(clone(s), before);
  assert.equal(B.pickCard(s, 'khong-co').ok, false);
  assert.equal(B.callWave(s).ok, false);
  const [id, other] = s.cards.offer;
  assert.ok(B.pickCard(s, id).ok);
  assert.equal(B.pickCard(s, id).ok, false); assert.equal(B.pickCard(s, other).ok, false);
  assert.deepEqual(s.cards.owned, { [id]: 1 });
  assert.equal(count(B.step(s, 1 / 60), 'waveStart'), 1); assert.equal(s.wave.index, 2);
});

test('thẻ: bỏ thẻ đủ max, bỏ thẻ của cây không mang, đổi thẻ có hạn', () => {
  const seen = new Set();
  for (let seed = 1; seed < 160; seed++) {
    const s = fresh({ seed, loadout: ['sen', 'ot', 'saurieng'] });
    s.cards.owned = { 'dat-tot': 5, 'vo-day': 4 };
    offerNow(s); s.cards.offer.forEach((c) => seen.add(c));
  }
  assert.ok(!seen.has('dat-tot')); assert.ok(seen.has('vo-day'));
  for (const id of ['tre-gia', 'chua-loet', 'gio-lanh', 'tay-nem']) assert.ok(!seen.has(id), id);
  assert.ok(seen.has('gai-nhon'), 'có Sầu Riêng là đủ'); assert.ok(seen.has('lua-to')); assert.ok(seen.has('nang-som'));
  const s = fresh({ meta: { plants: {}, home: { 'boc-the': 1 } } });
  assert.equal(B.rerollCards(s).ok, false, 'chưa có thẻ thì không đổi được');
  offerNow(s);
  const old = [...s.cards.offer];
  assert.ok(B.rerollCards(s).ok); assert.equal(s.cards.rerolls, 0);
  assert.ok(s.cards.offer.every((c) => !old.includes(c)));
  const now = [...s.cards.offer];
  assert.equal(B.rerollCards(s).ok, false); assert.deepEqual(s.cards.offer, now);
});

test('độ hiếm theo trọng số: thường nhiều hơn hiếm, hiếm nhiều hơn quý', () => {
  const n = { thuong: 0, hiem: 0, quy: 0 };
  for (let seed = 1; seed < 700; seed++) { const s = fresh({ seed }); offerNow(s); s.cards.offer.forEach((c) => n[CARD[c].rarity]++); }
  assert.ok(n.thuong > n.hiem * 1.4 && n.hiem > n.quy * 2 && n.quy > 20, JSON.stringify(n));
});

const own = (s, id, n = 1) => { for (let i = 0; i < n; i++) { s.cards.offer = [id]; assert.ok(B.pickCard(s, id).ok); } };

test('mọi thẻ đều chọn được tới max mà không lỗi, state vẫn là JSON thuần', () => {
  const s = lab();
  ALL.forEach((id, i) => plant(s, id, i % 5, i / 5 | 0, 3, i % 2 ? 'a' : 'b'));
  for (const c of CARDS) own(s, c.id, c.max);
  for (let i = 0; i < 30; i++) foe(s, ['sau', 'kien', 'cua', 'oc', 'qua'][i % 5], i % 5, 6 + (i % 7) * 0.4);
  run(s, 20);
  assert.deepEqual(clone(s), s); assert.ok(s.stats.kills > 5);
});

test('thẻ đặc biệt: Túi Nắng, Hạt Giống, Vỏ Dày, Mùa Gặt, Xu Lẻ, Trâu Về Chuồng', () => {
  const s = lab(); s.sun = 0;
  own(s, 'tui-nang'); assert.equal(s.sun, 200);
  s.slots[1].cd = 5; own(s, 'hat-giong', 2);
  assert.ok(Math.abs(s.slots[1].cdMax - 5 * 0.85 ** 2) < 1e-9); assert.ok(s.slots[1].cd <= s.slots[1].cdMax + 1e-9);
  s.sun = 1e4; const p = plant(s, 'ot', 2, 2); p.hp = 150;
  own(s, 'vo-day'); assert.equal(p.maxHp, 375); assert.ok(Math.abs(p.hp - 187.5) < 1e-9);
  own(s, 'thu-hoach', 2); own(s, 'xu-le', 2); s.sun = 0;
  foe(s, 'chuot', 0, 5, { hp: 1, burn: 99, burnT: 1 }); run(s, 0.1);
  assert.equal(s.sun, 10); assert.equal(s.stats.coins, 3 * 1.5);
  s.buffalo[0].st = 'gone'; s.buffalo[3].st = 'gone';
  own(s, 'trau-ve'); assert.ok(s.buffalo.every((b) => b.st === 'ready'));
});

test('thẻ đặc biệt: Trúng Phóc, Săn Trùm, Trái Sinh Đôi, Pháo Tép, Hồi Xuân, Đất Lầy', () => {
  let s = lab(); own(s, 'chi-mang', 3); plant(s, 'ot', 2, 0); let d = dummy(s, 2, 5);
  let ev = run(s, 200).filter((e) => e.t === 'hit');
  const crit = ev.filter((e) => e.crit);
  assert.ok(crit.length / ev.length > 0.24 && crit.length / ev.length < 0.48, `${crit.length}/${ev.length}`);
  assert.equal(crit[0].dmg, 50);

  s = lab(); own(s, 'san-trum', 2); plant(s, 'ot', 2, 0); d = foe(s, 'vuasau', 2, 6, { sv: 0, skT: 1e6 });
  run(s, 1.5, (_, e) => count(e, 'hit') ? false : undefined);
  assert.ok(Math.abs(d.maxHp - d.hp - 20 * 1.7) < 1e-9);

  s = lab(); own(s, 'song-sinh', 2); plant(s, 'ot', 2, 0); dummy(s, 2, 8);
  ev = run(s, 140); const r = count(ev, 'hit') / 100;
  assert.ok(r > 1.3 && r < 1.7, String(r));

  s = lab(); own(s, 'no-xac', 3); let boomed = 0;
  for (let i = 0; i < 40; i++) { s.enemies = []; foe(s, 'sau', 2, 5, { hp: 1, burn: 99, burnT: 1 }); d = dummy(s, 2, 5.5); const n = count(run(s, 0.05), 'boom'); boomed += n; assert.equal(d.maxHp - d.hp, n * 240); }
  assert.ok(boomed > 20 && boomed < 38, String(boomed));

  s = lab(); own(s, 'hoi-xuan'); const p = plant(s, 'ot', 2, 2); foe(s, 'sau', 2, 3);
  ev = run(s, 5, (_, e) => count(e, 'revive') ? false : undefined);
  assert.equal(count(ev, 'revive'), 1); assert.equal(p.hp, 150); assert.equal(s.stats.plantsLost, 0);
  ev = run(s, 6); assert.equal(count(ev, 'plantDie'), 1); assert.equal(count(ev, 'revive'), 0);

  s = lab(); own(s, 'dam-lay', 2); d = foe(s, 'sau', 2, 9); run(s, 5);
  assert.ok(Math.abs(9 - d.x - 0.22 * 0.92 ** 2 * 5) < 0.01);
});

// --- Đợt ---

test('đợt: chi đúng ngân sách, có đợt lớn, tất định, mở quái theo from, giới thiệu quái mới', () => {
  for (const def of [...LEVELS, ...CHALLENGES.filter((c) => !c.rules.belt)]) {
    const s = B.createBattle({ mode: 'campaign', def, loadout: ['ot'], meta: {}, seed: 21 });
    for (let i = 1; i <= def.waves; i++) {
      const q = planWave(s, i), b = waveBudget(s, i);
      assert.deepEqual(q, planWave(s, i));
      const cost = q.reduce((a, u) => a + (ENEMY[u.id].boss ? 0 : ENEMY[u.id].cost / (ENEMY[u.id].group || 1) * (u.tough || 1)), 0);
      const min = Math.min(...Object.keys(def.pool).filter((k) => (def.from?.[k] || 1) <= i).map((k) => ENEMY[k].cost));
      assert.ok(cost <= b + 1e-6 || cost <= min + 1e-6, `${def.id} đợt ${i}: ${cost} > ${b}`);
      assert.ok(cost > b - min - 1e-6, `${def.id} đợt ${i}: ${cost} quá ít so với ${b}`);
      for (const u of q) { if (!ENEMY[u.id].boss) assert.ok((def.from?.[u.id] || 1) <= i); assert.ok(def.rows.includes(u.row)); assert.ok(u.at >= 0 && u.at <= def.gap * 0.6 + 1.6); }
      const rows = new Set(q.map((u) => u.row)), heads = q.filter((u) => !u.tail).length;
      if (heads >= 4) assert.ok(rows.size >= 3, `${def.id} đợt ${i} dồn hàng`);
    }
    if (def.meet) assert.ok(Array.from({ length: def.waves }, (_, i) => planWave(s, i + 1)).flat().some((u) => u.id === def.meet), `${def.id} thiếu ${def.meet}`);
  }
  const s = fresh({ def: { budget: 10, growth: 1.1, flags: [2] } });
  assert.ok(Math.abs(waveBudget(s, 2) - 10 * 1.1 * 1.7) < 1e-9);
  const m = B.createBattle({ mode: 'challenge', def: CHALLENGE['loan-the'], loadout: ['ot'], meta: {}, seed: 1 });
  assert.ok(Math.abs(waveBudget(m, 1) - 4.5) < 1e-9);
});

test('nhịp đợt: đợt đầu sau 14 giây (1-1 là 18), hết gap thì tới, sân sạch chờ 3 giây, trùm ra đợt cuối', () => {
  let s = B.createBattle({ mode: 'campaign', def: LEVEL['1-1'], loadout: ['ot'], meta: {}, seed: 1 });
  assert.equal(count(run(s, 17.9), 'waveStart'), 0); assert.equal(count(run(s, 0.2), 'waveStart'), 1);
  s = fresh(); assert.equal(s.wave.index, 0); assert.equal(s.wave.total, 3);
  let ev = run(s, 14.1); assert.deepEqual(ev.filter((e) => e.t === 'waveStart').map((e) => e.index), [1]);
  run(s, 23.8); assert.equal(s.wave.index, 1); run(s, 0.2); assert.equal(s.wave.index, 2);
  run(s, 15); s.enemies = []; run(s, 2.9); assert.equal(s.wave.index, 2); run(s, 0.2); assert.equal(s.wave.index, 3);
  s = B.createBattle({ mode: 'campaign', def: LEVEL['1-5'], loadout: ['ot'], meta: {}, seed: 1 }); s.lives = 99;
  s.wave.index = s.wave.total - 1; s.wave.timer = 0.01; assert.equal(s.wave.bossAlive, false);
  ev = run(s, 15); assert.equal(ev.find((e) => e.t === 'waveStart').boss, 'vuasau');
  assert.ok(s.enemies.some((e) => e.id === 'vuasau' && e.boss)); assert.equal(s.wave.bossAlive, true);
});

test('gọi đợt sớm: thưởng nắng theo giây còn lại, chạm đúp không gọi hai đợt', () => {
  const s = fresh(); s.sun = 0; run(s, 4);
  const r = B.callWave(s); assert.ok(r.ok); assert.equal(r.bonus, 10); assert.equal(s.sun, 10); assert.equal(s.wave.index, 1);
  assert.equal(count(r.events, 'waveStart'), 1);
  assert.equal(B.callWave(s).ok, false); assert.equal(s.wave.index, 1); assert.equal(s.sun, 10);
  run(s, 4); assert.ok(B.callWave(s).ok); run(s, 4); s.enemies = []; s.queue = []; assert.ok(B.callWave(s).ok); run(s, 4);
  assert.equal(B.callWave(s).ok, false, 'hết đợt để gọi');
});

test('vô tận: trùm mỗi 10 đợt, đợt lớn mỗi 5, thẻ mỗi 2, máu tăng dần theo đợt', () => {
  const s = B.createBattle({ mode: 'endless', def: ENDLESS, garden: 'dem', loadout: ['ot'], meta: {}, seed: 9 });
  assert.equal(s.wave.total, null); assert.equal(s.garden, 'dem');
  assert.deepEqual([10, 20, 30, 40, 50].map((i) => planWave(s, i).find((u) => ENEMY[u.id].boss).id), ['vuasau', 'cuachua', 'quachua', 'heotinh', 'vuasau']);
  assert.ok(Math.abs(waveBudget(s, 5) - ENDLESS.budget * ENDLESS.growth ** 4 * 1.7) < 1e-9);
  s.wave.index = 21; s.wave.timer = 0.01; run(s, 0.2);
  assert.equal(s.enemies.find((e) => !e.boss).maxHp / ENEMY[s.enemies[0].id].hp, (1 + ENDLESS.hpPerWave * (22 - ENDLESS.hpFrom)) * LONG.hp);
  s.enemies = []; s.queue = []; s.wave.timer = 0.01; run(s, 0.1); assert.ok(s.cards.offer);
  assert.equal(B.result(s).waves, 22, 'đợt 22 đã sạch quái');
});

test('vô tận đợt rất muộn: số quái có trần, phần dư thành máu; xác nổ không nổ dây chuyền', () => {
  const s = B.createBattle({ mode: 'endless', def: ENDLESS, garden: 'vuon', loadout: ['ot'], meta: {}, seed: 9 });
  const q = planWave(s, 63); assert.ok(q.length <= 48 * 3 + 1);
  const spent = q.reduce((a, u) => a + (ENEMY[u.id].cost / (ENEMY[u.id].group || 1)) * (u.tough || 1), 0);
  assert.ok(Math.abs(spent / waveBudget(s, 63) - 1) < 0.01);
  assert.ok(planWave(s, 20).every((u) => !u.tough));
  const t = lab(); own(t, 'no-xac', 3); t.cards.owned['no-xac'] = 3;
  let booms = 0; for (let k = 0; k < 20; k++) { t.enemies = []; foe(t, 'sau', 2, 5, { hp: 1, burn: 99, burnT: 1 }); for (let i = 0; i < 20; i++) foe(t, 'sau', 2, 5.2, { hp: 10 }); booms = Math.max(booms, count(run(t, 0.05), 'boom')); }
  assert.equal(booms, 1);
});

test('thắng khi hết đợt và sân sạch, tính sao và xu; thua khi lọt', () => {
  const win = (lost, buf) => {
    const s = fresh({ def: { waves: 1, reward: 50 } }); s.wave.index = 1; s.wave.timer = 0; s.stats.plantsLost = lost; s.stats.buffaloUsed = buf; s.stats.coins = 7.9;
    assert.equal(count(run(s, 0.1), 'win'), 1); assert.equal(s.status, 'won'); assert.deepEqual(B.step(s, 1 / 60), []);
    return B.result(s);
  };
  assert.deepEqual([win(0, 0), win(5, 0), win(6, 0), win(0, 1), win(0, 2)].map((r) => r.stars), [3, 3, 2, 2, 1]);
  assert.equal(win(0, 0).coins, 57); assert.equal(win(0, 0).waves, 1);
  const s = lab(); s.buffalo.forEach((b) => { b.st = 'gone'; }); foe(s, 'sau', 1, -0.8);
  const ev = run(s, 1); assert.equal(count(ev, 'lose'), 1); assert.equal(s.status, 'lost');
  assert.deepEqual({ ...B.result(s), time: 0 }.stars, 0); assert.equal(B.result(s).won, false);
  for (const r of [B.place(s, 0, 1, 1), B.callWave(s), B.sell(s, 1), B.upgrade(s, 1), B.pickSun(s, 1), B.rerollCards(s), B.pickCard(s, 'dat-tot')]) assert.equal(r.ok, false);
});

// --- Trâu và mạng ---

test('trâu húc sạch hàng mình một lần, lần sau lọt là trừ mạng rồi thua', () => {
  const s = lab({ meta: { plants: {}, home: { 'cua-lim': 1 } } });
  foe(s, 'sau', 2, 0); foe(s, 'cua', 2, 6); foe(s, 'qua', 2, 7); const other = foe(s, 'sau', 3, 6);
  let ev = run(s, 5);
  assert.equal(count(ev, 'buffalo'), 1); assert.equal(s.stats.buffaloUsed, 1); assert.deepEqual(s.enemies.map((e) => e.uid), [other.uid]);
  assert.equal(s.buffalo.find((b) => b.row === 2).st, 'gone');
  foe(s, 'chuot', 2, 0); ev = run(s, 3);
  assert.equal(count(ev, 'breach'), 1); assert.equal(s.lives, 0); assert.equal(s.status, 'play'); assert.equal(s.enemies.length, 1);
  foe(s, 'chuot', 2, 0); run(s, 3); assert.equal(s.status, 'lost');
});

test('trâu làm trùm mất đúng bossDmg một lần; Chuồng Trâu gọi trâu về', () => {
  const s = lab({ meta: { plants: {}, home: { chuong: 2 } } });
  const b = foe(s, 'heotinh', 2, 4, { skT: 1e6 }); foe(s, 'sau', 2, -0.24);
  run(s, 4); assert.equal(b.maxHp - b.hp, 1500);
  const buf = s.buffalo.find((x) => x.row === 2); assert.equal(buf.st, 'gone'); assert.ok(buf.backT > 40 && buf.backT <= 45);
  b.sv = 0; b.x = 9; run(s, 45); assert.equal(buf.st, 'ready');
});

// --- Thử thách ---

test('thử thách: cấm cây, giới hạn ô, không nắng trời, không trâu, quái nhanh, thẻ mỗi đợt', () => {
  const mk = (id, loadout = ALL) => B.createBattle({ mode: 'challenge', def: CHALLENGE[id], loadout, meta: { plants: {}, home: {} }, seed: 4 });
  let s = mk('nang-han'); assert.ok(!s.slots.some((x) => x.id === 'sen')); assert.equal(s.sun, 1500); assert.equal(count(run(s, 14), 'sunSpawn'), 0);
  s = mk('ba-cay'); assert.equal(s.slots.length, 3);
  s = mk('khong-trau'); assert.ok(s.buffalo.every((b) => b.st === 'none'));
  const e = foe(s, 'sau', 2, 9); s.wave.timer = 1e6; run(s, 5); assert.ok(Math.abs(9 - e.x - 0.22 * 1.2 * 5) < 0.01);
  foe(s, 'sau', 1, 0); run(s, 6); assert.equal(s.status, 'lost'); assert.equal(s.stats.buffaloUsed, 0);
  s = mk('loan-the'); s.wave.index = 1; s.wave.timer = 0.01; run(s, 0.1); assert.ok(s.cards.offer);
  s = mk('bon-trum'); assert.deepEqual([3, 6, 9, 12].map((i) => planWave(s, i).find((u) => ENEMY[u.id].boss)?.id), ['vuasau', 'cuachua', 'quachua', 'heotinh']);
  assert.ok(!planWave(s, 4).some((u) => ENEMY[u.id].boss));
});

test('băng chuyền: phát cây ngẫu nhiên, trồng không tốn nắng, dùng xong mất thẻ, không quá max', () => {
  const s = B.createBattle({ mode: 'challenge', def: CHALLENGE['phien-cho'], loadout: ['sen'], meta: {}, seed: 4 });
  s.wave.timer = 1e6;
  run(s, 0.1); const n0 = s.slots.length; assert.ok(n0 >= 1);
  run(s, CHALLENGE['phien-cho'].rules.belt.every + 0.1); assert.equal(s.slots.length, n0 + 1);
  assert.ok(s.slots.every((x) => x.cost === 0 && x.cd === 0 && x.id !== 'sen' && x.uid));
  const [a, b] = s.slots; assert.ok(B.place(s, 0, 2, 2).ok);
  assert.equal(s.slots[0].uid, b.uid); assert.equal(s.plants[0].id, a.id); assert.equal(s.sun, 0);
  assert.equal(B.sell(s, s.plants[0].uid).refund, 0, 'cây chợ phát không bán lấy nắng được');
  run(s, 90); assert.equal(s.slots.length, 8);
  assert.equal(B.canPlace(s, 8, 1, 1).reason, 'het');
});

test('chạy trọn mọi màn không lỗi, không NaN, trận luôn kết thúc', () => {
  for (const def of [...LEVELS, ...CHALLENGES]) {
    const s = B.createBattle({ mode: 'campaign', def, loadout: ALL.slice(0, 8), meta: { plants: {}, home: {} }, seed: 2 });
    s.sun = 9000;
    for (let i = 0; i < 60 * 900 && s.status === 'play'; i++) { poke(s, i); B.step(s, 1 / 30); }
    assert.notEqual(s.status, 'play', `${def.id} kéo dài quá 15 phút`);
    assert.ok(!/null,null|NaN/.test(JSON.stringify(s.enemies)), def.id);
    for (const e of s.enemies) for (const k of ['x', 'hp', 'stT', 'stDur']) assert.ok(Number.isFinite(e[k]), `${def.id} ${e.id}.${k}`);
  }
});

test('nhanh: 60 quái, 45 cây, 80 đạn, trung bình dưới 0,5 ms mỗi bước', () => {
  const s = lab({ def: { waves: 99 } });
  for (let i = 0; i < 45; i++) plant(s, ['ot', 'bacha', 'tre', 'mit', 'chanh', 'gung', 'saurieng', 'sen', 'dua'][i % 9], i / 9 | 0, i % 9, 3, i % 2 ? 'a' : 'b');
  for (let i = 0; i < 60; i++) foe(s, ['sau', 'cua', 'qua', 'buom', 'heo'][i % 5], i % 5, 6 + (i % 12) * 0.3, { hp: 1e7, maxHp: 1e7, sv: 0 });
  run(s, 3);
  const tpl = s.shots.find((x) => x.kind === 'shot');
  let t = 0; const n = 1200;
  for (let i = 0; i < n; i++) {
    while (s.shots.length < 80) s.shots.push({ ...tpl, uid: s.nextUid++, x: (s.shots.length % 8), row: s.shots.length % 5 });
    const a = performance.now(); B.step(s, 1 / 60); t += performance.now() - a;
  }
  assert.ok(t / n < 0.5, `${(t / n).toFixed(3)} ms`);
});
