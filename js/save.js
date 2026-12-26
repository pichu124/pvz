// Lưu trên máy. localStorage có thể bị chặn (khung sandbox, chế độ riêng tư) nên luôn có bản nhớ tạm.
import { COLS } from './data/field.js';
import { normalizeSave } from './meta.js';
import { PLANT } from './data/plants.js';
import { ENEMY } from './data/enemies.js';
import { CARD } from './data/cards.js';
import { GARDEN, LEVEL, CHALLENGE } from './data/levels.js';
import { HARD_LEVEL } from './data/hard.js';
import { CHARM } from './data/run.js';
import { WEATHER } from './data/weather.js';
import { dailyDef } from './data/daily.js';
import { PET } from './data/pets.js';
import { customDef } from './custom.js';
import { RAID_BY_ID } from './data/raid.js';
import { normalizeTicket } from './duel.js';
import { disk } from './shell.js';

const KEY = 'giu-vuon.save', BATTLE = 'giu-vuon.battle', OLD = 'giu-vuon.save.cu';
const memory = new Map(), failed = new Set(); // failed: khóa mà lần ghi cuối không vào được máy

const box = () => disk || globalThis.localStorage; // chạm vào localStorage cũng có thể ném lỗi, nên chỉ gọi trong try

function read(key) {
  if (failed.has(key)) return memory.get(key) ?? null;
  try { return box().getItem(key); } catch { return memory.get(key) ?? null; }
}
function write(key, text) {
  if (text == null) memory.delete(key); else memory.set(key, text);
  try {
    if (text == null) box().removeItem(key); else box().setItem(key, text);
    failed.delete(key);
    return true;
  } catch { failed.add(key); return false; }
}

/** Bản lưu hợp lệ, hoặc null nếu chưa có hay đã hỏng. */
export function load() {
  const text = read(KEY);
  let save = null;
  try { save = normalizeSave(JSON.parse(text)); } catch { /* hỏng */ }
  if (text && !save) write(OLD, text); // không đọc được (hỏng, hay của bản mới hơn) thì cất riêng, đừng ghi đè mất
  return save;
}
/** Máy có cho lưu lâu dài không. */
export function canStore() {
  try { const k = `${KEY}.thu`; box().setItem(k, '1'); box().removeItem(k); return true; } catch { return false; }
}
/** Tab khác vừa ghi gì: 'save', 'battle' hoặc null. */
export const changed = (e) => ({ [KEY]: 'save', [BATTLE]: 'battle' }[e.key] || null);
/** Trả false khi máy không cho lưu lâu dài. */
export const store = (save) => write(KEY, JSON.stringify(save));

/** Trận dở: { mode, id, loadout, speed, state }. */
export const storeBattle = (b) => write(BATTLE, b ? JSON.stringify(b) : null);
export function loadBattle() {
  try { return checkBattle(JSON.parse(read(BATTLE))); } catch { return null; }
}
const all = (list, table, id = (x) => x.id) => Array.isArray(list) && list.every((x) => table[id(x)]);
/** Trận dở còn mở lại được không: mọi cây, quái, thẻ trong đó phải là thứ bản game này biết. */
export function checkBattle(b) {
  const s = b && b.state;
  const ok = s && s.v === 1 && s.status === 'play' && s.wave && s.def && s.cards && GARDEN[s.garden]
    && (b.mode === 'endless' || b.mode === 'run' || (b.mode === 'custom' && customDef(b.id)) || (b.mode === 'raid' && RAID_BY_ID[b.id] && s.raid) || (b.mode === 'duel' && normalizeTicket(s.def.duel)) || (b.mode === 'campaign' && LEVEL[b.id]) || (b.mode === 'hard' && HARD_LEVEL[b.id]) || (b.mode === 'challenge' && CHALLENGE[b.id]) || (b.mode === 'daily' && typeof b.id === 'string' && dailyDef(b.id)))
    && all(s.def.charms || [], CHARM, (x) => x) && (!s.pet || PET[s.pet.id]) && (!s.weather || WEATHER[s.weather.kind]) && all(s.plants, PLANT) && all(s.slots.filter((x) => !x.foe), PLANT) && all(s.slots.filter((x) => x.foe), ENEMY) && all(s.enemies, ENEMY) && all(s.queue, ENEMY)
    && all(Object.keys(s.cards.owned || {}), CARD, (x) => x) && all(s.cards.offer || [], CARD, (x) => x);
  if (ok && s.cols < COLS) s.cols = COLS; // trận dở từ hồi sân còn 9 cột: chơi tiếp trên sân mới
  return ok ? b : null;
}

// Mã lưu: GV1.<nội dung base64url>.<tổng kiểm>
const sum = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

export function exportCode(save) {
  const bytes = new TextEncoder().encode(JSON.stringify(save));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const body = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `GV1.${body}.${sum(body)}`;
}

export function importCode(text) {
  try {
    const m = /^GV1\.([\w-]+)\.(\w+)$/.exec(String(text).replace(/\s+/g, ''));
    if (!m || sum(m[1]) !== m[2]) return null;
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    return normalizeSave(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))));
  } catch { return null; }
}
