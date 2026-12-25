// Đồ trang trí nhận từ huy hiệu, bày thêm vào tranh bìa trang chủ. id khớp với `decor` trong js/data/badges.js.
import { C, INK, TAU, show, sprite, stamp } from './kit.js';
import * as P from './props.js';

const XUAN = [ // bao lì xì buộc chỉ treo trên cành mai
  ['M0 -30V-14', null, INK, 2.4], ['M-13 -14H13V22H-13Z', C.son, true, 3], ['M-13 -14L0 -2L13 -14', C.sonSang, true, 2.4], [P.oval(0, 8, 6), C.hoeSang, true, 2.2],
];
const MAI = (() => { // cành mai đâm ngang từ mép tranh
  const br = 'M-6 -6C30 4 60 30 96 38C124 44 148 38 176 52M44 22C58 10 76 6 92 -4M96 38C104 56 122 66 136 82M20 6C22 28 34 46 34 64M130 42C142 30 150 26 162 24', out = [[br, null, INK, 11], [br, null, C.dat, 5.4]];
  for (const [x, y] of [[104, 30], [60, 40], [150, 60]]) out.push([`M${x} ${y}C${x - 8} ${y + 8} ${x - 6} ${y + 18} ${x + 2} ${y + 22}C${x + 10} ${y + 16} ${x + 8} ${y + 6} ${x} ${y}Z`, C.laSang, true, 2.4]);
  for (const [x, y, q] of [[26, 8, 9], [50, 20, 10], [92, -4, 9], [72, 10, 7.5], [88, 38, 11], [120, 42, 9], [176, 52, 9], [162, 24, 8], [136, 82, 9], [116, 62, 7.5], [34, 64, 9], [28, 38, 7.5]]) {
    let d = ''; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU - 1.57 + x; d += P.oval(x + Math.cos(a) * q, y + Math.sin(a) * q, q * 0.78); }
    out.push([d, C.hoeSang, true, 2.4], [P.oval(x, y, q * 0.46), C.sonSang]);
  }
  return out;
})();

const KITE = [ // diều sáo: hai cánh khum, bụng có mặt trời, trên lưng ba ống sáo
  ['M-6 34C-4 60 -14 74 -8 96M6 34C8 58 0 72 8 90', null, INK, 5.4], ['M-6 34C-4 60 -14 74 -8 96', null, C.son, 2.6], ['M6 34C8 58 0 72 8 90', null, C.hoe, 2.6],
  ['M-72 14C-52 -26 -22 -34 0 -34C22 -34 52 -26 72 14C44 -6 24 -2 0 34C-24 -2 -44 -6 -72 14Z', C.son, true, 4],
  ['M-72 14C-52 -26 -22 -34 0 -34V-22C-26 -22 -48 -14 -72 14ZM72 14C52 -26 22 -34 0 -34V-22C26 -22 48 -14 72 14Z', C.hoe],
  [P.oval(0, -4, 10), C.hoeSang, true, 2.6], ['M0 -34V-16M0 6V34M-40 -18Q-34 -8 -34 -2M40 -18Q34 -8 34 -2', null, INK, 2.4],
  ['M-16 -44H16V-36H-16Z', C.datSang, true, 3], ['M-5 -44V-36M5 -44V-36', null, INK, 2.2],
];
const FLAG = [ // cờ hội ngũ sắc: vuông lồng vuông, viền răng cưa
  ['M0 0L34 -5L30 -14L44 -14L36 -24L50 -26L40 -34L52 -40L40 -46L50 -55L36 -58L42 -68L30 -68L33 -78L0 -72Z', C.la, true, 3.4],
  ['M2 -7L32 -12V-66L2 -65Z', C.hoe, true, 2.4], ['M4 -14L26 -18V-59L4 -58Z', C.chamSang, true, 2], ['M6 -22L20 -25V-51L6 -51Z', C.giay, true, 2], ['M8 -30L15 -32V-43L8 -43Z', C.son],
];
const STAR = (() => { // đèn ông sao năm cánh có vành giấy
  const pt = (r, a) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  let d = '', rib = '';
  for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; d += `${i ? 'L' : 'M'}${pt(27, a)}L${pt(11, a + TAU / 10)}`; rib += `M0 0L${pt(27, a)}M0 0L${pt(11, a + TAU / 10)}`; }
  return [['M0 -58V-26', null, INK, 2.6], [P.oval(0, 0, 30), null, INK, 6.4], [P.oval(0, 0, 30), null, C.hoe, 3], [`${d}Z`, C.son, true, 3], [rib, null, C.hoeSang, 1.8], ['M-22 24L-26 42M22 24L26 42M0 32V50', null, C.la, 3]];
})();
const RAINBOW = [C.son, C.hoe, C.hoeSang, C.laSang, C.chamSang];

export function buildDecor(u, scale) {
  const k = u * 0.62, h = P.hen(C.son, C.sonDam, C.la);
  return {
    kite: sprite(KITE, u * 0.72, scale, [-78, -50, 78, 100]), flag: sprite(FLAG, u * 0.8, scale, [-4, -82, 58, 4]), star: sprite(STAR, u * 0.72, scale, [-36, -60, 36, 54]),
    lamp: [P.lantern(), P.lantern().map(([d, f, ...r]) => [d, f === C.hoe ? C.son : f === C.sonDam ? C.hoeDam : f, ...r])].map((p) => sprite(p, u * 0.78, scale, [-24, -3, 24, 60])),
    mai: sprite(MAI, u * 1.15, scale, [-14, -24, 194, 100]), xuan: sprite(XUAN, u * 0.95, scale, [-18, -32, 18, 26]),
    body: sprite(h.body, k, scale, [-44, -74, 40, 3]), legs: sprite(h.legs, k, scale, [-10, -18, 14, 3]),
  };
}

/** Sau rặng cây và mái nhà: cầu vồng, diều, cờ. at: { house: [x, y, cỡ], palm: [x, y] } */
export function decorBack(g, M, D, at, own, T) {
  const { u, w, h, tall, disc } = M, [hx, hy, hs] = at.house;
  if (own.includes('cau-vong')) {
    g.save(); g.lineWidth = disc.r * 0.085; g.globalAlpha = 0.8;
    RAINBOW.forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(disc.x, disc.y + disc.r * 0.5, disc.r * (1.62 - i * 0.084), Math.PI * 1.01, TAU * 0.995); g.stroke(); });
    g.restore();
  }
  if (own.includes('dieu')) {
    const x = w * (tall ? 0.87 : 0.755) + Math.sin(T * 0.5) * 9 * u, y = h * (tall ? 0.115 : 0.15) + Math.sin(T * 0.8 + 1) * 7 * u, q = tall ? 0.7 : 1.1;
    g.strokeStyle = 'rgba(42,26,20,.55)'; g.lineWidth = Math.max(1, 1.3 * u); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(w * 0.62, h * 0.4, hx + 40 * u, hy - 40 * u); g.stroke();
    show(g, D.kite, x, y, 0.12 + 0.07 * Math.sin(T * 0.9), q, q);
  }
  if (own.includes('co-hoi')) for (const [dx, k, ph] of [[-74, 1.1, 0], [-22, 1.32, 1.3], [40, 1.16, 2.1]]) {
    const x = hx + dx * hs, y = hy - 190 * hs * k;
    stamp(g, [[`M0 0V${190 * k}`, null, INK, 7], [`M0 0V${190 * k}`, null, C.datSang, 3]], x, y, hs);
    show(g, D.flag, x, y + 66 * u, 0, 0.94 + 0.06 * Math.sin(T * 2.2 + ph), 1);
  }
}

/** Trước nhà: dây đèn lồng mắc ngang trời, đèn ông sao treo thân cau, gà trống trên nóc. */
export function decorFront(g, M, D, at, own, T) {
  const { u, w, tall } = M, [hx, hy, hs] = at.house, [px, py] = at.palm;
  if (own.includes('ga-trong')) {
    const x = hx + (tall ? 84 : 92) * hs, y = hy - 149 * hs, crow = Math.max(0, Math.sin(T * 0.9) * 4 - 3.1);
    show(g, D.legs, x, y, 0, 1, 1); show(g, D.body, x, y - crow * 3 * u, -0.34 * crow, 1, 1);
  }
  if (own.includes('canh-mai')) {
    const sway = 0.025 * Math.sin(T * 0.8), y = (tall ? 70 : 20) * u;
    show(g, D.mai, w + 4 * u, y, sway, -1, 1);
    for (const [dx, dy, ph] of [[-101, 74, 0], [-39, 104, 1.4]]) show(g, D.xuan, w + dx * u, y + (dy + 26) * u, 0.12 * Math.sin(T * 1.6 + ph), 1, 1);
  }
  if (own.includes('den-sao')) show(g, D.star, px + 32 * u, py + 74 * u, 0.09 * Math.sin(T * 1.3), 1, 1);
  if (own.includes('long-den')) {
    const n = tall ? 3 : 5, seg = w / 2, top = -4 * u, sag = (tall ? 30 : 46) * u, at2 = (i, k) => [seg * (i + k), top + sag * 4 * k * (1 - k)];
    g.strokeStyle = INK; g.lineWidth = 2.6 * u; g.beginPath();
    for (let i = 0; i < 2; i++) { g.moveTo(seg * i, top); g.quadraticCurveTo(seg * (i + 0.5), top + sag * 2, seg * (i + 1), top); }
    g.stroke();
    for (let i = 0; i < 2; i++) for (let j = 1; j <= n; j++) { const [x, y] = at2(i, j / (n + 1)); show(g, D.lamp[(i * n + j) % 2], x, y, 0.1 * Math.sin(T * 1.4 + j + i * 2), 1, 1); }
  }
}
