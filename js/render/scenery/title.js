// Tranh bìa trang chủ: vườn nhà lúc nắng lên, cây đứng gác bên trái, quái mò ra từ bụi tối bên phải.
import { C, INK, TAU, clamp, inkLine, lerp, mounds, rng, shadow, sheet, show, sprite, stamp } from './kit.js';
import { grain, put, toward, woodgrain } from './print.js';
import * as P from './props.js';
import { buildDecor, decorBack, decorFront } from './decor.js';

export const TITLE_SPRITES = ['sen', 'ot', 'saurieng', 'tre', 'mit', 'bacha', 'trau', 'sau', 'kien', 'chuot', 'cua', 'heo', 'qua'];

const DUSK = '#3a2748';
let last = null;

/** Khung bố cục: tính một lần theo cỡ màn. */
function plan(w, h) {
  const tall = w < h * 1.05, u = tall ? Math.min(w / 470, h / 760) : Math.min(h / 560, w / 990);
  const hz = h * (tall ? 0.42 : 0.55), cx = w / 2;
  const disc = tall ? { x: cx, y: h * 0.185, r: Math.min(w * 0.4, h * 0.17) } : { x: cx, y: h * 0.295, r: Math.min(h * 0.252, w * 0.19) };
  const foot = tall ? Math.min(h * 0.65, hz + 268 * u) : h;
  // [id, cách mép (đơn vị u), cách đường chân (u), cỡ, trạng thái riêng]
  const heroes = tall
    ? [['trau', 92, 204, 0.8], ['tre', 212, 164, 0.88, { level: 2 }], ['mit', 42, 122, 0.92], ['bacha', 134, 104, 0.94, { level: 2 }], ['sen', 46, 22, 0.98, { level: 2 }], ['saurieng', 220, 56, 1], ['ot', 134, 0, 1.12, { level: 2 }]]
    : [['trau', 150, 236, 1], ['tre', 268, 204, 0.94, { level: 2 }], ['mit', 64, 150, 1.02], ['bacha', 166, 150, 1, { level: 2 }], ['saurieng', 262, 104, 1], ['sen', 66, 36, 1.12, { level: 2 }], ['ot', 184, 14, 1.24, { level: 2 }]];
  const pests = tall
    ? [['heo', 66, 186, 0.86], ['qua', 122, 266, 0.72, { state: 'fly' }], ['cua', 54, 106, 0.84], ['sau', 128, 52, 1], ['chuot', 44, 10, 0.86], ['kien', 222, 6, 0.6], ['kien', 146, -2, 0.6]]
    : [['heo', 116, 204, 1.1], ['qua', 236, 338, 0.92, { state: 'fly' }], ['cua', 238, 172, 0.9], ['kien', 296, 116, 0.66], ['chuot', 76, 104, 1], ['sau', 196, 30, 1.2], ['kien', 60, 26, 0.72]];
  return { w, h, tall, u, hz, cx, disc, foot, heroes, pests };
}

/** Nhân vật to nhất trên tranh bìa chiếm bao nhiêu px CSS cho mỗi đơn vị khung hình: in hình đúng cỡ đó là nét, in to hơn chỉ tốn bộ nhớ. */
export function titleScale(w, h) {
  const M = plan(w, h);
  return M.u * Math.max(...[...M.heroes, ...M.pests].map((c) => c[3]));
}

/** Thửa vườn ô bàn cờ nhìn phối cảnh, chụm về chân trời. */
function plot(g, M, r) {
  const { w, h, hz, cx, u } = M, vy = hz - 70 * u, bottom = h + 6, n = M.tall ? 8 : 12, rows = M.tall ? 9 : 7, top = hz + 26 * u;
  const col = (i) => cx + ((i - n / 2) / (n / 2)) * w * (M.tall ? 1.18 : 0.86);
  const X = (i, y) => lerp(cx, col(i), (y - vy) / (bottom - vy));
  const ys = Array.from({ length: rows + 1 }, (_, j) => top + (bottom - top) * (j / rows) ** 1.55);
  g.fillStyle = '#a5c464'; g.beginPath(); g.moveTo(X(0, top), top); g.lineTo(X(n, top), top); g.lineTo(X(n, bottom), bottom); g.lineTo(X(0, bottom), bottom); g.fill();
  g.fillStyle = '#b4d076';
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) if ((i + j) % 2) {
    const a = ys[j], b = ys[j + 1], q = () => r.in(-1.4, 1.4);
    g.beginPath(); g.moveTo(X(i, a) + q(), a + q()); g.lineTo(X(i + 1, a) + q(), a + q()); g.lineTo(X(i + 1, b) + q(), b + q()); g.lineTo(X(i, b) + q(), b + q()); g.fill();
  }
  g.strokeStyle = '#8eae52'; g.lineWidth = 1.4 * u; g.beginPath();
  for (let i = 0; i <= n; i++) { g.moveTo(X(i, top), top); g.lineTo(X(i, bottom), bottom); }
  for (const y of ys) { g.moveTo(X(0, y), y); g.lineTo(X(n, y), y); }
  g.stroke();
  inkLine(g, `M${X(0, bottom)} ${bottom}L${X(0, top)} ${top}L${X(n, top)} ${top}L${X(n, bottom)} ${bottom}`, 2.6 * u, '#5c5a26');
  // cỏ và nét đục, thưa ở giữa cho nút bấm
  for (let i = 0; i < 46; i++) {
    const y = r.in(top + 10, h - 6), k = (y - vy) / (bottom - vy), x = r() * w, s = u * k * 1.1;
    g.strokeStyle = r() < 0.5 ? '#7fa045' : '#cfe39a'; g.lineWidth = Math.max(1, 2 * s); g.beginPath();
    if (r() < 0.5) for (const d of [-1, 0, 1]) { g.moveTo(x + d * 3 * s, y); g.lineTo(x + d * 6 * s, y - (d ? 8 : 11) * s); }
    else { g.moveTo(x, y); g.lineTo(x + r.in(8, 22) * s, y + r.in(-1, 1)); }
    g.stroke();
  }
}

function paintMid(g, M) {
  const { w, h, hz, u, tall } = M, r = rng(88), hillH = tall ? h * 0.13 : h * 0.17;
  mounds(g, w, hz + 2, hillH, tall ? 4 : 6, '#a5cbb2', '#8cb99f', r, { lw: 2 * u });
  mounds(g, w, hz + 2, hillH * 0.62, tall ? 5 : 8, '#8dbf7a', '#74a868', r, { lw: 2 * u, line: '#5c8f52' });
  const haze = toward('#a9cf96', 0.36);
  for (const [x, s] of tall ? [[0.56, 0.24]] : [[0.4, 0.26], [0.585, 0.22]]) stamp(g, P.house(false), w * x, hz + 2, u * s, { tone: haze, min: 0.8 });
  for (let x = w * 0.2, i = 0; x < w * 0.86; x += r.in(38, 74) * u, i++) stamp(g, P.foliage(20 + i, 78, 38, i % 3 ? '#7ab35e' : '#93c46b', '#5c9348', '#48783a', 5), x, hz + 4, u * r.in(0.5, 0.86));
  // nền cỏ, thửa vườn, đường đất
  g.fillStyle = '#93b551'; g.fillRect(0, hz, w, h - hz + 4);
  woodgrain(g, 0, hz + 8, w, h - hz, '#a7c766', r, 40);
  plot(g, M, r);
  // hàng rào đứt quãng: bên trái còn nguyên, bên phải quái đã phá
  const fs = u * 0.82, fy = hz + 24 * u;
  stamp(g, P.fence((w * (tall ? 0.62 : 0.66)) / fs, 50, 5), tall ? w * 0.1 : w * 0.14, fy, fs);
  const bx = tall ? w * 0.735 : w * 0.812;
  stamp(g, [['M-4 3L2 -46L8 -50L12 -42L4 3Z', C.hoe, true, 3], ['M20 4L64 -8L66 -2L22 9Z', C.hoeSang, true, 3], ['M34 -4L52 -34L57 -31L41 0Z', C.hoeDam, true, 3]], bx, fy, fs);
  // nhà bên trái, cau, chuối, đống rơm, lu nước
  const hs = u * (tall ? 0.78 : 0.98), hx = tall ? 84 * u : 142 * u, hy = hz + (tall ? 22 : 26) * u;
  M.palms.forEach(([x, k]) => stamp(g, P.arecaTrunk(), x, hz + 14 * u, k));
  stamp(g, P.banana(), hx + 178 * hs, hz + 20 * u, u * (tall ? 0.66 : 0.9));
  shadow(g, hx + 10 * u, hy, 150 * hs, 10 * hs);
  stamp(g, P.house(false), hx, hy, hs);
  if (!tall) stamp(g, P.strawStack(), hx + 252 * u, hz + 26 * u, u * 0.62);
  // bụi tre tối bên phải, nơi quái chui ra
  const dusk = toward(DUSK, 0.52), dusk2 = toward(DUSK, 0.34), k = tall ? 0.8 : 1;
  // khối lá tối phía sau để mắt rình nổi lên
  for (const [x, y, s, i] of [[196, 10, 1.25, 5], [70, 10, 2.1, 6]]) stamp(g, P.foliage(50 + i, i === 5 ? 150 : 108, i === 5 ? 104 : 142, '#33404a', '#4a4560', '#241a30', 9), w - x * u * k, hz + y * u, u * s * k);
  for (const [x, s, seed, n] of [[30, 1.9, 5, 5], [150, 1.6, 9, 5], [240, 1.15, 14, 4]]) stamp(g, P.bamboo(seed, n, 170), w - x * u * k, hz + 34 * u, u * s * k * (tall ? 0.86 : 1), { tone: dusk });
  for (const [x, y, s, i] of [[250, 34, 0.9, 1], [150, 42, 1.3, 2], [20, 44, 1.5, 3]]) stamp(g, P.foliage(40 + i, 130, 74, C.laDam, C.la), w - x * u * k, hz + y * u, u * s * k, { tone: dusk2 });
  for (let x = -4; x < 330; x += 34) stamp(g, P.fern(), w - x * u * k, hz + (52 + 5 * Math.sin(x)) * u, u * k * (0.9 + 0.3 * Math.sin(x * 2)), { tone: dusk2 });
  // bóng tối loang xuống vườn, từng nấc phẳng
  for (const [q, a] of [[1, 0.1], [0.78, 0.11], [0.55, 0.12]]) {
    g.fillStyle = `rgba(48,28,66,${a})`; g.beginPath();
    const W = (tall ? 236 : 400) * u * q, y0 = hz + 36 * u;
    g.moveTo(w, y0); g.lineTo(w - W * 0.72, y0);
    g.bezierCurveTo(w - W * 1.06, y0 + 60 * u, w - W * 0.84, y0 + 120 * u, w - W * 0.98, y0 + 190 * u * q);
    g.bezierCurveTo(w - W * 0.9, y0 + 260 * u * q, w - W * 0.5, y0 + 250 * u * q, w - W * 0.36, y0 + 320 * u * q); g.lineTo(w, y0 + 330 * u * q); g.fill();
  }
}

/** Khung lá gần mắt người xem ở hai góc dưới, để hở giữa. */
function paintCorner(g, M, right) {
  const { u, tall } = M, k = u * (tall ? 0.95 : 1.15), t = right ? toward(DUSK, 0.45) : undefined;
  const X = 0, Y = 0;
  if (right) {
    stamp(g, P.foliage(61, 190, 74, C.laDam, C.la), X - 26 * k, Y + 26 * k, k * 1.05, { tone: t });
    stamp(g, P.fern(), X - 108 * k, Y + 6 * k, k * 1.7, { tone: t });
    stamp(g, P.mushroom(), X - 60 * k, Y - 2 * k, k * 1.2, { tone: toward(DUSK, 0.2) });
  } else {
    stamp(g, P.foliage(62, 170, 66, C.la, C.laDam), X + 16 * k, Y + 24 * k, k * 1.05);
    stamp(g, P.flowerTuft(C.son, C.hoe), X + 92 * k, Y + 4 * k, k * 1.9);
    stamp(g, P.flowerTuft(C.hoe, C.son), X + 40 * k, Y - 10 * k, k * 1.8);
    stamp(g, P.flowerTuft(C.hongSang, C.hoe), X + 122 * k, Y + 8 * k, k * 1.4);
  }
}

function build(w, h, scale) {
  const M = plan(w, h), { u, tall } = M;
  M.palms = (tall ? [[196, 0.92], [232, 0.72], [18, 1.06]] : [[300, 1.12], [344, 0.86], [24, 1.36]]).map(([x, k]) => [x * u, k * u]);
  const mid = sheet(w, h, scale, (g) => { paintMid(g, M); g.globalCompositeOperation = 'source-atop'; grain(g, 0, 0, w, h); });
  const crown = sprite(P.arecaCrown(), u, scale, [-104, -92, 104, 74]);
  const cl = (i, s, line = '#c98a4c') => sprite(P.cloud(i, C.diep, '#f0b57c', line, 3), s * u, scale, [-136, -66, 112, 4]);
  const kc = tall ? 0.72 : 1.25;
  const D = M.disc, clouds = [
    [cl(0, 1.0 * kc), D.x - D.r * 1.36, D.y + D.r * 0.72, 9, 0], [cl(1, 0.8 * kc), D.x + D.r * 1.42, D.y + D.r * 0.2, 8, 2], [cl(2, 0.86 * kc), D.x + D.r * 1.12, D.y + D.r * 0.98, 12, 4], [cl(1, 0.6 * kc), D.x - D.r * 1.5, D.y - D.r * 0.5, 7, 1],
  ];
  const corner = (right) => { const k = u * (tall ? 0.95 : 1.15), sh = sheet(230 * k, 130 * k, scale, (g) => { g.translate(right ? 224 * k : 6 * k, 124 * k); paintCorner(g, M, right); }); return { ...sh, ox: right ? 224 * k : 6 * k, oy: 124 * k }; };
  const puff = sprite(P.cloud(1, C.diep, '#f0b57c', '#c98a4c', 4), u * 0.42, scale, [-80, -50, 64, 4]);
  const petal = sprite([['M-8 0C-4 -8 6 -7 9 0C4 6 -4 7 -8 0Z', C.hongSang, C.hongDam, 1.8]], u * 0.9, scale, [-10, -9, 11, 9]);
  const hen = [P.hen(C.hoe, C.hoeDam, C.cham), P.hen(C.diep, C.giay, C.son)].map((k) => ({ body: sprite(k.body, u * 0.62, scale, [-44, -74, 40, 3]), legs: sprite(k.legs, u * 0.62, scale, [-10, -18, 14, 3]) }));
  return { key: `${w}x${h}@${scale}`, M, mid, crown, clouds, left: corner(false), right: corner(true), petal, puff, hen, scale, deco: null };
}

/** g dùng đơn vị px CSS (đã scale theo dpr). bank thiếu nhân vật nào thì bỏ qua nhân vật đó. */
export function paintTitle(g, w, h, t, bank, calm = false, own = []) {
  const scale = clamp(g.getTransform().a || 1, 1, 2.5), key = `${w}x${h}@${scale}`;
  if (!last || last.key !== key) last = build(w, h, scale);
  const { M, mid, crown, clouds, petal } = last, { u, hz, disc: D, foot, tall } = M, T = calm ? 0 : t;
  g.save();
  g.lineJoin = g.lineCap = 'round';

  // trời: tia nắng xoay rất chậm quanh đĩa sáng, chỗ đặt tên game
  g.fillStyle = '#ffd98c'; g.fillRect(0, 0, w, hz + 8);
  const far = Math.hypot(w, h), n = 18, rot = T * 0.018;
  g.fillStyle = '#ffe3a4'; g.beginPath();
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU, b = a + (Math.PI / n) * 1.02; g.moveTo(D.x, D.y); g.lineTo(D.x + Math.cos(a) * far, D.y + Math.sin(a) * far); g.lineTo(D.x + Math.cos(b) * far, D.y + Math.sin(b) * far); }
  g.fill();
  g.fillStyle = '#ffcf73'; g.beginPath(); g.arc(D.x, D.y, D.r * 1.13, 0, TAU); g.fill();
  g.strokeStyle = C.son; g.lineWidth = Math.max(1.5, 4 * u); g.beginPath();
  for (let i = 0; i < 48; i++) { const a = -rot * 2.4 + (i / 48) * TAU, q = i % 2 ? 1.055 : 1.085; g.moveTo(D.x + Math.cos(a) * D.r * 1.025, D.y + Math.sin(a) * D.r * 1.025); g.lineTo(D.x + Math.cos(a) * D.r * q, D.y + Math.sin(a) * D.r * q); }
  g.stroke();
  g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(D.x, D.y, D.r, 0, TAU); g.fill();
  g.strokeStyle = C.son; g.lineWidth = Math.max(1.5, 3 * u); g.stroke();
  for (const [sp, x, y, amp, ph] of clouds) show(g, sp, x + Math.sin(T * 0.12 + ph) * amp * 2 * u, y);

  const spot = own.length && { house: [(tall ? 84 : 142) * u, hz + (tall ? 22 : 26) * u, u * (tall ? 0.78 : 0.98)], palm: [M.palms[2][0], hz + 14 * u - 206 * M.palms[2][1]] };
  if (spot) decorBack(g, M, last.deco ||= buildDecor(u, scale), spot, own, T);
  put(g, mid, 0, 0);
  M.palms.forEach(([x, k], i) => show(g, crown, x, hz + 14 * u - 206 * k, 0.05 * Math.sin(T * 1.05 + i * 2), k / u, k / u));

  if (spot) decorFront(g, M, last.deco, spot, own, T);

  // khói bếp cuộn lên từ mái nhà
  const sx = (tall ? 30 : 78) * u, sy = hz - (tall ? 108 : 138) * u;
  for (let i = 0; i < 4; i++) {
    const k = calm ? (i + 0.5) / 4 : (t * 0.13 + i / 4) % 1, q = 0.35 + 0.75 * k;
    g.globalAlpha = Math.min(1, 4 * k, 2.6 * (1 - k));
    show(g, last.puff, sx + Math.sin(k * 5 + i) * 6 * u + k * 34 * u, sy - k * 84 * u, 0, i % 2 ? q : -q, q);
  }
  g.globalAlpha = 1;

  // mắt rình trong bụi tre
  for (const [x, y, ph] of [[40, 118, 0], [128, 92, 2.4], [208, 70, 4.1]]) {
    const blink = calm ? 1 : clamp(Math.abs(((t * 0.35 + ph) % 2.6) - 0.09) * 11), X = w - x * u * (tall ? 0.8 : 1), Y = hz - y * u * (tall ? 0.8 : 1), q = 6.4 * u;
    for (const d of [-1, 1]) { g.fillStyle = '#ffe07a'; g.beginPath(); g.ellipse(X + d * 8.5 * u, Y, q, Math.max(0.6, q * 0.78 * blink), d * 0.25, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(X + d * 8.5 * u - 2 * u, Y + 0.6 * u, q * 0.4, q * 0.55 * blink, 0, 0, TAU); g.fill(); }
  }

  // gà trong sân
  last.hen.forEach((k, i) => {
    const X = (tall ? 268 + i * 36 : 424 + i * 58) * u, Y = hz + (40 + i * 10) * u, peck = calm ? 0 : clamp(Math.sin(t * 1.1 + i * 2.2) * 3 - 1.6) * (0.8 + 0.2 * Math.sin(t * 14));
    shadow(g, X, Y, 17 * u, 3.6 * u, 0.2); show(g, k.legs, X, Y, 0, i ? -1 : 1, 1); show(g, k.body, X, Y - peck * 2 * u, peck * (i ? -0.62 : 0.62), i ? -1 : 1, 1);
  });

  // Vở kịch nhỏ lặp 7 giây: quái rón rén tiến lên, ớt giật mình khè lửa, cả bọn nhảy lùi.
  const c = calm ? 0 : t % 7, creep = c < 5.4 ? (c / 5.4) * 26 : 26 * (1 - clamp((c - 5.5) / 0.55) ** 0.6), hop = c > 5.45 && c < 6.05 ? Math.sin(((c - 5.45) / 0.6) * Math.PI) : 0;
  const cast = [];
  M.heroes.forEach(([id, x, y, s, st], i) => cast.push({ id, x: x * u, y: foot - y * u, s: s * u, side: 0, i, st }));
  M.pests.forEach(([id, x, y, s, st], i) => cast.push({ id, x: w - (x + creep * (0.7 + 0.1 * i)) * u, y: foot - y * u, s: s * u, side: 1, i, st }));
  cast.sort((a, b) => a.y - b.y);
  for (const a of cast) {
    if (!bank || !bank.has(a.id)) continue;
    const fly = a.id === 'qua', bob = fly ? Math.sin(T * 1.7) * 9 * u : 0, up = a.side && !fly ? hop * (10 + 5 * (a.i % 3)) * u : 0;
    const s = { state: a.side ? 'walk' : 'idle', k: 0, level: 1, branch: null, flags: { shield: true }, seed: (a.i * 0.37) % 1, ...a.st };
    if (!a.side && !calm) { const at = 5.4 + (a.id === 'ot' ? 0 : 0.12 * a.i), k = (c - at) / 0.35; if (k > 0 && k < 1 && a.id !== 'trau') { s.state = 'attack'; s.k = k; } }
    const wide = a.id === 'trau' ? 74 : a.id === 'heo' ? 58 : 46;
    if (!fly) shadow(g, a.x + 4 * u, a.y, wide * a.s * (1 - 0.2 * hop * a.side), 11 * a.s, 0.25);
    bank.draw(g, a.id, a.x, a.y - up + bob, a.s, calm ? 0.4 + a.i : t, s);
  }

  show(g, last.left, 0, h + 4 * u, 0.012 * Math.sin(T * 0.8)); show(g, last.right, w, h + 4 * u, 0.012 * Math.sin(T * 0.7 + 1));
  for (let i = 0; i < (tall ? 6 : 9); i++) {
    const k = ((calm ? 0 : t) * (0.035 + 0.004 * (i % 4)) + i * 0.173) % 1, x = ((i * 0.317 + 0.05 + k * 0.16) % 1) * w + Math.sin(T * 0.8 + i) * 16 * u;
    show(g, petal, x, k * (h + 40) - 20, Math.sin(T * 1.1 + i) * 1.2 + i, 1, 0.72 + 0.28 * Math.sin(T * 1.9 + i * 2));
  }
  g.restore();
}
