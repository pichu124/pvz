// Bộ đồ nghề in khắc gỗ: nét mực phồng, mảng màu phẳng, giấy điệp, sinh số tất định.
import { INK, C } from '../../art/ink.js';
export { INK, C };
export const TAU = Math.PI * 2;

/** Số giả ngẫu nhiên theo hạt giống để cảnh vẽ lại lúc nào cũng y hệt. */
export function rng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  return r;
}

export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, k) => a + (b - a) * k;

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixed = new Map();
/** Trộn hai màu #rrggbb. */
export function mix(a, b, k) {
  const key = a + b + k;
  let v = mixed.get(key);
  if (!v) {
    const A = hex(a), B = hex(b);
    v = '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('');
    mixed.set(key, v);
  }
  return v;
}
/** Hàm nhuộm: đẩy mọi màu của một vật về phía màu không khí (xa, đêm, sương). */
export const toward = (color, k) => (c) => (c[0] === '#' && c.length === 7 ? mix(c, color, k) : c);

const paths = new Map();
export const P = (d) => {
  if (typeof d !== 'string') return d;
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
};

/** Nét than phồng: hai nét mảnh lệch nhau nên chỗ dày chỗ mỏng tùy hướng, giống mũi đục. */
export function inkLine(g, path, w, color = INK) {
  const p = P(path), o = w * 0.32;
  g.strokeStyle = color;
  g.lineWidth = w * 0.72;
  g.stroke(p);
  g.translate(o, o);
  g.stroke(p);
  g.translate(-o, -o);
}

/**
 * Đóng một vật lên giấy. parts: [d, màu, nét, dày] với nét: true = mực, chuỗi = màu, bỏ trống = không viền.
 * o: { flip, rot, tone, min } ; min là độ dày nét nhỏ nhất tính bằng px CSS.
 */
export function stamp(g, parts, x, y, s, o = {}) {
  const tone = o.tone || ((c) => c), min = (o.min ?? 1) / s;
  g.save();
  g.translate(x, y);
  if (o.rot) g.rotate(o.rot);
  g.scale(o.flip ? -s : s, s);
  g.lineJoin = g.lineCap = 'round';
  for (const [d, fill, line, w = 3] of parts) {
    if (fill) { g.fillStyle = tone(fill); g.fill(P(d)); }
    if (line) inkLine(g, d, Math.max(w, min), tone(line === true ? INK : line));
  }
  g.restore();
}

/** Canvas phụ, đơn vị vẽ vẫn là px CSS. */
export function sheet(w, h, scale, draw) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * scale));
  c.height = Math.max(1, Math.ceil(h * scale));
  const g = c.getContext('2d');
  g.scale(scale, scale);
  g.lineJoin = g.lineCap = 'round';
  draw(g);
  return { img: c, w: c.width / scale, h: c.height / scale };
}
export const put = (g, s, x, y) => g.drawImage(s.img, x, y, s.w, s.h);

/** Đường viền cắt tay: chữ nhật hơi méo, góc tròn. */
export function cutRect(g, x, y, w, h, j, r, rad = 0) {
  const n = () => (r() - 0.5) * 2 * j;
  const a = [x + n(), y + n()], b = [x + w + n(), y + n()], c = [x + w + n(), y + h + n()], d = [x + n(), y + h + n()];
  const mid = (p, q) => [(p[0] + q[0]) / 2 + n(), (p[1] + q[1]) / 2 + n()];
  const pts = [a, mid(a, b), b, mid(b, c), c, mid(c, d), d, mid(d, a)];
  g.beginPath();
  g.moveTo(...pts[7]);
  for (let i = 0; i < 8; i += 2) { g.arcTo(...pts[i], ...pts[i + 1], rad); g.lineTo(...pts[i + 1]); }
  g.closePath();
}

let grainTile = null;
/** Thớ giấy điệp: sợi, hạt óng và chỗ mực không ăn. Phủ rất nhẹ lên cả cảnh. */
export function grain(g, x, y, w, h, alpha = 1) {
  if (!grainTile) {
    grainTile = document.createElement('canvas');
    grainTile.width = grainTile.height = 384;
    const t = grainTile.getContext('2d'), r = rng(77);
    t.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const X = r() * 384, Y = r() * 384, a = r() * TAU, l = r.in(4, 20);
      t.strokeStyle = r() < 0.6 ? `rgba(255,248,231,${r.in(0.05, 0.2)})` : `rgba(42,26,20,${r.in(0.03, 0.09)})`;
      t.lineWidth = r.in(0.5, 1.2);
      t.beginPath(); t.moveTo(X, Y);
      t.quadraticCurveTo(X + Math.cos(a) * l * 0.5 + r.in(-4, 4), Y + Math.sin(a) * l * 0.5 + r.in(-4, 4), X + Math.cos(a) * l, Y + Math.sin(a) * l);
      t.stroke();
    }
    for (let i = 0; i < 900; i++) {
      t.fillStyle = r() < 0.65 ? `rgba(255,248,231,${r.in(0.1, 0.34)})` : `rgba(42,26,20,${r.in(0.05, 0.15)})`;
      const q = r.in(0.5, 1.5);
      t.fillRect(r() * 384, r() * 384, q, q * r.in(0.6, 1.6));
    }
  }
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = g.createPattern(grainTile, 'repeat');
  g.fillRect(x, y, w, h);
  g.restore();
}

/** Vân gỗ: nét dài mảnh chạy ngang trong mảng màu lớn. */
export function woodgrain(g, x, y, w, h, color, r, n) {
  g.save();
  g.strokeStyle = color; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const X = x + r() * w, Y = y + r() * h, l = r.in(w * 0.04, w * 0.2), a = r.in(-1.5, 1.5);
    g.lineWidth = r.in(0.7, 1.8);
    g.beginPath(); g.moveTo(X, Y); g.bezierCurveTo(X + l * 0.3, Y + a, X + l * 0.7, Y - a, X + l, Y + a * 0.4); g.stroke();
  }
  g.restore();
}

const f = (n) => n.toFixed(2);
/** Xoáy: chuỗi đường dẫn, dùng cho mây, sóng, vân gốc cây. */
export function curl(x, y, r, turn = 0, dir = 1, loops = 1.75, squash = 1) {
  const n = Math.round(loops * 26), pts = [];
  for (let i = 0; i <= n; i++) {
    const a = turn + (dir * i * TAU * loops) / n, q = r * (1 - (i / n) * 0.86);
    pts.push(`${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q * squash)}`);
  }
  return 'M' + pts.join('L');
}

/** Tàu lá xẻ (cau, dừa): sống lá cong, lá chét như răng lược. Gốc ở 0,0, vươn sang phải. */
export function frond(len, rise, droop, wide, n = 9) {
  const at = (t) => {
    const u = 1 - t, X = 2 * u * t * len * 0.42 + t * t * len, Y = 2 * u * t * -rise + t * t * droop;
    const dx = 2 * u * len * 0.42 + 2 * t * len * 0.58, dy = 2 * u * -rise + 2 * t * (droop + rise), m = Math.hypot(dx, dy) || 1;
    return [X, Y, dx / m, dy / m];
  };
  const prof = (t) => wide * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) ** 0.7;
  // s = 1 mép trên, -1 mép dưới; mỗi lá chét là một răng chĩa về phía ngọn.
  const tooth = (i, s) => {
    const [bx, by, dx, dy] = at(i / n), [tx, ty] = at(Math.min(1, (i + 0.75) / n)), q = prof((i + 0.3) / n);
    const nx = dy * s, ny = -dx * s;
    return [`${f(bx + nx * q * 0.16)} ${f(by + ny * q * 0.16)}`, `${f(tx + nx * q + dx * q * 0.6)} ${f(ty + ny * q + dy * q * 0.6)}`];
  };
  let d = 'M0 0';
  for (let i = 0; i < n; i++) { const [b, t] = tooth(i, 1); d += `L${b}L${t}`; }
  const [ex, ey, ux, uy] = at(1);
  d += `L${f(ex + ux * wide)} ${f(ey + uy * wide)}`;
  for (let i = n - 1; i >= 0; i--) { const [b, t] = tooth(i, -1); d += `L${t}L${b}`; }
  let spine = 'M0 0';
  for (let i = 1; i <= 10; i++) { const [X, Y] = at(i / 10.5); spine += `L${f(X)} ${f(Y)}`; }
  return { d: d + 'Z', spine };
}
