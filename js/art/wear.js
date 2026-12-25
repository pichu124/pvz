// Vẽ trang phục và khoác lên cây. Mỗi dáng của cây ghi chỗ đầu, mắt, cổ; món đồ là lớp thêm đi theo lớp cha.
import { INK, C } from './ink.js';
import { WEAR_BY_ID, SLOTS } from '../data/wear.js';

const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const daisy = (x, y, r, c = C.diep) => `<g transform="translate(${x} ${y})">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="${-r * 0.8}" rx="${r * 0.5}" ry="${r * 0.7}" transform="rotate(${a})" fill="${c}" stroke="${INK}" stroke-width="2.4"/>`).join('')}<circle r="${r * 0.48}" fill="${C.hoe}" stroke="${INK}" stroke-width="2.4"/></g>`;

/** Gốc tọa độ: mũ ở giữa vành (trán), kính ở giữa hai mắt (tròng cách 14), đồ mặc ở cổ. */
const DRAW = {
  'non-la': () => `<g transform="scale(1.13)"><path d="M-44 3C-30 -4 -12 -26 0 -38C12 -26 30 -4 44 3C28 13 -28 13 -44 3Z" fill="${C.hoeSang}" ${S}/><path d="M12 -23C22 -11 32 -2 42 3C34 8 24 10 12 11C16 0 16 -12 12 -23Z" fill="${C.hoe}"/><path d="M-44 3C-30 -4 -12 -26 0 -38C12 -26 30 -4 44 3C28 13 -28 13 -44 3Z" ${S}/><path d="M-27 -8C-10 -2 10 -2 27 -8M-15 -20C-6 -16 6 -16 15 -20" ${s}/></g>`,
  'khan-dong': () => `<path d="M-32 6C-38 -12 -24 -28 0 -28C24 -28 38 -12 32 6C18 -4 -18 -4 -32 6Z" fill="${C.cham}" ${S}/><path d="M-30 -5C-16 -15 16 -15 30 -5M-25 -15C-12 -23 12 -23 25 -15" stroke="${INK}" stroke-width="3.5"/><path d="M-20 -21C-14 -24 -8 -25 -3 -25" stroke="${C.chamSang}" stroke-width="3.5"/><circle cy="-6" r="6" fill="${C.hoe}" ${s}/>`,
  'vong-hoa': () => `<path d="M-33 4C-20 -9 20 -9 33 4" stroke="${INK}" stroke-width="12"/><path d="M-33 4C-20 -9 20 -9 33 4" stroke="${C.la}" stroke-width="6"/>${daisy(-31, 2, 10, C.hongSang)}${daisy(31, 2, 10, C.hongSang)}${daisy(-16, -7, 11)}${daisy(16, -7, 11)}${daisy(0, -11, 13, C.hoeSang)}`,
  'tai-beo': () => `<path d="M-25 -2C-27 -24 -16 -32 0 -32C16 -32 27 -24 25 -2Z" fill="${C.la}" ${S}/><path d="M10 -30C22 -26 26 -16 24 -3H12C15 -13 14 -22 10 -30Z" fill="${C.laDam}"/><path d="M-41 8C-34 -6 -18 -10 0 -10C18 -10 34 -6 41 8C32 5 26 13 15 7C6 13 -6 13 -15 7C-26 13 -32 5 -41 8Z" fill="${C.la}" ${S}/><path d="M-24 -12C-10 -17 10 -17 24 -12" stroke="${C.laSang}" stroke-width="3.5"/>`,
  'kinh-ram': () => `<path d="M-30 -9H30L28 -2C27 11 6 13 3 -1H-3C-6 13 -27 11 -28 -2Z" fill="${C.thanDam}" ${S}/><path d="M-22 -4L-16 5M8 -4L14 5" stroke="${C.diep}" stroke-width="3.5"/><path d="M-30 -8L-36 -11M30 -8L36 -11" ${S}/>`,
  'kinh-can': () => `<circle cx="-14.5" r="13" fill="${C.bang}" fill-opacity=".28" stroke="${INK}" stroke-width="7.5"/><circle cx="14.5" r="13" fill="${C.bang}" fill-opacity=".28" stroke="${INK}" stroke-width="7.5"/><circle cx="-14.5" r="13" stroke="${C.hoe}" stroke-width="2.6"/><circle cx="14.5" r="13" stroke="${C.hoe}" stroke-width="2.6"/><path d="M-28 -3L-35 -7M28 -3L35 -7" ${S}/>`,
  'ao-dai': (h) => `<path d="M-15 -3C-25 0 -29 5 -31 13L-29 ${h}C-12 ${h + 5} 12 ${h + 5} 29 ${h}L31 13C29 5 25 0 15 -3C6 3 -6 3 -15 -3Z" fill="${C.son}" ${S}/><path d="M18 1C27 4 29 9 28 15L26 ${h - 1}C21 ${h + 1} 17 ${h + 2} 13 ${h + 2}C20 ${h * 0.6} 21 14 18 1Z" fill="${C.sonDam}"/><path d="M-14 -6C-6 -1 6 -1 14 -6L15 1C6 7 -6 7 -15 1Z" fill="${C.hoeSang}" stroke="${INK}" stroke-width="4"/><path d="M4 4C10 8 14 12 17 ${h}" ${s}/>${daisy(-11, Math.max(13, h * 0.55), Math.min(8, h * 0.36), C.hoeSang)}`,
  'khan-ran': () => `<path d="M6 4L20 26L31 20L18 1Z" fill="${C.diep}" stroke="${INK}" stroke-width="4"/><path d="M13 12L23 7M18 21L28 15" stroke="${INK}" stroke-width="4"/><path d="M-33 -7C-16 3 16 3 33 -7L34 5C16 15 -16 15 -34 5Z" fill="${C.diep}" stroke="${INK}" stroke-width="4.5"/><path d="M-24 -3L-26 8M-14 0L-15 11M-4 2L-4 13M6 2L6 13M16 0L17 11M26 -3L28 8" stroke="${INK}" stroke-width="4"/><path d="M-32 0C-16 8 16 8 32 0" stroke="${INK}" stroke-width="2.6"/>`,
  no: () => `<path d="M0 2L-19 -9C-24 -2 -24 9 -19 15Z" fill="${C.son}" stroke="${INK}" stroke-width="4.5"/><path d="M0 2L19 -9C24 -2 24 9 19 15Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="4.5"/><circle cy="3" r="6.5" fill="${C.sonSang}" stroke="${INK}" stroke-width="4"/>`,
};

const L3 = { not: { minLevel: 3 } }, A = { branch: 'a' }, B = { branch: 'b' };
// [điều kiện, lớp cha, mắt [x, y, nửa khoảng cách, nghiêng], đầu [x, y, cỡ, nghiêng], cổ [x, y, cỡ]]
const FIT = {
  sen: [[null, 'face', [61, 74, 11], [60, 57, 0.8], [61, 98, 0.78]]],
  ot: [[L3, 'body', [58.5, 73, 14.5], [54, 53, 0.82, -5], [60, 104, 0.95]], [A, 'h1', [60, 72, 10], [60, 50, 0.62], [60, 98, 0.62]], [B, 'bodyB', [59, 72, 15], [56, 52, 0.82, -4], [60, 104, 0.95]]],
  saurieng: [[null, 'body', [60.5, 66, 15.5], [60, 44, 0.95], [60, 104, 0.95]]],
  bacha: [[L3, 'head', [61.5, 66, 14.5], [56, 46, 0.86, -6], [60, 98, 1]], [A, 'headA', [61.5, 66, 14.5], [58, 46, 0.86, -4], [60, 98, 1]], [B, 'headB', [61.5, 66, 14.5], [50, 46, 0.8, -14], [60, 98, 1]]],
  tre: [[L3, 'body', [61, 64, 11.5], [60, 48, 0.78, -6], [60, 100, 0.8]], [A, 'bodyA', [62, 62, 12.5], [61, 46, 0.86, -4], [61, 100, 0.9]], [B, 'bodyB', [61, 64, 11.5], [60, 48, 0.78, -6], [60, 100, 0.8]]],
  chanh: [[L3, 'body', [65, 64, 14.5], [54, 42, 0.95, -6], [58, 100, 0.95]], [A, 'salted', [60, 75, 11.5], [54, 38, 0.95], [55, 104, 0.95]], [B, 'shell', [63, 69, 14.5], [52, 40, 0.95, -4], [57, 102, 0.95]]],
  gung: [[L3, 'body', [60, 73, 13], [57, 47, 0.66], [60, 100, 0.8]], [A, 'bodyA', [60.5, 73, 13.5], [58, 49, 0.66], [60, 103, 0.8]], [B, 'bodyB', [60, 73, 13], [57, 47, 0.66], [60, 100, 0.8]]],
  mit: [[L3, 'body', [57, 53, 13], [54, 34, 0.86], [55, 80, 1.05]], [A, 'bodyA', [55, 55, 13], [54, 38, 0.9], [55, 86, 0.8]], [B, 'bodyB', [58, 75.5, 15], [54, 50, 0.86], [57, 105, 1]]],
  dua: [[null, 'head', [60.5, 65.5, 12.5], [60, 49, 0.78], [61, 95, 0.75]]],
  khom: [[null, 'body', [62.5, 77, 12.5], [57, 60, 0.86, -3], [58, 104, 0.92]]],
  macco: [[L3, 'ball', [60, 87, 9.4], [60, 75, 0.6], [60, 109, 0.62]], [A, 'ballA', [60, 87, 9.4], [60, 75, 0.6], [60, 109, 0.62]], [B, 'ballB', [60, 87, 9.4], [60, 75, 0.6], [60, 109, 0.62]]],
  thanhlong: [[null, 'body', [59.5, 59, 12.8, -9], [52, 42, 0.86, -8], [56, 101, 0.95]]],
};

const BOTTOM = 119; // gấu áo chấm đất
function place(id, [when, parent, eye, head, neck], n) {
  const slot = WEAR_BY_ID[id].slot, [x, y, k, r = 0] = slot === 'dau' ? head : slot === 'mat' ? [eye[0], eye[1], eye[2] / 14, eye[3]] : neck;
  const svg = `<g transform="translate(${x} ${y}) rotate(${r}) scale(${Math.round(k * 1000) / 1000})">${DRAW[id](Math.max(14, Math.round((BOTTOM - y) / k)))}</g>`;
  return { id: `mac-${slot}${n}`, parent, pivot: [x, y], svg, ...(when ? { when } : {}) };
}

const made = new Map();
let worn = {};
/** Bảng đồ đang mặc { [cây]: { dau, mat, minh } }, lấy từ bản lưu. */
export const setWorn = (on) => { worn = on || {}; };
/** Bản có trang phục của một cây. Cùng id nên chỗ vẽ không phải đổi gì. */
export function dress(sprite, on = worn[sprite?.id]) {
  if (!sprite || !on || !FIT[sprite.id]) return sprite;
  const ids = ['minh', 'mat', 'dau'].map((k) => on[k]).filter((id) => DRAW[id]);
  if (!ids.length) return sprite;
  const key = `${sprite.id}:${ids}`;
  if (!made.has(key)) made.set(key, { ...sprite, layers: [...sprite.layers, ...ids.flatMap((id) => FIT[sprite.id].map((f, n) => place(id, f, n)))] });
  return made.get(key);
}
/** Hình riêng của món đồ, để bày trong tủ. */
export const wearSprite = (id) => ({ id: `mac-${id}`, w: 100, h: 80, anchor: [50, 70], layers: [{ id: 'mon', svg: `<g transform="translate(50 ${{ dau: 52, mat: 40, minh: 26 }[WEAR_BY_ID[id].slot]})">${DRAW[id](40)}</g>` }] });
export { FIT, DRAW, SLOTS };
