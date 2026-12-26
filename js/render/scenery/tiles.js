// Mặt sân 5 x 9: ô bàn cờ dịu, đất khô chưa cày, ô ngập, gốc cây chắn.
import { COLS } from '../../data/field.js';
import { INK, C, TAU, cutRect, inkLine, mix, rng, stamp } from './print.js';
import { lilyPad, maiPot, reeds, rock, stump } from './props.js';

const inSet = (cells) => { const s = new Set((cells || []).map(([r, c]) => r * COLS + c)); return (r, c) => r >= 0 && r < 5 && c >= 0 && c < COLS && s.has(r * COLS + c); };

/** Đường bao liền nhau của các ô kề, góc ngoài bo tròn; grow là phần nới ra (px). */
function cellsPath(L, has, grow, rad) {
  const p = new Path2D(), { x0, y0, cellW: W, cellH: H } = L;
  for (let r = 0; r < 5; r++) for (let c = 0; c < COLS; c++) {
    if (!has(r, c)) continue;
    const u = has(r - 1, c), d = has(r + 1, c), l = has(r, c - 1), q = has(r, c + 1);
    const x = x0 + c * W - (l ? 0.6 : grow), y = y0 + r * H - (u ? 0.6 : grow);
    const w = W + (l ? 0.6 : grow) + (q ? 0.6 : grow), h = H + (u ? 0.6 : grow) + (d ? 0.6 : grow);
    p.roundRect(x, y, w, h, [u || l ? 0 : rad, u || q ? 0 : rad, d || q ? 0 : rad, d || l ? 0 : rad]);
  }
  return p;
}
/** Viền ngoài của cụm ô (không vẽ cạnh chung). */
function cellsEdge(L, has, grow, rad) {
  const p = new Path2D(), { x0, y0, cellW: W, cellH: H } = L;
  for (let r = 0; r < 5; r++) for (let c = 0; c < COLS; c++) {
    if (!has(r, c)) continue;
    const u = has(r - 1, c), d = has(r + 1, c), l = has(r, c - 1), q = has(r, c + 1);
    const xa = x0 + c * W - (l ? 0 : grow), xb = x0 + (c + 1) * W + (q ? 0 : grow), ya = y0 + r * H - (u ? 0 : grow), yb = y0 + (r + 1) * H + (d ? 0 : grow);
    if (!u) { p.moveTo(xa + (l ? 0 : rad), ya); p.lineTo(xb - (q ? 0 : rad), ya); if (!q) p.arcTo(xb, ya, xb, ya + rad, rad); }
    if (!q) { p.moveTo(xb, ya + (u ? 0 : rad)); p.lineTo(xb, yb - (d ? 0 : rad)); if (!d) p.arcTo(xb, yb, xb - rad, yb, rad); }
    if (!d) { p.moveTo(xb - (q ? 0 : rad), yb); p.lineTo(xa + (l ? 0 : rad), yb); if (!l) p.arcTo(xa, yb, xa, yb - rad, rad); }
    if (!l) { p.moveTo(xa, yb - (d ? 0 : rad)); p.lineTo(xa, ya + (u ? 0 : rad)); if (!u) p.arcTo(xa, ya, xa + rad, ya, rad); }
  }
  return p;
}

function tuft(g, x, y, s, dark, light, r) {
  g.lineWidth = Math.max(1, 1.9 * s);
  g.strokeStyle = dark;
  g.beginPath();
  for (const k of [-1, 0, 1]) { const h = r.in(6, 10) * s; g.moveTo(x + k * 2.6 * s, y); g.quadraticCurveTo(x + k * 3.2 * s, y - h * 0.6, x + k * 6.4 * s, y - h * (k ? 0.85 : 1.15)); }
  g.stroke();
  if (light) { g.strokeStyle = light; g.beginPath(); g.moveTo(x - 1 * s, y - 1); g.lineTo(x - 1.4 * s, y - 6 * s); g.stroke(); }
}

/** pal: { a, b, seam, lip, tuft, light, dry, dryDark, dryLight, edge, bank, water, wave, foam, blossom } */
export function paintBoard(g, L, pal, def = {}) {
  const { x0, y0, cellW: W, cellH: H } = L, u = Math.min(W, H) / 96, r = rng(4021);
  const rowOn = new Set(def.rows || [0, 1, 2, 3, 4]), on = (row, c) => rowOn.has(row) && c >= 0 && c < COLS;
  const off = (row, c) => row >= 0 && row < 5 && !rowOn.has(row) && c >= 0 && c < COLS;
  const river = inSet((def.river || []).flatMap((b) => Array.from({ length: COLS }, (_, c) => [b.row, c])));
  const pond = inSet(def.water), water = (row, c) => pond(row, c) || river(row, c), blocked = inSet(def.blocked);
  const rad = 9 * u + 3, rim = Math.min(4 * u + 1.5, 5);
  g.lineJoin = g.lineCap = 'round';

  // đất khô chưa cày
  if (rowOn.size < 5) {
    g.fillStyle = pal.dry; g.fill(cellsPath(L, off, 0, rad * 0.6));
    for (let row = 0; row < 5; row++) if (!rowOn.has(row)) drySoil(g, L, row, pal, u, r);
  }

  // luống đất: viền dày bên dưới cho sân nhô lên
  const base = cellsPath(L, on, rim, rad);
  g.save(); g.translate(0, rim * 1.1); g.fillStyle = pal.edge; g.fill(base); g.restore();
  g.fillStyle = pal.seam; g.fill(base);

  for (let row = 0; row < 5; row++) for (let c = 0; c < COLS; c++) {
    if (!on(row, c)) continue;
    const X = x0 + c * W, Y = y0 + row * H, odd = (row + c) % 2, col = odd ? pal.b : pal.a;
    g.fillStyle = col;
    cutRect(g, X + 0.8, Y + 0.8, W - 1.6, H - 1.6, Math.min(1.5, u * 1.3), r, 5 * u);
    g.fill();
    if (water(row, c)) continue;
    // mép dưới luống sẫm hơn một chút, giúp đọc hàng
    g.fillStyle = pal.lip; g.globalAlpha = 0.5;
    g.beginPath(); g.moveTo(X + 2, Y + H - 1.5); g.lineTo(X + W - 2, Y + H - 1.5); g.lineTo(X + W - 2, Y + H - 5 * u);
    g.quadraticCurveTo(X + W * r.in(0.4, 0.6), Y + H - r.in(1.5, 4) * u, X + 2, Y + H - r.in(4, 7) * u); g.fill();
    // nét đục sáng, chỗ mực không ăn
    g.globalAlpha = 0.5; g.strokeStyle = pal.light; g.lineWidth = Math.max(0.8, 1.5 * u);
    g.beginPath();
    for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) { const x = X + r.in(0.1, 0.72) * W, y = Y + r.in(0.12, 0.84) * H, l = r.in(7, 19) * u; g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 2 * u, x + l, y + r.in(-1, 1)); }
    g.stroke();
    // vạch răng lược ở hai góc ô sẫm, cho sân có nhịp như bản khắc (góp ý của Gemini)
    if (odd) {
      g.globalAlpha = 0.55; g.strokeStyle = pal.lip; g.lineWidth = Math.max(0.9, 1.8 * u);
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const d = (7 + i * 6) * u, l = (13 - i * 2.6) * u;
        g.moveTo(X + d, Y + 5 * u); g.lineTo(X + d, Y + 5 * u + l);
        g.moveTo(X + W - d, Y + H - 9 * u); g.lineTo(X + W - d, Y + H - 9 * u - l);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    if (blocked(row, c)) continue;
    // cỏ mọc ở rìa ô, chừa giữa ô cho nhân vật
    const spots = [[0.13, 0.94], [0.88, 0.93], [0.1, 0.3], [0.9, 0.26], [0.5, 0.2], [0.84, 0.55]];
    for (const [sx, sy] of spots) if (r() < 0.3) tuft(g, X + (sx + r.in(-0.04, 0.04)) * W, Y + (sy + r.in(-0.03, 0.02)) * H, u * r.in(0.75, 1.05), pal.tuft, pal.light, r);
    if (r() < 0.2) {
      const x = X + r.pick([0.12, 0.86]) * W, y = Y + r.in(0.2, 0.75) * H, q = 2.3 * u + 0.4;
      g.fillStyle = pal.blossom; g.beginPath();
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; g.moveTo(x + Math.cos(a) * q * 2.4, y + Math.sin(a) * q * 1.5); g.ellipse(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8, q, q * 0.8, 0, 0, TAU); }
      g.fill(); g.fillStyle = pal.core; g.beginPath(); g.arc(x, y, q * 0.8, 0, TAU); g.fill();
    }
  }
  inkLine(g, cellsEdge(L, on, rim, rad), Math.max(1.4, 2.6 * u), pal.line);

  if ((def.water || []).length || (def.river || []).length) paintWater(g, L, pal, water, u, r, river);
  for (const [row, c] of def.fest?.den ? [] : def.blocked || []) { // đèn kéo quân là hình động, board.js vẽ
    const X = x0 + (c + 0.5) * W, Y = y0 + (row + 0.84) * H, s = Math.min(W / 108, H / 90);
    g.fillStyle = 'rgba(28,20,14,.26)'; g.beginPath(); g.ellipse(X + 3 * s, Y + 2 * s, 52 * s, 11 * s, 0, 0, TAU); g.fill();
    stamp(g, def.tet ? maiPot() : pal.rocky ? rock() : stump(), X, Y, s, { min: 1.4 });
  }
}

function drySoil(g, L, row, pal, u, r) {
  const { x0, y0, cellW: W, cellH: H } = L, Y = y0 + row * H, X1 = x0 + COLS * W;
  g.save();
  g.beginPath(); g.rect(x0, Y, 9 * W, H); g.clip();
  // từng mảng đất nứt
  for (let i = 0; i < 26; i++) {
    g.fillStyle = i % 2 ? pal.dryLight : pal.dryDark; g.globalAlpha = 0.32;
    const x = r.in(x0, X1), y = Y + r() * H, w = r.in(18, 60) * u, h = r.in(5, 12) * u;
    g.beginPath(); g.ellipse(x, y, w, h, r.in(-0.1, 0.1), 0, TAU); g.fill();
  }
  g.globalAlpha = 0.6; g.strokeStyle = pal.dryLine; g.lineWidth = Math.max(0.9, 1.9 * u);
  g.beginPath();
  for (let c = 0; c < COLS; c++) {
    let x = x0 + (c + r.in(0.15, 0.6)) * W, y = Y + r.in(0.15, 0.7) * H;
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += r.in(6, 18) * u; y += r.in(-9, 9) * u; g.lineTo(x, y);
      if (r() < 0.6) { g.lineTo(x + r.in(-6, 8) * u, y + r.pick([-1, 1]) * r.in(6, 14) * u); g.moveTo(x, y); }
    }
  }
  g.stroke(); g.globalAlpha = 1;
  // cục đất, sỏi, cỏ úa
  for (let i = 0; i < 13; i++) {
    const x = r.in(x0 + 8, X1 - 14), y = Y + r.in(0.14, 0.9) * H, q = r.in(3, 6.5) * u;
    g.fillStyle = pal.dryDark; g.beginPath(); g.ellipse(x + 1, y + 1.4 * u, q * 1.2, q * 0.75, 0, 0, TAU); g.fill();
    g.fillStyle = pal.dryLight; g.beginPath(); g.ellipse(x, y, q, q * 0.62, 0, 0, TAU); g.fill();
  }
  for (let i = 0; i < 9; i++) tuft(g, r.in(x0 + 10, X1 - 10), Y + r.in(0.3, 0.95) * H, u * r.in(0.9, 1.2), pal.dryLine, null, r);
  g.restore();
}

/** Ô ngập: bờ bùn, nước chàm, sóng vảy cá, lá súng con. */
function paintWater(g, L, pal, has, u, r, river) {
  const { x0, y0, cellW: W, cellH: H } = L, inset = -4.5 * u, rad = 15 * u;
  const pool = cellsPath(L, has, inset, rad), edge = cellsEdge(L, has, inset, rad);
  g.strokeStyle = pal.bank; g.lineWidth = 12 * u; g.stroke(edge);
  g.strokeStyle = mix(pal.bank, C.diep, 0.28); g.lineWidth = 4 * u;
  g.save(); g.translate(-1.5 * u, -3 * u); g.stroke(edge); g.restore();
  g.fillStyle = pal.water; g.fill(pool);
  g.save(); g.clip(pool);
  // bóng bờ trên mặt nước
  g.save(); g.translate(0, 4 * u); g.strokeStyle = pal.deep; g.lineWidth = 8 * u; g.stroke(edge); g.restore();
  g.strokeStyle = pal.wave; g.lineWidth = Math.max(1, 1.9 * u);
  const sw = W / 4, sh = H / 5.2;
  g.beginPath();
  for (let row = 0; row < 5; row++) for (let c = 0; c < COLS; c++) {
    if (!has(row, c)) continue;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      const x = x0 + c * W + (i + (j % 2 ? 0 : 0.5)) * sw, y = y0 + row * H + (j + 1.05) * sh;
      for (const q of [0.44, 0.22]) { g.moveTo(x - sw * q, y); g.ellipse(x, y, sw * q, sh * q * 1.5, 0, Math.PI, TAU); }
    }
  }
  g.stroke();
  g.strokeStyle = pal.foam; g.lineWidth = Math.max(1.2, 2.6 * u); g.beginPath();
  for (let row = 0; row < 5; row++) for (let c = 0; c < COLS; c++) if (has(row, c)) for (let i = 0; i < 3; i++) {
    const x = x0 + (c + r.in(0.1, 0.7)) * W, y = y0 + (row + r.in(0.2, 0.86)) * H, l = r.in(9, 20) * u; g.moveTo(x, y); g.lineTo(x + l, y);
  }
  g.stroke();
  g.restore();
  inkLine(g, edge, Math.max(1.5, 3 * u), INK);
  for (let row = 0; row < 5; row++) for (let c = 0; c < COLS; c++) {
    if (!has(row, c) || river(row, c)) continue; // sông để trống cho ghe trôi
    const X = x0 + c * W, Y = y0 + row * H, k = (row * 3 + c * 5) % 4;
    stamp(g, lilyPad(11, k === 1), X + (k < 2 ? 0.17 : 0.82) * W, Y + (k % 2 ? 0.24 : 0.88) * H, u * 0.95);
    if (k !== 2) stamp(g, lilyPad(7, false), X + (k < 2 ? 0.32 : 0.68) * W, Y + (k % 2 ? 0.19 : 0.93) * H, u * 0.95, { flip: true });
    if (!has(row, c + 1) && !has(row - 1, c)) stamp(g, reeds(), X + 0.94 * W, Y + 0.18 * H, u * 0.55);
  }
}
