// Chữ trong link chơi chung: gói dữ liệu nhỏ, đọc lại, nắn tên. Thuần, không DOM, không phụ thuộc phần nào khác.
export const SITE = 'https://pichu124.github.io/pvz/';
export const NAME_MAX = 16;

/* ---- Chữ trong link: base64url của JSON, kèm tổng kiểm để biết link bị cắt cụt ---- */
export const sum = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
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
