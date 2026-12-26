// Vẽ thời tiết: mưa, gió, giông sét. Chỉ đọc state.weather; sang khung hình nào tính vị trí khung đó, không giữ hạt.
import { C, INK } from '../art/ink.js';
import { WEATHER } from '../data/weather.js';

const TAU = Math.PI * 2;
const wave = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }; // số giả ngẫu nhiên cố định theo n

export function createSky() {
  const strikes = [];
  let flash = 0;

  /** Đậm dần lúc trời kéo tới, nhạt dần lúc tan. */
  const depth = (w) => Math.min(1, w.t / 1.2, (w.dur - w.t) / 1.5);

  function rain(g, L, t, k, calm) {
    const n = Math.round((calm ? 34 : 80) * Math.min(1.4, (L.w * L.h) / 5e5 + 0.45)), len = Math.max(15, 30 * L.unit), top = -len, span = L.h + len * 2;
    g.lineCap = 'round';
    for (const [c, lw, off] of [[INK, 3.6, 0], [C.bang, 1.8, 0]]) {
      g.strokeStyle = c; g.lineWidth = Math.max(1, lw * Math.min(1.2, L.unit + 0.2)); g.globalAlpha = k * (c === INK ? 0.2 : 0.85); g.beginPath();
      for (let i = 0; i < n; i++) {
        const sp = 1.5 + wave(i) * 0.7, y = top + ((t * sp * (calm ? 0.55 : 1) + wave(i + 0.5)) % 1) * span, x = wave(i + Math.floor(t * sp * (calm ? 0.55 : 1) + wave(i + 0.5)) * 0.37) * (L.w + 60) - (y / L.h) * 40;
        g.moveTo(x + off, y); g.lineTo(x - len * 0.17, y + len);
      }
      g.stroke();
    }
    // vòng nước tóe trên đất
    g.strokeStyle = C.diep; g.lineWidth = Math.max(1, 1.8 * L.unit); g.beginPath();
    for (let i = 0; i < n / 4; i++) {
      const a = t * 1.7 + wave(i * 3.1), p = a % 1, s = Math.floor(a) * 0.71 + i, r = (4 + 16 * p) * L.unit;
      const x = L.x0 + wave(s) * L.cellW * L.cols, y = L.y0 + wave(s + 0.3) * L.cellH * 5;
      g.moveTo(x + r, y); g.ellipse(x, y, r, r * 0.4, 0, 0, TAU);
    }
    g.globalAlpha = k * 0.4; g.stroke(); g.globalAlpha = 1;
  }

  function wind(g, L, w, t, k, calm) {
    const n = calm ? 5 : 11, slope = w.dir * 0.32;
    g.lineCap = 'round';
    for (const [c, lw, al] of [[INK, 6, 0.2], [C.diep, 3, 0.8]]) {
      g.strokeStyle = c; g.lineWidth = Math.max(1.4, lw * L.unit);
      for (let i = 0; i < n; i++) {
        const a = t * (0.34 + 0.2 * wave(i)) * (calm ? 0.6 : 1) + wave(i + 0.7), p = a % 1, s = Math.floor(a) * 0.37 + i;
        const len = (150 + 130 * wave(s + 0.2)) * L.unit, x = L.x0 - len + p * (L.w + len * 2 - L.x0), y0 = wave(s) * L.h * 1.2 - L.h * 0.1 - slope * L.w * 0.3, y = y0 + slope * x, curl = 15 * L.unit;
        g.globalAlpha = k * al * Math.sin(p * Math.PI);
        g.beginPath(); g.moveTo(x - len, y - slope * len); g.quadraticCurveTo(x - len * 0.4, y - slope * len * 0.4 - curl * 0.8, x, y);
        if (i % 3 === 0) g.arc(x, y - curl * w.dir * -1, curl, w.dir > 0 ? -Math.PI / 2 : Math.PI / 2, w.dir > 0 ? Math.PI * 0.8 : -Math.PI * 0.8, w.dir < 0);
        g.stroke();
      }
    }
    // lá bay
    for (let i = 0; i < (calm ? 4 : 10); i++) {
      const a = t * (0.3 + 0.24 * wave(i + 9)) + wave(i + 5), p = a % 1, s = Math.floor(a) * 0.53 + i, x = -20 + p * (L.w + 40), y = wave(s) * L.h * 1.2 - L.h * 0.1 + slope * (x - L.w * 0.3) + Math.sin(t * 5 + i) * 8 * L.unit;
      g.save(); g.globalAlpha = k; g.translate(x, y); g.rotate(t * 5 + i); g.scale(L.unit * 1.1, L.unit * 1.1);
      g.fillStyle = i % 2 ? C.hoe : C.laSang; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(-13, 1); g.bezierCurveTo(-7, -9, 5, -9, 13, 0); g.bezierCurveTo(5, 8, -7, 8, -13, 1); g.fill(); g.stroke(); g.restore();
    }
    g.globalAlpha = 1;
  }

  function zigzag(g, b, L) {
    const n = 7, u = Math.max(0.5, L.unit);
    g.beginPath();
    for (let i = 0; i <= n; i++) { const q = i / n, x = b.x + (i === n ? 0 : (wave(b.seed + i) - 0.5) * 78 * u), y = -10 + (b.y + 10) * q; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    const f = b.y * 0.45, s = wave(b.seed + 20) < 0.5 ? -1 : 1;
    g.moveTo(b.x + (wave(b.seed + 3) - 0.5) * 78 * u, -10 + (b.y + 10) * (3 / n)); g.lineTo(b.x + s * 60 * u, f + 30 * u); g.lineTo(b.x + s * 48 * u, f + 74 * u);
  }

  return {
    bolt(x, y) { strikes.push({ x, y, t: 0, seed: (x * 7.3 + y) % 97 }); flash = 1; },
    /** Vòng sáng báo chỗ sét sắp đánh, vẽ sát đất. */
    ground(g, L, state, t) {
      const w = state.weather;
      if (!w || w.kind !== 'sam') return;
      for (const b of w.bolts) {
        const q = Math.min(1, b.t / b.dur), x = L.px(b.col + 0.5), y = L.y0 + (b.row + 0.5) * L.cellH, R = Math.min(L.cellW, L.cellH) * (0.9 - 0.36 * q);
        g.save(); g.globalAlpha = 0.25 + 0.4 * q; g.fillStyle = C.hoeSang; g.fillRect(L.px(b.col), L.y0 + b.row * L.cellH, L.cellW, L.cellH);
        g.globalAlpha = 0.6 + 0.4 * Math.sin(t * (10 + 20 * q)); g.lineCap = 'round';
        for (const [c, lw] of [[INK, 10], [C.hoeSang, 5.5]]) { g.strokeStyle = c; g.lineWidth = Math.max(2, lw * L.unit); g.beginPath(); for (let i = 0; i < 4; i++) { const a = t * 2.4 + (i * TAU) / 4; g.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.6); g.ellipse(x, y, R, R * 0.6, 0, a, a + 0.95); } g.stroke(); }
        g.restore();
      }
    },
    front(g, L, state, t, dt, calm) {
      const w = state.weather, k = w && WEATHER[w.kind] ? Math.max(0, depth(w)) : 0;
      if (k > 0) {
        g.save();
        if (w.kind !== 'gio') { g.globalAlpha = k * (w.kind === 'sam' ? 0.34 : 0.2); g.fillStyle = C.chamDam; g.fillRect(-20, -20, L.w + 40, L.h + 40); g.globalAlpha = 1; }
        if (w.kind === 'mua') rain(g, L, t, k, calm); else if (w.kind === 'gio') wind(g, L, w, t, k, calm); else rain(g, L, t, k * 0.4, true);
        g.restore();
      }
      if (flash > 0) { flash = Math.max(0, flash - dt * 5); if (!calm) { g.globalAlpha = flash * 0.3; g.fillStyle = C.diep; g.fillRect(-20, -20, L.w + 40, L.h + 40); g.globalAlpha = 1; } }
      for (let i = strikes.length - 1; i >= 0; i--) {
        const b = strikes[i]; b.t += dt;
        if (b.t > 0.32) { strikes.splice(i, 1); continue; }
        g.save(); g.globalAlpha = Math.min(1, (0.32 - b.t) / 0.12); g.lineJoin = 'miter'; g.lineCap = 'butt';
        for (const [c, lw] of [[INK, 17], [C.hoeSang, 10], [C.diep, 4]]) { g.strokeStyle = c; g.lineWidth = Math.max(3, lw * L.unit); zigzag(g, b, L); g.stroke(); }
        g.restore();
      }
    },
    clear() { strikes.length = 0; flash = 0; },
  };
}
