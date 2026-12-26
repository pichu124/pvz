// Màn Tết: dây pháo treo trên hàng, chậu mai nở lì xì. Số ở js/data/tet.js. state.tet là null ở mọi trận khác.
import { LIXI, PHAO } from '../data/tet.js';
import { COLS, newUid, rnd, pickOne, weighted, covers } from './util.js';
import { hurt, applyStun, within } from './combat.js';
import { hpMulAt, isFlag } from './waves.js';

export const openTet = (def) => (def.tet ? { phao: def.rows.map((row) => ({ row, x: def.tet.phao, on: true })) } : null);

/** Bao lì xì nằm chung mảng suns để nhặt tay, Gùi Hứng Nắng và hạn biến mất đều dùng lại được. Món bên trong chốt ngay lúc rơi. */
export function dropLixi(c, x, row, from) {
  const { s } = c, gift = weighted(s, LIXI.gifts), n = gift === 'phao' ? 0 : pickOne(s, gift === 'xu' ? LIXI.coin : LIXI.sun);
  const u = { uid: newUid(s), x, row, amount: gift === 'nang' ? n : 0, age: 0, ttl: LIXI.ttl, from, lixi: gift };
  if (gift === 'xu') u.coins = n;
  s.suns.push(u);
  c.ev.push({ t: 'lixi', uid: u.uid, row, x });
}

/** Quái ngã: thỉnh thoảng rơi một bao, trùm thì rơi cả chùm. */
export function lootLixi(c, e) {
  const { s } = c;
  if (!s.tet) return;
  if (!e.boss) { if (rnd(s) < LIXI.drop) dropLixi(c, Math.min(COLS - 0.4, e.x), e.row, 'foe'); return; }
  for (let i = 0; i < LIXI.boss; i++) dropLixi(c, Math.max(0.5, Math.min(COLS - 0.4, e.x + (i - (LIXI.boss - 1) / 2) * 0.7)), e.row, 'foe');
}

const hang = (p, ev) => { p.on = true; ev.push({ t: 'phaoHang', row: p.row, x: p.x }); };

/** Mở bao. Trả true nếu bên trong là nắng, để chỗ gọi cộng nắng như thường. */
export function openLixi(s, u, ev) {
  if (u.lixi === 'nang') return true;
  if (u.lixi === 'xu') { s.stats.coins += u.coins; ev.push({ t: 'coin', n: u.coins, row: u.row, x: u.x }); return false; }
  const off = s.tet.phao.find((p) => !p.on && p.row === u.row) || s.tet.phao.find((p) => !p.on);
  if (off) { hang(off, ev); return false; }
  u.amount = LIXI.sun[1]; // dây nào cũng còn thì đổi thành nắng
  return true;
}

/** Đầu đợt i: mai nở, đợt cờ thì treo lại mọi dây pháo. */
export function tetWave(c, i) {
  const { s } = c;
  if (!s.tet) return;
  for (const [row, col] of s.def.tet.mai) dropLixi(c, col + 0.5, row, 'mai');
  if (isFlag(s, i)) for (const p of s.tet.phao) if (!p.on) hang(p, c.ev);
}

export function stepTet(c) {
  const { s } = c;
  if (!s.tet) return;
  for (const p of s.tet.phao) {
    if (!p.on || !s.enemies.some((e) => !e.dead && e.x <= p.x + 0.2 && e.x > p.x - 1 && covers(e, p.row))) continue;
    p.on = false;
    c.ev.push({ t: 'phao', row: p.row, x: p.x, r: PHAO.r });
    for (const e of s.enemies) if (!e.dead && within(e, p.row, p.x, PHAO.r)) { hurt(c, e, PHAO.dmg * hpMulAt(s, Math.max(1, s.wave.index), false), 'boom', null, 'phao'); applyStun(c, e, PHAO.stun); }
  }
}
