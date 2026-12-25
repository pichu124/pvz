// Chợ Nổi: hàng sông chỉ trồng được trên ghe, cứ vài giây cả dãy ghe trôi một ô, tới đầu bến thì trôi ngược lại.
import { COLS, REACH_BACK, REACH_FRONT } from './util.js';
import { damagePlant } from './combat.js';

const HOLD_BACK = 0.9, HOLD_FRONT = 1.7; // trùm đang đè lên dãy ghe thì dãy đó kẹt lại

export const openRiver = (def) => (def.river?.length ? { t: def.riverEvery, boats: def.river.map((b) => ({ row: b.row, cols: b.cols.slice(), off: b.off || 0, dir: b.dir || 1, swing: b.swing })) } : null);
export const riverRow = (s, row) => !!s.river && s.river.boats.some((b) => b.row === row);
export const boatAt = (s, row, col) => !!s.river && s.river.boats.some((b) => b.row === row && b.cols.includes(col));
export const onBoat = (s, p) => boatAt(s, p.row, p.col);

/** Đẩy một dãy ghe đi một ô, chở theo cây và con quái đang bám vào ghe. */
function drift(c, b) {
  const { s } = c;
  if (b.off + b.dir > b.swing || b.off + b.dir < 0) b.dir = -b.dir;
  const near = (e, back, front) => b.cols.some((col) => { const d = e.x - (col + 0.5); return d >= -back && d <= front; });
  if (s.enemies.some((e) => e.boss && !e.dead && !e.air && Math.abs(e.row - b.row) <= 1 && near(e, HOLD_BACK, HOLD_FRONT))) return;
  const { dir, row } = b, riders = s.plants.filter((p) => !p.dead && p.row === row && b.cols.includes(p.col));
  for (const e of s.enemies) if (!e.dead && !e.boss && !e.air && e.st !== 'jump' && e.row === row && riders.some((p) => e.x - (p.col + 0.5) >= -REACH_BACK && e.x - (p.col + 0.5) <= REACH_FRONT)) e.x += dir;
  for (const w of s.warns) if (w.col != null && w.row === row && b.cols.includes(w.col)) {
    w.col += dir;
    for (const e of s.enemies) if (e.uid === w.uid) e.tcol = w.col;
  }
  for (const p of riders) c.grid[row * COLS + p.col] = null;
  for (const p of riders) { p.col += dir; c.grid[row * COLS + p.col] = p; }
  b.cols = b.cols.map((col) => col + dir);
  b.off += dir;
  c.ev.push({ t: 'drift', row, dir, x: b.cols[0] + 0.5 });
}

export function stepRiver(c) {
  const { s, dt } = c, r = s.river;
  if (!r) return;
  r.t -= dt;
  if (r.t > 0) return;
  r.t += s.def.riverEvery;
  for (const b of r.boats) drift(c, b);
}

/** Sấu Chúa quẫy đuôi: cây trên ghe ăn sóng, dãy ghe nào cũng bị xô đi một ô. */
export function wave(c, dmg) {
  const { s } = c;
  if (!s.river) return;
  for (const p of s.plants.slice()) if (!p.dead && onBoat(s, p)) damagePlant(c, p, dmg, null);
  for (const b of s.river.boats) drift(c, b);
  s.river.t = s.def.riverEvery;
}
