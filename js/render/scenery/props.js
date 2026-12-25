// Đồ vật trong cảnh, mỗi món là danh sách [đường dẫn, màu, nét, dày], gốc ở chân đất, đơn vị như khung nhân vật.
import { INK, C, mix, frond, curl, rng } from './print.js';

const f = (n) => +n.toFixed(1);
const once = (fn) => { let v; return () => v || (v = fn()); };
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

// ---------- Nhà ----------
/** Ngói vảy cá phủ một mái hình thang; trả về đường kẻ đã cắt gọn trong mái. */
function scales(yTop, yBot, half, step, rows) {
  let d = '';
  for (let i = 0; i < rows; i++) {
    const y = yTop + ((yBot - yTop) * (i + 0.6)) / rows, w = half((i + 0.6) / rows), h = (yBot - yTop) / rows;
    const n = Math.floor((w * 2) / step), off = -(n * step) / 2 + (i % 2 ? step / 2 : 0);
    for (let k = 0; k < n - (i % 2); k++) d += `M${f(off + k * step)} ${f(y - h * 0.35)}q${f(step / 2)} ${f(h * 1.15)} ${step} 0`;
  }
  return d;
}

/** Nhà ngói ba gian. night: cửa sáng đèn. */
export function house(night) {
  const wall = C.giay, wood = C.dat, woodD = C.datDam, inside = night ? C.hoeSang : C.thanDam;
  const roof = 'M-150 -86C-126 -88 -112 -112 -98 -146L98 -146C112 -112 126 -88 150 -86C128 -72 90 -68 0 -68C-90 -68 -128 -72 -150 -86Z';
  const roofShade = 'M98 -146C112 -112 126 -88 150 -86C128 -72 90 -68 0 -68L-40 -69C40 -72 78 -78 92 -92C96 -112 84 -132 72 -146Z';
  const parts = [
    [box(-128, -12, 256, 12), C.datSang, true, 3.4],
    ['M-118 -6H-84M-72 -6H-30M-14 -6H26M40 -6H78M90 -6H118', null, C.datDam, 2],
    [box(-112, -78, 224, 66), wall, true, 3.4],
    ['M-112 -78H112V-58C40 -52 -60 -52 -112 -60Z', mix(C.datSang, C.dat, 0.4)],
    // gian giữa mở cửa
    [box(-25, -66, 50, 54), inside, true, 3],
  ];
  if (night) parts.push(['M-25 -12V-34C-10 -44 10 -44 25 -34V-12Z', C.hoe], ['M-7 -12V-30Q0 -36 7 -30V-12Z', C.datDam], [oval(0, -37, 5.5), C.datDam], ['M-12 -41Q0 -52 12 -41Z', C.datDam]);
  else parts.push(['M-25 -12L25 -12L16 -22L-16 -22Z', C.datDam], [box(-14, -46, 28, 16), C.sonDam, null], ['M-9 -38H9M-9 -42H9', null, C.hoe, 2]);
  // cánh cửa bức bàn và song con tiện hai gian bên
  for (const s of [-1, 1]) {
    parts.push([box(s > 0 ? 25 : -37, -66, 12, 54), C.sonDam, true, 2.6]);
    const x = s > 0 ? 48 : -96;
    parts.push([box(x, -62, 48, 40), night ? C.hoeSang : C.sonDam, true, 2.8]);
    parts.push([`M${x + 8} -62v40M${x + 16} -62v40M${x + 24} -62v40M${x + 32} -62v40M${x + 40} -62v40`, null, night ? woodD : C.hoe, 2.6]);
    parts.push([box(x - 4, -24, 56, 6), wood, true, 2.4]);
  }
  for (const x of [-112, -43, 37, 106]) parts.push([box(x, -78, 7, 66), wood, true, 2.6], [`M${x + 5} -74v58`, null, woodD, 2]);
  parts.push(
    [roof, C.son, true, 4.4], [roofShade, C.sonDam],
    [scales(-143, -72, (k) => 92 + 44 * k * k, 13, 6), null, C.sonDam, 2.4],
    ['M-142 -86C-112 -74 -80 -72 0 -72C80 -72 112 -74 142 -86', null, C.hoeDam, 3],
    [roof, null, true, 4.4],
    // bờ nóc có đầu cong
    ['M-104 -144C-116 -146 -120 -160 -110 -164C-106 -156 -100 -155 -92 -155L92 -155C100 -155 106 -156 110 -164C120 -160 116 -146 104 -144Z', C.diep, true, 3.4],
    ['M-88 -149H88', null, C.datSang, 2.4],
    [oval(0, -160, 9), C.hoe, true, 3], ['M-13 -154C-20 -160 -18 -168 -10 -170M13 -154C20 -160 18 -168 10 -170', null, true, 3],
  );
  return parts;
}

/** Nhà tranh vách đất, mái rạ. */
export const hut = once(() => [
  [box(-52, -44, 104, 44), C.datSang, true, 3.4], ['M20 -44H52V0H-10C16 -10 24 -20 20 -44Z', C.dat],
  [box(-14, -34, 26, 34), C.thanDam, true, 3], [box(24, -32, 18, 14), C.thanDam, true, 2.6], ['M33 -32v14M24 -25h18', null, C.datSang, 2],
  ['M-74 -34C-60 -44 -46 -72 -34 -88C-14 -94 14 -94 34 -88C46 -72 60 -44 74 -34C56 -30 48 -38 38 -32C28 -28 18 -36 8 -31C-4 -28 -12 -36 -22 -31C-34 -28 -46 -36 -56 -31C-62 -29 -68 -30 -74 -34Z', C.hoeDam, true, 4],
  ['M34 -88C46 -72 60 -44 74 -34C56 -30 48 -38 38 -32C32 -30 26 -32 20 -34C34 -48 34 -70 26 -90Z', mix(C.hoeDam, C.dat, 0.6)],
  ['M-26 -82C-34 -66 -44 -52 -54 -42M-12 -84C-16 -66 -20 -54 -26 -40M4 -84C5 -68 6 -54 6 -40M20 -82C28 -66 36 -52 44 -42', null, C.datDam, 2.6],
  ['M-38 -86C-28 -98 28 -98 38 -86C20 -80 -20 -80 -38 -86Z', C.hoe, true, 3.4],
]);

/** Chòi sàn trong rừng. */
export const stilt = once(() => [
  ['M-46 0L-42 -40M46 0L42 -40M-16 0L-14 -40M18 0L16 -40M-44 -8L-14 -34M44 -8L16 -34', null, INK, 8],
  ['M-46 0L-42 -40M46 0L42 -40M-16 0L-14 -40M18 0L16 -40', null, C.dat, 3.6],
  [box(-50, -82, 100, 40), C.dat, true, 3.4], ['M-36 -80v36M-22 -80v36M26 -80v36M38 -80v36', null, C.datDam, 2.4],
  [box(-10, -74, 24, 32), C.thanDam, true, 3], [box(-58, -46, 116, 8), C.datSang, true, 3.2],
  ['M-72 -74C-52 -88 -36 -120 -28 -134C-10 -138 10 -138 28 -134C36 -120 52 -88 72 -74C58 -70 48 -78 36 -72C24 -68 14 -76 2 -71C-10 -68 -20 -76 -32 -71C-46 -68 -58 -74 -72 -74Z', C.hoeDam, true, 4],
  ['M28 -134C36 -120 52 -88 72 -74C58 -70 48 -78 36 -72C30 -72 22 -74 16 -74C32 -92 28 -116 18 -136Z', mix(C.hoeDam, C.dat, 0.6)],
  ['M-24 -128C-30 -110 -42 -94 -50 -84M-8 -130C-12 -112 -16 -96 -22 -82M8 -130C10 -112 14 -96 16 -82', null, C.datDam, 2.6],
  ['M-44 0L-34 -42M-32 0L-24 -42M-41 -12h11M-38 -24h11M-36 -34h10', null, INK, 4],
]);

// ---------- Cây lớn ----------
/** Thân cau có ngấn. */
export const arecaTrunk = once(() => {
  let rings = '';
  for (let i = 1; i < 12; i++) rings += `M${f(-5.5 + i * 0.12)} ${-i * 15}q6 4 ${f(11.5 - i * 0.25)} 0`;
  return [
    ['M-9 0C-6 -30 -5 -110 -4 -184L5 -184C6 -110 7 -30 10 0Z', C.thanSang, true, 3.6],
    ['M4 0C5 -40 4 -110 3 -184L5 -184C6 -110 7 -30 10 0Z', C.than],
    [rings, null, C.diep, 2.2], ['M-9 0C-6 -30 -5 -110 -4 -184M5 -184C6 -110 7 -30 10 0', null, true, 3.6],
    ['M-5 -182C-8 -196 -7 -206 -4 -214L5 -214C8 -206 9 -196 6 -182Z', C.la, true, 3.4],
  ];
});
/** Ngọn cau, gốc ở nách lá. */
export const arecaCrown = once(() => {
  const parts = [];
  const add = (rot, len, rise, droop, col) => {
    const q = frond(len, rise, droop, 14, 8), m = (d) => rotate(d, rot);
    parts.push([m(q.d), col, true, 2], [m(q.spine), null, mix(col, INK, 0.45), 1.8]);
  };
  add(0.15, 66, 26, 40, C.laDam); addFlip(0.15, 66, 26, 40, C.laDam);
  add(-0.35, 74, 34, 26, C.la); addFlip(-0.35, 74, 34, 26, C.la);
  add(-1.0, 66, 24, 8, C.la); addFlip(-1.0, 66, 24, 8, C.laDam);
  add(-1.5, 58, 8, 4, C.laSang);
  function addFlip(rot, len, rise, droop, col) {
    const q = frond(len, rise, droop, 14, 8), m = (d) => rotate(d, rot, -1);
    parts.push([m(q.d), col, true, 2], [m(q.spine), null, mix(col, INK, 0.45), 1.8]);
  }
  for (const [x, y] of [[-10, 14], [-4, 20], [4, 21], [10, 15], [-7, 8], [6, 9], [0, 13]]) parts.push([oval(x, y, 4.6, 5.4), C.hoe, true, 2.4]);
  return parts;
});
/** Quay (và lật) các điểm trong đường dẫn chỉ gồm lệnh M, L, C, Z tuyệt đối. */
export function rotate(d, a, flip = 1, s = 1) {
  const c = Math.cos(a) * s, q = Math.sin(a) * s;
  return d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, X, Y) => `${f((X * c - Y * q) * flip)} ${f(+X * q + Y * c)}`);
}

/** Bụi chuối. */
export const banana = once(() => {
  const leaf = (len, rise, droop, w) => {
    const a = `M0 0C${len * 0.2} ${-rise * 1.1 - w} ${len * 0.75} ${-rise - w * 0.6} ${len} ${droop}C${len * 0.86} ${droop - rise * 0.2 + w * 0.3} ${len * 0.8} ${-rise * 0.35 + w * 0.8} ${len * 0.66} ${-rise * 0.5 + w * 0.75}L${len * 0.6} ${-rise * 0.62 + w * 0.3}L${len * 0.52} ${-rise * 0.52 + w * 0.8}C${len * 0.3} ${-rise * 0.4 + w * 0.7} ${len * 0.1} ${-rise * 0.1 + w * 0.2} 0 0Z`;
    return [clean(a), clean(`M0 0C${len * 0.24} ${-rise} ${len * 0.7} ${-rise * 0.9} ${len * 0.94} ${droop * 0.9 - 2}`)];
  };
  const clean = (d) => d.replace(/-?\d+\.\d+/g, (n) => f(+n)).replace(/\s+/g, ' ');
  const parts = [['M-10 0C-8 -26 -8 -50 -5 -72H8C10 -50 12 -26 14 0Z', C.laSang, true, 3.6], ['M4 0C6 -26 5 -50 3 -72H8C10 -50 12 -26 14 0Z', C.la], ['M-3 -8C-2 -26 -2 -46 0 -66', null, C.laDam, 2.4]];
  for (const [r, fl, len, col] of [[0.2, 1, 84, C.laDam], [0.2, -1, 80, C.laDam], [-0.5, -1, 92, C.la], [-0.45, 1, 90, C.la], [-1.15, 1, 74, C.laSang], [-1.2, -1, 66, C.la]]) {
    const [d, mid] = leaf(len, 26, 20, 17);
    const mv = (q) => rotate(q, r, fl).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, X, Y) => `${X} ${f(+Y - 70)}`);
    parts.push([mv(d), col, true, 3.2], [mv(mid), null, C.diep, 2.2]);
  }
  return parts;
});

const blade = (x, y, a, l, w = 0.2) => {
  const c = Math.cos(a), s = Math.sin(a), q = (u, v) => `${f(x + (u * c - v * s) * l)} ${f(y + (u * s + v * c) * l)}`;
  return `M${q(0, 0)}C${q(0.2, -w)} ${q(0.65, -w)} ${q(1, 0)}C${q(0.65, w)} ${q(0.2, w)} ${q(0, 0)}Z`;
};
/** Khóm tre: thân có đốt, lá xòe từng chùm. */
export function bamboo(seed = 1, n = 5, tall = 170) {
  const r = rng(seed), parts = [], leaves = [];
  for (let i = 0; i < n; i++) {
    const x0 = (i - (n - 1) / 2) * 13 + r.in(-3, 3), h = tall * r.in(0.72, 1), lean = (i - (n - 1) / 2) * r.in(6, 13), w = r.in(3.4, 4.6);
    const at = (k) => [x0 + lean * k * k, -h * k];
    const col = [C.la, C.laSang, C.laDam][i % 3], N = 6;
    const [mx, my] = at(0.5), [tx, ty] = at(1), cx = 2 * mx - (x0 + tx) / 2, cy = 2 * my - ty / 2;
    parts.push([`M${f(x0 - w)} 0Q${f(cx - w)} ${f(cy)} ${f(tx - 1.5)} ${f(ty)}L${f(tx + 1.5)} ${f(ty)}Q${f(cx + w)} ${f(cy)} ${f(x0 + w)} 0Z`, col, true, 3]);
    let nodes = '';
    for (let k = 1; k < N; k++) { const [X, Y] = at(k / N); nodes += `M${f(X - w)} ${f(Y)}q${f(w)} 3 ${f(w * 2)} 0`; }
    parts.push([nodes, null, true, 2.4]);
    for (let k = 3; k <= N + 1; k++) {
      const [X, Y] = at(Math.min(1, k / N)), dir = r() < 0.5 ? -1 : 1, m = 3 + Math.floor(r() * 2);
      for (let j = 0; j < m; j++) {
        const a = (dir > 0 ? 0 : Math.PI) + dir * (r.in(-0.5, 0.1) + j * 0.42);
        leaves.push([blade(X, Y, a, r.in(24, 34), 0.17), r.pick([C.la, C.laSang, C.la, C.laDam]), true, 2.4]);
      }
    }
  }
  return parts.concat(leaves);
}

/** Dừa nghiêng ven ruộng. */
export const coconutTrunk = once(() => {
  let rings = '';
  for (let i = 1; i < 10; i++) { const k = i / 10, X = 40 * k * k, w = 9 - 4 * k; rings += `M${f(X - w)} ${f(-150 * k)}q${f(w)} 5 ${f(w * 2)} 1`; }
  return [
    ['M-12 0C-6 -50 10 -110 35 -152L45 -148C24 -104 12 -50 12 0Z', C.datSang, true, 3.6],
    ['M4 0C6 -50 18 -104 41 -150L45 -148C24 -104 12 -50 12 0Z', C.dat], [rings, null, C.datDam, 2.2],
  ];
});
export const coconutCrown = once(() => {
  const parts = [];
  for (const [rot, fl, len, col] of [[0.5, 1, 64, C.laDam], [0.5, -1, 62, C.laDam], [0, 1, 78, C.la], [0, -1, 76, C.la], [-0.6, 1, 72, C.la], [-0.6, -1, 70, C.laSang], [-1.25, 1, 56, C.laSang]]) {
    const q = frond(len, 30, 24, 15, 8);
    parts.push([rotate(q.d, rot, fl), col, true, 2], [rotate(q.spine, rot, fl), null, mix(col, INK, 0.45), 1.8]);
  }
  for (const [x, y] of [[-9, 9], [8, 10], [0, 14]]) parts.push([oval(x, y, 7), C.hoeDam, true, 2.6], [`M${x - 3} ${y - 2}q1 -3 4 -3`, null, C.hoeSang, 2]);
  return parts;
});

/** Cây đa: gốc lớn, rễ phụ thả xuống. h là chiều cao thân thấy được, tán do nơi vẽ lo. */
export function banyan(h = 220) {
  const t = -h, parts = [
    [`M-58 0C-40 -8 -34 -30 -34 -60C-34 -110 -44 ${t + 60} -52 ${t}H56C44 ${t + 60} 34 -110 36 -62C38 -32 46 -8 66 0C50 2 40 -4 32 -10C26 -2 16 2 6 0C2 -4 0 -8 -2 -12C-8 -2 -18 2 -28 0C-32 -4 -34 -8 -34 -12C-40 -4 -50 0 -58 0Z`, C.dat, true, 4.6],
    [`M66 0C46 -8 38 -32 36 -62C34 -110 44 ${t + 60} 56 ${t}H30C24 ${t + 60} 14 -112 18 -60C20 -34 24 -20 32 -10C40 -4 50 2 66 0Z`, C.datDam],
    [`M-20 -20C-18 -60 -22 -110 -30 ${t + 30}M-4 -24C-2 -70 -4 -110 -6 ${t + 20}M8 -40C6 -70 10 -110 14 ${t + 40}`, null, C.datDam, 3],
    [curl(-8, -92, 13, 0.4, 1, 1.9, 1.25), null, true, 3],
    [`M-34 -60C-34 -110 -44 ${t + 60} -52 ${t}M56 ${t}C44 ${t + 60} 34 -110 36 -62`, null, true, 4.6],
  ];
  for (const [x, e, w] of [[-70, 0, 5], [-86, -40, 3.4], [76, 0, 5], [92, -58, 3.4]]) parts.push([`M${x * 0.8} ${t}C${x} ${t * 0.7} ${x} ${t * 0.4} ${x} ${e}`, null, INK, w + 4], [`M${x * 0.8} ${t}C${x} ${t * 0.7} ${x} ${t * 0.4} ${x} ${e}`, null, C.dat, w * 0.8]);
  return parts;
}

/** Vòm lá tròn kiểu tranh khắc. */
export function foliage(seed, w, h, col, dark, line = true, n = 7) {
  const r = rng(seed), top = [], parts = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); top.push([Math.cos(a) * w / 2 * r.in(0.92, 1.05), -Math.sin(a) * h * r.in(0.88, 1.06)]); }
  let d = `M${f(top[0][0])} 0`;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = top[i], [bx, by] = top[i + 1], R = Math.hypot(bx - ax, by - ay) * 0.56;
    d += (i ? '' : `L${f(ax)} ${f(ay)}`) + `A${f(R)} ${f(R)} 0 0 1 ${f(bx)} ${f(by)}`;
  }
  parts.push([d + `L${f(top[n][0])} 0Z`, col, line, 3.4]);
  if (line) parts.push([`M${f(w * 0.47)} -2C${f(w * 0.5)} ${f(-h * 0.5)} ${f(w * 0.34)} ${f(-h * 0.8)} ${f(w * 0.2)} ${f(-h * 0.86)}C${f(w * 0.3)} ${f(-h * 0.5)} ${f(w * 0.2)} ${f(-h * 0.2)} ${f(-w * 0.14)} -2Z`, mix(col, dark, 0.45)]);
  let q = '';
  for (let i = 0; i < n * 2; i++) { const x = r.in(-0.38, 0.36) * w, y = -r.in(0.14, 0.78) * h * Math.sqrt(1 - (2 * x / w) ** 2), s = r.in(5, 9); q += `M${f(x - s)} ${f(y)}q${f(s)} ${f(-s * 1.1)} ${f(s * 2)} 0`; }
  parts.push([q, null, dark, 2.6]);
  return parts;
}

// ---------- Đồ sân vườn ----------
/** Hàng rào tre đan mắt cáo dài len, trả về từng phần. */
export function fence(len, h, seed, gapAt = -1) {
  const r = rng(seed), rails = [], parts = [], step = 17;
  let cross = '';
  for (let x = 0; x + step * 2 <= len; x += step) cross += `M${x} ${-h * 0.22}L${x + step} ${-h * 0.72}M${x} ${-h * 0.72}L${x + step} ${-h * 0.22}`;
  parts.push([cross, null, INK, 5.4], [cross, null, C.hoeDam, 2.6]);
  for (const k of [0.24, 0.7]) rails.push([box(0, f(-h * k - 2.6), len, 5.2), C.hoe, true, 2.6]);
  parts.push(...rails);
  for (let x = 0, i = 0; x <= len; x += step * 2, i++) {
    if (i === gapAt) continue;
    const q = h * r.in(0.9, 1.08), l = r.in(-1.5, 1.5);
    parts.push([`M${f(x - 3.6)} 3L${f(x - 3.4 + l)} ${f(-q + 5)}L${f(x + 1 + l)} ${f(-q)}L${f(x + 3.8 + l)} ${f(-q + 7)}L${f(x + 3.6)} 3Z`, i % 3 ? C.hoeSang : C.hoe, true, 2.8], [`M${f(x - 3 + l / 2)} ${f(-q * 0.48)}h6`, null, true, 2]);
  }
  return parts;
}

export const jar = once(() => [
  ['M-20 0C-34 -12 -34 -34 -18 -44H18C34 -34 34 -12 20 0Z', C.dat, true, 3.8], ['M20 0C34 -12 34 -34 18 -44H8C24 -32 22 -10 0 0Z', C.datDam],
  ['M-26 -28C-14 -22 14 -22 28 -28M-27 -21C-14 -15 14 -15 27 -21', null, C.hoeDam, 2.4],
  [oval(0, -44, 20, 6), C.chamDam, true, 3.4], ['M-10 -44Q0 -47 10 -44', null, C.chamSang, 2.4],
  ['M4 -46L24 -62', null, INK, 5.4], ['M4 -46L24 -62', null, C.datSang, 2.4],
]);
export const strawStack = once(() => [
  ['M-50 0C-54 -30 -40 -70 -6 -92L6 -92C40 -70 54 -30 50 0C30 6 -30 6 -50 0Z', C.hoe, true, 4], ['M50 0C54 -30 40 -70 6 -92C22 -62 26 -24 2 4C20 4 38 3 50 0Z', C.hoeDam],
  ['M-38 -8C-38 -34 -26 -60 -10 -76M-24 -4C-24 -32 -16 -54 -6 -70M-8 -3C-8 -24 -4 -44 0 -62M12 -4C14 -24 12 -44 8 -60M30 -6C32 -28 26 -46 18 -60', null, C.datDam, 2.6],
  ['M0 -86V-108', null, INK, 8], ['M0 -86V-108', null, C.dat, 3.4], ['M-12 -90C-4 -98 4 -98 12 -90C4 -84 -4 -84 -12 -90Z', C.hoeSang, true, 3],
]);
export const pot = (flower, light) => [
  ['M-13 0L-17 -20H17L13 0Z', C.sonDam, true, 3], ['M-19 -24H19V-18H-19Z', C.son, true, 2.8],
  ['M-2 -24C-4 -34 -10 -38 -14 -44M0 -24V-46M2 -24C6 -34 10 -38 14 -42', null, C.laDam, 3.4],
  [blade(-6, -32, 2.6, 14, 0.3) + blade(6, -32, 0.5, 14, 0.3), C.la, true, 2.2],
  ...[[-14, -46], [1, -54], [15, -45]].flatMap(([x, y]) => [[oval(x, y, 8), flower, true, 2.6], [oval(x, y, 3), light]]),
];
export const flowerTuft = (flower, core) => [
  ['M0 0C-2 -8 -6 -12 -8 -17M0 0C1 -8 2 -14 2 -22M0 0C4 -6 8 -9 11 -13', null, C.laDam, 2.4],
  ...[[-8, -18], [2, -24], [12, -14]].flatMap(([x, y]) => [[oval(x, y, 4.6), flower, true, 2], [oval(x, y, 1.6), core]]),
];

/** Gà Đông Hồ. body xoay quanh hông khi mổ thóc; legs đứng yên. */
export const hen = (main, dark, plume) => ({
  legs: [['M-3 -14V0M-3 0H4M-3 0L-7 -1M5 -14V0M5 0H12M5 0L1 -1', null, INK, 4.4], ['M-3 -14V-1M5 -14V-1', null, C.hoe, 1.8]],
  body: [
    ['M-16 -28C-32 -26 -40 -40 -36 -54C-30 -48 -26 -46 -22 -46C-24 -54 -20 -60 -14 -62C-14 -52 -8 -46 -4 -38Z', plume, true, 3], ['M-30 -46C-28 -38 -22 -34 -16 -32M-18 -54C-18 -46 -14 -40 -10 -36', null, true, 2],
    ['M-22 -22C-24 -38 -10 -40 0 -38C8 -38 10 -46 12 -54C15 -62 27 -60 27 -50C27 -36 24 -20 12 -13C-2 -7 -18 -10 -22 -22Z', main, true, 3.4],
    ['M27 -50C27 -36 24 -20 12 -13C-2 -7 -14 -9 -20 -17C-4 -10 14 -18 18 -40C19 -46 23 -50 27 -50Z', dark],
    [curl(-4, -25, 8.5, 2.6, 1, 1.6), null, true, 2.6],
    ['M12 -56C8 -62 11 -66 14 -62C15 -69 20 -69 20 -63C24 -68 28 -64 25 -58Z', C.son, true, 2.4],
    ['M26 -53L35 -49L26 -46Z', C.hoe, true, 2.2], ['M24 -45C22 -38 28 -36 28 -43Z', C.son, true, 1.8], [oval(20, -51, 2.6), INK],
  ],
});
export const chick = { legs: [['M-2 -5V0M3 -5V0', null, INK, 2.6]], body: [['M-11 -9C-12 -18 -2 -18 2 -17C3 -24 13 -24 13 -16C13 -6 8 -3 0 -3C-6 -3 -10 -5 -11 -9Z', C.hoeSang, true, 2.8], ['M13 -17L18 -15L13 -13Z', C.son, true, 1.6], [oval(8.5, -17, 1.6), INK]] };
export const duck = [
  ['M-26 -8C-30 -18 -34 -20 -36 -26C-26 -26 -20 -22 -12 -20C-2 -20 6 -20 8 -28C4 -40 24 -44 24 -30C24 -22 24 -16 20 -8C12 2 -18 4 -26 -8Z', C.diep, true, 3.2],
  ['M24 -30C24 -22 24 -16 20 -8C12 2 -12 3 -22 -4C-6 -4 12 -8 16 -22C17 -28 20 -32 24 -30Z', C.giay],
  ['M-14 -12C-8 -18 4 -16 8 -10C2 -4 -10 -4 -14 -12Z', C.giay, true, 2.4], ['M23 -32L35 -29L23 -25Z', C.hoe, true, 2.4], [oval(17, -32, 2.3), INK],
];

// ---------- Ruộng ----------
export const scarecrow = once(() => [
  ['M0 0V-60', null, INK, 8], ['M0 0V-60', null, C.dat, 3.6], ['M-34 -52L34 -56', null, INK, 8], ['M-34 -52L34 -56', null, C.dat, 3.6],
  ['M-32 -60L32 -63L30 -44C22 -42 18 -44 15 -46L17 -18C8 -22 4 -14 -2 -20C-8 -14 -12 -20 -18 -16L-15 -44C-20 -42 -26 -42 -31 -42Z', C.son, true, 3.4],
  ['M8 -61L32 -63L30 -44C22 -42 18 -44 15 -46L17 -18C12 -20 9 -18 6 -17C12 -30 12 -48 8 -61Z', C.sonDam],
  [box(-9, -40, 9, 9), C.hoe, true, 2], ['M-36 -50l-9 -5M-36 -48l-10 3M36 -54l9 -5M36 -52l10 4', null, C.hoe, 3.4],
  [oval(0, -72, 12), C.hoeSang, true, 3.2], [oval(-4, -72, 1.6) + oval(5, -73, 1.6), INK], ['M-4 -66q4 3 8 -1', null, true, 2],
  ['M-27 -76C-16 -84 -6 -94 0 -100C6 -94 18 -86 28 -78C16 -72 -14 -70 -27 -76Z', C.giay, true, 3.4], ['M28 -78C18 -86 6 -94 0 -100C6 -90 8 -82 4 -73C14 -73 22 -75 28 -78Z', C.datSang], ['M-15 -80Q0 -76 16 -81M-8 -88Q0 -85 9 -88', null, C.dat, 1.8],
]);
export const riceClump = (gold) => {
  const a = gold ? C.hoe : C.laSang, b = gold ? C.hoeDam : C.la;
  return [
    [blade(0, 0, -2.3, 22, 0.13) + blade(0, 0, -0.8, 22, 0.13), b, mix(b, INK, 0.62), 1.7],
    [blade(0, 0, -1.95, 28, 0.12) + blade(0, 0, -1.2, 27, 0.12), a, mix(b, INK, 0.62), 1.7], [blade(0, 0, -1.57, 32, 0.11), a, mix(b, INK, 0.62), 1.7],
  ];
};
export const lilyPad = (r, flower) => [
  [`M${r} 0A${r} ${f(r * 0.5)} 0 1 1 ${f(r * 0.8)} ${f(-r * 0.3)}L${f(r * 0.1)} 0Z`, C.la, INK, 2.2], [`M0 0L${f(-r * 0.7)} ${f(r * 0.1)}M0 0L${f(-r * 0.3)} ${f(-r * 0.36)}M0 0L${f(r * 0.2)} ${f(r * 0.38)}`, null, C.laDam, 1.6],
  ...(flower ? [[blade(-2, -2, -2.5, 13, 0.3) + blade(-2, -2, -0.6, 13, 0.3), C.hong, INK, 2], [blade(-2, -2, -1.57, 15, 0.32), C.hongSang, INK, 2]] : []),
];
export const reeds = once(() => [
  [blade(0, 0, -1.9, 44, 0.07) + blade(3, 0, -1.2, 40, 0.07) + blade(-3, 0, -2.3, 30, 0.08), C.la, INK, 2], ['M1 0C2 -20 4 -36 6 -50M-4 0C-6 -16 -8 -28 -10 -38', null, C.laDam, 2.6],
  ['M5 -50C3 -56 4 -64 7 -66C11 -64 11 -56 9 -49Z', C.dat, true, 2.2], ['M-11 -38C-14 -44 -13 -51 -10 -53C-6 -51 -6 -44 -8 -38Z', C.dat, true, 2.2],
]);

// ---------- Rừng ----------
/** Gốc cây chắn ô: mặt cắt có vân xoáy, rễ bám đất, rêu và nấm. Rộng cỡ 96, cao cỡ 74. */
export const stump = once(() => [
  ['M-48 2C-36 -4 -34 -18 -33 -44H33C34 -18 38 -4 50 2C40 8 30 4 24 0C18 8 6 10 -2 4C-10 11 -24 8 -28 1C-36 6 -44 6 -48 2Z', C.dat, true, 4.4],
  ['M33 -44C34 -18 38 -4 50 2C40 8 30 4 24 0C20 6 14 8 8 8C18 -8 18 -28 14 -44Z', C.datDam], ['M-22 -30C-22 -18 -24 -10 -28 -4M-8 -28C-8 -16 -8 -8 -6 -2M6 -30C6 -20 8 -12 10 -6', null, C.datDam, 3],
  [oval(0, -46, 34, 15), C.datSang, true, 4], [curl(0, -46, 25, 0.3, 1, 2.6, 0.44), null, C.datDam, 2.6],
  ['M-34 -44C-38 -34 -34 -26 -28 -28C-26 -20 -18 -22 -18 -32C-24 -32 -32 -38 -34 -44Z', C.la, true, 2.8],
  ['M27 -14V-22', null, INK, 8], ['M27 -13V-22', null, C.diep, 4], ['M15 -21C15 -33 39 -33 39 -21Z', C.son, true, 3], [oval(23, -26, 2) + oval(31, -25, 1.7), C.diep],
  ['M38 0V-7', null, INK, 6.4], ['M38 0V-7', null, C.diep, 3], ['M30 -6C30 -14 46 -14 46 -6Z', C.son, true, 2.6],
]);
export const rock = once(() => [
  ['M-42 0C-46 -18 -34 -40 -14 -46C10 -52 34 -40 42 -18C46 -8 44 0 40 2C16 8 -24 8 -42 0Z', C.thanSang, true, 4.2], ['M42 -18C46 -8 44 0 40 2C16 8 -10 7 -26 4C6 0 26 -18 22 -44C32 -40 39 -30 42 -18Z', C.than],
  [curl(-10, -22, 10, 1, 1, 1.5), null, true, 2.6],
]);
export const fern = once(() => {
  const parts = [];
  for (const [r, fl, l, col] of [[0.1, 1, 38, C.laDam], [0.1, -1, 38, C.laDam], [-0.55, 1, 42, C.la], [-0.5, -1, 40, C.la], [-1.2, 1, 36, C.laSang], [-1.3, -1, 32, C.la]]) {
    const q = frond(l, 15, 6, 12, 6), dark = mix(C.laDam, INK, 0.55);
    parts.push([rotate(q.d, r, fl), col, dark, 1.8], [rotate(q.spine, r, fl), null, dark, 1.3]);
  }
  return parts;
});
export const mushroom = once(() => [
  ['M-4 0C-3 -8 -3 -12 -4 -16H5C4 -12 4 -8 6 0Z', C.diep, true, 2.6], ['M-15 -13C-16 -32 17 -32 16 -13C8 -10 -8 -10 -15 -13Z', C.son, true, 3], ['M16 -13C17 -24 10 -28 4 -28C10 -22 8 -14 0 -11C8 -11 12 -11 16 -13Z', C.sonDam], [oval(-6, -20, 2.6) + oval(3, -24, 1.9), C.diep],
]);

// ---------- Đêm ----------
/** Đèn ông sao, gốc ở chỗ treo. */
export const starLamp = once(() => {
  let star = '', inner = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 9 : 21; star += `${i ? 'L' : 'M'}${f(Math.cos(a) * q)} ${f(34 + Math.sin(a) * q)}`; if (!(i % 2)) inner += `M0 34L${f(Math.cos(a) * q)} ${f(34 + Math.sin(a) * q)}`; }
  return [['M0 0V13', null, true, 2.4], [oval(0, 34, 21), null, C.hoe, 2.6], [star + 'Z', C.son, true, 3], [inner, null, C.hoe, 2], [oval(0, 34, 6), C.hoeSang, true, 2.4], ['M0 55V66M-4 57V64M4 57V64', null, C.hoe, 2.4]];
});
export const lantern = once(() => [
  ['M0 0V8', null, true, 2.4], ['M-13 12C-20 20 -20 32 -13 40H13C20 32 20 20 13 12Z', C.hoe, true, 3], ['M-5 12C-9 20 -9 32 -5 40M5 12C9 20 9 32 5 40', null, C.sonDam, 2], [box(-9, 7, 18, 6), C.sonDam, true, 2.4], [box(-9, 39, 18, 5), C.sonDam, true, 2.4], ['M0 45V56M-4 45V53M4 45V53', null, C.son, 2.4],
]);
/** Cú mèo đậu cành; mắt vẽ riêng để chớp. */
export const owl = once(() => [
  ['M-15 -4C-20 -20 -17 -34 -15 -40L-8 -36C-3 -38 3 -38 8 -36L15 -40C17 -34 20 -20 15 -4C10 4 -10 4 -15 -4Z', C.datSang, true, 3.2], ['M15 -40C17 -34 20 -20 15 -4C10 2 2 3 -4 2C10 -4 12 -22 8 -36Z', C.dat],
  ['M-8 -14q3 4 6 0M2 -14q3 4 6 0M-3 -8q3 4 6 0', null, true, 2], [oval(-6, -27, 6.4) + oval(6, -27, 6.4), C.hoeSang, true, 2.6], ['M-2 -23L0 -18L2 -23Z', C.hoeDam, true, 1.8],
]);
export const dragonfly = { body: [['M-20 0H8', null, INK, 5.6], ['M-19 0H8', null, C.son, 3], [oval(11, 0, 4.6), C.son, true, 2]], wings: [[blade(2, 0, -2.2, 24, 0.17) + blade(6, 0, -1.5, 24, 0.17), C.diep, true, 1.6]] };

/** Cò trắng bay: thân và một cánh, cánh co giãn theo trục y khi vỗ. */
export const stork = {
  body: [['M-24 2L-44 7M-24 0L-44 4', null, INK, 2.4], ['M-26 0C-14 -7 6 -8 14 -4C20 -2 22 -9 28 -8C32 -8 33 -5 30 -3C24 0 20 6 8 6C-6 7 -18 5 -26 0Z', C.diep, true, 2.8], ['M31 -7L46 -3L30 -3Z', C.hoe, true, 2], [oval(28, -6, 1.3), INK]],
  wing: [['M8 -3C6 -22 -8 -38 -28 -44C-24 -34 -26 -28 -22 -22C-20 -12 -14 -6 -8 -3Z', C.diep, true, 2.8], ['M-28 -44C-24 -34 -26 -28 -22 -22C-20 -18 -18 -14 -16 -12C-14 -22 -18 -34 -28 -44Z', C.than]],
};

/** Mây cuộn: ba khổ dựng sẵn, gốc ở giữa đáy. */
export const CLOUDS = [
  ['M-94 0C-112 0 -112 -24 -92 -24C-94 -46 -62 -52 -52 -34C-46 -64 4 -66 12 -36C26 -50 56 -44 54 -20C72 -28 92 -18 88 0Z', [[-76, -18, 13, 2.6, 1], [-22, -30, 20, 2.8, 1], [36, -20, 14, 0.3, -1]]],
  ['M-60 0C-78 0 -78 -22 -58 -22C-56 -46 -16 -48 -10 -24C4 -36 32 -30 30 -10C44 -14 58 -8 56 0Z', [[-34, -20, 15, 2.8, 1], [12, -14, 11, 0.4, -1]]],
  ['M-120 0C-134 0 -134 -14 -118 -14C-104 -14 -96 -12 -88 -16C-90 -36 -58 -42 -50 -24C-36 -40 -4 -36 -6 -14C20 -18 60 -20 92 -12C104 -10 104 0 92 0Z', [[-66, -18, 13, 2.6, 1], [-26, -16, 12, 0.4, -1]]],
];
export const cloud = (i, fill, shade, line = true, lw = 3) => {
  const [d, sw] = CLOUDS[i % 3];
  return [[d, fill, line, lw], [sw.map(([x, y, r, t, dir]) => curl(x, y, r, t, dir, 1.5)).join(''), null, shade, lw * 0.85]];
};
export { oval };

// ---------- Chợ Nổi ----------
/** Ghe bầu đậu bến: mui lá cong, cây bẹo treo hàng bán. goods: màu hai loại quả trên cây bẹo. */
export const barge = (a, b, load) => [
  ['M34 -30V-128', null, INK, 8], ['M34 -30V-128', null, C.datSang, 3.6],
  ['M34 -122H62M34 -104H58', null, INK, 5],
  [oval(48, -112, 6, 8) + oval(60, -113, 6, 8), a, true, 2.6], [oval(46, -94, 6, 7) + oval(57, -95, 6, 7), b, true, 2.6],
  ['M-50 -24C-50 -60 18 -60 18 -24Z', C.hoeDam, true, 3.6], ['M-50 -24C-50 -60 -34 -54 -30 -52C-38 -46 -40 -34 -40 -24Z', C.dat, true, 3],
  ['M-26 -52C-32 -44 -33 -34 -33 -25M-10 -51C-14 -44 -15 -34 -15 -25M5 -45C3 -38 2 -32 2 -25', null, C.datDam, 2.6],
  [[-2, 12, 26, 40, 54].map((x, i) => oval(24 + x, -25 - (i % 2) * 5, 8, 7)).join(''), load, true, 2.6],
  ['M-92 -34C-66 -20 -30 -18 0 -18C36 -18 66 -20 94 -36C92 -8 74 6 50 6H-48C-74 6 -90 -8 -92 -34Z', C.dat, true, 4],
  ['M-84 -20C-50 -6 50 -6 86 -21', null, C.son, 5], ['M-60 2H62', null, C.datDam, 4], [oval(76, -13, 6, 5), C.diep, true, 2.4], [oval(77, -13, 2.2), INK],
];
/** Lục bình: bụi lá tròn trôi sông, bông tím. */
export const hyacinth = once(() => [
  [oval(-16, -8, 11, 8) + oval(16, -8, 11, 8), C.la, true, 2.6], [oval(0, -6, 13, 8), C.laSang, true, 2.6], [oval(-7, -18, 8, 9) + oval(9, -17, 8, 9), C.laSang, true, 2.4],
  ['M1 -20V-36', null, C.laDam, 3], [oval(-3, -34, 5, 5) + oval(5, -34, 5, 5) + oval(1, -42, 5, 6), C.timSang, true, 2.2], [oval(1, -37, 2), C.hoeSang],
]);

/** Chậu mai vàng ngày Tết, đứng thay gốc cây ở ô không trồng được. */
export const maiPot = once(() => {
  const bloom = (x, y, q) => { let d = ''; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - 1.57; d += oval(x + Math.cos(a) * q, y + Math.sin(a) * q, q * 0.78); } return [[d, C.hoeSang, true, 2.2], [oval(x, y, q * 0.5), C.sonSang]]; };
  const at = [[-30, -62, 6.5], [-14, -80, 7], [8, -88, 6.5], [27, -74, 7], [37, -54, 6], [-2, -64, 7], [18, -56, 6], [-22, -46, 5.5]];
  return [
    ['M0 -24C-2 -40 -14 -46 -26 -62M-3 -36C4 -52 4 -66 6 -88M0 -40C12 -48 24 -54 34 -58M-12 -50C-14 -62 -14 -70 -14 -80M12 -48C22 -58 26 -66 27 -74', null, INK, 8],
    ['M0 -24C-2 -40 -14 -46 -26 -62M-3 -36C4 -52 4 -66 6 -88M0 -40C12 -48 24 -54 34 -58M-12 -50C-14 -62 -14 -70 -14 -80M12 -48C22 -58 26 -66 27 -74', null, C.dat, 3.6],
    ['M-36 -72C-44 -78 -44 -84 -40 -88C-34 -84 -32 -78 -36 -72ZM18 -94C20 -102 26 -104 31 -102C30 -95 24 -92 18 -94ZM40 -66C48 -70 53 -67 54 -62C48 -59 43 -61 40 -66Z', C.laSang, true, 2.4],
    ...at.flatMap(([x, y, q]) => bloom(x, y, q)),
    ['M-30 -30H30L23 0H-23Z', C.cham, true, 4], ['M10 -30H30L23 0H8Z', C.chamDam], ['M-34 -36H34V-26H-34Z', C.chamSang, true, 3.4], ['M-9 -22H9V-6H-9Z', C.son, true, 2.6], ['M-4 -14H4M0 -18V-10', null, C.hoeSang, 2.4],
  ];
});
