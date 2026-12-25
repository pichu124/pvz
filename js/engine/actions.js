// Thao tác của người chơi. Hàm nào cũng kiểm tra lại state trước khi trừ nắng, nên bấm đúp không mất tiền oan.
import { PLANT, SELL_RATE } from '../data/plants.js';
import { COLS, context, newUid } from './util.js';
import { baseStats, derived, effectiveAs, upgradeCost } from './stats.js';
import { sweep, removePlant } from './combat.js';
import { link } from './combos.js';
import { reroll, choose } from './cards.js';
import { callEarly } from './waves.js';
import { riverRow, boatAt } from './river.js';
import { canRelease, release } from './raid.js';
import { openLixi } from './tet.js';

/** Vườn của máy trong chế độ làm quái: không nâng, không nhổ được. */
const mine = (s) => live(s) && !s.raid;
const live = (s) => s.status === 'play' && !s.cards.offer;
const find = (s, uid) => s.plants.find((p) => p.uid === uid) || null;
const same = ([r, c], row, col) => r === row && c === col;
const FIRST_SHOT = 0.5;

export function canPlace(s, slotIndex, row, col) {
  const slot = s.slots[slotIndex];
  if (!live(s) || !slot) return { ok: false, reason: 'het' };
  if (s.raid) return canRelease(s, slot, row, col);
  if (!s.rows.includes(row) || !Number.isInteger(col) || col < 0 || col >= COLS) return { ok: false, reason: 'hang' };
  if ((s.def.blocked || []).some((b) => same(b, row, col))) return { ok: false, reason: 'chan' };
  if (!PLANT[slot.id].waterOk && (s.def.water || []).some((w) => same(w, row, col))) return { ok: false, reason: 'nuoc' };
  if (riverRow(s, row) && !boatAt(s, row, col)) return { ok: false, reason: 'ghe' };
  if (s.plants.some((p) => p.row === row && p.col === col)) return { ok: false, reason: 'day' };
  if (slot.cd > 0) return { ok: false, reason: 'hoi' };
  if (s.sun < slot.cost) return { ok: false, reason: 'nang' };
  return { ok: true, reason: null };
}

export function place(s, slotIndex, row, col) {
  const can = canPlace(s, slotIndex, row, col);
  if (!can.ok) return { ok: false, reason: can.reason, events: [] };
  if (s.raid) return { ok: true, events: release(s, s.slots[slotIndex], row, col) };
  const slot = s.slots[slotIndex], { id } = slot, st = baseStats(s, derived(s), id, 1, null);
  s.sun -= slot.cost;
  s.stats.sunSpent += slot.cost;
  const p = {
    uid: newUid(s), id, row, col, level: 1, branch: null, hp: st.hp, maxHp: st.hp,
    atkT: st.sunFirst || FIRST_SHOT, atkAnim: 0, stunT: 0, age: 0, flash: 0, haste: 0, spent: slot.cost, load: false,
  };
  s.plants.push(p);
  if (s.stats.used && !s.stats.used.includes(id)) s.stats.used.push(id); // trận dở từ bản cũ không có sổ này
  if (slot.uid) s.slots.splice(slotIndex, 1); else slot.cd = slot.cdMax;
  const c = context(s);
  c.ev.push({ t: 'place', plant: id, uid: p.uid, row, col, x: col + 0.5 });
  link(c);
  return { ok: true, events: c.ev };
}

const nextSteps = (p) => {
  const def = PLANT[p.id];
  if (p.level === 1) return [{ branch: null, step: def.l2 }];
  return p.level === 2 ? [{ branch: 'a', step: def.a }, { branch: 'b', step: def.b }] : [];
};

export function upgrade(s, plantUid, branch = null) {
  const fail = (reason) => ({ ok: false, reason, events: [] });
  if (!mine(s)) return fail('het');
  const p = find(s, plantUid);
  if (!p) return fail('khong');
  const steps = nextSteps(p);
  if (!steps.length) return fail('max');
  const go = steps.find((x) => x.branch === (branch || null));
  if (!go) return fail('nhanh');
  const cost = upgradeCost(s, go.step);
  if (s.sun < cost) return fail('nang');
  s.sun -= cost;
  s.stats.sunSpent += cost;
  s.stats.upgrades++;
  p.spent += cost;
  p.level++;
  p.branch = go.branch;
  p.maxHp = p.hp = baseStats(s, derived(s), p.id, p.level, p.branch, p.mix).hp;
  return { ok: true, events: [{ t: 'upgrade', plant: p.id, uid: p.uid, level: p.level, branch: p.branch, row: p.row, x: p.col + 0.5 }] };
}

const refundOf = (p) => Math.floor(p.spent * SELL_RATE);

export function upgradeInfo(s, plantUid) {
  const p = !s.raid && find(s, plantUid);
  if (!p) return null;
  const tidy = (v) => Math.round(v * 1000) / 1000;
  const cur = effectiveAs(s, p, p.level, p.branch);
  const next = nextSteps(p).map(({ branch, step }) => {
    const to = effectiveAs(s, p, p.level + 1, branch), cost = upgradeCost(s, step), now = {}, after = {};
    for (const k in to) if (typeof to[k] === 'number' && tidy(to[k]) !== tidy(cur[k] ?? 0)) { now[k] = tidy(cur[k] ?? 0); after[k] = tidy(to[k]); }
    return { branch, name: step.name || `${PLANT[p.id].name} cấp 2`, desc: step.desc, cost, afford: s.sun >= cost, now, after };
  });
  return { level: p.level, next, sell: refundOf(p) };
}

export function sell(s, plantUid) {
  const p = mine(s) ? find(s, plantUid) : null;
  if (!p) return { ok: false, refund: 0, events: [] };
  const c = context(s), refund = refundOf(p);
  s.sun += refund;
  removePlant(c, p);
  sweep(c);
  link(c);
  return { ok: true, refund, events: [{ t: 'sell', plant: p.id, uid: p.uid, refund, row: p.row, col: p.col, x: p.col + 0.5 }] };
}

/** Dùng chung cho nhặt tay và Gùi Hứng Nắng. */
export function takeSun(s, u, ev) {
  s.suns.splice(s.suns.indexOf(u), 1);
  if (u.lixi && !openLixi(s, u, ev)) return;
  s.sun += u.amount;
  s.stats.sunEarned += u.amount;
  ev.push({ t: 'sunPick', uid: u.uid, amount: u.amount, row: u.row, x: u.x });
}
export function pickSun(s, sunUid) {
  const u = live(s) ? s.suns.find((x) => x.uid === sunUid) : null, events = [];
  if (!u) return { ok: false, events };
  takeSun(s, u, events);
  return { ok: true, events };
}

const run = (s, open, fn) => {
  if (s.status !== 'play' || open !== !!s.cards.offer) return { ok: false, reason: 'het', events: [] };
  const c = context(s), r = fn(c);
  return { ...r, events: c.ev };
};
export const pickCard = (s, cardId) => run(s, true, (c) => choose(c, cardId));
export const rerollCards = (s) => run(s, true, reroll);
/** Tung chiêu Húc vào một hàng: thanh phải đầy và chưa có con nào đang húc. */
export const canRam = (s) => live(s) && (s.rage || 0) >= 1 && !s.ram && !s.def.rules?.noBuffalo;
export function ram(s, row) {
  if (!canRam(s) || !s.rows.includes(row)) return { ok: false, reason: 'huc', events: [] };
  s.rage = 0;
  s.ram = { row, x: -0.7, hit: [], n: 0 };
  return { ok: true, events: [{ t: 'ram', row, x: -0.7 }] };
}
export const callWave = (s) => ({ bonus: 0, ...run(s, false, callEarly) });

