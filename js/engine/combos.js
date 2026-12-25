// Ghép cây: dò các cặp đứng sát nhau, ghi vào p.mix, và chiêu tự tung của vài cặp.
import { COMBOS, comboOf } from '../data/combos.js';
import { COLS, ROWS, SIGHT_X, grounded } from './util.js';
import { hurt, onHit, within } from './combat.js';

const ORDER = new Map(COMBOS.map((c, i) => [c.id, i]));

/** Mọi cặp đang ghép trên sân: [{ combo, a, b }]. */
export function linksOf(plants) {
  const grid = [], out = [];
  for (const p of plants) if (!p.dead) grid[p.row * COLS + p.col] = p;
  for (const p of plants) {
    if (p.dead) continue;
    const i = p.row * COLS + p.col;
    for (const q of [p.col < COLS - 1 ? grid[i + 1] : null, p.row < ROWS - 1 ? grid[i + COLS] : null]) {
      const combo = q && comboOf(p.id, q.id);
      if (combo) out.push({ combo, a: p, b: q });
    }
  }
  return out;
}

/** Cập nhật p.mix của cả sân; cặp nào vừa thành thì báo sự kiện. */
export function link(c) {
  const { s } = c, links = linksOf(s.plants), next = new Map();
  for (const { combo, a, b } of links) for (const p of [a, b]) next.set(p, (next.get(p) || new Set()).add(combo.id));
  for (const { combo, a, b } of links) {
    if (![a, b].every((p) => (p.mix || '').split(',').includes(combo.id))) c.ev.push({ t: 'combo', id: combo.id, uid: a.uid, uid2: b.uid, row: (a.row + b.row) / 2, x: (a.col + b.col) / 2 + 0.5 });
  }
  if (s.stats.mixes) for (const { combo } of links) if (!s.stats.mixes.includes(combo.id)) s.stats.mixes.push(combo.id);
  for (const p of s.plants) p.mix = next.has(p) ? [...next.get(p)].sort((x, y) => ORDER.get(x) - ORDER.get(y)).join(',') : '';
}

/** Chiêu tự tung: chờ đủ giờ, có quái trong tầm thì giáng xuống con gần nhà nhất. */
export function stepCast(c, p, st, rate, dmg) {
  p.castT = Math.max(0, (p.castT ?? st.castEvery * 0.5) - rate);
  if (p.castT > 0) return;
  let best = null;
  for (const e of c.s.enemies) if (!e.dead && e.x > p.col && e.x <= SIGHT_X && Math.abs(e.row - p.row) <= st.castLanes && (!best || e.x < best.x)) best = e;
  if (!best) return;
  p.castT = st.castEvery;
  const { row, x } = best;
  c.ev.push({ t: 'cast', kind: st.castKind, uid: p.uid, plant: p.id, row, x, r: st.castR });
  for (const e of c.s.enemies) {
    if (e.dead || !within(e, row, x, st.castR) || (st.castKind === 'mang' && !grounded(e))) continue;
    hurt(c, e, dmg * st.castMul, 'cast', st.castFx, st.castKind);
    onHit(c, e, st.castFx);
  }
}
