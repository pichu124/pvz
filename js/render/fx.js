// Hiệu ứng trên sân, vẽ như mảnh giấy khắc gỗ bắn ra: vệt mực, răng lược, lá, hạt, mây xoáy, dấu son.
// Mọi mẩu đều in sẵn thành ảnh nhỏ một lần rồi tái dùng; mỗi khung hình chỉ còn drawImage và vài nét stroke.
import { INK, C } from '../art/ink.js';

const TAU = Math.PI * 2;
const R = (a, b) => a + (b - a) * Math.random();
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const out = (k) => 1 - (1 - k) * (1 - k) * (1 - k);
const back = (k) => { const c = 1.9, q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; };
const FONT = "'Lalezar', 'Be Vietnam Pro', system-ui, sans-serif";

const MAX_BITS = 420, MAX_DECALS = 26;

// Số ngẫu nhiên cố định theo hạt giống, để hình in sẵn lần nào cũng như nhau.
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/** Vệt mực văng: thân tròn lồi lõm, vài tia dài và giọt rời. Trả về Path2D quanh gốc 0,0 bán kính khoảng r. */
function splatPath(seed, r, spikes = 9, flat = 1) {
  const q = seeded(seed), p = new Path2D(), n = spikes * 2, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (q() - 0.5) * 0.2;
    const d = i % 2 ? r * (0.72 + q() * 0.5) : r * (0.44 + q() * 0.14);
    pts.push([Math.cos(a) * d, Math.sin(a) * d * flat]);
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  p.moveTo(...mid(pts[n - 1], pts[0]));
  for (let i = 0; i < n; i++) p.quadraticCurveTo(...pts[i], ...mid(pts[i], pts[(i + 1) % n]));
  p.closePath();
  for (let i = 0; i < 6; i++) {
    const a = q() * TAU, d = r * (0.95 + q() * 0.4), s = r * (0.05 + q() * 0.09);
    p.moveTo(Math.cos(a) * d + s, Math.sin(a) * d * flat);
    p.ellipse(Math.cos(a) * d, Math.sin(a) * d * flat, s, s * flat, 0, 0, TAU);
  }
  return p;
}

function starPath(n, r1, r0, seed = 5, jag = 0.18) {
  const q = seeded(seed), p = new Path2D();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU - Math.PI / 2, d = (i % 2 ? r0 : r1) * (1 + (q() - 0.5) * 2 * jag);
    p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  p.closePath();
  return p;
}

const both = (g, p, fill, lw = 3.4) => { g.fillStyle = fill; g.fill(p); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(p); };
const line = (g, d, color, lw) => { g.strokeStyle = color; g.lineWidth = lw; g.stroke(new Path2D(d)); };

// Mẫu in: [nửa rộng, nửa cao, hàm vẽ quanh gốc 0,0]. c, c2: màu chính và màu bóng.
const SHAPES = {
  drop: [9, 13, (g, c, c2) => { both(g, new Path2D('M0 -10C5 -3 7 1 7 4A7 7 0 0 1 -7 4C-7 1 -5 -3 0 -10Z'), c); line(g, 'M-3 4A3.4 3.4 0 0 0 0 7', c2, 2.2); }],
  knot: [17, 17, (g, c, c2) => { for (const [col, lw] of [[INK, 9.5], [null, 4.6]]) { g.lineWidth = lw; g.strokeStyle = col || c; g.beginPath(); g.arc(-5, 0, 7.5, 0, TAU); g.stroke(); g.strokeStyle = col || c2; g.beginPath(); g.arc(5, 0, 7.5, 0, TAU); g.stroke(); } g.strokeStyle = c; g.beginPath(); g.arc(-5, 0, 7.5, -1.2, 0.1); g.stroke(); }],
  leaf: [16, 10, (g, c, c2) => { both(g, new Path2D('M-13 1C-7 -9 5 -9 13 0C5 8 -7 8 -13 1Z'), c); line(g, 'M-9 1L8 0M-2 0L2 -4M-2 1L3 4', c2, 2); }],
  petal: [10, 12, (g, c, c2) => { both(g, new Path2D('M0 10C-10 2 -8 -8 0 -10C8 -8 10 2 0 10Z'), c); line(g, 'M0 6V-4', c2, 2); }],
  seed: [6, 6, (g, c) => both(g, new Path2D('M-3.6 0A3.6 3 0 1 0 3.6 0A3.6 3 0 1 0 -3.6 0Z'), c, 2.6)],
  chip: [12, 11, (g, c, c2) => { both(g, new Path2D('M-9 -4L1 -8L9 -1L5 7L-6 6Z'), c); line(g, 'M-4 -2L3 -4M-3 3L4 2', c2, 2.2); }],
  shard: [9, 15, (g, c, c2) => { both(g, new Path2D('M0 -13L6 -2L2 12L-6 3Z'), c, 3); line(g, 'M-1 -7L-3 2', c2, 2.4); }],
  thorn: [8, 15, (g, c, c2) => { both(g, new Path2D('M0 -13C2 -4 5 4 6 10Q0 13 -6 10C-5 4 -2 -4 0 -13Z'), c, 3); line(g, 'M0 -3L1 6', c2, 2.2); }],
  splinter: [17, 7, (g, c, c2) => { both(g, new Path2D('M-14 -3L6 -4L14 0L4 4L-12 3Z'), c, 3); line(g, 'M-8 0H5', c2, 2); }],
  feather: [18, 8, (g, c, c2) => { both(g, new Path2D('M-15 2C-6 -8 7 -7 15 -2C9 5 -4 7 -15 2Z'), c, 3); line(g, 'M-12 2L10 -2M-2 0L1 4M3 -1L6 3', c2, 1.8); }],
  clod: [10, 9, (g, c, c2) => { both(g, new Path2D('M-7 0C-7 -6 -1 -8 4 -5C9 -2 8 5 2 6C-4 7 -7 4 -7 0Z'), c, 3); line(g, 'M-2 -2L1 -3', c2, 2.4); }],
  flame: [13, 19, (g, c, c2) => { both(g, new Path2D('M0 15C-10 14 -11 4 -6 -3C-5 1 -3 2 -2 1C-5 -7 0 -13 3 -16C3 -9 10 -4 10 4C10 11 6 15 0 15Z'), c); g.fillStyle = c2; g.fill(new Path2D('M0 12C-5 11 -5 5 0 -1C5 4 6 11 0 12Z')); }],
  paper: [7, 6, (g, c) => both(g, new Path2D('M-5 -3L5 -4L4 3L-4 4Z'), c, 2.4)],
  puff: [22, 18, (g, c, c2) => { // mây Đông Hồ: ba múi, một xoáy khắc
    both(g, new Path2D('M-17 7C-22 -1 -14 -9 -8 -6C-6 -15 8 -16 10 -6C18 -8 22 3 15 8C10 14 -11 14 -17 7Z'), c);
    line(g, 'M9 3C11 -3 3 -7 -1 -3C-4 1 0 6 3 3', c2, 2.6); line(g, 'M-12 5C-13 1 -9 -1 -7 1', c2, 2.4);
  }],
  ink: [22, 20, (g, c, c2) => { // mây mực: mảng đen đặc, nét khắc để trống giấy
    g.fillStyle = c; g.fill(new Path2D('M-17 7C-24 -2 -14 -12 -8 -8C-6 -18 9 -18 11 -8C20 -10 24 3 16 9C10 17 -11 17 -17 7Z'));
    line(g, 'M8 3C10 -4 2 -8 -2 -3C-5 1 0 6 3 3', c2, 2.2); line(g, 'M-13 4C-13 0 -9 -2 -7 0', c2, 2);
  }],
  snow: [9, 9, (g, c) => { const d = 'M0 -6V6M-5.2 -3L5.2 3M-5.2 3L5.2 -3'; line(g, d, INK, 5.6); line(g, d, c, 2.6); }],
  plus: [9, 9, (g, c) => { const d = 'M0 -5V5M-5 0H5'; line(g, d, INK, 7.6); line(g, d, c, 3.8); }],
  star: [13, 13, (g, c) => both(g, starPath(5, 10, 4.6, 3, 0.06), c, 3)],
  coin: [13, 13, (g, c, c2) => { // tiền đồng lỗ vuông
    const p = new Path2D(); p.arc(0, 0, 10, 0, TAU); both(g, p, c);
    line(g, 'M-6 2A6.4 6.4 0 0 0 2 6', c2, 2.6);
    const q = new Path2D('M-2.8 -2.8H2.8V2.8H-2.8Z'); g.fillStyle = INK; g.fill(q);
  }],
  bang: [40, 40, (g, c, c2) => { both(g, starPath(10, 34, 17, 11, 0.16), c, 4.5); g.fillStyle = c2; g.fill(starPath(9, 20, 10, 23, 0.14)); }],
  bangIce: [34, 34, (g, c, c2) => { both(g, starPath(6, 29, 9, 8, 0.1), c, 4.2); g.fillStyle = c2; g.fill(starPath(6, 16, 5, 8, 0.1)); }],
  splat: [40, 40, (g, c, c2) => { g.fillStyle = c; g.fill(splatPath(17, 27)); if (c2) { g.fillStyle = c2; g.fill(splatPath(29, 12, 6)); } }],
  splatB: [40, 40, (g, c, c2) => { g.fillStyle = c; g.fill(splatPath(91, 27, 8)); if (c2) { g.fillStyle = c2; g.fill(splatPath(53, 12, 6)); } }],
  pool: [44, 22, (g, c) => { g.fillStyle = c; g.fill(splatPath(41, 30, 9, 0.42)); }],
  poolB: [44, 22, (g, c) => { g.fillStyle = c; g.fill(splatPath(73, 30, 8, 0.42)); }],
  shadow: [50, 14, (g, c) => { g.fillStyle = c; const p = new Path2D(); p.ellipse(0, 0, 47, 11.5, 0, 0, TAU); g.fill(p); }],
  sap: [54, 24, (g, c, c2) => { both(g, splatPath(41, 38, 9, 0.42), c2, 5); g.translate(0, -2); g.fillStyle = c; g.fill(splatPath(41, 34, 9, 0.38)); line(g, 'M-20 -5C-12 -10 0 -10 8 -8', C.diep, 3.4); line(g, 'M12 5A4 2 0 1 0 20 5M-14 6A3 1.6 0 1 0 -8 6', c2, 2.4); }],
  halo: [40, 40, (g, c, c2) => { // quầng nắng: đĩa phẳng và răng lược tỏa
    g.globalAlpha = 0.3; g.fillStyle = c; const p = new Path2D(); p.arc(0, 0, 29, 0, TAU); g.fill(p); g.globalAlpha = 1;
    let d = ''; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, q = i % 2 ? 33 : 37; d += `M${Math.cos(a) * 29} ${Math.sin(a) * 29}L${Math.cos(a) * q} ${Math.sin(a) * q}`; }
    line(g, d, c2, 6); line(g, d, c, 3);
  }],
  chev: [14, 14, (g, c) => { const d = 'M-5 -8L5 0L-5 8'; line(g, d, 'rgba(42,26,20,.55)', 8.5); line(g, d, c, 4.6); }],
  aura: [14, 14, (g, c) => { const d = 'M0 -9V-4M0 4V9M-9 0H-4M4 0H9M-5 -5L-3 -3M5 5L3 3M5 -5L3 -3M-5 5L-3 3'; line(g, d, 'rgba(42,26,20,.55)', 6.4); line(g, d, c, 3.4); }],
  dive: [22, 30, (g, c, c2) => { // mũi nhọn chúc xuống chỗ sắp bị bổ nhào
    both(g, new Path2D('M-8 -24L8 -24L7 -4L17 -5L0 22L-17 -5L-7 -4Z'), c, 5); line(g, 'M-3 -18V-6', c2, 3.4);
  }],
  cross: [34, 30, (g, c) => { // hai nhát cọ đỏ gạch chéo
    const p = new Path2D('M-25 -19C-14 -16 12 8 25 17L20 24C6 17 -18 -5 -29 -13ZM24 -20C12 -13 -14 9 -28 18L-22 24C-8 17 18 -5 29 -14Z');
    g.lineWidth = 6; g.strokeStyle = INK; g.stroke(p); g.fillStyle = c; g.fill(p);
  }],
  shovel: [24, 46, (g, c) => {
    line(g, 'M0 -34V8', INK, 11); line(g, 'M0 -34V8', C.datSang, 5.5); line(g, 'M-10 -37H10', INK, 12); line(g, 'M-10 -37H10', C.dat, 6);
    both(g, new Path2D('M-14 6C-6 3 6 3 14 6C15 22 8 34 0 41C-8 34 -15 22 -14 6Z'), c, 4.4); g.fillStyle = C.chamDam; g.fill(new Path2D('M4 6C8 6 11 7 12 8C12 21 7 31 1 37C6 26 7 16 4 6Z')); line(g, 'M-8 12C-8 20 -6 25 -3 30', C.diep, 3);
  }],
  pip: [8, 8, (g, c, c2) => { both(g, new Path2D('M0 -5.4L5.4 0L0 5.4L-5.4 0Z'), c, 3); g.fillStyle = c2; g.fill(new Path2D('M-2.6 -1L0 -3.4L1 -2.4L-1.6 0Z')); }],
  pipSeal: [12, 12, (g, c, c2) => { both(g, new Path2D('M-8 -7.6L7.8 -8L8 7.6L-7.6 8Z'), c, 3.2); g.fillStyle = c2; g.fill(starPath(5, 6.2, 2.8, 3, 0.05)); }],
  ice: [64, 56, (g, c, c2) => { // cụm tinh thể ôm nửa thân dưới, chừa mặt quái
    const p = new Path2D('M-54 40L-60 6L-47 -20L-37 6L-28 -38L-14 -2L-3 -26L10 2L25 -46L35 0L47 -24L58 8L54 40L38 50L-6 46L-40 51Z');
    g.globalAlpha = 0.46; g.fillStyle = c; g.fill(p);
    g.globalAlpha = 0.55; g.fillStyle = C.bangDam; g.fill(new Path2D('M54 40L58 8L47 -24L44 14L35 0L30 30L10 2L14 46L38 50ZM-14 -2L-28 -38L-24 20Z'));
    g.globalAlpha = 1; g.lineWidth = 4.6; g.strokeStyle = INK; g.stroke(p); line(g, 'M-50 8L-46 32M-31 -20L-34 14M21 -28L16 8M44 -8L43 6M-22 32L-6 26', c2, 4);
  }],
  snowcap: [40, 12, (g, c, c2) => { both(g, new Path2D('M-34 4C-34 -7 -22 -8 -18 -3C-14 -10 0 -10 4 -3C10 -9 24 -8 26 -1C34 -2 35 6 30 8C16 10 -24 10 -34 4Z'), c, 3.4); line(g, 'M-24 5H-8M8 5H22', c2, 2.6); }],
  tailFire: [30, 12, (g, c, c2) => { both(g, new Path2D('M28 -8C10 -11 4 -4 -8 -7C-2 -2 -12 -1 -27 1C-14 3 -8 4 -10 8C2 6 10 11 28 8Z'), c, 3); g.fillStyle = c2; g.fill(new Path2D('M28 -4C14 -5 8 -1 -6 0C6 2 14 5 28 4Z')); }],
  tailCold: [30, 12, (g, c, c2) => { const d = 'M27 -7C14 -9 4 -8 -8 -6M27 0C10 -2 -6 0 -26 1M27 7C16 9 6 8 -2 7M-8 -6C-13 -5 -14 -9 -10 -10'; line(g, d, c2, 7); line(g, d, c, 3.6); }],
  tailWind: [60, 14, (g, c, c2) => { const d = 'M56 -9H8M56 0H-54M56 9H22'; line(g, d, c2, 6.6); line(g, d, c, 3.2); }],
  bite: [24, 24, (g, c) => { // vết ngoạm: hai hàm răng khép lại
    const p = new Path2D('M-16 -4C-10 -16 10 -16 16 -4L10 -8L5 -2L0 -8L-5 -2L-10 -8ZM-16 5C-10 17 10 17 16 5L10 9L5 3L0 9L-5 3L-10 9Z');
    both(g, p, c, 3);
  }],
};

// Màu mẩu vụn khi quái trúng đòn hoặc chết, theo loại.
const GORE = {
  sau: [C.laSang, C.la], kien: [C.son, C.sonDam], chuot: [C.datSang, C.dat], oc: [C.hoeDam, C.datSang], caocao: [C.laSang, C.hoe],
  qua: [C.than, C.thanSang], cua: [C.son, C.sonSang], boxit: [C.la, C.dat], buom: [C.timSang, C.tim], heo: [C.thanSang, C.dat],
  ech: [C.laSang, C.la], caloc: [C.than, C.sonSang], dia: [C.sonDam, C.hong], sauchua: [C.la, C.hoeSang],
  vuasau: [C.laSang, C.hoe], cuachua: [C.son, C.hoe], quachua: [C.than, C.tim], heotinh: [C.than, C.sonDam], trau: [C.than, C.dat],
};

export function createFx() {
  let L = null, u = 1, S = 1, calm = false;
  const stamps = new Map(), texts = new Map();
  const bits = [], freeBits = [], rays = [], rings = [], decals = [], flies = [], marks = [];
  let trauma = 0, rumble = 0, clock = 0, edge = 0;
  const shake = { x: 0, y: 0 };

  function stamp(kind, c = C.la, c2 = INK) {
    const key = kind + c + c2;
    let s = stamps.get(key);
    if (!s) {
      const [hw, hh, draw] = SHAPES[kind], img = document.createElement('canvas');
      img.width = Math.max(1, Math.ceil(hw * 2 * S)); img.height = Math.max(1, Math.ceil(hh * 2 * S));
      const g = img.getContext('2d');
      g.scale(img.width / (hw * 2), img.height / (hh * 2)); g.translate(hw, hh);
      g.lineJoin = g.lineCap = 'round';
      draw(g, c, c2);
      stamps.set(key, (s = { img, hw, hh }));
    }
    return s;
  }

  /** Chữ in khắc: viền mực dày, tô phẳng. px: cỡ chữ theo px CSS. */
  function text(str, px, fill = C.hoeSang, rim = INK) {
    px = Math.round(px);
    const key = `${str}|${px}|${fill}|${rim}`;
    let s = texts.get(key);
    if (!s) {
      if (texts.size > 160) texts.clear();
      const img = document.createElement('canvas'), g = img.getContext('2d'), d = L.dpr, pad = px * 0.24;
      g.font = `${px * d}px ${FONT}`;
      const w = g.measureText(str).width / d + pad * 2, h = px * 1.5;
      img.width = Math.ceil(w * d); img.height = Math.ceil(h * d);
      g.scale(d, d);
      g.font = `${px}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
      g.lineWidth = px * 0.3; g.strokeStyle = rim; g.strokeText(str, w / 2, h / 2 + px * 0.06);
      g.fillStyle = fill; g.fillText(str, w / 2, h / 2 + px * 0.06);
      texts.set(key, (s = { img, hw: w / 2, hh: h / 2, px: true }));
    }
    return s;
  }

  /** Dấu son: ô vuông đỏ mép sứt, chữ khắc trống màu giấy. */
  function seal(lines, px) {
    const key = `seal|${lines.join('/')}|${px | 0}`;
    let s = texts.get(key);
    if (!s) {
      const img = document.createElement('canvas'), g = img.getContext('2d'), d = L.dpr;
      g.font = `${px * d}px ${FONT}`;
      const tw = Math.max(...lines.map((l) => g.measureText(l).width / d)), lh = px * 1.02;
      const w = Math.max(tw + px * 0.95, lh * lines.length + px * 0.7), h = lh * lines.length + px * 0.8, m = px * 0.3;
      img.width = Math.ceil((w + m * 2) * d); img.height = Math.ceil((h + m * 2) * d);
      g.scale(d, d); g.translate(m, m);
      const q = seeded(31), p = new Path2D(), n = 9, j = () => (q() - 0.5) * px * 0.13;
      const side = (x0, y0, x1, y1) => { for (let i = 0; i < n; i++) { const k = i / n; p.lineTo(x0 + (x1 - x0) * k + j(), y0 + (y1 - y0) * k + j()); } };
      p.moveTo(0, 0); side(0, 0, w, 0); side(w, 0, w, h); side(w, h, 0, h); side(0, h, 0, 0); p.closePath();
      g.lineJoin = 'round';
      g.fillStyle = g.strokeStyle = C.sonDam; g.lineWidth = px * 0.24; g.translate(px * 0.05, px * 0.07); g.stroke(p); g.fill(p); g.translate(-px * 0.05, -px * 0.07);
      g.fillStyle = g.strokeStyle = C.son; g.lineWidth = px * 0.14; g.stroke(p); g.fill(p);
      g.strokeStyle = C.diep; g.lineWidth = Math.max(1, px * 0.075); g.strokeRect(px * 0.13, px * 0.13, w - px * 0.26, h - px * 0.26);
      g.fillStyle = C.diep; g.font = `${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      lines.forEach((l, i) => g.fillText(l, w / 2, px * 0.46 + lh * (i + 0.5)));
      // vết mực không ăn giấy
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 22; i++) { g.globalAlpha = 0.35 + q() * 0.4; g.beginPath(); g.arc(q() * w, q() * h, px * (0.02 + q() * 0.04), 0, TAU); g.fill(); }
      texts.set(key, (s = { img, hw: w / 2 + m, hh: h / 2 + m, px: true }));
    }
    return s;
  }

  // ---- phát hiệu ứng ----------------------------------------------------
  const busy = () => bits.length > MAX_BITS * 0.62;
  const count = (n) => Math.max(1, Math.round(n * (calm ? 0.5 : 1) * (busy() ? 0.5 : 1)));

  /** Một mẩu bay. Vận tốc, trọng lực tính theo đơn vị khung nhân vật mỗi giây. */
  function bit(s, x, y, o = {}) {
    if (bits.length >= MAX_BITS) return null;
    const b = freeBits.pop() || {};
    b.s = s; b.x = x; b.y = y; b.vx = (o.vx || 0) * u; b.vy = (o.vy || 0) * u; b.g = (o.g ?? 620) * u; b.drag = o.drag || 0;
    b.rot = o.rot ?? R(0, TAU); b.vr = o.vr ?? R(-9, 9); b.k = (o.size ?? 1) * (s.px ? 1 : u); b.life = o.life ?? R(0.4, 0.65); b.t = -(o.delay || 0);
    b.floor = o.floor ?? Infinity; b.mode = o.mode || 0; b.face = !!o.face; b.sway = o.sway || 0; b.spin = o.spin || 0; b.a = o.a ?? 1; b.hit = null; b.low = !!o.low;
    b.ph = Math.random() * TAU;
    bits.push(b);
    return b;
  }

  /** Bắn n mẩu ra quanh hướng dir (radian), tỏa spread. */
  function spray(kind, colors, n, x, y, o = {}) {
    n = count(n);
    const dir = o.dir ?? -Math.PI / 2, sp = o.spread ?? TAU, [v0, v1] = o.v || [120, 300];
    for (let i = 0; i < n; i++) {
      const a = dir + ((i + 0.5) / n - 0.5) * sp + R(-0.2, 0.2), v = R(v0, v1), c = pick(colors);
      bit(stamp(kind, c, o.c2 || INK), x + R(-1, 1) * (o.r || 4) * u, y + R(-1, 1) * (o.r || 4) * u, {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g, drag: o.drag, size: R(0.8, 1.15) * (o.size || 1), life: o.life ? o.life * R(0.8, 1.2) : undefined,
        floor: o.floor, face: o.face, sway: o.sway, vr: o.vr, delay: o.delay ? R(0, o.delay) : 0, low: o.low,
      });
    }
  }

  /** Răng lược tỏa tròn: các nét ngắn chạy từ r0 ra r1. */
  function comb(x, y, r0, r1, n, color, o = {}) {
    if (rays.length > 60) return;
    rays.push({ x, y, r0: r0 * u, r1: r1 * u, n, color, len: (o.len ?? (r1 - r0) * 0.7) * u, w: (o.w ?? 5) * u, life: o.life ?? 0.28, t: -(o.delay || 0), a0: o.a0 ?? R(0, 1), a1: o.a1 ?? null, sq: o.sq ?? 1, low: !!o.low, ink: o.ink !== false });
  }

  /** Vòng lan mép múi như mây khắc. r tính bằng px. */
  function ring(x, y, r, color, o = {}) {
    if (rings.length > 40) return;
    rings.push({ x, y, r, color, life: o.life ?? 0.42, t: -(o.delay || 0), sq: o.sq ?? 0.5, lobes: o.lobes ?? 11, w: (o.w ?? 9) * u, fill: o.fill || null, low: o.low !== false });
  }

  function decal(x, y, color, size = 1, life = 3.6, kind) {
    if (decals.length >= MAX_DECALS) decals.shift();
    decals.push({ s: stamp(kind || pick(['pool', 'poolB']), color), x, y, k: size * u, life, t: 0, flip: Math.random() < 0.5 ? -1 : 1 });
  }

  /** Hình nổi tại chỗ: mode 1 bung rồi co, 2 chữ nhảy lên, 3 đóng dấu, 4 nở như mây, 5 đứng yên rồi mờ. */
  const pop = (s, x, y, o = {}) => bit(s, x, y, { g: 0, vr: 0, rot: 0, life: 0.24, mode: 1, ...o });
  const puff = (x, y, n, c = C.giay, o = {}) => {
    n = count(n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R(-0.4, 0.4), v = R(60, 130) * (o.v || 1);
      bit(stamp(o.kind || 'puff', c, o.c2 || C.datSang), x + Math.cos(a) * 8 * u, y + Math.sin(a) * 4 * u, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat ?? 0.5) - (o.up ?? 20), g: o.g ?? -20, drag: 4, rot: R(-0.3, 0.3), vr: R(-1.2, 1.2), size: R(0.6, 1) * (o.size || 1), life: R(0.35, 0.6) * (o.life || 1), mode: 4, low: o.low, delay: o.delay || 0 });
    }
  };
  function word(str, x, y, px, fill, o = {}) {
    return bit(text(str, px, fill, o.rim), x, y, { g: 0, vy: o.vy ?? -46, vr: 0, rot: o.rot ?? R(-0.12, 0.12), life: o.life ?? 0.85, mode: 2, delay: o.delay });
  }
  const jolt = (v) => { if (!calm) trauma = Math.min(1, Math.max(trauma, v)); };

  // ---- các đòn cụ thể ---------------------------------------------------
  /** Vết trúng đòn theo loại cây. big: đòn nặng hoặc cấp cao. */
  function impact(art, x, y, floor, big = 1) {
    const o = { floor, r: 3 };
    switch (art) {
      case 'ot':
        pop(stamp('bang', C.son, C.hoeSang), x, y, { size: 0.72 * big, rot: R(-0.5, 0.5), life: 0.2 });
        spray('flame', [C.son, C.hoe], 2, x, y, { ...o, c2: C.hoeSang, dir: -0.3, spread: 2.4, v: [90, 220], g: 260, size: 0.62 * big, life: 0.36, vr: 2 });
        spray('seed', [C.hoeSang], 2, x, y, { ...o, dir: -0.6, spread: 2, v: [130, 280] });
        break;
      case 'bacha':
        pop(stamp('bangIce', C.bang, C.diep), x, y, { size: 0.9 * big, rot: R(0, 1), life: 0.22 });
        spray('shard', [C.bang, C.diep], 3, x, y, { ...o, c2: C.bangDam, v: [110, 240], size: 0.66 * big, life: 0.42 });
        if (Math.random() < 0.5) spray('leaf', [C.laSang], 1, x, y, { ...o, c2: C.laDam, dir: -1, spread: 1, v: [90, 170], g: 260, sway: 1, size: 0.7 });
        break;
      case 'tre':
        comb(x, y, 8, 46 * big, 7, C.hoeSang, { a0: -0.75, a1: 0.75, life: 0.24, w: 5 });
        spray('splinter', [C.laSang, C.hoeSang], 3, x, y, { ...o, c2: C.laDam, dir: 0, spread: 1.5, v: [180, 360], size: 0.72, face: true, life: 0.36 });
        break;
      case 'khom':
        pop(stamp('bang', C.hoeSang, C.diep), x, y, { size: 0.86 * big, rot: R(0, 1), life: 0.22 });
        spray('chip', [C.hoe, C.la], 3, x, y, { ...o, c2: C.hoeDam, spread: 3.4, v: [130, 300], size: 0.72 });
        break;
      case 'thanhlong':
        pop(stamp('bang', C.hong, C.hoeSang), x, y, { size: 0.62 * big, rot: R(0, 1), life: 0.22 });
        spray('flame', [C.son, C.hong], 2, x, y, { ...o, c2: C.hoeSang, dir: -0.6, spread: 2, v: [80, 190], g: -60, size: 0.6 * big, life: 0.36, vr: 2 });
        break;
      case 'chanh':
        pop(stamp(pick(['splat', 'splatB']), C.laSang, C.hoeSang), x, y, { size: 0.55 * big, rot: R(0, 6), life: 0.26 });
        spray('drop', [C.laSang, C.hoeSang], 2, x, y, { ...o, c2: C.diep, v: [90, 210], size: 0.62, face: true, life: 0.36 });
        break;
      case 'mit':
        pop(stamp('bang', C.hoe, C.diep), x, y, { size: 1.05 * big, rot: R(0, 1), life: 0.26 });
        spray('petal', [C.hoe, C.hoeSang], 5, x, y, { ...o, c2: C.hoeDam, dir: -Math.PI / 2, spread: 3.4, v: [160, 330], size: 0.95 });
        break;
      case 'dua':
        pop(stamp('bang', C.diep, C.bang), x, y, { size: 1.15 * big, rot: R(0, 1), life: 0.26 });
        spray('chip', [C.dat, C.datSang], 4, x, y, { ...o, c2: C.datDam, spread: 3.6, v: [150, 330], size: 0.95 });
        spray('drop', [C.diep, C.bang], 5, x, y, { ...o, c2: C.bangDam, spread: 4, v: [130, 300], size: 0.75, face: true });
        break;
      case 'macco':
        comb(x, y, 4, 24, 5, C.hong, { a0: -2.5, a1: -0.6, life: 0.2, w: 4 });
        if (Math.random() < 0.6) spray('thorn', [C.laSang, C.hong], 1, x, y, { ...o, c2: C.laDam, dir: -Math.PI / 2, spread: 1.4, v: [120, 200], size: 0.6, life: 0.32 });
        break;
      case 'saurieng':
        comb(x, y, 6, 30, 6, C.hoeSang, { a0: -0.9, a1: 0.9, life: 0.2 });
        spray('thorn', [C.la, C.hoe], 2, x, y, { ...o, c2: C.laDam, dir: -0.4, spread: 1.6, v: [130, 240], size: 0.66, life: 0.36 });
        break;
      case 'trau':
        pop(stamp('bang', C.hoeSang, C.diep), x, y, { size: 1.4, rot: R(0, 1), life: 0.3 });
        comb(x, y, 16, 70, 10, C.diep, { life: 0.3, w: 6 });
        break;
      default:
        pop(stamp(pick(['splat', 'splatB']), INK), x, y, { size: 0.5 * big, rot: R(0, 6), life: 0.2 });
        comb(x, y, 8, 28, 6, C.diep, { life: 0.2 });
    }
  }

  function crit(x, y, dmg) {
    comb(x, y, 14, 58, 11, C.hoeSang, { life: 0.34, w: 6 });
    word(String(Math.round(dmg)), x, y - 26 * u, Math.max(22, 40 * u), C.hoeSang, { life: 0.9, rim: C.sonDam });
  }

  function splash(x, y, r, art, floor) {
    const col = { ot: C.sonSang, mit: C.hoe, dua: C.diep }[art] || C.hoeSang;
    ring(x, floor, r, col, { life: 0.44, w: 10, sq: 0.46 });
    comb(x, floor - 8 * u, r / u * 0.35, r / u * 1.02, 13, col, { life: 0.34, w: 5.5, sq: 0.62, len: r / u * 0.34 });
    if (art === 'ot') {
      spray('flame', [C.son, C.hoe], 6, x, floor - 10 * u, { c2: C.hoeSang, dir: -Math.PI / 2, spread: 3, v: [120, 260], g: 420, vr: 1, life: 0.42, floor });
      decal(x, floor, 'rgba(42,26,20,.42)', 1, 2.4);
    } else if (art === 'mit') {
      puff(x, floor - 6 * u, 5, C.hoeSang, { c2: C.hoeDam, v: 1.4 });
      spray('petal', [C.hoe, C.hoeSang], 5, x, floor - 14 * u, { c2: C.hoeDam, dir: -Math.PI / 2, spread: 2.6, v: [180, 340], floor });
    } else puff(x, floor - 6 * u, 5, C.diep, { c2: C.bangDam, v: 1.4 });
  }

  const freezeIn = (x, y, h) => { spray('snow', [C.diep, C.bang], 6, x, y - h * 0.5, { g: 60, v: [60, 150], drag: 2, life: 0.6 }); comb(x, y - h * 0.5, 18, 50, 9, C.bang, { life: 0.3 }); };
  const shatter = (x, y, h) => { spray('shard', [C.bang, C.diep, C.chamSang], 9, x, y - h * 0.5, { c2: C.bangDam, r: 18, spread: TAU, v: [130, 300], floor: y, life: 0.6 }); comb(x, y - h * 0.5, 20, 58, 9, C.diep, { life: 0.26 }); };

  function dust(x, y, n = 3, o = {}) { puff(x, y, n, o.c || C.giay, { c2: C.datSang, low: true, ...o }); }

  function plant(x, y, water) {
    if (water) { ring(x, y, 46 * u, C.diep, { sq: 0.36, w: 5, life: 0.5 }); spray('drop', [C.bang, C.diep], 6, x, y, { c2: C.bangDam, dir: -Math.PI / 2, spread: 2.2, v: [140, 260], floor: y, face: true }); return; }
    dust(x, y, 6, { v: 1.5, size: 1.05 });
    spray('clod', [C.dat, C.datSang], 6, x, y - 4 * u, { c2: C.datDam, dir: -Math.PI / 2, spread: 2.4, v: [140, 280], floor: y, life: 0.5 });
    spray('leaf', [C.laSang, C.la], 2, x, y - 40 * u, { c2: C.laDam, dir: -Math.PI / 2, spread: 2, v: [80, 160], g: 240, sway: 1.4, life: 0.8 });
  }

  function upgrade(x, y, level, name, branch) {
    const c = branch === 'b' ? [C.bang, C.laSang, C.diep] : [C.hoeSang, C.son, C.diep], h = 60 * u;
    ring(x, y, 78 * u, C.hoeSang, { sq: 0.42, w: 9, life: 0.5 });
    comb(x, y - h * 0.9, 34, 92, 14, C.hoeSang, { life: 0.46, w: 7 });
    comb(x, y - h * 0.9, 24, 66, 14, C.son, { life: 0.4, w: 5, delay: 0.07, a0: 0.22 });
    spray('leaf', [C.laSang, C.la, C.hoe], 7, x, y - h * 0.5, { c2: C.laDam, dir: -Math.PI / 2, spread: 3.6, v: [150, 310], g: 300, sway: 1.6, life: 0.95 });
    if (level >= 3) spray('petal', c, 9, x, y - h * 0.7, { c2: C.sonDam, dir: -Math.PI / 2, spread: 4, v: [180, 380], g: 320, sway: 1.2, life: 1.05 });
    const px = Math.max(level >= 3 ? 13 : 15, (level >= 3 ? 23 : 26) * u);
    const words = level >= 3 && name ? split(name) : [`CẤP ${level}`];
    const top = Math.max(y - 146 * u, px * 1.9);
    const sx = clamp(x, px * 2.6, L.w - px * 2.6);
    bit(seal(words, px), sx, top, { g: 0, vr: 0, rot: -0.12, life: level >= 3 ? 1.5 : 1.05, mode: 3, delay: 0.1 });
  }

  // Tên nhánh dài thì ngắt hai dòng cho dấu gần vuông.
  function split(name) {
    const w = name.toUpperCase().split(' ');
    if (w.length < 2) return w;
    let best = null;
    for (let i = 1; i < w.length; i++) {
      const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length);
      if (!best || m < best.m) best = { m, r: [a, b] };
    }
    return best.r;
  }

  function armorBreak(x, y, floor, id) {
    const c = id === 'oc' ? [C.hoeDam, C.datSang, C.dat] : [C.son, C.sonSang, C.sonDam];
    pop(stamp('bang', C.diep, C.hoeSang), x, y, { size: 1.15, life: 0.26 });
    comb(x, y, 20, 74, 11, C.diep, { life: 0.34, w: 6.5 });
    spray('chip', c, 9, x, y, { spread: 4.4, v: [170, 380], floor, size: 1.25, life: 0.75 });
    word('Vỡ!', x, y - 34 * u, Math.max(18, 32 * u), C.diep, { life: 0.8 });
    jolt(0.32);
  }

  function block(x, y) {
    comb(x, y, 6, 30, 5, C.diep, { a0: Math.PI - 0.9, a1: Math.PI + 0.9, life: 0.18, w: 4.5 });
    pop(stamp('bangIce', C.diep, C.giay), x, y, { size: 0.5, rot: R(0, 1), life: 0.14 });
  }

  function boom(x, y, r, floor) {
    ring(x, floor, r, C.son, { life: 0.42, w: 11, sq: 0.48 });
    pop(stamp('bang', C.son, C.hoeSang), x, y, { size: 1.7, rot: R(0, 1), life: 0.3 });
    spray('paper', [C.son, C.sonSang, C.hoeSang], 14, x, y, { spread: TAU, v: [160, 420], g: 420, drag: 1.6, sway: 1.2, life: 0.95 });
    puff(x, y, 4, C.diep, { v: 1.5, delay: 0.05 });
    word('Đùng!', x, y - 44 * u, Math.max(18, 30 * u), C.hoeSang, { rim: C.sonDam, life: 0.7 });
    jolt(0.3);
  }

  /** Quái tan thành mây mực rồi để lại vệt trên đất. size 1 là quái thường. */
  function inkPop(id, x, y, floor, size = 1, o = {}) {
    const c = GORE[id] || [C.than, C.thanSang], h = floor - y;
    const n = count(6);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R(-0.3, 0.3), v = R(110, 190) * size;
      bit(stamp('ink', INK, o.pale || C.giay), x + Math.cos(a) * 9 * u, y + Math.sin(a) * 9 * u, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 24, g: -40, drag: 5, rot: R(-0.4, 0.4), vr: R(-1.5, 1.5), size: R(0.85, 1.25) * size, life: R(0.36, 0.52), mode: 4 });
    }
    bit(stamp('ink', INK, C.giay), x, y, { g: 0, rot: 0, vr: 0.6, size: 1.7 * size, life: 0.34, mode: 4 });
    comb(x, y, 24 * size, 66 * size, 9, c[0], { life: 0.32, w: 6 });
    spray(o.kind || 'chip', c, 5 * size, x, y, { floor, spread: 4.4, dir: -Math.PI / 2, v: [140, 320], size: 0.85, life: 0.6 });
    if (h < 90 * u || o.decal) decal(x, floor, 'rgba(42,26,20,.5)', 0.85 * size);
  }

  function coins(n, x, y, floor) {
    const m = Math.min(n > 30 ? 9 : n > 5 ? 3 : 1, calm ? 3 : 9);
    for (let i = 0; i < m; i++) bit(stamp('coin', C.hoe, C.hoeDam), x + R(-6, 6) * u, y, { vx: R(-70, 70) * (m > 3 ? 2 : 1), vy: R(-330, -230), g: 760, rot: R(-0.3, 0.3), vr: 0, spin: R(9, 14), size: 0.95, floor, life: R(0.75, 0.95) });
    word('+' + n, x + 10 * u, y - 14 * u, Math.max(14, 22 * u), C.hoeSang, { life: 0.8, delay: 0.08, vy: -40, rot: 0 });
  }

  const heal = (x, y, foe) => bit(stamp('plus', foe ? C.timSang : C.laSang), x + R(-18, 18) * u, y - R(20, 70) * u, { g: 0, vy: -46, vr: 0, rot: 0, size: R(0.7, 1), life: 0.7, sway: 0.7 });

  /** Nắng bay về đồng hồ. s: ảnh hoặc hàm vẽ do bảng đưa vào. */
  function fly(x0, y0, x1, y1, amount, draw) {
    flies.push({ x0, y0, x1, y1, cx: (x0 + x1) / 2 + (y1 - y0) * 0.18, cy: Math.min(y0, y1) - 40 * u - Math.abs(x1 - x0) * 0.06, t: 0, life: clamp(Math.hypot(x1 - x0, y1 - y0) / (1500 * Math.max(0.5, u)), 0.42, 0.72), amount, draw, puffs: 0 });
    comb(x0, y0, 16, 46, 9, C.hoeSang, { life: 0.24 });
    word('+' + amount, x0, y0 - 14 * u, Math.max(16, 26 * u), C.hoeSang, { life: 0.7 });
  }

  /** Vết in tức thời nằm lại một lúc trên sân (vuốt càng, vệt bổ nhào). */
  function mark(draw, life, low = true) { marks.push({ draw, life, t: 0, low }); }

  // ---- nhịp thời gian ----------------------------------------------------
  function update(dt, isCalm) {
    calm = !!isCalm; clock += dt;
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.t += dt;
      if (b.t < 0) continue;
      if (b.t >= b.life) { bits[i] = bits[bits.length - 1]; bits.pop(); if (freeBits.length < MAX_BITS) freeBits.push(b); continue; }
      b.vy += b.g * dt;
      if (b.drag) { const q = Math.max(0, 1 - b.drag * dt); b.vx *= q; b.vy *= q; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
      if (b.sway) b.x += Math.sin(b.ph + b.t * 7) * b.sway * 34 * u * dt;
      if (b.y > b.floor && b.vy > 0) { b.y = b.floor; b.vy *= -0.38; b.vx *= 0.6; b.vr *= 0.4; if (Math.abs(b.vy) < 40 * u) { b.vy = 0; b.g = 0; b.vr = 0; b.vx = 0; } }
      if (b.mode === 3 && !b.hit && b.t > 0.14) {
        b.hit = true; jolt(0.2);
        spray('drop', [C.son, C.sonDam], 6, b.x, b.y, { c2: C.sonSang, r: 26, v: [150, 280], face: true, size: 0.75, life: 0.4 });
      }
    }
    for (const list of [rays, rings, decals, marks]) for (let i = list.length - 1; i >= 0; i--) { list[i].t += dt; if (list[i].t >= list[i].life) list.splice(i, 1); }
    for (let i = flies.length - 1; i >= 0; i--) {
      const f = flies[i];
      f.t += dt;
      const k = f.t / f.life;
      if (k >= 1) { flies.splice(i, 1); comb(f.x1, f.y1, 14, 40, 9, C.hoeSang, { life: 0.26 }); continue; }
      if (k * 9 > f.puffs) { f.puffs++; const p = at(f, k); bit(stamp('seed', C.hoeSang), p[0], p[1], { g: 90, vr: 0, life: 0.34, size: 1.1 }); }
    }
    trauma = Math.max(0, trauma - dt * 1.7);
    rumble = Math.max(0, rumble - dt);
    edge = Math.max(0, edge - dt * 1.3);
    const a = calm ? 0 : (trauma * trauma * 15 + (rumble > 0 ? 2.4 * Math.min(1, rumble * 2) : 0)) * clamp(u, 0.45, 1.1);
    shake.x = a * Math.sin(clock * 71 + 1.3) * Math.cos(clock * 23);
    shake.y = a * 0.8 * Math.sin(clock * 83 + 0.4) * Math.cos(clock * 31);
  }

  const at = (f, k) => { const e = k * k * (1.6 - 0.6 * k), q = 1 - e; return [q * q * f.x0 + 2 * q * e * f.cx + e * e * f.x1, q * q * f.y0 + 2 * q * e * f.cy + e * e * f.y1]; };

  // ---- vẽ -----------------------------------------------------------------
  function drawBit(g, b, d, ox, oy) {
    const k = b.t / b.life;
    let sx = b.k, sy, a = b.a;
    switch (b.mode) {
      case 1: sx *= k < 0.4 ? 0.45 + 0.65 * back(k / 0.4) : k < 0.6 ? 1.1 : 1.1 * (1 - (k - 0.6) / 0.4); break;
      case 2: { const q = b.t / 0.16; sx *= q < 1 ? 0.3 + 0.7 * back(q) : 1; if (k > 0.78) a *= (1 - k) / 0.22; break; }
      case 3: { const q = clamp(b.t / 0.14); sx *= q < 1 ? 2.5 - 1.6 * q * q : b.t < 0.22 ? 0.9 + ((b.t - 0.14) / 0.08) * 0.1 : 1; a *= q < 1 ? 0.35 + 0.65 * q : k > 0.82 ? (1 - k) / 0.18 : 1; break; }
      case 4: sx *= k < 0.35 ? 0.35 + 0.75 * out(k / 0.35) : 1.1 * (1 - ((k - 0.35) / 0.65) ** 2); break;
      default: sx *= k < 0.1 ? 0.5 + 5 * k : k > 0.72 ? (1 - k) / 0.28 : 1;
    }
    if (sx <= 0.01 || a <= 0.01) return;
    sy = sx;
    if (b.spin) sx *= Math.cos(b.t * b.spin) || 0.05;
    const r = b.face ? Math.atan2(b.vy, b.vx) + Math.PI / 2 * (b.s.hh > b.s.hw ? 1 : 0) : b.rot;
    const co = Math.cos(r) * d, si = Math.sin(r) * d;
    g.globalAlpha = a;
    g.setTransform(co * sx, si * sx, -si * sy, co * sy, (b.x + ox) * d, (b.y + oy) * d);
    g.drawImage(b.s.img, -b.s.hw, -b.s.hh, b.s.hw * 2, b.s.hh * 2);
  }

  function drawRays(g, low) {
    for (const r of rays) {
      if (r.low !== low || r.t < 0) continue;
      const k = r.t / r.life, e = out(k), q0 = r.r0 + (r.r1 - r.r0) * e, q1 = q0 + r.len * (1 - k) * Math.min(1, k * 5 + 0.25);
      const w = r.w * (1 - k * k);
      if (w < 0.3) continue;
      g.beginPath();
      for (let i = 0; i < r.n; i++) {
        const a = r.a1 === null ? r.a0 + (i / r.n) * TAU : r.a0 + ((r.a1 - r.a0) * i) / Math.max(1, r.n - 1);
        const c = Math.cos(a), s = Math.sin(a) * r.sq, z = i % 2 ? 0.82 : 1;
        g.moveTo(r.x + c * q0 * z, r.y + s * q0 * z); g.lineTo(r.x + c * q1 * z, r.y + s * q1 * z);
      }
      g.globalAlpha = 1;
      if (r.ink) { g.strokeStyle = INK; g.lineWidth = w + Math.min(4.4 * u, w * 1.1); g.stroke(); }
      g.strokeStyle = r.color; g.lineWidth = w; g.stroke();
    }
  }

  function drawRings(g, low) {
    for (const r of rings) {
      if (r.low !== low || r.t < 0) continue;
      const k = r.t / r.life, e = out(k), q = r.r * (0.25 + 0.75 * e), w = r.w * (1 - k * k), n = r.lobes;
      if (w < 0.3) continue;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, am = (a0 + a1) / 2;
        const x0 = r.x + Math.cos(a0) * q, y0 = r.y + Math.sin(a0) * q * r.sq;
        if (!i) g.moveTo(x0, y0);
        g.quadraticCurveTo(r.x + Math.cos(am) * q * 1.2, r.y + Math.sin(am) * q * 1.2 * r.sq, r.x + Math.cos(a1) * q, r.y + Math.sin(a1) * q * r.sq);
      }
      g.closePath();
      g.globalAlpha = 0.26 * (1 - k); g.fillStyle = r.fill || r.color; g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = INK; g.lineWidth = w + Math.min(4 * u, w * 0.9); g.stroke();
      g.strokeStyle = r.color; g.lineWidth = w; g.stroke();
    }
  }

  /** low = true: lớp dưới chân nhân vật; false: lớp trên cùng. ox, oy: độ rung của khung nhìn. */
  function draw(g, low) {
    const d = L.dpr, ox = shake.x, oy = shake.y;
    g.save();
    g.lineCap = g.lineJoin = 'round';
    if (low) for (const q of decals) {
      const k = q.t / q.life, s = q.k * (q.t < 0.12 ? 0.5 + 0.5 * back(q.t / 0.12) : 1);
      g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
      g.setTransform(s * d * q.flip, 0, 0, s * d, (q.x + ox) * d, (q.y + oy) * d);
      g.drawImage(q.s.img, -q.s.hw, -q.s.hh, q.s.hw * 2, q.s.hh * 2);
    }
    g.setTransform(d, 0, 0, d, ox * d, oy * d);
    for (const m of marks) if (m.low === low) { g.save(); m.draw(g, m.t / m.life); g.restore(); }
    drawRings(g, low); drawRays(g, low);
    for (const b of bits) if (b.t >= 0 && b.low === low) drawBit(g, b, d, ox, oy);
    if (!low) for (const f of flies) {
      const k = f.t / f.life, [x, y] = at(f, k);
      g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1;
      f.draw(g, x, y, 1 - 0.45 * k);
    }
    g.restore();
  }

  /** Viền mực đỏ khi quái lọt nhà. */
  function drawEdge(g) {
    if (edge <= 0 || !L) return;
    const n = 9, w = L.w, h = L.h, m = Math.min(w, h) * 0.09 * Math.min(1, edge * 1.6);
    g.save(); g.fillStyle = C.sonDam; g.globalAlpha = Math.min(0.85, edge * 1.2);
    g.beginPath(); g.rect(0, 0, w, h);
    // khung trong lượn múi, tô phần giữa hai đường
    g.moveTo(m, m);
    const side = (x0, y0, x1, y1, nx, ny) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n, b = (i + 1) / n, z = i % 2 ? -0.5 : 0.7; g.quadraticCurveTo(x0 + (x1 - x0) * a + nx * m * z, y0 + (y1 - y0) * a + ny * m * z, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b); } };
    side(m, m, m, h - m, 1, 0); side(m, h - m, w - m, h - m, 0, -1); side(w - m, h - m, w - m, m, -1, 0); side(w - m, m, m, m, 0, 1);
    g.fill('evenodd'); g.restore();
  }

  return {
    shake, stamp, bit, spray, comb, ring, decal, pop, puff, word, jolt, impact, crit, splash, freezeIn, shatter, dust, plant, upgrade, armorBreak, block, boom, inkPop, coins, heal, fly, mark,
    update, draw, drawEdge, gore: (id) => GORE[id] || [C.than, C.thanSang],
    rumble: (s) => { rumble = Math.max(rumble, s); },
    breach: () => { edge = 1; jolt(0.8); },
    get load() { return bits.length; },
    resize(layout) { L = layout; u = layout.unit; S = Math.min(4, Math.max(1, u * layout.dpr * 1.25)); stamps.clear(); texts.clear(); bits.length = rays.length = rings.length = decals.length = flies.length = marks.length = 0; },
    // Chữ in trước khi phông tải xong sẽ sai dáng, nên bỏ đi in lại.
    refont() { texts.clear(); },
    clear() { bits.length = rays.length = rings.length = decals.length = flies.length = marks.length = 0; trauma = rumble = edge = 0; },
  };
}
