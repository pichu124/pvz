// Màn tự chế. Thuần, không DOM. Cả màn nằm gọn trong id (chuỗi đi thẳng vào link), nên không cần máy chủ:
// có id là dựng lại được đề, máy nào cũng ra đúng một trận.
import { MAKER } from './data/maker.js';
import { ENEMIES, BOSSES, ENEMY } from './data/enemies.js';
import { GARDEN } from './data/levels.js';
import { WEATHER } from './data/weather.js';
import { ROWS, COLS } from './data/field.js';
import { SITE, pack, unpack, cleanName, sum } from './link.js';

export { ROWS, COLS };
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const int = (x, lo, hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.floor(x))) : lo);
const cellsOf = (x) => (Array.isArray(x) ? [...new Set(x.filter((i) => Number.isInteger(i) && i >= 0 && i < ROWS * COLS))].sort((a, b) => a - b) : []);

/** Màn mới tinh. */
export const newMap = (seed, by = '') => normalizeMap({ name: 'Vườn mới', by, garden: 'vuon', foes: ['sau', 'kien'], waves: 8, hard: 1, seed });

/** Nắn màn lạ về màn đúng; hỏng tới mức không dựng được thì trả null. water, rock: số ô (hàng × COLS + cột); rivers: hàng. */
export function normalizeMap(x) {
  if (!x || typeof x !== 'object' || !has(GARDEN, x.garden)) return null;
  const foes = Array.isArray(x.foes) ? ENEMIES.map((e) => e.id).filter((id) => x.foes.includes(id)).slice(0, MAKER.maxFoes) : [];
  if (!foes.length) return null;
  const rivers = Array.isArray(x.rivers) ? [0, 1, 2, 3, 4].filter((r) => x.rivers.includes(r)).slice(0, MAKER.maxRivers) : [];
  const dry = (i) => !rivers.includes(Math.floor(i / COLS)), rock = cellsOf(x.rock).filter(dry).slice(0, MAKER.maxCells);
  return {
    name: cleanName(x.name, MAKER.nameMax) || 'Vườn không tên', by: cleanName(x.by), garden: x.garden, rivers, rock, water: cellsOf(x.water).filter((i) => dry(i) && !rock.includes(i)).slice(0, MAKER.maxCells - rock.length),
    foes, boss: BOSSES.some((b) => b.id === x.boss) ? x.boss : '', waves: int(x.waves, ...MAKER.waves), hard: int(x.hard, 0, MAKER.levels.length - 1), sky: has(WEATHER, x.sky) ? x.sky : '', seed: int(x.seed, 1, 2 ** 32 - 1),
  };
}
export const mapId = (m) => pack([2, m.name, m.by, m.garden, m.rivers, m.rock, m.water, m.foes, m.boss, m.waves, m.hard, m.sky, m.seed]);
export function readMap(id) {
  const d = typeof id === 'string' && id.length < 1500 ? unpack(id) : null;
  if (!Array.isArray(d) || (d[0] !== 1 && d[0] !== 2)) return null;
  const far = (x) => (d[0] === 1 && Array.isArray(x) ? x.map((i) => (i >= 0 && i < 45 ? i + Math.floor(i / 9) * (COLS - 9) : -1)) : x); // link đời đầu đánh số theo sân 9 cột
  const [, name, by, garden, rivers, rock0, water0, foes, boss, waves, hard, sky, seed] = d;
  const rock = far(rock0), water = far(water0);
  return normalizeMap({ name, by, garden, rivers, rock, water, foes, boss, waves, hard, sky, seed });
}
/** Khóa của màn: đổi tên màn hay tên người chế thì vẫn là màn đó. */
export const mapKey = (m) => sum(mapId({ ...m, name: '', by: '' }));
export const mapLink = (m) => `${SITE}#man=${mapId(m)}`;

const rc = (i) => [Math.floor(i / COLS), i % COLS];
/** Đề trận dựng từ màn tự chế. */
export function mapDef(m) {
  const lv = MAKER.levels[m.hard], low = Math.min(...m.foes.map((f) => ENEMY[f].cost)), half = Math.ceil(m.waves / 2), W = m.waves;
  return {
    id: `che-${mapKey(m)}`, name: m.name, desc: m.by ? `Màn do ${m.by} chế.` : 'Màn tự chế.', garden: m.garden, custom: true,
    rows: [0, 1, 2, 3, 4], water: m.water.map(rc), blocked: m.rock.map(rc), reward: 0, startSun: MAKER.startSun + (m.garden === 'cho' ? 25 : 0), gap: MAKER.gap,
    waves: W, budget: lv.budget, growth: lv.growth, hpPerWave: lv.hp, hpFrom: 2, flags: m.boss ? [half] : [half, W],
    cardsAfter: [2, 5, 8, 11, 13].filter((w) => w < W), pool: Object.fromEntries(m.foes.map((f) => [f, ENEMY[f].cost > 3 ? 1 : 2])),
    from: Object.fromEntries(m.foes.filter((f) => ENEMY[f].cost > low).map((f) => [f, Math.min(half, Math.max(1, Math.round(ENEMY[f].cost - low)))])),
    ...(m.boss ? { boss: m.boss } : {}), ...(m.sky ? { weather: [[Math.max(2, Math.round(W * 0.35)), m.sky], [Math.round(W * 0.75), m.sky]] } : {}),
    ...(m.rivers.length ? { riverEvery: MAKER.riverEvery, river: m.rivers.map((row, i) => ({ row, cols: [0, 1, 2, 3, 4, 5, 6, 7], swing: 3, ...(i % 2 ? { dir: -1 } : {}) })) } : {}),
    seed: m.seed,
  };
}
let last = ['', null];
/** Đề theo id, null khi id hỏng. Nhớ lần gọi gần nhất vì một trận hỏi nhiều lần. */
export function customDef(id) { if (last[0] !== id) { const m = readMap(id); last = [id, m && mapDef(m)]; } return last[1]; }

/** Tô một ô. brush: 'da', 'nuoc', 'song' (cả hàng), 'dat' (xóa). Trả { map } hoặc { reason }. */
export function paint(m, brush, row, col) {
  const i = row * COLS + col, rock = m.rock.filter((x) => x !== i), water = m.water.filter((x) => x !== i), wet = m.rivers.includes(row), dry = m.rivers.filter((r) => r !== row);
  if (brush === 'dat') return { map: normalizeMap({ ...m, rock, water, rivers: dry }) };
  if (brush === 'song') { if (wet) return { map: normalizeMap({ ...m, rivers: dry }) }; return m.rivers.length >= MAKER.maxRivers ? { reason: `Tối đa ${MAKER.maxRivers} hàng sông, còn chỗ mà trồng.` } : { map: normalizeMap({ ...m, rivers: [...m.rivers, row] }) }; }
  if (wet) return { reason: 'Hàng này là sông rồi.' };
  const had = (brush === 'da' ? m.rock : m.water).includes(i);
  if (!had && rock.length + water.length >= MAKER.maxCells) return { reason: `Tối đa ${MAKER.maxCells} ô gốc cây và nước, còn chỗ mà trồng.` };
  return { map: normalizeMap({ ...m, rock: brush === 'da' && !had ? [...rock, i] : rock, water: brush === 'nuoc' && !had ? [...water, i] : water }) };
}

/** Màn này do mình chế, hay đã qua chưa. */
export const mapMine = (save, id) => { const m = readMap(id), k = m && mapKey(m); return !!k && save.maps.mine.some((x) => mapKey(readMap(x)) === k); };
export const mapWon = (save, id) => { const m = readMap(id); return !!m && save.maps.won.includes(mapKey(m)); };
