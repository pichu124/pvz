// Lưu trên máy. localStorage có thể bị chặn (khung sandbox, chế độ riêng tư) nên luôn có bản nhớ tạm.
import { normalizeSave } from './meta.js';

const KEY = 'giu-vuon.save', BATTLE = 'giu-vuon.battle';
const memory = new Map(), failed = new Set(); // failed: khóa mà lần ghi cuối không vào được máy

function read(key) {
  if (failed.has(key)) return memory.get(key) ?? null;
  try { return globalThis.localStorage.getItem(key); } catch { return memory.get(key) ?? null; }
}
function write(key, text) {
  if (text == null) memory.delete(key); else memory.set(key, text);
  try {
    if (text == null) globalThis.localStorage.removeItem(key); else globalThis.localStorage.setItem(key, text);
    failed.delete(key);
    return true;
  } catch { failed.add(key); return false; }
}

/** Bản lưu hợp lệ, hoặc null nếu chưa có hay đã hỏng. */
export function load() {
  try { return normalizeSave(JSON.parse(read(KEY))); } catch { return null; }
}
/** Trả false khi máy không cho lưu lâu dài. */
export const store = (save) => write(KEY, JSON.stringify(save));

/** Trận dở: { mode, id, loadout, speed, state }. */
export const storeBattle = (b) => write(BATTLE, b ? JSON.stringify(b) : null);
export function loadBattle() {
  try { return checkBattle(JSON.parse(read(BATTLE))); } catch { return null; }
}
export function checkBattle(b) {
  const s = b && b.state;
  const ok = s && s.v === 1 && s.status === 'play' && ['campaign', 'endless', 'challenge'].includes(b.mode) && Array.isArray(s.plants) && Array.isArray(s.enemies) && Array.isArray(s.slots) && s.wave && s.def;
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
