// Mảnh ghép dùng chung giữa các khu vườn: trời, đồi, sân gạch, ảnh dựng sẵn cho phần chuyển động.
import { C, INK, TAU, clamp, curl, inkLine, lerp, mix, rng, sheet, stamp } from './print.js';
import { cloud } from './props.js';

/** Dựng sẵn một vật thành ảnh. box: [trái, trên, phải, dưới] theo đơn vị của vật. */
export function sprite(parts, s, scale, [l, t, r, b], o) {
  const pad = 5, sh = sheet((r - l) * s + pad * 2, (b - t) * s + pad * 2, scale, (g) => stamp(g, parts, pad - l * s, pad - t * s, s, o));
  return { ...sh, ox: pad - l * s, oy: pad - t * s };
}
export function show(g, sp, x, y, rot = 0, sx = 1, sy = 1) {
  if (!rot && sx === 1 && sy === 1) { g.drawImage(sp.img, x - sp.ox, y - sp.oy, sp.w, sp.h); return; }
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy);
  g.drawImage(sp.img, -sp.ox, -sp.oy, sp.w, sp.h); g.restore();
}

/** Trời in nhiều bản: mỗi dải một màu phẳng, mép lượn. */
export function skyBands(g, w, top, bottom, cols, r) {
  g.fillStyle = cols[0]; g.fillRect(0, top, w, bottom - top + 2);
  const n = cols.length, H = bottom - top;
  for (let i = 1; i < n; i++) {
    const y = top + H * (i / n) ** 0.9, amp = Math.min(9, H * 0.05), k = Math.max(3, Math.round(w / 260)), ph = r() * TAU;
    g.fillStyle = cols[i]; g.beginPath(); g.moveTo(0, bottom + 2); g.lineTo(0, y);
    for (let j = 0; j < k; j++) { const a = (j / k) * w, b = ((j + 1) / k) * w; g.bezierCurveTo(a + (b - a) * 0.35, y - amp * Math.sin(j * 1.7 + ph) * 1.6, a + (b - a) * 0.65, y + amp * Math.sin(j * 1.7 + ph) * 1.6, b, y); }
    g.lineTo(w, bottom + 2); g.fill();
  }
}

/** Mặt trời khắc: đĩa đỏ, vòng sáng, tia răng lược. */
export function sun(g, x, y, R, disc, ring, line, rays = 22) {
  g.save(); g.translate(x, y); g.lineCap = 'round';
  g.fillStyle = ring; g.beginPath(); g.arc(0, 0, R * 1.36, 0, TAU); g.fill();
  g.strokeStyle = line; g.lineWidth = Math.max(1, R * 0.075); g.beginPath();
  for (let i = 0; i < rays; i++) { const a = (i / rays) * TAU, q = i % 2 ? 1.62 : 1.8; g.moveTo(Math.cos(a) * R * 1.46, Math.sin(a) * R * 1.46); g.lineTo(Math.cos(a) * R * q, Math.sin(a) * R * q); }
  g.stroke();
  g.fillStyle = disc; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  g.restore();
}

/** Đồi bát úp: vòm chồng nhau, trong có vòng khắc đồng tâm. */
export function mounds(g, w, base, h, n, col, dark, r, o = {}) {
  const step = w / n, list = [];
  for (let i = -1; i <= n; i++) list.push({ x: (i + 0.5) * step + r.in(-0.25, 0.25) * step, h: h * r.in(0.6, 1), w: step * r.in(0.75, 1.05) });
  list.sort((a, b) => b.h - a.h);
  for (const m of list) {
    const arc = (k) => { const W = m.w * k, H = m.h * k; g.beginPath(); g.moveTo(m.x - W, base + 2); g.bezierCurveTo(m.x - W * 0.72, base - H * 0.92, m.x - W * 0.3, base - H, m.x, base - H); g.bezierCurveTo(m.x + W * 0.34, base - H, m.x + W * 0.7, base - H * 0.8, m.x + W, base + 2); };
    arc(1); g.fillStyle = col; g.fill();
    if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.lw || 2; g.stroke(); }
    g.strokeStyle = dark; g.lineWidth = Math.max(1, (o.lw || 2) * 0.8);
    for (const k of o.rings || [0.8, 0.6]) { arc(k); g.stroke(); }
  }
}

/** Núi đá vôi: cột đá dựng đứng, nét đục dọc. */
export function karst(g, w, base, h, n, col, shade, r, line) {
  const list = [];
  for (let i = 0; i <= n; i++) list.push({ x: ((i + r.in(-0.3, 0.3)) / n) * w, h: h * r.in(0.45, 1), w: (w / n) * r.in(0.42, 0.7) });
  list.sort((a, b) => b.h - a.h);
  for (const { x, h: H, w: W } of list) {
    const k = r.in(0.3, 0.55);
    const d = `M${x - W} ${base + 2}C${x - W * 0.86} ${base - H * 0.4} ${x - W * 0.8} ${base - H * k} ${x - W * 0.55} ${base - H * (k + 0.14)}C${x - W * 0.5} ${base - H * 0.86} ${x - W * 0.26} ${base - H} ${x} ${base - H}C${x + W * 0.3} ${base - H} ${x + W * 0.44} ${base - H * 0.84} ${x + W * 0.5} ${base - H * 0.66}C${x + W * 0.74} ${base - H * 0.6} ${x + W * 0.82} ${base - H * 0.3} ${x + W} ${base + 2}Z`;
    const p = new Path2D(d);
    g.fillStyle = col; g.fill(p);
    g.save(); g.clip(p); g.fillStyle = shade; g.beginPath(); g.moveTo(x + W * 0.12, base - H * 1.02); g.bezierCurveTo(x + W * 0.3, base - H * 0.6, x + W * 0.2, base - H * 0.3, x + W * 0.42, base + 3); g.lineTo(x + W * 1.1, base + 3); g.lineTo(x + W * 1.1, base - H * 1.02); g.fill();
    g.strokeStyle = shade; g.lineWidth = Math.max(1, H * 0.025); g.beginPath();
    for (let i = 0; i < 4; i++) { const a = x - W * (0.5 - i * 0.17); g.moveTo(a, base - H * r.in(0.55, 0.8)); g.quadraticCurveTo(a - W * 0.05, base - H * 0.4, a - W * 0.08, base - H * r.in(0.1, 0.3)); }
    g.stroke(); g.restore();
    if (line) { g.strokeStyle = line; g.lineWidth = 1.6; g.stroke(p); }
  }
}

/** Sân gạch chạy dọc bên trái sân, dưới chân đàn trâu. */
export function brickYard(g, x, y, w, h, u, col, line, light, r) {
  if (w < 4) return;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = col; g.fillRect(x, y, w, h);
  const bh = Math.max(11, 17 * u), bw = bh * 2.3;
  for (let j = 0, Y = y; Y < y + h; j++, Y += bh) for (let X = x + w + (j % 2 ? bw / 2 : 0); X > x - bw; X -= bw) {
    const q = r();
    if (q < 0.34) { g.fillStyle = q < 0.17 ? light : line; g.globalAlpha = 0.3; g.fillRect(X - bw + 1, Y + 1, bw - 2, bh - 2); g.globalAlpha = 1; }
  }
  g.strokeStyle = line; g.lineWidth = Math.max(0.8, 1.5 * u); g.beginPath();
  for (let j = 0, Y = y; Y < y + h; j++, Y += bh) {
    g.moveTo(x, Y); g.lineTo(x + w, Y + r.in(-0.6, 0.6));
    for (let X = x + w + (j % 2 ? bw / 2 : 0); X > x - bw; X -= bw) { g.moveTo(X, Y); g.lineTo(X + r.in(-0.7, 0.7), Y + bh); }
  }
  g.stroke(); g.restore();
}

/** Bóng đổ phẳng dưới chân vật. */
export function shadow(g, x, y, rx, ry, a = 0.22) {
  g.fillStyle = `rgba(30,20,12,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
}

/** Bầy mây trôi, dựng sẵn thành ảnh; trả về hàm vẽ theo t. */
export function cloudDrift(L, scale, list, fill, shade, line) {
  const H = Math.max(24, L.horizon), made = list.map(({ i, x, y, s, v }) => {
    const size = clamp((H * s) / 60, 0.16, Math.min(1.5, (L.w * 0.17) / 100 + 0.12));
    return { sp: sprite(cloud(i, fill, shade, line, 3), size, scale, [-136, -66, 112, 4]), x: x * L.w, y: y * H, v: v * size, half: 130 * size };
  });
  return (g, t) => {
    for (const c of made) {
      const span = L.w + c.half * 2;
      const x = (((c.x + c.half + t * c.v) % span) + span) % span - c.half;
      show(g, c.sp, x, c.y);
    }
  };
}

export { C, INK, TAU, clamp, curl, inkLine, lerp, mix, rng, sheet, stamp };
