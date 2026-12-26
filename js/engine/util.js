// Đồ dùng chung của engine: số ngẫu nhiên nằm trong state, bối cảnh một bước, lưới cây.
import { PLANT } from '../data/plants.js';
import { ENEMY } from '../data/enemies.js';
import { ROWS, COLS } from '../data/field.js';
import { derived } from './stats.js';

export { ROWS, COLS };
export const SPAWN_X = COLS + 0.7;
export const SIGHT_X = COLS + 0.3;   // quái qua mốc này cây mới thấy
export const REACH_BACK = 0.2;
export const REACH_FRONT = 0.62;

/** mulberry32: trạng thái là một số nguyên nên chép state là chép luôn chuỗi ngẫu nhiên. */
export function nextRandom(box) {
  box.rng = (box.rng + 0x6d2b79f5) >>> 0;
  let t = box.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rnd = (s) => nextRandom(s);
export const pickOne = (s, list) => list[Math.floor(rnd(s) * list.length)];

/** Chọn theo trọng số. weights: {khóa: trọng số}; box: thứ giữ rng. */
export function weighted(box, weights) {
  let sum = 0;
  for (const k in weights) sum += weights[k];
  let r = nextRandom(box) * sum, last = null;
  for (const k in weights) { last = k; r -= weights[k]; if (r < 0) return k; }
  return last;
}

export const newUid = (s) => s.nextUid++;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const isTrap = (p) => PLANT[p.id].attack === 'trap';
export const isWall = (p) => PLANT[p.id].attack === 'wall';

/** Trùm rowSpan 3 chiếm cả hàng trên và hàng dưới. */
export const spanOf = (e) => ((ENEMY[e.id].rowSpan || 1) - 1) / 2;
export const covers = (e, row) => Math.abs(e.row - row) <= spanOf(e);
export const grounded = (e) => !e.air || !!ENEMY[e.id].lobbable;

/** Bối cảnh của một bước hoặc một thao tác. Không nằm trong state. */
export function context(s, dt = 0) {
  const c = { s, dt, ev: [], d: derived(s), grid: new Array(ROWS * COLS).fill(null), booms: [], dirty: false };
  for (const p of s.plants) c.grid[p.row * COLS + p.col] = p;
  return c;
}
export const at = (c, row, col) => (col < 0 || col >= COLS || row < 0 || row >= ROWS ? null : c.grid[row * COLS + col]);

/** Cây mà quái ở vị trí x đang chạm vào trong hàng row (bẫy thì không tính). */
export function touching(c, row, x) {
  const col = Math.floor(x - 0.5 + REACH_BACK);
  if (x - (col + 0.5) > REACH_FRONT) return null;
  const p = at(c, row, col);
  return p && !p.dead && !isTrap(p) ? p : null;
}
