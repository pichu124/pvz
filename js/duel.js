// Thách bạn bè: gói một trận vừa chơi vào link. Thuần, không DOM.
// Người nhận chơi đúng trận đó: cùng đề, cùng seed (quái ra y hệt), cùng bộ cây và cấp cây của người gửi, nên điểm so được.
import { PLANT } from './data/plants.js';
import { GARDEN } from './data/levels.js';
import { PLANT_META, HOME_BY_ID } from './data/nursery.js';
import { dailyScore } from './data/daily.js';
import { defAt } from './meta.js';

export const SITE = 'https://pichu124.github.io/pvz/';
export const NAME_MAX = 16;
const MODES = ['campaign', 'hard', 'challenge', 'daily', 'endless'];
export const duelScore = dailyScore;

/* ---- Chữ trong link: base64url của JSON, kèm tổng kiểm để biết link bị cắt cụt ---- */
const sum = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
export function pack(data) {
  let bin = '';
  for (const b of new TextEncoder().encode(JSON.stringify(data))) bin += String.fromCharCode(b);
  const body = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${body}.${sum(body)}`;
}
export function unpack(text) {
  const m = /^([\w-]{4,6000})\.([0-9a-z]{1,8})$/.exec(text);
  if (!m || sum(m[1]) !== m[2]) return null;
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { return null; }
}

/** Tên người chơi gõ: bỏ ký tự điều khiển, gộp khoảng trắng, cắt ngắn. */
export const cleanName = (x, max = NAME_MAX) => (typeof x === 'string' ? [...x.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim() : '');
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const int = (x, lo, hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.floor(x))) : lo);
const levels = (x, table, max) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([k, v]) => has(table, k) && int(v, 0, max(k))).map(([k, v]) => [k, int(v, 0, max(k))]));

/** Vé thách từ trận vừa xong. Trận không gói được (chuyến đi buôn...) thì trả null. */
export function ticketOf(state, mode, id, result) {
  const base = mode === 'duel' ? state.def.duel : { mode, id, garden: state.garden, loadout: state.loadout, plants: state.meta.plants, home: state.meta.home, seed: state.seed };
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
    seed: int(x.seed, 0, 2 ** 32 - 1), score: int(x.score, 0, 1e7), stars: int(x.stars, 0, 3), name: cleanName(x.name),
  };
}

export const ticketDef = (t) => defAt(t.mode, t.id);
export const duelLink = (t) => `${SITE}#thach=${pack([1, t.mode, t.id, t.garden, t.loadout, t.plants, t.home, t.seed, t.score, t.stars, t.name])}`;
/** Khóa của vé: cùng một lời thách thì chỉ thưởng một lần. */
export const duelKey = (t) => sum(JSON.stringify([t.mode, t.id, t.garden, t.seed, t.score]));

/** Đọc link, đoạn sau dấu # hoặc cả câu có link trong đó. Trả { ticket } hoặc null. */
export function readLink(text) {
  const m = /#?(thach)=([\w.-]+)/.exec(String(text || '').replace(/[\u200b\n\r]/g, ''));
  if (!m) return null;
  const d = unpack(m[2].replace(/\.+$/, ''));
  if (!Array.isArray(d) || d[0] !== 1) return null;
  const [, mode, id, garden, loadout, plants, home, seed, score, stars, name] = d, ticket = normalizeTicket({ mode, id, garden, loadout, plants, home, seed, score, stars, name });
  return ticket && { ticket };
}

/** Tham số mở trận từ vé. */
export function duelBattle(t) {
  const def = ticketDef(t);
  return { mode: 'duel', id: duelKey(t), def: { ...def, garden: t.garden, ...def.cells?.[t.garden], tutorial: false, duel: t }, garden: t.garden, loadout: t.loadout, meta: { plants: t.plants, home: t.home }, seed: t.seed };
}
