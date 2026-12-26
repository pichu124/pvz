// Thách bạn bè: gói một trận vừa chơi vào link. Thuần, không DOM.
// Người nhận chơi đúng trận đó: cùng đề, cùng seed (quái ra y hệt), cùng bộ cây và cấp cây của người gửi, nên điểm so được.
import { PLANT } from './data/plants.js';
import { GARDEN } from './data/levels.js';
import { PLANT_META, HOME_BY_ID } from './data/nursery.js';
import { dailyScore } from './data/daily.js';
import { normalizePet } from './data/pets.js';
import { defAt } from './meta.js';
import { SITE, NAME_MAX, sum, pack, unpack, cleanName } from './link.js';
import { readMap } from './custom.js';

export { SITE, NAME_MAX, pack, unpack, cleanName };

const MODES = ['campaign', 'hard', 'challenge', 'daily', 'endless', 'custom'];
export const duelScore = dailyScore;

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const int = (x, lo, hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.floor(x))) : lo);
const levels = (x, table, max) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([k, v]) => has(table, k) && int(v, 0, max(k))).map(([k, v]) => [k, int(v, 0, max(k))]));

/** Vé thách từ trận vừa xong. Trận không gói được (chuyến đi buôn...) thì trả null. */
export function ticketOf(state, mode, id, result) {
  const base = mode === 'duel' ? state.def.duel : { mode, id, garden: state.garden, loadout: state.loadout, plants: state.meta.plants, home: state.meta.home, pet: state.meta.pet, seed: state.seed };
  return normalizeTicket({ ...base, score: duelScore(result), stars: result.won ? result.stars : 0, name: '' });
}

/** Nắn vé lạ về vé đúng, hỏng thì trả null. */
export function normalizeTicket(x) {
  if (!x || typeof x !== 'object' || !MODES.includes(x.mode) || typeof x.id !== 'string') return null;
  let def = null;
  try { def = defAt(x.mode, x.id); } catch { return null; }
  if (!def || !has(def, 'pool') || !has(GARDEN, x.garden) || (def.garden && def.garden !== x.garden)) return null;
  const loadout = Array.isArray(x.loadout) ? [...new Set(x.loadout.filter((p) => typeof p === 'string' && has(PLANT, p)))].slice(0, 10) : [];
  if (!loadout.length) return null;
  return {
    mode: x.mode, id: x.id, garden: x.garden, loadout, plants: levels(x.plants, PLANT, () => PLANT_META.max), home: levels(x.home, HOME_BY_ID, (k) => HOME_BY_ID[k].max),
    pet: normalizePet(x.pet), seed: int(x.seed, 0, 2 ** 32 - 1), score: int(x.score, 0, 1e7), stars: int(x.stars, 0, 3), name: cleanName(x.name),
  };
}

export const ticketDef = (t) => defAt(t.mode, t.id);
export const duelLink = (t) => `${SITE}#thach=${pack([2, t.mode, t.id, t.garden, t.loadout, t.plants, t.home, t.seed, t.score, t.stars, t.name, ...(t.pet ? [[t.pet.id, t.pet.lv]] : [])])}`;
/** Khóa của vé: cùng một lời thách thì chỉ thưởng một lần. */
export const duelKey = (t) => sum(JSON.stringify([t.mode, t.id, t.garden, t.seed, t.score]));

/** Đọc link, đoạn sau dấu # hoặc cả câu có link trong đó. Trả { ticket } (lời thách), { map: id } (màn tự chế) hoặc null. */
export function readLink(text) {
  const m = /#?(thach|man)=([\w.-]+)/.exec(String(text || '').replace(/[\u200b\n\r]/g, ''));
  if (!m) return null;
  const body = m[2].replace(/\.+$/, '');
  if (m[1] === 'man') return readMap(body) && { map: body };
  const d = unpack(body);
  if (!Array.isArray(d) || d[0] !== 2) return null; // 1: trận trên sân 9 cột, điểm không so được nữa
  const [, mode, id, garden, loadout, plants, home, seed, score, stars, name, pet] = d, ticket = normalizeTicket({ mode, id, garden, loadout, plants, home, seed, score, stars, name, pet: Array.isArray(pet) ? { id: pet[0], lv: pet[1] } : null });
  return ticket && { ticket };
}

/** Tham số mở trận từ vé. */
export function duelBattle(t) {
  const def = ticketDef(t);
  return { mode: 'duel', id: duelKey(t), def: { ...def, garden: t.garden, ...def.cells?.[t.garden], tutorial: false, duel: t }, garden: t.garden, loadout: t.loadout, meta: { plants: t.plants, home: t.home, pet: t.pet }, seed: t.seed };
}
