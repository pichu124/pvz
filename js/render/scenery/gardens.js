// Năm khu vườn, mỗi khu một giờ trong ngày.
// ground: tranh tĩnh. strip: dải đồi, nhà, rào ở chân trời, vẽ riêng để mây trôi được phía sau.
import { COLS } from '../../data/field.js';
import { C, TAU, brickYard, clamp, cloudDrift, inkLine, karst, mounds, rng, shadow, show, skyBands, sprite, stamp, sun } from './kit.js';
import { P as path, sheet, toward, woodgrain } from './print.js';
import * as P from './props.js';

const right = (L) => L.x0 + 9 * L.cellW, under = (L) => L.y0 + 5 * L.cellH;
const R = (L) => L.w - right(L), B = (L) => L.h - under(L);
/** Tỉ lệ đồ vật ở chân trời: theo chiều cao dải trời, không to hơn nhân vật. */
const far = (L, units, k = 1) => clamp((L.y0 * k) / units, 0.12, L.unit * 1.3);
/** Nhà ở mép trái: ngang thì lùi hẳn vào lề, dọc thì đứng trên đường chân trời. */
function homeSpot(L, height, half) {
  const H = L.y0;
  if (!L.portrait && H < L.cellH * 1.2 && L.x0 > 60) {
    const base = H + Math.min(L.cellH * 0.34, L.x0 * 0.4), s = (base - Math.max(3, H * 0.06)) / height;
    return { s, x: L.x0 - 9 - half * s, y: base };
  }
  const s = Math.min((H * 0.84) / height, (L.w * 0.44) / (half * 2), L.unit * 1.7);
  return { s, x: half * s * 0.62, y: H - Math.max(3, H * 0.05) };
}
function bushes(g, L, parts, wide, s, r, tone) {
  // bụi ở mép phải, chỗ quái chui ra; chỉ nằm trong lề
  const room = R(L); if (room < 16) return;
  for (let row = 0; row < 5; row++) { const q = s * r.in(0.8, 1.1); stamp(g, parts[row % parts.length], L.w - room * 0.12, L.y0 + (row + 0.2 + r.in(0, 0.2)) * L.cellH, Math.min(q, (room * 0.86) / wide), { tone }); }
}
/** Chỗ trống dưới sân (khổ dọc hoặc màn cao): rải đồ theo bề ngang. */
function alongBottom(L, r, gap, fn) {
  const b = B(L); if (b < 40) return; // hẹp quá thì đồ bé tí, để trống đẹp hơn
  const s = Math.min(L.unit * 1.1, b / 74);
  if (b > 90 * L.unit) for (let x = r.in(0, 60) * s, i = 2; x < L.w; x += gap * 1.7 * s * r.in(0.8, 1.2), i++) fn(x, under(L) + b * r.in(0.46, 0.56), s * 0.72, i);
  for (let x = gap * s * r.in(0.2, 0.7), i = 0; x < L.w; x += gap * s * r.in(0.8, 1.25), i++) fn(x, L.h - b * r.in(0.02, 0.2), s, i);
}

const DAY_DRY = { dry: '#cfa66f', dryDark: '#b98c58', dryLight: '#dfbd88', dryLine: '#97693f' };

// ================= Vườn Nhà: nắng sớm =================
const vuon = {
  tiles: { a: '#b6d277', b: '#9cbd5b', seam: '#8fb053', lip: '#87a84d', light: '#cfe39a', tuft: '#6d9640', edge: '#8a5f38', line: '#3f3a1c', blossom: C.diep, core: C.hoe, bank: C.dat, water: '#4f8fb0', deep: '#35708f', wave: '#7fb4cb', foam: '#d5ece8', ...DAY_DRY },
  sky(g, L, r) {
    const H = L.horizon;
    skyBands(g, L.w, 0, L.y0, ['#ffd98a', '#ffe5a6', '#fff0c6', '#fff6dc'], r);
    woodgrain(g, 0, 0, L.w, H, 'rgba(216,138,46,.22)', r, Math.round(L.w / 26));
    const q = clamp(H * 0.24, 9, L.unit * 62);
    sun(g, L.w * 0.7, Math.max(q * 1.05, H * 0.36), q, C.sonSang, '#ffd06a', C.hoeDam);
  },
  strip(g, L, r) {
    const { w, horizon: hz, y0: H } = L, tall = Math.min(hz, L.unit * 190);
    mounds(g, w, hz + 2, tall * 0.62, 5, '#a9cfb4', '#8dbca0', r, { lw: 1.4 });
    mounds(g, w, hz + 2, tall * 0.4, 7, '#8fc07c', '#74a968', r, { lw: 1.4, line: '#5d8f52' });
    // xóm xa: nóc ngói nhỏ giữa lùm tre
    const vs = far(L, 210), tn = toward('#a9cf96', 0.42);
    for (const [x, s] of [[0.44, 0.34], [0.56, 0.28], [0.9, 0.36]]) stamp(g, P.house(false), w * x, hz + 1, vs * s, { tone: tn, min: 0.7 });
    for (let x = w * 0.3, i = 0; x < w + 30; x += r.in(34, 74) * vs * 1.5, i++) stamp(g, P.foliage(20 + i, 70, 34, i % 3 ? '#78b05c' : '#8fc067', '#5c9348', '#4a7a3c', 5), x, hz + 2, vs * r.in(0.6, 1), { min: 0.8 });
    g.fillStyle = '#9dbf5a'; g.fillRect(0, hz, w, H - hz + 2);
    g.fillStyle = '#8bae4c'; g.fillRect(0, H - (H - hz) * 0.36, w, (H - hz) * 0.36 + 2);
    const s = far(L, 268), base = H - Math.max(3, (H - hz) * 0.32);
    this.palms(L).forEach(([x, k]) => stamp(g, P.arecaTrunk(), x, base, s * k));
    stamp(g, P.banana(), w * 0.8, base, far(L, 170) * 0.98);
    stamp(g, P.strawStack(), w * 0.66, base + 1, far(L, 170));
    // hàng rào tre suốt chân trời
    const fh = clamp(H * 0.36, 11, L.unit * 58), fs = fh / 50, from = L.portrait ? w * 0.3 : L.x0 + 4;
    stamp(g, P.fence((w - from) / fs + 20, 50, 5), from, H - 2, fs);
    const spot = homeSpot(L, 172, 152);
    shadow(g, spot.x + 6, spot.y, 146 * spot.s, 7 * spot.s);
    stamp(g, P.house(false), spot.x, spot.y, spot.s, { min: 1.2 });
    if (spot.s > 0.3 && !L.portrait) stamp(g, P.pot(C.hoe, C.son), spot.x + 104 * spot.s, spot.y + 5 * spot.s, spot.s * 0.9);
  },
  palms: (L) => (L.portrait ? [[L.w * 0.5, 0.94], [L.w * 0.58, 0.8], [L.w * 0.94, 0.9]] : [[L.x0 + L.cellW * 0.7, 0.96], [L.x0 + L.cellW * 1.15, 0.8], [L.w * 0.5, 0.72], [L.w * 0.93, 0.98], [L.w * 0.965, 0.76]]),
  ground(g, L, r) {
    const { w, h, y0, x0, unit: u } = L;
    g.fillStyle = '#93b551'; g.fillRect(0, y0 - 2, w, h - y0 + 2);
    woodgrain(g, right(L), y0, R(L) + 40, h - y0, '#a9c969', r, 30);
    brickYard(g, 0, L.horizon, x0 - 7, h - L.horizon, u, '#e0ab7c', '#c28654', '#edc296', r);
    g.fillStyle = '#c99a63'; g.fillRect(x0 - 8, y0 - 4, 4, h); inkLine(g, `M${x0 - 8} ${y0 - 4}V${h}`, 1.8, '#6d4526');
    // lối quái vào: đất mòn dấu chân
    g.fillStyle = '#c9a76a'; g.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(right(L) + R(L) * 0.6, L.py(i) - 2, R(L) * 0.7, L.cellH * 0.13, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  },
  after(g, L, r) {
    bushes(g, L, [P.foliage(3, 80, 44, C.la, C.laDam), P.foliage(6, 70, 40, C.laSang, C.la), P.flowerTuft(C.son, C.hoe)], 90, L.unit * 0.62, r);
    alongBottom(L, r, 100, (x, y, s, i) => stamp(g, [P.foliage(5, 86, 40, C.la, C.laDam), P.flowerTuft(C.hoe, C.son), P.pot(C.son, C.hoeSang), P.flowerTuft(C.hong, C.hoe), P.jar()][i % 5], x, y, s));
  },
  assets(L, scale) {
    const s = far(L, 268), hs = clamp(L.unit * 0.42, 0.26, 0.6), box = [-44, -74, 40, 3];
    const kinds = [P.hen(C.hoe, C.hoeDam, C.cham), P.hen(C.sonSang, C.son, C.than), P.hen(C.diep, C.giay, C.cham)];
    return {
      crown: sprite(P.arecaCrown(), s, scale, [-104, -92, 104, 74]),
      clouds: cloudDrift(L, scale, [{ i: 0, x: 0.3, y: 0.5, s: 0.36, v: 3 }, { i: 2, x: 0.62, y: 0.3, s: 0.28, v: 2 }, { i: 1, x: 0.92, y: 0.62, s: 0.3, v: 3.4 }], C.diep, '#f0b872', '#b98446'),
      hens: kinds.map((k) => ({ body: sprite(k.body, hs, scale, box), legs: sprite(k.legs, hs, scale, box) })),
      chick: { body: sprite(P.chick.body, hs, scale, [-14, -28, 22, 2]), legs: sprite(P.chick.legs, hs, scale, [-6, -8, 8, 3]) },
      fly: sprite(P.dragonfly.body, L.unit * 0.55, scale, [-22, -6, 18, 6]), wing: sprite(P.dragonfly.wings, L.unit * 0.55, scale, [-16, -28, 16, 4]),
    };
  },
  back(g, L, A, t, calm) {
    A.clouds(g, calm ? 0 : t); A.strip(g);
    const s = far(L, 268), base = L.y0 - Math.max(3, (L.y0 - L.horizon) * 0.32);
    this.palms(L).forEach(([x, k], i) => show(g, A.crown, x, base - 206 * s * k, calm ? 0 : 0.045 * Math.sin(t * 1.1 + i * 1.9), k, k));
    // gà mổ thóc: đi vài bước, dừng, mổ
    const hs = clamp(L.unit * 0.42, 0.26, 0.6), y = L.y0 - 3, z = L.portrait;
    const flock = [[z ? 0.46 : 0.3, 0, 9.1], [z ? 0.72 : 0.42, 1, 11.3], [z ? 0.86 : 0.78, 2, 13.7]];
    flock.forEach(([x, k, T], i) => {
      const p = ((calm ? 0 : t) + i * 3.7) % (T * 2), dir = p < T ? 1 : -1, q = p % T, go = clamp((q - T * 0.55) / (T * 0.45)), span = 46 * L.unit;
      const X = L.w * x + (dir > 0 ? go : 1 - go) * span, walk = go > 0 && go < 1, peck = walk ? 0 : Math.max(0, Math.sin(q * 5.2)) ** 2 * (Math.sin(q * 1.1) > -0.2 ? 1 : 0);
      if (i === 1) for (const d of [44, 64]) { const x2 = X - dir * d * hs, up = walk ? Math.abs(Math.sin(t * 12 + d)) * 3 * hs : 0; show(g, A.chick.legs, x2, y + 1, 0, dir, 1); show(g, A.chick.body, x2, y + 1 - up, 0, dir, 1); }
      show(g, A.hens[k].legs, X, y, 0, dir, 1);
      show(g, A.hens[k].body, X, y - (walk ? Math.abs(Math.sin(t * 9)) * 2 * hs : 0), calm ? 0 : peck * 0.6 * dir, dir, 1);
    });
  },
  front(g, L, A, t, calm) {
    if (calm) return;
    for (let i = 0; i < 2; i++) {
      const p = t * 0.22 + i * 2.6, x = L.w * (0.5 + 0.46 * Math.sin(p * 1.3 + i)), y = L.y0 * 0.5 + L.cellH * (0.7 + i * 1.7 + 0.8 * Math.sin(p * 2.1)), d = Math.cos(p * 1.3 + i) > 0 ? 1 : -1;
      show(g, A.fly, x, y, 0, d, 1); show(g, A.wing, x, y, 0, d, 0.55 + 0.45 * Math.sin(t * 40 + i));
    }
  },
};

// ================= Ruộng Nước: mùa mưa =================
const RAIN = ['#86a9ac', '#9bbab6', '#b3cbbf', '#c8d8c6'];
const paddy = (g, L, x, y, w, h, r, n) => {
  // mặt ruộng: nét nước ngang, bóng trời
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const X = x + r() * w, Y = y + r() * h, l = r.in(16, 70) * L.unit;
    g.strokeStyle = r() < 0.5 ? '#a8cbc4' : '#5d949c'; g.lineWidth = r.in(1, 2.6) * Math.max(0.6, L.unit);
    g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + l / 2, Y + r.in(-2, 2), X + l, Y); g.stroke();
  }
  g.restore();
};
const ruong = {
  tiles: { a: '#bbc592', b: '#a0ac75', seam: '#8d9865', lip: '#85905d', light: '#d3d9ac', tuft: '#66813f', edge: '#5f4a30', line: '#33301c', blossom: '#e8e6c8', core: '#a9a86a', bank: '#7c5c3a', water: '#3c7fa6', deep: '#276185', wave: '#66a3c2', foam: '#c4e2e4', dry: '#a99877', dryDark: '#8f7e5f', dryLight: '#c0b08c', dryLine: '#6d5c41' },
  sky(g, L, r) {
    const { w, horizon: H } = L;
    skyBands(g, w, 0, L.y0, RAIN, r);
    woodgrain(g, 0, 0, w, H, 'rgba(255,248,231,.28)', r, Math.round(w / 30));
    // mặt trời lấp ló sau màn mưa
    const q = clamp(H * 0.2, 7, L.unit * 46);
    g.fillStyle = '#dfe3cd'; g.beginPath(); g.arc(w * 0.3, H * 0.42, q * 1.4, 0, TAU); g.fill();
    g.fillStyle = '#f0ead0'; g.beginPath(); g.arc(w * 0.3, H * 0.42, q, 0, TAU); g.fill();
  },
  strip(g, L, r) {
    const { w, horizon: hz, y0: H } = L, tall = Math.min(hz, L.unit * 200), k = L.portrait ? 6 : 11;
    karst(g, w, hz + 1, tall * 0.8, k, '#97b7b4', '#86a8a8', r);
    karst(g, w, hz + 1, tall * 0.56, k + 2, '#6f9a9c', '#5b878c', r, '#4d777d');
    mounds(g, w, hz + 2, tall * 0.2, L.portrait ? 7 : 14, '#5f8f6c', '#4c7a5a', r, { line: '#3f6a50', lw: 1.3, rings: [0.7] });
    // ruộng bậc xa: dải nước xen bờ cỏ
    g.fillStyle = '#7fb1af'; g.fillRect(0, hz, w, H - hz + 2);
    paddy(g, L, 0, hz, w, H - hz, r, Math.round(w / 22));
    g.fillStyle = '#6f9150';
    for (const q of [0.02, 0.5]) { const y = hz + (H - hz) * q; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(w * 0.3, y - 2, w * 0.6, y + 1); g.lineTo(w, y); g.lineTo(w, y + Math.max(1.6, (H - hz) * 0.1)); g.lineTo(0, y + Math.max(1.6, (H - hz) * 0.1)); g.fill(); }
    const base = H - Math.max(3, (H - hz) * 0.25), s = far(L, 232);
    this.trees(L).forEach(([x, q, f]) => stamp(g, P.coconutTrunk(), x, base, s * q, { flip: f }));
    stamp(g, P.hut(), w * (L.portrait ? 0.68 : 0.72), base, far(L, 170) * 0.86);
    stamp(g, P.bamboo(12, 5, 130), w * (L.portrait ? 0.86 : 0.8), base, far(L, 170) * 0.92, { min: 0.8 });
    const rs = clamp(H / 150, 0.3, L.unit * 0.8);
    for (let x = w * 0.02; x < w; x += r.in(13, 26) * rs * 1.4) if (Math.abs(x - w * (L.portrait ? 0.4 : 0.46)) > 14 * rs) stamp(g, P.riceClump(r() < 0.12), x, H - r.in(0, 0.3) * (H - hz), rs * r.in(0.8, 1.1), { min: 0.7 });
    stamp(g, P.scarecrow(), w * (L.portrait ? 0.4 : 0.46), base + 2, far(L, 128) * 0.86);
    const spot = homeSpot(L, 96, 76);
    shadow(g, spot.x + 6, spot.y, 66 * spot.s, 7 * spot.s);
    stamp(g, P.hut(), spot.x, spot.y, spot.s, { min: 1.2 });
    if (!L.portrait) stamp(g, P.jar(), spot.x + 62 * spot.s, spot.y + 5 * spot.s, spot.s * 0.62);
  },
  trees: (L) => (L.portrait ? [[L.w * 0.5, 0.96, false], [L.w * 0.97, 0.8, true]] : [[L.x0 + L.cellW * 0.9, 0.98, false], [L.x0 + L.cellW * 1.2, 0.74, false], [L.w * 0.61, 0.8, true], [L.w * 0.95, 0.98, true]]),
  ground(g, L, r) {
    const { w, h, y0, x0, unit: u, horizon: hz } = L;
    g.fillStyle = '#76a9ab'; g.fillRect(0, y0 - 2, w, h - y0 + 2);
    paddy(g, L, right(L), y0, w - right(L), h - y0, r, 34);
    paddy(g, L, 0, under(L), w, h - under(L), r, Math.round((B(L) * w) / 900));
    // bờ đê đất bên trái, chỗ trâu đứng
    const e = x0 - 6;
    g.fillStyle = '#b08d5c'; g.fillRect(0, hz, e, h - hz);
    g.fillStyle = '#c4a270';
    for (let y = hz; y < h; y += r.in(20, 38) * u) { g.beginPath(); g.ellipse(e * r.in(0.2, 0.7), y, e * r.in(0.2, 0.4), 6 * u, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#8a6b42';
    for (let y = hz + 14 * u; y < h; y += r.in(26, 46) * u) { const X = e * r.in(0.25, 0.75); g.beginPath(); g.ellipse(X, y, 5 * u, 2.6 * u, 0.2, 0, TAU); g.ellipse(X + 11 * u, y + 5 * u, 5 * u, 2.6 * u, 0.2, 0, TAU); g.fill(); }
    g.fillStyle = '#7d9a4c'; g.beginPath(); g.moveTo(e + 3, hz);
    for (let y = hz; y < h; y += 13 * u) g.quadraticCurveTo(e - 13 * u, y + 6 * u, e - 3 * u, y + 13 * u);
    g.lineTo(e + 3, h); g.fill();
    inkLine(g, `M${e + 3} ${y0 - 4}V${h}`, 1.8, '#4a3a20');
  },
  after(g, L, r) {
    const room = R(L), q = Math.min(L.unit * 0.95, room / 46);
    if (room > 14) for (let i = 0; i < 10; i++) stamp(g, i % 4 === 3 ? P.reeds() : P.riceClump(i % 5 === 2), right(L) + room * (i % 2 ? 0.8 : 0.48), L.y0 + (i / 2 + r.in(0.1, 0.4)) * L.cellH, q * r.in(0.8, 1.05), { min: 0.9 });
    alongBottom(L, r, 44, (x, y, s, i) => stamp(g, i % 6 === 4 ? P.lilyPad(24, i % 4 === 0) : i % 7 === 6 ? P.reeds() : P.riceClump(i % 5 === 3), x, y, s * 1.15));
  },
  assets(L, scale) {
    const s = far(L, 232), ds = clamp(L.y0 / 170, 0.24, L.unit * 0.8), ss = clamp(L.y0 / 190, 0.2, 0.62);
    return {
      crown: sprite(P.coconutCrown(), s, scale, [-104, -96, 104, 84]),
      clouds: cloudDrift(L, scale, [{ i: 0, x: 0.12, y: 0.4, s: 0.5, v: 5 }, { i: 1, x: 0.4, y: 0.3, s: 0.44, v: 4 }, { i: 0, x: 0.66, y: 0.46, s: 0.56, v: 5.6 }, { i: 2, x: 0.92, y: 0.34, s: 0.4, v: 4.4 }], '#7597a1', '#a9c2c2', '#46697a'),
      duck: sprite(P.duck, ds, scale, [-40, -46, 40, 5]), ds,
      body: sprite(P.stork.body, ss, scale, [-48, -12, 50, 12]), wing: sprite(P.stork.wing, ss, scale, [-34, -50, 14, 4]), ss,
      drops: Array.from({ length: 96 }, (_, i) => { const r = rng(900 + i); return [r(), r(), r.in(0.75, 1.3)]; }),
    };
  },
  back(g, L, A, t, calm) {
    const T = calm ? 0 : t, { w, y0: H } = L;
    A.clouds(g, T);
    for (let i = 0; i < 3; i++) {
      const x = ((w * (0.2 + i * 0.09) + T * 15) % (w + 160)) - 80, y = L.horizon * (0.3 + 0.13 * (i % 2)) + Math.sin(T * 0.8 + i) * 3, fl = Math.sin(T * 5 + i * 1.3);
      show(g, A.wing, x + 4 * A.ss, y - 1, 0.24, 0.9, fl * 0.75 + 0.2); show(g, A.body, x, y); show(g, A.wing, x, y, 0, 1, fl);
    }
    A.strip(g);
    const s = far(L, 232), base = H - Math.max(3, (H - L.horizon) * 0.25);
    this.trees(L).forEach(([x, q, f], i) => show(g, A.crown, x + (f ? -1 : 1) * 40 * s * q, base - 150 * s * q, 0.03 * Math.sin(T * 1.6 + i) + 0.03, q * (f ? -1 : 1), q));
    for (let i = 0; i < 3; i++) { const x = w * (L.portrait ? 0.2 : 0.3) + i * 46 * A.ds + Math.sin(T * 0.16 + i * 0.2) * 40 * L.unit; show(g, A.duck, x, H - 3 + Math.sin(T * 2 + i) * 0.8, 0.03 * Math.sin(T * 2 + i), i === 1 ? 0.84 : 1, i === 1 ? 0.84 : 1); }
    // vòng nước mưa rơi trên ô ngập và mặt ruộng quanh sân
    const u = L.unit, cells = A.def.water || [], n = calm ? 0 : cells.length * 2;
    g.strokeStyle = 'rgba(222,240,236,.8)'; g.lineWidth = Math.max(1, 1.6 * u); g.beginPath();
    for (let i = 0; i < n; i++) {
      const ph = t * 0.7 + i * 0.37, k = ph % 1, j = Math.floor(ph) + i * 7, [row, c] = cells[i >> 1];
      if (k > 0.8) continue;
      const x = L.px(c + 0.2 + ((j * 0.618) % 1) * 0.6), y = L.y0 + (row + 0.28 + ((j * 0.414) % 1) * 0.5) * L.cellH, q = (3 + 15 * k) * u;
      g.moveTo(x + q, y); g.ellipse(x, y, q, q * 0.42, 0, 0, TAU);
    }
    g.stroke();
  },
  front(g, L, A, t, calm) {
    // mưa: hai lớp nét xiên, vẽ gộp thành hai đường
    const { w, h, unit: u } = L, T = calm ? 0 : t, n = calm ? 34 : Math.round(clamp((w * h) / 9000, 40, 96));
    for (const [layer, len, lw, a, sp] of [[0, 17, 1.2, 0.34, 1.0], [1, 27, 1.8, 0.42, 1.45]]) {
      g.strokeStyle = `rgba(232,244,240,${a})`; g.lineWidth = Math.max(0.9, lw * Math.max(0.7, u)); g.beginPath();
      for (let i = layer; i < n; i += 2) {
        const [rx, ry, q] = A.drops[i], fall = (ry + T * sp * q * 0.9) % 1, y = fall * (h + 60) - 30, x = ((rx * (w + 120) - y * 0.22) % (w + 120) + w + 120) % (w + 120) - 40, l = len * Math.max(0.65, u) * q;
        g.moveTo(x, y); g.lineTo(x - l * 0.22, y + l);
      }
      g.stroke();
    }
  },
};

// ================= Vườn Đêm: trăng rằm =================
const NIGHT = '#152c4c';
const nightTone = (k) => { const f = toward(NIGHT, k); return (c) => (c === C.hoeSang || c === C.hoe ? c : f(c)); };
const dem = {
  tiles: { a: '#4f748f', b: '#3d5e79', seam: '#34526c', lip: '#304c66', light: '#6d90a8', tuft: '#2c4a62', edge: '#1c2a3e', line: '#101a2a', blossom: '#cfd9dd', core: '#e8c86a', bank: '#3a3a44', water: '#1f4a70', deep: '#163655', wave: '#3d6e94', foam: '#a7c6d6', dry: '#544f62', dryDark: '#454154', dryLight: '#686276', dryLine: '#33303f' },
  moon: (L) => { const q = clamp(L.horizon * 0.34, 10, L.unit * 84); return { x: L.w * (L.portrait ? 0.74 : 0.6), y: Math.max(q * 1.12, L.horizon * 0.4), q }; },
  sky(g, L, r) {
    const { w, horizon: H } = L;
    skyBands(g, w, 0, L.y0, ['#13294a', '#1b3760', '#274a75', '#355d86'], r);
    woodgrain(g, 0, 0, w, H, 'rgba(106,167,200,.16)', r, Math.round(w / 26));
    const m = this.moon(L);
    for (const [k, c] of [[1.75, 'rgba(255,215,106,.1)'], [1.36, 'rgba(255,215,106,.16)']]) { g.fillStyle = c; g.beginPath(); g.arc(m.x, m.y, m.q * k, 0, TAU); g.fill(); }
    paintMoon(g, m.x, m.y, m.q);
  },
  strip(g, L, r) {
    const { w, horizon: hz, y0: H } = L, tall = Math.min(hz, L.unit * 190), T = (k) => ({ tone: nightTone(k), min: 0.9 });
    mounds(g, w, hz + 2, tall * 0.5, 5, '#24466c', '#2d5279', r, { lw: 1.3 });
    mounds(g, w, hz + 2, tall * 0.32, 8, '#1b3757', '#254568', r, { lw: 1.3 });
    const vs = far(L, 210);
    for (const x of [0.36, 0.88]) stamp(g, P.house(true), w * x, hz + 1, vs * 0.32, { tone: nightTone(0.72), min: 0.6 });
    for (let x = w * 0.22, i = 0; x < w + 30; x += r.in(34, 70) * vs * 1.6, i++) stamp(g, P.foliage(20 + i, 70, 36, i % 3 ? '#19324f' : '#20405f', '#2b4f70', '#0f2036', 5), x, hz + 2, vs * r.in(0.6, 1.05), { min: 0.8 });
    g.fillStyle = '#2f5068'; g.fillRect(0, hz, w, H - hz + 2);
    g.fillStyle = '#28465e'; g.fillRect(0, H - (H - hz) * 0.36, w, (H - hz) * 0.36 + 2);
    const s = far(L, 268), base = H - Math.max(3, (H - hz) * 0.32);
    this.palms(L).forEach(([x, k]) => stamp(g, P.arecaTrunk(), x, base, s * k, T(0.5)));
    stamp(g, P.banana(), w * (L.portrait ? 0.5 : 0.8), base, far(L, 170) * 0.94, T(0.52));
    const fh = clamp(H * 0.36, 11, L.unit * 58), fs = fh / 50, from = L.portrait ? w * 0.3 : L.x0 + 4, dim = toward(NIGHT, 0.56);
    stamp(g, P.fence((w - from) / fs + 20, 50, 5), from, H - 2, fs, { tone: dim });
    if (H > 40) stamp(g, P.owl(), from + fs * 34 * Math.round((w * (L.portrait ? 0.34 : 0.4)) / (fs * 34)), H - 2 - fh * 0.98, clamp(H / 170, 0.3, L.unit * 0.75), T(0.32));
    const spot = homeSpot(L, 172, 152);
    for (const [k, a] of [[1, 0.1], [0.7, 0.13], [0.42, 0.18]]) { g.fillStyle = `rgba(255,205,96,${a})`; g.beginPath(); g.ellipse(spot.x, spot.y + 5 * spot.s, 190 * spot.s * k, 30 * spot.s * k, 0, 0, TAU); g.fill(); }
    stamp(g, P.house(true), spot.x, spot.y, spot.s, { tone: nightTone(0.36), min: 1.2 });
  },
  palms: (L) => vuon.palms(L).filter((_, i) => i !== 2 || L.portrait),
  lamps(L) {
    const p = homeSpot(L, 172, 152), y = p.y - 84 * p.s;
    return [[p.x + 40 * p.s, y, 0], [p.x - 40 * p.s, y, 0], [p.x + 122 * p.s, y - 2 * p.s, 1]];
  },
  ground(g, L, r) {
    const { w, h, y0, x0, unit: u } = L;
    g.fillStyle = '#355a68'; g.fillRect(0, y0 - 2, w, h - y0 + 2);
    woodgrain(g, right(L), y0, R(L) + 40, h - y0, '#45707c', r, 30);
    brickYard(g, 0, L.horizon, x0 - 7, h - L.horizon, u, '#5d5a70', '#474459', '#736d80', r);
    // vệt đèn đổ xuống sân gạch
    if (x0 > 24) {
      g.save(); g.beginPath(); g.rect(0, L.horizon, x0 - 8, h); g.clip();
      const top = homeSpot(L, 172, 152).y;
      g.fillStyle = 'rgba(255,200,96,.075)';
      for (const k of [1, 0.86, 0.72, 0.58, 0.44, 0.3]) { g.beginPath(); g.moveTo(x0 * 0.4 - x0 * 0.5 * k, top); g.lineTo(x0 * 0.4 + x0 * 0.4 * k, top); g.quadraticCurveTo(x0 * (0.6 + 0.6 * k), top + L.cellH * 1.4 * k, x0 * (0.4 + 0.34 * k), top + L.cellH * 2.3 * k); g.quadraticCurveTo(x0 * 0.3, top + L.cellH * 2.6 * k, x0 * (0.3 - 0.6 * k), top + L.cellH * 2.2 * k); g.fill(); }
      g.restore();
    }
    g.fillStyle = '#4a4252'; g.fillRect(x0 - 8, y0 - 4, 4, h); inkLine(g, `M${x0 - 8} ${y0 - 4}V${h}`, 1.8, '#171726');
    g.fillStyle = '#4f5a68'; g.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(right(L) + R(L) * 0.6, L.py(i) - 2, R(L) * 0.7, L.cellH * 0.13, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  },
  after(g, L, r) {
    const tone = toward(NIGHT, 0.5);
    bushes(g, L, [P.foliage(3, 80, 44, C.la, C.laDam), P.foliage(6, 70, 40, C.laDam, C.la)], 90, L.unit * 0.62, r, tone);
    alongBottom(L, r, 100, (x, y, s, i) => stamp(g, [P.foliage(5, 86, 40, C.la, C.laDam), P.flowerTuft(C.diep, C.hoe), P.jar(), P.foliage(9, 70, 34, C.laDam, C.la), P.flowerTuft(C.hongSang, C.hoe)][i % 5], x, y, s, { tone: nightTone(0.48) }));
  },
  assets(L, scale) {
    const s = far(L, 268), lamp = homeSpot(L, 172, 152).s, q = Math.max(7, 13 * L.unit);
    const glow = sheet(q * 2, q * 2, scale, (g) => { for (const [k, c] of [[1, 'rgba(255,226,120,.14)'], [0.62, 'rgba(255,226,120,.28)'], [0.32, '#ffe98a'], [0.16, '#fffbe0']]) { g.fillStyle = c; g.beginPath(); g.arc(q, q, q * k, 0, TAU); g.fill(); } });
    return {
      crown: sprite(P.arecaCrown(), s, scale, [-104, -92, 104, 74], { tone: nightTone(0.52) }),
      clouds: cloudDrift(L, scale, [{ i: 2, x: 0.62, y: 0.66, s: 0.2, v: 1.6 }, { i: 1, x: 0.2, y: 0.36, s: 0.26, v: 2 }, { i: 0, x: 0.98, y: 0.34, s: 0.26, v: 1.8 }], '#3f668c', '#7ba0bd', '#1a3556'),
      star: sprite(P.starLamp(), lamp, scale, [-26, -2, 26, 70]), lant: sprite(P.lantern(), lamp, scale, [-22, -2, 22, 60]), glow: { ...glow, ox: q, oy: q }, lamp,
      stars: Array.from({ length: L.portrait ? 26 : 42 }, (_, i) => { const r = rng(300 + i); return [r(), r() * 0.82, r.in(0.8, 1.9), r() * TAU]; }),
      flies: Array.from({ length: 20 }, (_, i) => { const r = rng(500 + i); return [r(), r(), r.in(0.3, 0.8), r.in(0.3, 0.9), r() * TAU, r.in(0.7, 1.25)]; }),
    };
  },
  back(g, L, A, t, calm) {
    const T = calm ? 0 : t, m = this.moon(L);
    g.fillStyle = '#fff3c4';
    for (const [x, y, q, p] of A.stars) {
      const X = x * L.w, Y = y * L.horizon; if (Math.hypot(X - m.x, Y - m.y) < m.q * 1.8) continue;
      g.globalAlpha = 0.55 + 0.45 * Math.sin(T * 1.6 + p); const k = q * Math.max(0.8, L.unit);
      g.beginPath(); g.moveTo(X, Y - k * 1.8); g.lineTo(X + k * 0.6, Y - k * 0.5); g.lineTo(X + k * 1.8, Y); g.lineTo(X + k * 0.6, Y + k * 0.5); g.lineTo(X, Y + k * 1.8); g.lineTo(X - k * 0.6, Y + k * 0.5); g.lineTo(X - k * 1.8, Y); g.lineTo(X - k * 0.6, Y - k * 0.5); g.fill();
    }
    g.globalAlpha = 1;
    A.clouds(g, T); A.strip(g);
    const s = far(L, 268), base = L.y0 - Math.max(3, (L.y0 - L.horizon) * 0.32);
    this.palms(L).forEach(([x, k], i) => show(g, A.crown, x, base - 206 * s * k, 0.035 * Math.sin(T * 0.9 + i * 1.9), k, k));
    // đèn treo hiên nhà đung đưa, quầng sáng nhấp nháy
    this.lamps(L).forEach(([x, y, kind], i) => {
      const f = 1 + 0.06 * Math.sin(T * 7 + i * 2) + 0.04 * Math.sin(T * 13.3 + i), q = 34 * A.lamp * f, cy = y + (kind ? 27 : 34) * A.lamp;
      g.fillStyle = 'rgba(255,205,96,.1)'; for (const k of [1.5, 1.22, 0.95]) { g.beginPath(); g.arc(x, cy, q * k, 0, TAU); g.fill(); }
      show(g, kind ? A.lant : A.star, x, y, 0.07 * Math.sin(T * 1.4 + i * 1.7));
    });
  },
  front(g, L, A, t, calm) {
    const n = calm ? 7 : 20, T = calm ? 0 : t;
    for (let i = 0; i < n; i++) {
      const [x, y, a, b, p, k] = A.flies[i], X = (x + 0.05 * Math.sin(T * a + p) + 0.03 * Math.sin(T * a * 2.3 + p)) * L.w, Y = L.y0 * 0.6 + (y + 0.06 * Math.cos(T * b + p)) * (L.h - L.y0 * 0.6);
      const on = calm ? 0.7 : Math.max(0, Math.sin(T * (0.9 + a * 0.5) + p * 2)) ** 0.7;
      if (on < 0.05) continue;
      g.globalAlpha = on; show(g, A.glow, X, Y, 0, k, k);
    }
    g.globalAlpha = 1;
  },
};
/** Trăng rằm có bóng cây đa chú Cuội. */
export function paintMoon(g, x, y, q) {
  g.save(); g.translate(x, y); g.scale(q / 50, q / 50);
  g.fillStyle = '#ffe9a6'; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.fill();
  g.save(); g.clip();
  g.fillStyle = '#f6d680'; g.beginPath(); g.arc(12, 12, 52, 0, TAU); g.arc(-8, -9, 50, 0, TAU, true); g.fill('evenodd');
  g.fillStyle = '#e9bf62';
  g.fill(path(MOON_TREE));
  g.restore();
  g.strokeStyle = '#8a6a34'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.stroke();
  g.restore();
}
const MOON_TREE = 'M8 40C12 22 10 10 12 0C2 6 -8 2 -8 -8C-20 -10 -18 -26 -6 -26C-4 -38 14 -38 18 -30C30 -36 40 -24 34 -16C42 -8 34 4 26 0C22 2 20 2 18 0C20 12 20 26 26 40ZM-18 40C-20 30 -16 24 -10 24C-4 24 -2 30 -2 40ZM-14 18a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0ZM-19 16L-8 8L3 16Z';

// ================= Rừng Sương: sớm mờ =================
const MIST = '#c6d6b6';
const rung = {
  tiles: { a: '#94b886', b: '#7aa16e', seam: '#6b9061', lip: '#648959', light: '#b0cd9e', tuft: '#47704a', edge: '#4e3c26', line: '#22301c', blossom: '#e6dcef', core: '#a878a8', bank: '#5b4a30', water: '#4b8793', deep: '#336b78', wave: '#76abb2', foam: '#cde4dd', dry: '#a08d68', dryDark: '#877551', dryLight: '#b7a47d', dryLine: '#66573a' },
  sky(g, L, r) {
    const { w, horizon: H } = L;
    skyBands(g, w, 0, L.y0, ['#a9c39f', '#bbd0ad', '#cfdebf', '#dfe8cf'], r);
    const q = clamp(H * 0.2, 7, L.unit * 50);
    for (const [k, c] of [[1.7, '#dbe6c6'], [1, '#f3f0d2']]) { g.fillStyle = c; g.beginPath(); g.arc(w * 0.62, H * 0.4, q * k, 0, TAU); g.fill(); }
  },
  trunks(g, L, r, n, width, col, dark, line, skip) {
    const { w, horizon: hz } = L;
    for (let i = 0; i < n; i++) {
      const x = ((i + r.in(0.1, 0.9)) / n) * w, q = width * r.in(0.7, 1.25), a = r.in(-0.4, 0.4) * q;
      if (skip && skip(x)) continue;
      const d = new Path2D(`M${x - q * 1.5} ${hz + 3}C${x - q * 0.7} ${hz - q} ${x - q * 0.55} ${hz * 0.5} ${x - q * 0.6 + a} -4H${x + q * 0.6 + a}C${x + q * 0.55} ${hz * 0.5} ${x + q * 0.7} ${hz - q} ${x + q * 1.6} ${hz + 3}Z`);
      g.fillStyle = col; g.fill(d);
      g.save(); g.clip(d); g.fillStyle = dark; g.fillRect(x + q * 0.12 + a * 0.5, -4, q * 2, hz + 8); g.restore();
      if (line) inkLine(g, d, line[1], line[0]);
    }
  },
  mist(g, L, y, amp, a) {
    const { w } = L, k = Math.max(4, Math.round(w / 150));
    g.fillStyle = `rgba(232,240,218,${a})`; g.beginPath(); g.moveTo(-9, y);
    for (let i = 0; i < k; i++) g.ellipse((i + 0.5) * (w / k), y, (w / k) * 0.56, Math.min((w / k) * 0.3, L.horizon * 0.12), 0, Math.PI, 0);
    g.lineTo(w + 9, y + amp); for (let i = k; i > 0; i--) g.quadraticCurveTo((i - 0.5) * (w / k), y + amp * (i % 2 ? 1.5 : 0.6), (i - 1) * (w / k), y + amp); g.fill();
  },
  strip(g, L, r) {
    const { w, horizon: hz, y0: H } = L, big = Math.min(hz, L.unit * 230), P1 = L.portrait;
    this.trunks(g, L, r, P1 ? 9 : 22, big * 0.05, '#b3c8a4', '#a6bd98');
    this.trunks(g, L, r, P1 ? 6 : 15, big * 0.075, '#94b18a', '#84a27c');
    // tán lá rủ từ trên, xa nhạt gần đậm
    const canopy = (col, dark, y, s, line, seed) => { for (let x = -10, i = 0; x < w + 40; x += r.in(50, 84) * s, i++) stamp(g, P.foliage(seed + i, 110, 56, col, dark, line, 7), x, y, s * r.in(0.8, 1.15), { rot: Math.PI, min: 0.8 }); };
    const cs = clamp(H / 190, 0.2, L.unit * 1.1);
    canopy('#86a97c', '#729668', -20 * cs, cs, null, 60);
    g.fillStyle = 'rgba(232,240,218,.4)'; g.fillRect(0, hz * 0.66, w, hz * 0.36);
    // vườn cây ăn trái mọc hoang
    for (const [x, k] of P1 ? [[0.52, 0.9], [0.76, 0.8]] : [[0.24, 0.8], [0.42, 0.95], [0.7, 0.86], [0.83, 0.74]]) {
      const s = far(L, 150) * k, X = w * x, tone = toward(MIST, 0.2);
      stamp(g, [['M-9 0C-6 -20 -8 -36 -16 -52H16C8 -36 7 -20 10 0Z', C.dat, true, 3.2], ['M3 0C2 -20 4 -36 8 -52H16C8 -36 7 -20 10 0Z', C.datDam]], X, hz + 5, s, { tone });
      stamp(g, P.foliage(30 + Math.round(x * 50), 116, 72, C.la, C.laDam), X, hz + 5 - 44 * s, s, { tone });
      stamp(g, [[[[-34, -64], [-10, -92], [22, -78], [36, -58], [4, -60], [-20, -110]].map(([a, b]) => P.oval(a, b + 4, 6)).join(''), C.hoe, true, 2.4]], X, hz + 5, s, { tone });
    }
    // cây đa lớn, rễ phụ
    const bs = big / 210;
    for (const [x, k] of P1 ? [[0.96, 1]] : [[0.56, 0.9], [0.955, 1.05]]) { stamp(g, P.banyan((hz + (H - hz) * 0.5) / bs / k + 14), w * x, hz + (H - hz) * 0.5, bs * k, { tone: toward('#5f7a58', 0.18), min: 1 }); }
    canopy('#4d7f4b', '#386338', -16 * cs, cs * 0.92, '#1f3a22', 90);
    // dây leo thả xuống
    for (let x = w * 0.2; x < w; x += r.in(60, 170) * cs * 1.4) { const l = hz * r.in(0.28, 0.56), y = 24 * cs; g.strokeStyle = '#2f5a34'; g.lineWidth = Math.max(1, 2.6 * cs); g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 7 * cs, y + l / 2, x, y + l); g.stroke(); g.fillStyle = '#5c9150'; for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(x + (k % 2 ? 6 : -3) * cs, y + (l * k) / 5, 5.5 * cs, 3 * cs, k % 2 ? 0.6 : -0.6, 0, TAU); g.fill(); } }
    g.fillStyle = '#688f5e'; g.fillRect(0, hz, w, H - hz + 2);
    g.fillStyle = '#5a7f52'; g.fillRect(0, H - (H - hz) * 0.36, w, (H - hz) * 0.36 + 2);
    this.mist(g, L, hz + 1, (H - hz) * 0.3, 0.42);
    const fs = clamp(H / 120, 0.3, L.unit * 0.8);
    for (let x = P1 ? w * 0.42 : L.x0 + 10, i = 0; x < w; x += r.in(34, 74) * fs, i++) stamp(g, i % 5 === 3 ? P.mushroom() : P.fern(), x, H - r.in(1, 0.4 * (H - hz) + 1), fs * r.in(0.72, 1), { min: 0.8 });
    const spot = homeSpot(L, 142, 74);
    shadow(g, spot.x + 6, spot.y, 62 * spot.s, 7 * spot.s);
    stamp(g, P.stilt(), spot.x, spot.y, spot.s, { min: 1.2 });
    if (!P1) stamp(g, P.fern(), spot.x + 34 * spot.s, spot.y + 5, spot.s * 0.8);
  },
  ground(g, L, r) {
    const { w, h, y0, x0, unit: u, horizon: hz } = L, e = x0 - 6;
    g.fillStyle = '#5d8456'; g.fillRect(0, y0 - 2, w, h - y0 + 2);
    woodgrain(g, right(L), y0, R(L) + 40, h - y0, '#749c6b', r, 30);
    g.fillStyle = '#8e7550'; g.fillRect(0, hz, e, h - hz);
    g.fillStyle = '#a18860'; for (let y = hz; y < h; y += r.in(20, 38) * u) { g.beginPath(); g.ellipse(e * r.in(0.2, 0.7), y, e * r.in(0.2, 0.42), 6 * u, 0, 0, TAU); g.fill(); }
    // lá rụng
    const n = Math.round(((h - hz) * e) / (900 * u * u) + 5);
    for (let i = 0; i < n; i++) { g.save(); g.translate(r() * e, r.in(hz, h)); g.rotate(r() * TAU); g.scale(u, u); g.fillStyle = r.pick(['#c0913f', '#b0663a', '#7d8f4a', '#d0a850']); g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(0, -6, 8, 0); g.quadraticCurveTo(0, 6, -7, 0); g.fill(); g.strokeStyle = 'rgba(42,26,20,.5)'; g.lineWidth = 1; g.stroke(); g.restore(); }
    g.fillStyle = '#4f7a4a'; g.beginPath(); g.moveTo(e + 3, hz);
    for (let y = hz; y < h; y += 15 * u) g.quadraticCurveTo(e - 15 * u, y + 7 * u, e - 3 * u, y + 15 * u);
    g.lineTo(e + 3, h); g.fill(); inkLine(g, `M${e + 3} ${y0 - 4}V${h}`, 1.8, '#23301b');
  },
  after(g, L, r) {
    bushes(g, L, [P.fern(), P.foliage(6, 80, 44, '#4d7f4b', '#386338'), P.mushroom(), P.fern()], 80, L.unit * 0.8, r);
    alongBottom(L, r, 74, (x, y, s, i) => stamp(g, [P.fern(), P.foliage(5, 86, 40, '#4d7f4b', '#386338'), P.mushroom(), P.fern(), P.rock()][i % 5], x, y, s * 0.95));
  },
  assets(L, scale) {
    // hai tấm sương dựng sẵn: tấm nền dày dần về phải, tấm mây cuộn trôi ngược chiều
    const from = COLS - 3, x = L.px(from), W = L.w - x + L.cellW * 1.3, top = -10, Hh = L.h + 20, cw = L.cellW, u = Math.min(L.cellW, L.cellH) / 96;
    const veil = sheet(W, Hh, scale, (g) => {
      const r = rng(71);
      for (const [k, a] of [[0.42, 0.13], [0.9, 0.15], [1.45, 0.17], [2.05, 0.18], [2.7, 0.18]]) {
        g.fillStyle = `rgba(226,236,214,${a})`; g.beginPath(); g.moveTo(W, 0); g.lineTo(cw * k, 0);
        const st = 46 * u + 14; let y = 0;
        while (y < Hh) { const s = st * r.in(0.75, 1.3); g.arc(cw * k + r.in(-0.1, 0.1) * cw, y + s / 2, s * 0.56, -Math.PI / 2, Math.PI / 2, true); y += s; }
        g.lineTo(W, Hh); g.fill();
      }
    });
    const puffs = sheet(W, Hh, scale, (g) => {
      const r = rng(72), y0 = L.horizon - top, span = under(L) - y0, n = 15;
      for (let i = 0; i < n; i++) {
        const k = (i * 0.618) % 1, X = cw * (1.05 + 2.75 * k ** 0.8), Y = y0 + span * ((i + 0.9) / n), s = (0.62 + 0.5 * k) * r.in(0.9, 1.15) * Math.max(u, 0.55) * 1.1;
        g.globalAlpha = 0.34 + 0.3 * k; stamp(g, P.cloud(i % 3, '#eef4e2', '#a9c0a2', '#bdd0b4', 2.4), X, Y, s, { flip: i % 2 === 1 });
      }
    });
    const leaf = [['M-9 0C-3 -8 6 -6 10 0C5 6 -3 7 -9 0Z', '#d0a850', true, 2], ['M-7 0H6', null, '#8f6a2e', 1.4]];
    return {
      veil, puffs, snap: (v) => Math.round(v * scale) / scale, fogX: x - cw * 0.42, fogY: top, clouds: cloudDrift(L, scale, [{ i: 2, x: 0.4, y: 0.62, s: 0.26, v: 2.4 }], '#e9f0da', '#b7cbab', null),
      leaf: sprite(leaf, clamp(L.unit * 0.9, 0.5, 1.1), scale, [-11, -9, 12, 9]),
    };
  },
  back(g, L, A, t, calm) {
    const T = calm ? 0 : t;
    A.clouds(g, T); A.strip(g);
  },
  front(g, L, A, t, calm) {
    const T = calm ? 0 : t, cw = L.cellW, from = L.px(A.fogFrom - (COLS - 3)) - L.px(0);
    if (!calm) for (let i = 0; i < 5; i++) {
      const k = (t * (0.05 + i * 0.007) + i * 0.23) % 1, x = L.w * ((i * 0.21 + 0.08) % 1) + Math.sin(t * 0.9 + i * 2) * 26 * L.unit - k * 40, y = L.h * (k * 1.1 - 0.05);
      show(g, A.leaf, x, y, Math.sin(t * 1.3 + i) * 1.1 + i, 1, 0.74 + 0.26 * Math.sin(t * 2 + i));
    }
    if (A.fogFrom >= COLS) return;
    // đặt đúng điểm ảnh thật: chép thẳng, không phải nội suy cả mảng lớn mỗi khung
    const q = A.snap;
    g.drawImage(A.veil.img, q(A.fogX + from + Math.sin(T * 0.23) * cw * 0.14), q(A.fogY), A.veil.w, A.veil.h);
    g.drawImage(A.puffs.img, q(A.fogX + from + cw * 0.1 - Math.sin(T * 0.17 + 0.8) * cw * 0.34), q(A.fogY + Math.sin(T * 0.31) * 5 * L.unit), A.puffs.w, A.puffs.h);
  },
};

// ================= Chợ Nổi: hừng đông trên sông =================
const WAVES = (g, L, x, y, w, h, r, n) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const X = x + r() * w, Y = y + r() * h, l = r.in(12, 46) * L.unit;
    g.strokeStyle = i % 3 ? '#4f97ac' : '#cfe6dc'; g.lineWidth = r.in(1.2, 3) * Math.max(0.6, L.unit);
    g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + l / 4, Y - 3 * L.unit, X + l / 2, Y); g.quadraticCurveTo(X + l * 0.75, Y + 3 * L.unit, X + l, Y); g.stroke();
  }
  g.restore();
};
const cho = {
  tiles: { a: '#d9cb8c', b: '#c4b173', seam: '#a8955a', lip: '#a08a4f', light: '#efe6b8', tuft: '#7f9443', edge: '#6b4a2b', line: '#3a2a18', blossom: '#fff3d0', core: '#e08a3a', bank: '#8a6238', water: '#2f7f98', deep: '#1f6078', wave: '#5aa5b8', foam: '#d6ebe0', dry: '#c59b6a', dryDark: '#a97f50', dryLight: '#d9b586', dryLine: '#855f38' },
  sky(g, L, r) {
    const H = L.horizon;
    skyBands(g, L.w, 0, L.y0, ['#f59a6b', '#f8b27c', '#fbcb94', '#fde3b4'], r);
    woodgrain(g, 0, 0, L.w, H, 'rgba(190,80,50,.2)', r, Math.round(L.w / 26));
    const q = clamp(H * 0.3, 10, L.unit * 74);
    sun(g, L.w * 0.56, H * 0.72, q, C.son, '#ffb060', C.sonDam);
  },
  strip(g, L, r) {
    const { w, horizon: hz, y0: H } = L, tall = Math.min(hz, L.unit * 190);
    mounds(g, w, hz + 2, tall * 0.26, L.portrait ? 6 : 12, '#7a9a72', '#648560', r, { lw: 1.3, line: '#4c6a4c' });
    // rặng dừa nước bờ xa, nhà sàn lấp ló
    const vs = far(L, 210), tn = toward('#8aa57c', 0.35);
    for (const [x, s] of L.portrait ? [[0.62, 0.4], [0.9, 0.34]] : [[0.4, 0.36], [0.7, 0.32], [0.86, 0.38]]) stamp(g, P.stilt(), w * x, hz + 3, vs * s, { tone: tn, min: 0.7 });
    for (let x = w * 0.2, i = 0; x < w + 30; x += r.in(40, 90) * vs * 1.5, i++) stamp(g, P.foliage(30 + i, 70, 34, i % 3 ? '#5f9a54' : '#7fb264', '#437a43', '#33603a', 5), x, hz + 3, vs * r.in(0.5, 0.85), { min: 0.8 });
    g.fillStyle = '#3f8ea5'; g.fillRect(0, hz, w, H - hz + 2);
    g.fillStyle = '#f0a878'; g.globalAlpha = 0.5; // nắng rải trên sông
    for (let i = 0; i < 5; i++) g.fillRect(w * 0.56 - (26 + i * 9) * L.unit, hz + ((H - hz) * (i + 0.4)) / 5.4, (52 + i * 18) * L.unit, Math.max(1.4, (H - hz) * 0.07));
    g.globalAlpha = 1;
    WAVES(g, L, 0, hz, w, H - hz, r, Math.round(w / 20));
    const base = H - Math.max(3, (H - hz) * 0.25), s = far(L, 232);
    this.palms(L).forEach(([x, q, f]) => stamp(g, P.coconutTrunk(), x, base, s * q, { flip: f }));
    const spot = homeSpot(L, 150, 100);
    shadow(g, spot.x + 6, spot.y, 90 * spot.s, 7 * spot.s);
    stamp(g, P.stilt(), spot.x, spot.y, spot.s, { min: 1.2 });
  },
  palms: (L) => (L.portrait ? [[L.w * 0.97, 0.9, true]] : [[L.x0 + L.cellW * 0.9, 0.9, false], [L.w * 0.965, 0.98, true]]),
  ground(g, L, r) {
    const { w, h, y0, x0, unit: u, horizon: hz } = L;
    g.fillStyle = this.tiles.water; g.fillRect(0, y0 - 2, w, h - y0 + 2);
    WAVES(g, L, right(L), y0, w - right(L), h - y0, r, 40);
    WAVES(g, L, 0, under(L), w, h - under(L), r, Math.round((B(L) * w) / 1100));
    // cầu ván bên trái, chỗ trâu đứng
    const e = x0 - 6, st = 17 * u;
    g.fillStyle = '#b5834f'; g.fillRect(0, hz, e, h - hz);
    for (let y = hz, i = 0; y < h; y += st, i++) { g.fillStyle = i % 2 ? '#c29360' : '#a97745'; g.fillRect(0, y, e, st - 2 * u); inkLine(g, `M0 ${y + st - 1.5 * u}H${e}`, Math.max(1, 1.8 * u), '#5d3c1f'); }
    inkLine(g, `M${e} ${hz}V${h}`, Math.max(1.6, 3.4 * u), '#3a2a18');
  },
  after(g, L, r, def) {
    const { x0, y0, cellH: H, unit: u } = L, X = right(L);
    // sông chảy suốt: xóa bờ hai đầu hàng nước
const wet = (i) => (def.river || []).some((b) => b.row === i);
    g.fillStyle = this.tiles.water;
    for (let i = 0; i < 5; i++) if (wet(i)) { const top = wet(i - 1) ? -1 : 9 * u, low = wet(i + 1) ? -1 : 9 * u; g.fillRect(X - 7 * u, y0 + i * H + top, 19 * u + 6, H - top - low); }
    const room = R(L), q = Math.min(L.unit * 0.8, room / 52);
    if (room > 14) for (let i = 0; i < 5; i++) if (!wet(i)) stamp(g, i % 2 ? P.reeds() : P.hyacinth(), X + room * 0.62, y0 + (i + 0.8) * H, q * r.in(0.9, 1.1), { min: 0.9 });
    alongBottom(L, r, 74, (x, y, s, i) => stamp(g, i % 5 === 3 ? P.reeds() : i % 4 === 2 ? P.lilyPad(24, true) : P.hyacinth(), x, y, s * 1.1));
    if (x0 > 60) for (let i = 1; i < 5; i += 2) stamp(g, i === 1 ? P.jar() : P.pot(C.son, C.hoeSang), x0 * 0.2, y0 + (i + 0.4) * H, Math.min(u * 0.6, x0 / 120));
  },
  assets(L, scale) {
    const s = far(L, 232), bs = far(L, 150), ds = clamp(L.y0 / 170, 0.24, L.unit * 0.8), ss = clamp(L.y0 / 210, 0.2, 0.56), box = [-96, -134, 100, 12];
    return {
      crown: sprite(P.coconutCrown(), s, scale, [-104, -96, 104, 84]), bs,
      clouds: cloudDrift(L, scale, [{ i: 1, x: 0.2, y: 0.36, s: 0.4, v: 3 }, { i: 0, x: 0.74, y: 0.28, s: 0.42, v: 2.4 }], '#ffe0b8', '#f0a67c', '#a65a3c'),
      boats: [P.barge(C.hoe, C.la, C.hoe), P.barge(C.hong, C.hoeSang, C.la), P.barge(C.son, C.laSang, C.sonSang)].map((p) => sprite(p, bs, scale, box)),
      duck: sprite(P.duck, ds, scale, [-40, -46, 40, 5]), ds,
      body: sprite(P.stork.body, ss, scale, [-48, -12, 50, 12]), wing: sprite(P.stork.wing, ss, scale, [-34, -50, 14, 4]), ss,
      drift: sprite(P.hyacinth(), L.unit * 0.55, scale, [-30, -50, 30, 3]),
    };
  },
  back(g, L, A, t, calm) {
    const T = calm ? 0 : t, { w, y0: H } = L;
    A.clouds(g, T);
    for (let i = 0; i < 2; i++) {
      const x = ((w * (0.3 + i * 0.1) + T * 13) % (w + 160)) - 80, y = L.horizon * (0.26 + 0.12 * i) + Math.sin(T * 0.8 + i) * 3, fl = Math.sin(T * 4.6 + i * 1.3);
      show(g, A.wing, x + 4 * A.ss, y - 1, 0.24, 0.9, fl * 0.75 + 0.2); show(g, A.body, x, y); show(g, A.wing, x, y, 0, 1, fl);
    }
    A.strip(g);
    const s = far(L, 232), base = H - Math.max(3, (H - L.horizon) * 0.25);
    this.palms(L).forEach(([x, q, f], i) => show(g, A.crown, x + (f ? -1 : 1) * 40 * s * q, base - 150 * s * q, 0.03 * Math.sin(T * 1.6 + i) + 0.03, q * (f ? -1 : 1), q));
    (L.portrait ? [[0.52, 0.86], [0.8, 0.74]] : [[0.36, 0.82], [0.54, 0.94], [0.76, 0.86]]).forEach(([x, k], i) => show(g, A.boats[i], w * x + Math.sin(T * 0.13 + i * 2) * 16 * L.unit, H - 5 - (i % 2) * 3 * L.unit + Math.sin(T * 1.5 + i * 1.7) * 1.4, 0.014 * Math.sin(T * 1.2 + i), i === 1 ? -k : k, k));
    // lục bình trôi theo sông, chỉ ở mấy hàng nước
    const x1 = w + 40, x0 = L.x0;
    (A.def.river || []).forEach((b, i) => { for (let j = 0; j < 2; j++) { const x = x1 - ((T * (9 + i * 2) + j * (x1 - x0) * 0.52 + i * 97) % (x1 - x0)); show(g, A.drift, x, L.y0 + (b.row + (j ? 0.3 : 0.97)) * L.cellH + Math.sin(T * 2 + i + j) * 1.5, 0.04 * Math.sin(T * 1.4 + j), 0.8, 0.8); } });
  },
  front() {},
};

export const SCENES = { vuon, ruong, dem, rung, cho };
