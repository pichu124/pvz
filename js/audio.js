// Âm thanh của Giữ Vườn: nhạc ngũ cung và tiếng động, tổng hợp hoàn toàn bằng mã, không có file âm thanh.
//
// Ba tầng:
//   1. Nhạc cụ và tiếng động vẽ thẳng ra mảng số (thuần, chạy được trong Node).
//   2. Bản nhạc viết bằng ký hiệu bậc âm, dịch ra danh sách nốt theo giây (thuần).
//   3. Bàn trộn WebAudio chỉ việc phát các mảng số đó, nên trận đông vẫn nhẹ máy.

export const SR = 32000; // đủ sáng cho loa điện thoại, đỡ một phần ba công tính so với 48000
const TAU = Math.PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// ---------------------------------------------------------------------------
// 1. Vẽ âm
// ---------------------------------------------------------------------------

const len = (sec) => Math.max(1, Math.round(sec * SR));
// Bảng sin và lũy thừa cộng dồn: vẽ nhanh gấp nhiều lần gọi Math.sin, Math.exp cho từng mẫu
const SINE = Float32Array.from({ length: 4097 }, (_, i) => Math.sin((TAU * i) / 4096));
const sine = (turn) => { const x = (turn - Math.floor(turn)) * 4096, k = x | 0; return SINE[k] + (x - k) * (SINE[k + 1] - SINE[k]); };
const fall = (tau) => Math.exp(-1 / (tau * SR));

/** Bộ lọc bậc hai (RBJ). Trả về hàm x -> y, đổi tần số giữa chừng bằng .set(f). */
function bq(type, f0, q = 0.7, db = 0) {
  let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const run = (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
  run.set = (f) => {
    const w = (TAU * clamp(f, 15, SR * 0.46)) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q);
    let a0 = 1 + al;
    if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; }
    else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; }
    else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
    else { // 'pk'
      const A = 10 ** (db / 40);
      a0 = 1 + al / A; b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A;
      a1 = (-2 * c) / a0; a2 = (1 - al / A) / a0; b0 /= a0; b1 /= a0; b2 /= a0;
      return;
    }
    a1 = (-2 * c) / a0; a2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0;
  };
  run.set(f0);
  return run;
}

/** Cộng các mode tắt dần (chuông, gỗ, mặt trống). mode: [tần số, độ to, thời gian tắt, lệch cao độ lúc đầu, thời gian lệch] */
function modes(o, list, at = 0, g = 1, seed = 1) {
  const s0 = len(at) - (at ? 0 : 1), r = rng(seed);
  for (const [f, a, d, bend = 0, bendT = 0.03] of list) {
    const n = Math.min(o.length - s0, len(d * 7)), turn = Math.max(22, bend ? Math.min(n, len(bendT * 7)) : 0), k = fall(d), kb = fall(bendT);
    let ph = r() * 0.15, e = g * a, b = bend, i = 0;
    for (; i < turn && i < n; i++) { ph += (f * (1 + b)) / SR; b *= kb; e *= k; o[s0 + i] += e * sine(ph) * Math.min(1, i / 22); }
    // Hết đoạn lệch cao độ thì dùng bộ dao động truy hồi, chỉ hai phép nhân mỗi mẫu
    const w = (TAU * f) / SR, c1 = 2 * k * Math.cos(w), c2 = -k * k;
    let y1 = e * Math.sin(TAU * ph), y2 = (e / k) * Math.sin(TAU * ph - w);
    for (; i < n; i++) { const y = c1 * y1 + c2 * y2; y2 = y1; y1 = y; o[s0 + i] += y; }
  }
}

/** Tiếng ồn có lọc. f..f1: quét tần số, a/d: lên/tắt, grain: số hạt lách tách mỗi giây (0 là mịn). */
function hiss(o, { at = 0, dur = 0.2, a = 0.002, d = 0.05, hold = 0, type = 'bp', f = 1500, f1 = f, q = 1, g = 1, grain = 0, seed = 7 }) {
  const r = rng(seed), fl = bq(type, f, q), s0 = len(at) - (at ? 0 : 1), n = Math.min(o.length - s0, len(dur));
  const up = Math.max(1, len(a)), flat = up + (hold ? len(hold) : 0), k = fall(d);
  let gv = grain ? 0 : 1, e = 1;
  for (let i = 0; i < n; i++) {
    if (f1 !== f && i % 48 === 0) fl.set(f * (f1 / f) ** (i / n));
    if (grain) gv = r() < grain / SR ? 0.4 + r() * 0.9 : gv * 0.9925;
    if (i >= flat) e *= k;
    o[s0 + i] += g * fl(r() * 2 - 1) * (i < up ? i / up : e) * gv * Math.min(1, (n - i) / 160);
  }
}

/** Giọng có formant: trâu, quạ, heo, ếch, tù và. f0, amp và formant là hàm của u (0..1). */
function voice(o, { at = 0, dur, f0, amp, form, breath = 0, rough = 0, roughHz = 60, jit = 0, seed = 3, g = 1 }) {
  const r = rng(seed), s0 = len(at) - (at ? 0 : 1), n = Math.min(o.length - s0, len(dur));
  const F = form.map(([f, q, k]) => ({ f, k, run: bq('bp', typeof f === 'function' ? f(0) : f, q) }));
  let ph = 0, j = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, t = i / SR;
    if (i % 64 === 0) { j = (r() * 2 - 1) * jit; for (const x of F) if (typeof x.f === 'function') x.run.set(x.f(u)); }
    const dp = (f0(u) * (1 + j)) / SR;
    ph += dp; if (ph >= 1) ph -= 1;
    let s = 2 * ph - 1; // răng cưa, bo góc để không chói
    if (ph < dp) { const z = ph / dp; s -= z + z - z * z - 1; } else if (ph > 1 - dp) { const z = (ph - 1) / dp; s -= z * z + z + z + 1; }
    s = s * (1 - breath) + (r() * 2 - 1) * breath;
    if (rough) s *= 1 - rough * (0.5 + 0.5 * sine(roughHz * t + 0.32 * sine(11 * t)));
    let y = 0;
    for (const x of F) y += x.k * x.run(s);
    o[s0 + i] += g * y * amp(u);
  }
}
const arc = (a, b) => (u) => { const x = Math.min(1, u / a) * Math.min(1, (1 - u) / b); return x * x * (3 - 2 * x); };

/** Đọc lại mảng với tốc độ thay đổi: dùng để nướng sẵn rung nhẹ và độ căng dây vào mẫu. */
function warp(src, cents) {
  const o = new Float32Array(src.length);
  let p = 0, inc = 1;
  for (let i = 0; i < o.length; i++) {
    if (i % 32 === 0) inc = 2 ** (cents(i / SR) / 1200);
    const k = p | 0, z = p - k;
    if (k + 2 >= src.length) break;
    const a = k ? src[k - 1] : 0, b = src[k], c = src[k + 1], d = src[k + 2];
    o[i] = b + 0.5 * z * (c - a + z * (2 * a - 5 * b + 4 * c - d + z * (3 * (b - c) + d - a)));
    p += inc;
  }
  return o;
}

/** Dây gảy Karplus-Strong. pos: chỗ gảy, roll: bội âm thứ mấy thì bắt đầu nhạt, top: trần độ sáng (Hz), damp: độ êm của dây, t60: ngân bao lâu. */
function string(o, { f, t60 = 2.4, roll = 3, top = 6000, damp = 0.3, pos = 0.13, noise = 0.25, g = 1, seed = 5 }) {
  const r = rng(seed), P = SR / f, L = Math.max(2, Math.floor(P - damp - 0.25)), fr = P - damp - L;
  const ap = (1 - fr) / (1 + fr), k = 10 ** (-3 / (f * t60)), line = new Float32Array(L);
  // Kích: xung hẹp trừ chính nó ở chỗ gảy, pha chút nhiễu cho có tiếng móng
  const c1 = 1 - Math.exp((-TAU * f * roll) / SR), c2 = 1 - Math.exp((-TAU * top) / SR), m = Math.max(1, Math.round(pos * L)), ex = new Float32Array(L);
  let l1 = 0, l2 = 0, mean = 0;
  for (let k = 0; k < 2 * L; k++) { // chạy hai vòng cho đuôi xung nối liền mạch
    const i = k % L;
    l1 += c1 * ((i === 0 ? L * 0.3 : 0) + (r() * 2 - 1) * noise - l1); l2 += c2 * (l1 - l2); ex[i] = l2;
  }
  for (let i = 0; i < L; i++) { line[i] = ex[i] - ex[(i - m + L) % L]; mean += line[i] / L; }
  let i = 0, px = 0, ax = 0, ay = 0;
  for (let n = 0; n < o.length; n++) {
    const x = line[i] - (n < L ? mean : 0), y = k * ((1 - damp) * x + damp * px);
    px = x;
    const z = ap * y + ax - ap * ay; ax = y; ay = z;
    line[i] = z; if (++i === L) i = 0;
    o[n] += g * x;
  }
}

/** Độ to cảm nhận: RMS lớn nhất trong cửa sổ 50 ms sau khi bớt trầm, nhấn sáng. */
function loudness(o) {
  const hp = bq('hp', 120, 0.6), pk = bq('pk', 3200, 0.5, 4), w = len(0.05);
  let sum = 0, best = 0;
  const q = new Float32Array(w);
  for (let i = 0, n = Math.min(o.length, len(2.6)) + w; i < n; i++) {
    const v = pk(hp(i < o.length ? o[i] : 0)), e = v * v, k = i % w;
    sum += e - q[k]; q[k] = e;
    if (sum > best) best = sum;
  }
  return Math.sqrt(best / w);
}
function finish(o, level = 0.2, tail = 0.012, rise = 0) {
  const hp = bq('hp', 32, 0.7), n = o.length, fade = Math.min(n >> 1, len(tail)), up = rise * SR;
  for (let i = 0; i < up; i++) o[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / up); // móng rời dây chứ không bật ra tức thì
  let peak = 0;
  for (let i = 0; i < n; i++) { o[i] = hp(o[i]) * Math.min(1, (n - 1 - i) / fade); peak = Math.max(peak, Math.abs(o[i])); }
  const k = peak ? Math.min(level / (loudness(o) || 1), 0.97 / peak) : 0;
  for (let i = 0; i < n; i++) o[i] *= k;
  return o;
}
const draw = (dur, fn, level, tail, rise) => { const o = new Float32Array(len(dur)); return finish(fn(o) || o, level, tail, rise); };

// --- Nhạc cụ có cao độ -----------------------------------------------------
// roots: nốt được vẽ sẵn; nốt khác lấy mẫu gần nhất rồi phát nhanh chậm hơn.

const vib = (from, depth, hz, grow = 0.4) => (t) => (t < from ? 0 : depth * Math.min(1, (t - from) / grow) * Math.sin(TAU * hz * (t - from)));

const INSTR = {
  // Đàn tranh: dây thép sáng, hai lớp lệch nhau chút xíu, thùng ngô đồng cộng hưởng
  tranh: { roots: [45, 49, 53, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 88], ring: 1.1, make: (m) => draw(2.4, (o) => {
    const f = mtof(m), t60 = clamp(4.2 - (m - 50) * 0.04, 2.4, 4.4);
    string(o, { f, t60, roll: 5.5, top: 9500, damp: 0.13, pos: 0.12, noise: 0.5, seed: m });
    string(o, { f: f * 1.0011, t60: t60 * 0.7, roll: 3.2, top: 7000, damp: 0.18, pos: 0.21, noise: 0.3, g: 0.6, seed: m + 9 });
    const b1 = bq('pk', 330, 1.4, 5), b2 = bq('pk', 920, 1.1, 3), b3 = bq('pk', 2600, 0.8, 2.5);
    for (let i = 0; i < o.length; i++) o[i] = b3(b2(b1(o[i])));
    hiss(o, { dur: 0.02, d: 0.004, f: 3800, q: 0.8, g: 0.12, seed: m });
    const v = vib(0.35, 7, 5.1);
    return warp(o, (t) => 14 * Math.exp(-t / 0.045) + v(t));
  }, 0.2, 0.25, 0.0012) },
  // Đàn nguyệt: dây tơ kép, trầm ấm, tắt nhanh
  nguyet: { roots: [36, 40, 44, 48, 52, 56, 60, 64, 68, 72], ring: 0.5, make: (m) => draw(1.5, (o) => {
    const f = mtof(m), t60 = clamp(2 - (m - 45) * 0.02, 1.2, 2.1);
    string(o, { f, t60, roll: 4, top: 4800, damp: 0.24, pos: 0.18, noise: 0.35, seed: m });
    string(o, { f: f * 1.0026, t60, roll: 4, top: 4800, damp: 0.24, pos: 0.15, noise: 0.25, g: 0.8, seed: m + 3 });
    const b1 = bq('pk', 260, 1.2, 5), b2 = bq('pk', 1300, 1, 3);
    for (let i = 0; i < o.length; i++) o[i] = b2(b1(o[i]));
    modes(o, [[640, 0.16, 0.012], [1250, 0.1, 0.007]]);
    return warp(o, (t) => 18 * Math.exp(-t / 0.05));
  }, 0.2, 0.2, 0.002) },
  // Đàn bầu: một dây, gần như tiếng hát, hợp với vuốt và rung
  bau: { roots: [50, 54, 58, 62, 66, 70, 74, 78], ring: 0.5, make: (m) => draw(3.6, (o) => {
    const f = mtof(m);
    modes(o, [1, 0.42, 0.2, 0.09, 0.05, 0.025].map((a, i) => [f * (i + 1) * (1 + 0.0002 * i * i), a, 1.5 / (i + 1) ** 0.75]));
    for (let i = 0; i < o.length; i++) o[i] *= Math.min(1, i / len(0.012));
    hiss(o, { dur: 0.03, d: 0.006, f: 2200, g: 0.12, seed: m });
    return warp(o, vib(0.4, 13, 4.9, 0.6));
  }, 0.2, 0.4) },
  // Sáo trúc: hơi thổi, luyến, rung dần khi ngân
  sao: { roots: [65, 69, 73, 77, 81, 85, 89], ring: 0, make: (m) => draw(3.4, (o) => {
    const f = mtof(m), r = rng(m), br = bq('bp', f * 1.01, 9), air = bq('bp', 3400, 0.6), dark = clamp((m - 62) / 30, 0, 1);
    const H = [1, 0.34 - 0.14 * dark, 0.17 - 0.1 * dark, 0.05, 0.022];
    let ph = 0, w = 0, l = 0, dp = 0, rich = 1, puff = 1;
    for (let i = 0; i < o.length; i++) {
      const t = i / SR, a = Math.min(1, t / 0.055);
      if (i % 32 === 0) {
        w = Math.min(1, Math.max(0, t - 0.3) / 0.7); l = Math.sin(TAU * 5.2 * t); puff = Math.exp(-t / 0.032);
        dp = (f * 2 ** ((w * 15 * l - 28 * puff) / 1200)) / SR; rich = 1 + 0.18 * w * l + 0.5 * puff;
      }
      ph += dp; if (ph >= 1) ph -= 1;
      const s = H[0] * sine(ph) + rich * (H[1] * sine(ph * 2) + H[2] * sine(ph * 3) + H[3] * sine(ph * 4) + H[4] * sine(ph * 5)), n = r() * 2 - 1;
      o[i] = s * a * (1 + 0.1 * w * l) + br(n) * (0.35 + 1.3 * puff) + air(n) * (0.028 + 0.16 * puff);
    }
    return o;
  }, 0.2, 0.3) },
  // T'rưng: ống tre, gõ nghe rỗng
  trung: { roots: [40, 45, 50, 55, 60, 65, 70, 75, 80, 85], ring: 0.6, make: (m) => draw(0.8, (o) => {
    const f = mtof(m), d = clamp(0.3 - (m - 50) * 0.005, 0.1, 0.32);
    modes(o, [[f, 1, d, 0.012, 0.02], [f * 2.02, 0.12, d * 0.5], [f * 2.93, 0.3, d * 0.24], [f * 5.6, 0.12, d * 0.09]]);
    hiss(o, { dur: 0.05, d: 0.008, f: Math.min(5200, f * 3.2 + 500), q: 1.4, g: 0.6, seed: m });
    hiss(o, { dur: 0.16, d: 0.05, f, q: 6, g: 0.5, seed: m + 1 });
  }, 0.2, 0.1) },
  // Trầm: dây to, thêm hài âm để loa điện thoại vẫn nghe ra nốt
  tram: { roots: [28, 32, 36, 40, 44, 48, 52], ring: 0.12, make: (m) => draw(1.8, (o) => {
    const f = mtof(m);
    string(o, { f, t60: 1.9, roll: 1.6, top: 1200, damp: 0.5, pos: 0.25, noise: 0.05, g: 0.5, seed: m });
    modes(o, [[f, 0.8, 0.55, 0.02, 0.03], [f * 2, 0.7, 0.36], [f * 3, 0.42, 0.24], [f * 4, 0.24, 0.16], [f * 5, 0.12, 0.1]]);
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 2.1);
  }, 0.2, 0.2, 0.004) },
  // Chuông nhỏ cho nắng, thẻ, sao
  chuong: { roots: [72, 79, 86, 93], ring: 0.9, make: (m) => draw(1.3, (o) => {
    const f = mtof(m);
    modes(o, [[f, 1, 0.42], [f * 1.003, 0.5, 0.38], [f * 2.76, 0.4, 0.16], [f * 5.4, 0.18, 0.06], [f * 0.5, 0.18, 0.3]]);
  }, 0.2, 0.2) },
};

// --- Trống, gõ và tiếng động ------------------------------------------------

const DRAW = {
  // Bộ gõ
  tung: () => draw(0.6, (o) => { modes(o, [[172, 1, 0.17, 0.55, 0.018], [275, 0.45, 0.09, 0.3, 0.015], [366, 0.25, 0.06]]); hiss(o, { dur: 0.05, d: 0.012, type: 'lp', f: 1900, g: 0.8, seed: 2 }); }),
  cac: () => draw(0.12, (o) => { modes(o, [[1180, 1, 0.016], [1870, 0.8, 0.012], [3050, 0.5, 0.007], [420, 0.3, 0.02]]); hiss(o, { dur: 0.02, d: 0.003, type: 'hp', f: 2500, g: 0.6, seed: 3 }); }),
  cai: () => draw(1.5, (o) => {
    modes(o, [[78, 0.8, 0.36, 0.8, 0.026], [124, 0.8, 0.24, 0.4, 0.02], [168, 0.6, 0.18], [236, 0.5, 0.13], [345, 0.32, 0.07], [520, 0.16, 0.03]]);
    hiss(o, { dur: 0.09, d: 0.018, type: 'lp', f: 2400, g: 1.5, seed: 4 });
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.9);
  }, 0.24, 0.2),
  mo: () => draw(0.25, (o) => { modes(o, [[655, 1, 0.042, 0.06, 0.01], [1010, 0.4, 0.02], [1720, 0.16, 0.009]]); hiss(o, { dur: 0.015, d: 0.003, f: 2200, g: 0.35, seed: 5 }); }),
  senh: () => draw(0.28, (o) => { for (let k = 0; k < 4; k++) modes(o, [[5200 + k * 610, 0.5, 0.03], [7900 + k * 430, 0.4, 0.022]], 0.001 + k * 0.017 + (k % 2) * 0.006, 1 - k * 0.18, k + 1); hiss(o, { dur: 0.2, d: 0.045, type: 'hp', f: 6200, g: 0.5, grain: 900, seed: 6 }); }, 0.16),
  chieng: () => draw(4.5, (o) => {
    modes(o, [[98, 1, 1.7, 0.012, 0.3], [98.7, 0.6, 1.5], [147, 0.55, 1.2], [203, 0.5, 1], [246, 0.35, 0.8], [311, 0.3, 0.6], [402, 0.24, 0.45], [530, 0.2, 0.32], [742, 0.12, 0.2], [1130, 0.07, 0.12]]);
    hiss(o, { dur: 1.2, a: 0.05, d: 0.28, f: 900, f1: 380, q: 0.8, g: 0.3, seed: 8 });
  }, 0.2, 0.8),
  de: () => draw(0.75, (o) => { for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { const at = 0.01 + k * 0.17 + j * 0.024; modes(o, [[4320, 1, 0.006], [4365, 0.7, 0.006]], at, 0.7 + 0.1 * k); } }, 0.1),
  ech: () => draw(0.5, (o) => { for (const [at, g] of [[0.005, 0.8], [0.24, 1]]) voice(o, { at, dur: 0.2, f0: (u) => 88 + 34 * u, amp: arc(0.15, 0.4), form: [[(u) => 420 + 260 * u, 6, 1], [(u) => 1050 + 300 * u, 7, 0.55]], rough: 0.7, roughHz: 44, g, seed: 12 }); }, 0.14),
  mua: () => draw(7, (o) => {
    hiss(o, { dur: 7, a: 1.7, hold: 3.6, d: 0.55, type: 'lp', f: 2600, q: 0.5, g: 0.35, seed: 21 });
    hiss(o, { dur: 7, a: 1.7, hold: 3.6, d: 0.55, type: 'hp', f: 3600, q: 0.6, g: 0.5, grain: 520, seed: 22 });
    const r = rng(23);
    for (let k = 0; k < 46; k++) { const at = 0.6 + r() * 5.4, f = 900 + r() * 1700; modes(o, [[f, 0.18, 0.012, -0.25, 0.012]], at, 0.4 + r() * 0.6); }
  }, 0.09, 0.6),

  // Cây đánh
  'ban-ot': () => draw(0.16, (o) => { modes(o, [[410, 1, 0.026, 1.7, 0.012], [820, 0.3, 0.012, 1.5, 0.01]]); hiss(o, { dur: 0.012, d: 0.003, type: 'hp', f: 2200, g: 0.7, seed: 1 }); hiss(o, { at: 0.012, dur: 0.14, d: 0.035, f: 3400, q: 0.8, g: 0.28, grain: 420, seed: 2 }); }),
  'ban-bacha': () => draw(0.5, (o) => { modes(o, [[1568, 1, 0.11], [1572, 0.5, 0.1], [3951, 0.35, 0.05], [6480, 0.14, 0.02]]); hiss(o, { dur: 0.3, a: 0.02, d: 0.07, f: 5200, f1: 2600, q: 0.9, g: 0.35, seed: 3 }); }, 0.15),
  'ban-tre': () => draw(0.34, (o) => { hiss(o, { dur: 0.3, a: 0.07, d: 0.06, f: 700, f1: 3200, q: 1.6, g: 1.5, seed: 4 }); modes(o, [[610, 0.55, 0.022], [1340, 0.3, 0.01]]); }),
  'ban-mit': () => draw(0.3, (o) => { modes(o, [[150, 1, 0.06, -0.35, 0.05], [300, 0.35, 0.03, -0.3, 0.04]]); hiss(o, { dur: 0.25, a: 0.05, d: 0.05, f: 420, f1: 1300, q: 1, g: 0.7, seed: 5 }); }),
  'ban-dua': () => draw(0.4, (o) => { modes(o, [[112, 1, 0.08, -0.3, 0.06], [224, 0.4, 0.05, -0.3, 0.05]]); hiss(o, { dur: 0.34, a: 0.08, d: 0.06, f: 320, f1: 1000, q: 1.1, g: 0.9, seed: 6 }); }),
  'xit-chanh': () => draw(0.42, (o) => { hiss(o, { dur: 0.4, a: 0.012, hold: 0.06, d: 0.085, f: 5600, f1: 3600, q: 0.7, g: 0.8, seed: 7 }); hiss(o, { at: 0.02, dur: 0.38, d: 0.12, f: 2600, f1: 4800, q: 2.4, g: 1.4, grain: 230, seed: 8 }); }, 0.15),
  'bay-macco': () => draw(0.16, (o) => { hiss(o, { dur: 0.03, d: 0.006, f: 3200, q: 1.5, g: 1, seed: 9 }); hiss(o, { at: 0.035, dur: 0.05, d: 0.01, f: 4300, q: 1.6, g: 0.9, seed: 10 }); modes(o, [[930, 0.5, 0.016, 0.5, 0.01]], 0.035); }, 0.15),

  // Trúng đòn
  'trung': () => draw(0.12, (o) => { modes(o, [[250, 1, 0.025, 0.6, 0.012]]); hiss(o, { dur: 0.06, d: 0.013, f: 1200, q: 0.7, g: 0.9, seed: 11 }); }),
  'trung-ot': () => draw(0.2, (o) => { modes(o, [[290, 0.9, 0.024, 0.7, 0.012]]); hiss(o, { dur: 0.05, d: 0.012, f: 1700, q: 0.7, g: 0.8, seed: 12 }); hiss(o, { at: 0.012, dur: 0.18, d: 0.05, type: 'hp', f: 3000, g: 0.4, grain: 500, seed: 13 }); }),
  'trung-bacha': () => draw(0.2, (o) => { modes(o, [[2350, 1, 0.026], [3610, 0.7, 0.02], [5240, 0.5, 0.012], [620, 0.5, 0.02, 0.4, 0.01]]); hiss(o, { dur: 0.05, d: 0.01, type: 'hp', f: 4000, g: 0.5, seed: 14 }); }, 0.16),
  'ban-khom': () => draw(0.36, (o) => { for (let i = 0; i < 4; i++) hiss(o, { at: i * 0.055, dur: 0.07, a: 0.02, d: 0.02, f: 900 + i * 260, q: 2.2, g: 1.1 - i * 0.18, seed: 70 + i }); modes(o, [[420, 0.5, 0.03], [840, 0.25, 0.015]]); }),
  'trung-khom': () => draw(0.24, (o) => { modes(o, [[240, 1, 0.045, 1, 0.01], [520, 0.7, 0.026], [1180, 0.35, 0.01]]); hiss(o, { dur: 0.05, d: 0.012, f: 1500, q: 0.8, g: 0.9, seed: 75 }); hiss(o, { at: 0.03, dur: 0.1, d: 0.03, f: 3200, g: 0.3, grain: 420, seed: 76 }); }),
  'phun-lua': () => draw(0.55, (o) => { hiss(o, { dur: 0.5, a: 0.06, d: 0.13, type: 'lp', f: 1500, f1: 3200, q: 0.8, g: 1.3, seed: 77 }); hiss(o, { at: 0.08, dur: 0.4, d: 0.12, type: 'hp', f: 2600, g: 0.3, grain: 360, seed: 78 }); modes(o, [[96, 0.7, 0.1, 0.9, 0.03]]); }, 0.2),
  'nuoc': () => draw(0.9, (o) => { hiss(o, { dur: 0.85, a: 0.22, d: 0.2, type: 'lp', f: 700, f1: 1900, q: 0.8, g: 1.1, seed: 79 }); for (const [at, f] of [[0.12, 520], [0.27, 700], [0.45, 460]]) modes(o, [[f, 0.35, 0.03, 1.6, 0.03]], at); }, 0.2),
  'trung-tre': () => draw(0.2, (o) => { modes(o, [[880, 1, 0.026], [1390, 0.75, 0.018], [2480, 0.4, 0.009], [310, 0.4, 0.03]]); hiss(o, { dur: 0.018, d: 0.004, f: 2600, q: 0.7, g: 0.9, seed: 15 }); modes(o, [[960, 0.45, 0.02], [1500, 0.3, 0.012]], 0.045); }),
  'trung-mit': () => draw(0.4, (o) => { modes(o, [[92, 1, 0.09, 0.9, 0.022], [170, 0.5, 0.05, 0.6, 0.02]]); hiss(o, { dur: 0.16, d: 0.035, type: 'lp', f: 1000, q: 0.8, g: 1.1, seed: 16 }); hiss(o, { at: 0.03, dur: 0.16, d: 0.035, f: 900, f1: 480, q: 2.5, g: 0.9, grain: 260, seed: 17 }); }, 0.22),
  'trung-dua': () => draw(0.45, (o) => { modes(o, [[505, 1, 0.055, 0.12, 0.012], [742, 0.75, 0.035, 0.1, 0.01], [1290, 0.35, 0.014], [104, 0.8, 0.09, 0.8, 0.02]]); hiss(o, { dur: 0.03, d: 0.006, f: 1500, q: 0.7, g: 0.8, seed: 18 }); }, 0.23),
  'chi-mang': () => draw(0.3, (o) => { modes(o, [[1870, 0.9, 0.05], [2810, 0.7, 0.04], [4200, 0.4, 0.02]]); hiss(o, { dur: 0.06, d: 0.012, f: 2600, q: 0.6, g: 1, seed: 19 }); }),
  'no-lua': () => draw(0.5, (o) => { modes(o, [[120, 1, 0.08, 1, 0.025]]); hiss(o, { dur: 0.45, d: 0.09, type: 'lp', f: 2600, f1: 500, q: 0.7, g: 1.3, seed: 20 }); hiss(o, { at: 0.05, dur: 0.4, d: 0.12, type: 'hp', f: 2800, g: 0.35, grain: 380, seed: 21 }); }, 0.21),
  'no-mit': () => draw(0.42, (o) => { modes(o, [[105, 0.9, 0.08, 1, 0.022]]); hiss(o, { dur: 0.4, d: 0.07, f: 1500, f1: 420, q: 1.4, g: 1.4, seed: 22 }); for (let k = 0; k < 5; k++) modes(o, [[420 + k * 130, 0.35, 0.018, -0.35, 0.015]], 0.05 + k * 0.045, 1 - k * 0.13); }, 0.21),
  'no-dua': () => draw(0.45, (o) => { modes(o, [[490, 0.7, 0.03], [830, 0.6, 0.022], [118, 1, 0.08, 0.9, 0.02]]); hiss(o, { dur: 0.3, d: 0.05, f: 2100, f1: 900, q: 0.7, g: 1.2, seed: 23 }); for (let k = 0; k < 4; k++) modes(o, [[1050 + 260 * ((k * 7) % 4), 0.35, 0.014]], 0.07 + k * 0.05, 1 - k * 0.18); }, 0.21),
  'chan': () => draw(0.18, (o) => { modes(o, [[690, 1, 0.024], [1130, 0.8, 0.02], [1910, 0.6, 0.015], [2900, 0.3, 0.01]]); hiss(o, { dur: 0.02, d: 0.004, f: 2400, g: 0.6, seed: 24 }); }, 0.16),
  'vo-giap': () => draw(0.6, (o) => { modes(o, [[165, 1, 0.07, 0.8, 0.02]]); hiss(o, { dur: 0.1, d: 0.02, f: 2300, q: 0.6, g: 1.4, seed: 25 }); const r = rng(26); for (let k = 0; k < 9; k++) { const at = 0.03 + k * 0.032 + r() * 0.02; modes(o, [[700 + r() * 1700, 0.6, 0.012]], at, 1 - k * 0.09); hiss(o, { at, dur: 0.03, d: 0.006, f: 1500 + r() * 2200, g: 0.7 - k * 0.06, seed: 30 + k }); } }, 0.24),
  'dong-bang': () => draw(0.8, (o) => { for (let k = 0; k < 6; k++) modes(o, [[2093 * [1, 1.19, 1.5, 1.78, 2, 2.38][k], 0.5, 0.11], [5200 + k * 340, 0.12, 0.03]], 0.004 + k * 0.034, 1 - k * 0.07); hiss(o, { dur: 0.6, d: 0.14, type: 'hp', f: 4200, g: 0.5, grain: 160, seed: 27 }); }, 0.17),
  'chay': () => draw(0.4, (o) => { hiss(o, { dur: 0.4, a: 0.03, d: 0.12, f: 3600, f1: 2400, q: 0.7, g: 0.9, grain: 520, seed: 28 }); }, 0.1),

  // Quái
  'nhai': () => draw(0.26, (o) => { for (const [at, g] of [[0.004, 1], [0.1, 0.75]]) { hiss(o, { at, dur: 0.09, a: 0.004, d: 0.022, f: 1050, f1: 700, q: 0.9, g: 1.5 * g, grain: 480, seed: 31 + at * 100 }); modes(o, [[230, 0.5 * g, 0.02, 0.3, 0.01]], at); } }, 0.17),
  'cay-dau': () => draw(0.16, (o) => { hiss(o, { dur: 0.1, d: 0.02, f: 900, f1: 500, q: 0.8, g: 1.2, seed: 33 }); modes(o, [[185, 0.7, 0.03, 0.4, 0.015]]); }, 0.16),
  'cay-chet': () => draw(0.75, (o) => { hiss(o, { dur: 0.3, a: 0.02, d: 0.07, f: 3000, f1: 900, q: 0.8, g: 1, grain: 420, seed: 34 }); modes(o, [[196, 0.9, 0.16, 1.3, 0.14], [392, 0.3, 0.1, 1.3, 0.14]], 0.02); modes(o, [[96, 0.9, 0.07, 0.6, 0.02]], 0.36); hiss(o, { at: 0.36, dur: 0.12, d: 0.025, type: 'lp', f: 900, g: 0.8, seed: 35 }); }, 0.21),
  'chet-mem': () => draw(0.3, (o) => { modes(o, [[260, 1, 0.05, -0.5, 0.05], [520, 0.3, 0.025, -0.5, 0.05]]); hiss(o, { dur: 0.2, d: 0.035, f: 700, f1: 1700, q: 1.8, g: 1.2, seed: 36 }); modes(o, [[760, 0.4, 0.02, -0.45, 0.02]], 0.09); }, 0.19),
  'chet-nho': () => draw(0.2, (o) => { voice(o, { dur: 0.13, f0: (u) => 1350 - 620 * u, amp: arc(0.08, 0.6), form: [[1500, 2, 1], [3000, 3, 0.5]], breath: 0.12, seed: 37 }); hiss(o, { at: 0.03, dur: 0.08, d: 0.015, f: 900, g: 0.6, seed: 38 }); }, 0.15),
  'chet-vo': () => draw(0.4, (o) => { modes(o, [[610, 0.9, 0.025], [1240, 0.6, 0.018], [140, 0.9, 0.06, 0.8, 0.02]]); hiss(o, { dur: 0.2, d: 0.03, f: 1900, q: 0.7, g: 1.3, seed: 39 }); for (let k = 0; k < 4; k++) modes(o, [[900 + ((k * 370) % 800), 0.4, 0.012]], 0.06 + k * 0.045, 1 - k * 0.2); }, 0.2),
  'chet-bay': () => draw(0.42, (o) => { voice(o, { dur: 0.3, f0: (u) => 610 - 230 * u * u, amp: arc(0.12, 0.45), form: [[1250, 3, 1], [1950, 4, 0.8], [2900, 5, 0.4]], rough: 0.75, roughHz: 72, breath: 0.2, jit: 0.02, seed: 40 }); hiss(o, { at: 0.16, dur: 0.24, a: 0.03, d: 0.06, f: 1900, f1: 800, q: 0.8, g: 0.35, grain: 300, seed: 41 }); }, 0.18),
  'chet-heo': () => draw(0.7, (o) => { voice(o, { dur: 0.42, f0: (u) => 330 + 160 * Math.sin(u * 3.1) - 170 * u, amp: arc(0.08, 0.4), form: [[720, 2.5, 1], [1500, 3, 0.8], [2700, 4, 0.4]], rough: 0.6, roughHz: 55, breath: 0.15, jit: 0.03, seed: 42 }); modes(o, [[78, 1.4, 0.12, 0.8, 0.03]], 0.4); hiss(o, { at: 0.4, dur: 0.2, d: 0.04, type: 'lp', f: 800, g: 0.8, seed: 43 }); }, 0.22),
  'chet-trum': () => draw(2.4, (o) => {
    voice(o, { dur: 1.2, f0: (u) => 210 - 140 * u, amp: arc(0.05, 0.6), form: [[(u) => 700 - 330 * u, 2, 1], [(u) => 1500 - 600 * u, 3, 0.6]], rough: 0.7, roughHz: 34, breath: 0.25, jit: 0.03, seed: 44, g: 1.2 });
    for (const [at, g] of [[0.55, 0.7], [0.8, 0.85], [1.1, 1.2]]) { modes(o, [[62, 1.3 * g, 0.24, 1, 0.03], [104, 0.6 * g, 0.12, 0.5, 0.02]], at); hiss(o, { at, dur: 0.6, d: 0.1 * g, type: 'lp', f: 1500, f1: 300, g: 0.9 * g, seed: 45 }); }
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.3);
  }, 0.27, 0.4),
  'nhay': () => draw(0.42, (o) => { voice(o, { dur: 0.4, f0: (u) => 118 + 46 * Math.sin(u * 2.6), amp: (u) => Math.min(1, u / 0.02) * Math.exp(-u * 3.4), form: [[(u) => 620 + 1500 * Math.sin(u * 3.1), 9, 1.4], [340, 3, 0.4]], seed: 46 }); }, 0.17), // tiếng đàn môi
  'heo-lao': () => draw(1.05, (o) => {
    voice(o, { dur: 0.34, f0: (u) => 96 + 40 * u, amp: arc(0.1, 0.35), form: [[520, 2.5, 1], [1150, 3, 0.8], [2300, 4, 0.35]], rough: 0.85, roughHz: 38, breath: 0.35, jit: 0.05, seed: 47 });
    for (let k = 0; k < 8; k++) { const at = 0.32 + k * 0.084 + (k % 2) * 0.018; modes(o, [[96, 0.9, 0.035, 0.8, 0.012], [310, 0.2, 0.012]], at, 0.55 + 0.055 * k); hiss(o, { at, dur: 0.05, d: 0.012, type: 'lp', f: 1300, g: 0.5, seed: 48 + k }); }
  }, 0.22),
  'phun': () => draw(0.26, (o) => { hiss(o, { dur: 0.05, d: 0.01, f: 2100, q: 0.7, g: 1.1, seed: 56 }); modes(o, [[300, 0.8, 0.05, 1.1, 0.05]], 0.012); hiss(o, { at: 0.03, dur: 0.2, d: 0.05, f: 1400, f1: 600, q: 2, g: 1, grain: 300, seed: 57 }); }, 0.17),
  'phao': () => draw(0.5, (o) => { hiss(o, { dur: 0.05, a: 0.0004, d: 0.006, type: 'hp', f: 900, g: 2.2, seed: 58 }); hiss(o, { dur: 0.45, d: 0.07, type: 'lp', f: 3800, f1: 600, g: 1.1, seed: 59 }); modes(o, [[150, 0.9, 0.05, 1, 0.015]]); }, 0.22),
  'mua': () => draw(6, (o) => { hiss(o, { dur: 5.9, a: 0.6, d: 2.2, type: 'hp', f: 2600, g: 0.9, grain: 900, seed: 81 }); hiss(o, { dur: 5.9, a: 0.8, d: 2.2, f: 900, q: 0.5, g: 0.5, grain: 240, seed: 82 }); }, 0.09),
  'gio': () => draw(4, (o) => { hiss(o, { dur: 3.9, a: 1.1, d: 1.1, f: 380, f1: 900, q: 2.2, g: 1.6, seed: 83 }); hiss(o, { at: 0.7, dur: 3.1, a: 0.9, d: 0.9, f: 900, f1: 420, q: 5, g: 1.1, seed: 84 }); }, 0.13),
  'set': () => draw(2.2, (o) => { hiss(o, { dur: 0.1, a: 0.0005, d: 0.02, type: 'hp', f: 1500, g: 2.2, seed: 85 }); hiss(o, { at: 0.02, dur: 2.1, d: 0.5, type: 'lp', f: 1400, f1: 110, g: 2, grain: 60, seed: 86 }); modes(o, [[52, 1, 0.5, 0.4, 0.05]], 0.03); }, 0.26),
  'lot-xac': () => draw(0.9, (o) => { hiss(o, { dur: 0.55, a: 0.3, d: 0.06, f: 500, f1: 3600, q: 1.2, g: 1.5, grain: 160, seed: 60 }); hiss(o, { at: 0.42, dur: 0.35, d: 0.06, f: 900, f1: 300, q: 2, g: 1.6, seed: 61 }); modes(o, [[150, 0.8, 0.09, -0.4, 0.08]], 0.44); }, 0.21),

  // Trùm ra đòn
  'gam-vuasau': () => draw(1.3, (o) => { voice(o, { dur: 1.15, f0: (u) => 74 + 16 * Math.sin(u * 9), amp: arc(0.15, 0.35), form: [[(u) => 380 + 260 * Math.sin(u * 16), 5, 1.2], [(u) => 900 + 420 * Math.sin(u * 21 + 1), 6, 0.8]], rough: 0.6, roughHz: 21, breath: 0.12, seed: 62 }); for (let k = 0; k < 7; k++) modes(o, [[230 + 45 * ((k * 3) % 5), 0.5, 0.035, -0.45, 0.03]], 0.12 + k * 0.13); }, 0.24),
  'gam-cuachua': () => draw(1.5, (o) => { modes(o, [[58, 1.6, 0.34, 1.1, 0.03], [97, 0.8, 0.18, 0.6, 0.02]]); hiss(o, { dur: 1.1, d: 0.2, type: 'lp', f: 900, f1: 160, g: 1.4, seed: 63 }); for (const at of [0.34, 0.46, 0.74, 0.86]) { modes(o, [[640, 0.9, 0.022], [1070, 0.8, 0.018], [1830, 0.5, 0.012]], at); hiss(o, { at, dur: 0.02, d: 0.004, f: 2600, g: 0.8, seed: 64 }); } for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i]); }, 0.26),
  'gam-quachua': () => draw(1.3, (o) => { for (const [at, dur, f, g] of [[0.002, 0.3, 560, 0.75], [0.36, 0.72, 640, 1]]) voice(o, { at, dur, f0: (u) => f * (1.12 - 0.42 * u * u), amp: arc(0.08, 0.5), form: [[1150, 2.5, 1], [1850, 3.5, 0.9], [2950, 5, 0.5], [500, 2, 0.4]], rough: 0.8, roughHz: 64, breath: 0.22, jit: 0.03, g, seed: 65 }); }, 0.23),
  'gam-sauchua': () => draw(1.6, (o) => { voice(o, { dur: 1.1, f0: (u) => 74 - 26 * u + 8 * Math.sin(u * 40), amp: arc(0.1, 0.5), form: [[(u) => 300 + 260 * Math.sin(u * 2.9), 2, 1.3], [900, 3, 0.7], [2100, 4, 0.35]], rough: 0.9, roughHz: 22, breath: 0.4, jit: 0.05, seed: 80, g: 1.5 }); for (const at of [0.86, 0.98]) { modes(o, [[420, 0.9, 0.03], [760, 0.7, 0.02], [1500, 0.4, 0.012]], at); hiss(o, { at, dur: 0.04, d: 0.01, f: 1900, g: 0.8, seed: 81 }); } hiss(o, { at: 0.9, dur: 0.6, a: 0.08, d: 0.14, type: 'lp', f: 1500, f1: 600, g: 1, seed: 82 }); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.4); }, 0.27, 0.1),
  'gam-heotinh': () => draw(1.5, (o) => { voice(o, { dur: 1.3, f0: (u) => 62 + 74 * Math.sin(u * 2.9), amp: arc(0.12, 0.45), form: [[(u) => 420 + 380 * Math.sin(u * 2.8), 2, 1.2], [(u) => 1050 + 500 * Math.sin(u * 2.8), 2.6, 0.9], [2500, 4, 0.4]], rough: 0.8, roughHz: 31, breath: 0.35, jit: 0.05, seed: 66, g: 1.6 }); modes(o, [[55, 1, 0.4, 0.5, 0.05]], 0.1); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.6); }, 0.27, 0.1),

  // Nắng, xu, thẻ, trồng trọt
  'nang-roi': () => draw(0.7, (o) => { for (let k = 0; k < 4; k++) modes(o, [[1568 * [1, 1.125, 1.333, 1.5][k], 0.6, 0.12]], 0.004 + k * 0.07, 0.5 + 0.15 * k); }, 0.09),
  'xu': () => draw(0.5, (o) => { modes(o, [[2093, 0.8, 0.03], [3420, 0.4, 0.02]]); modes(o, [[2794, 1, 0.12], [2801, 0.5, 0.11], [5610, 0.3, 0.05], [7900, 0.12, 0.02]], 0.055); }, 0.14),
  'trong': () => draw(0.34, (o) => { hiss(o, { dur: 0.12, d: 0.026, type: 'lp', f: 850, g: 1.3, seed: 67 }); modes(o, [[118, 1, 0.045, 0.7, 0.018]]); modes(o, [[620, 0.6, 0.035, -0.5, 0.045]], 0.075); hiss(o, { at: 0.07, dur: 0.24, a: 0.02, d: 0.05, f: 4200, q: 0.8, g: 0.35, grain: 380, seed: 68 }); }, 0.2),
  'nho': () => draw(0.34, (o) => { hiss(o, { dur: 0.2, a: 0.03, d: 0.04, f: 1500, f1: 3400, q: 0.9, g: 1, grain: 420, seed: 69 }); modes(o, [[420, 0.8, 0.04, 0.7, 0.04]], 0.02); }, 0.17),
  'giay': () => draw(0.16, (o) => { hiss(o, { dur: 0.14, a: 0.018, d: 0.022, f: 2200, f1: 5200, q: 0.9, g: 1.2, seed: 70 }); hiss(o, { at: 0.055, dur: 0.02, d: 0.004, f: 1700, g: 1, seed: 71 }); modes(o, [[520, 0.25, 0.012]], 0.055); }, 0.15),
  'go': () => draw(0.12, (o) => { modes(o, [[820, 1, 0.02, 0.1, 0.006], [1290, 0.35, 0.01]]); hiss(o, { dur: 0.01, d: 0.002, f: 2600, g: 0.3, seed: 72 }); }, 0.14),
  'go-tram': () => draw(0.2, (o) => { modes(o, [[262, 1, 0.045, 0.12, 0.01], [410, 0.6, 0.028], [700, 0.2, 0.01]]); }, 0.17),

  // Trâu, đợt quái, vỡ vườn
  'trau-ro': () => draw(1.5, (o) => { voice(o, { dur: 1.35, f0: (u) => 98 + 58 * Math.sin(Math.min(1, u * 1.35) * 2.7) - 14 * u, amp: arc(0.14, 0.32), form: [[(u) => 250 + 330 * Math.sin(Math.min(1, u * 1.15) * 2.9), 3, 1.3], [(u) => 640 + 380 * Math.sin(Math.min(1, u * 1.15) * 2.9), 4, 0.8], [2250, 5, 0.16]], breath: 0.05, jit: 0.012, rough: 0.12, roughHz: 27, seed: 73 }); }, 0.23, 0.1),
  'trau-chay': () => draw(1.75, (o) => { for (let k = 0; k < 6; k++) for (const [j, g] of [[0, 1], [0.075, 0.7], [0.15, 0.9]]) { const at = 0.01 + k * 0.28 + j, w = g * (0.65 + 0.35 * Math.sin((k + 0.5) / 6 * 3.14)); modes(o, [[88, 1, 0.05, 0.9, 0.014], [205, 0.4, 0.022, 0.4, 0.01], [640, 0.14, 0.01]], at, w); hiss(o, { at, dur: 0.06, d: 0.013, type: 'lp', f: 1500, g: 0.7 * w, seed: 74 + k }); } }, 0.24),
  'tu-va': () => draw(1.9, (o) => { const f = (u) => 174.6 * (u < 0.3 ? 1 : 1 + 0.4983 * Math.min(1, (u - 0.3) / 0.045)) * (1 + 0.006 * Math.sin(u * 60)); voice(o, { dur: 1.8, f0: f, amp: (u) => arc(0.06, 0.2)(u) * (u > 0.27 && u < 0.33 ? 0.6 : 1), form: [[(u) => 330 + 340 * Math.sin(u * 3), 1.4, 1], [(u) => 900 + 420 * Math.sin(u * 3), 2, 0.55], [2100, 3, 0.16]], breath: 0.05, jit: 0.004, seed: 80 }); }, 0.2, 0.12),
};

/** Mọi mẫu có thể vẽ: tên trong DRAW, hoặc 'nhạc cụ:nốt gốc'. */
export const SAMPLE_NAMES = [...Object.keys(DRAW), ...Object.entries(INSTR).flatMap(([k, v]) => v.roots.map((m) => `${k}:${m}`))];
const bank = new Map();
export function renderSample(name) {
  let b = bank.get(name);
  if (!b) {
    const [k, m] = name.split(':');
    b = m ? INSTR[k].make(+m) : DRAW[k]();
    bank.set(name, b);
  }
  return b;
}
// Vẽ hết mẫu tốn chừng một giây máy tính, điện thoại lâu hơn nhiều: giao cho worker để hình không khựng.
const WORKER = 'giu-vuon-am';
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope && globalThis.name === WORKER) {
  globalThis.onmessage = ({ data: name }) => { const d = renderSample(name); bank.delete(name); postMessage({ name, d }, [d.buffer]); };
}
/** Vẽ mẫu dần ở nền. need(first, all, then): đưa `all` lên đầu hàng, vẽ xong `first` thì gọi then. */
function createWarmer(order) {
  const todo = new Set(order), waits = [];
  let worker = null, flying = 0;
  const next = () => { for (const n of todo) { todo.delete(n); if (!bank.has(n)) return n; } return null; };
  const settle = () => { for (let i = waits.length - 1; i >= 0; i--) if (waits[i].names.every((n) => bank.has(n))) waits.splice(i, 1)[0].then(); };
  const feed = () => { while (flying < 2) { const n = next(); if (!n) { if (!flying) { worker.terminate(); worker = null; } return; } flying++; worker.postMessage(n); } };
  const idle = globalThis.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 40);
  const slice = () => { const t0 = performance.now(); do { const n = next(); if (!n) return settle(); try { renderSample(n); } catch { bank.set(n, new Float32Array(8)); } } while (performance.now() - t0 < (waits.length ? 14 : 6)); settle(); if (waits.length) setTimeout(slice, 4); else idle(slice); };
  const alone = () => { if (!worker) return; worker.terminate(); worker = null; for (const n of order) if (!bank.has(n)) todo.add(n); idle(slice); };
  try {
    worker = new Worker(new URL('./audio.js', import.meta.url), { type: 'module', name: WORKER });
    let heard = false; // có nơi chặn worker mà không báo lỗi
    setTimeout(() => heard || alone(), 2500);
    worker.onmessage = ({ data }) => { heard = true; flying--; if (!bank.has(data.name)) bank.set(data.name, data.d); settle(); feed(); };
    worker.onerror = (e) => { e.preventDefault?.(); alone(); };
    feed();
  } catch { worker = null; idle(slice); }
  return {
    need(first, all, then) {
      const rest = [...todo];
      todo.clear();
      for (const n of all) if (rest.includes(n)) todo.add(n);
      for (const n of rest) todo.add(n);
      waits.length = 0; // chỉ bản nhạc được gọi sau cùng mới đáng chờ
      if (first.every((n) => bank.has(n))) then(); else waits.push({ names: first, then });
    },
  };
}

/** Nốt bất kỳ -> mẫu gần nhất và tốc độ phát. */
export function pick(inst, midi) {
  let best = INSTR[inst].roots[0];
  for (const r of INSTR[inst].roots) if (Math.abs(r - midi) < Math.abs(best - midi)) best = r;
  return { s: `${inst}:${best}`, rate: 2 ** ((midi - best) / 12) };
}

// ---------------------------------------------------------------------------
// 2. Bản nhạc
// ---------------------------------------------------------------------------

/** Ngũ cung: nửa cung tính từ chủ âm. */
export const SCALES = {
  cung: [0, 2, 4, 7, 9],   // ấm, sáng: ru, lý
  bac: [0, 2, 5, 7, 9],    // hơi Bắc: hò xự xang xê cống, vui
  nam: [0, 3, 5, 7, 10],   // hơi Nam: man mác
  oan: [0, 3, 5, 7, 9],    // có quãng ba cung, nghe huyền hoặc
  nguyen: [0, 4, 5, 7, 11], // Tây Nguyên: có hai chỗ nửa cung, căng
};

// Ký hiệu một ô nhịp: các ô cách nhau bằng khoảng trắng, chia đều ô nhịp; '|' ngăn ô nhịp.
//   .  nghỉ    -  ngân tiếp    1..5  bậc âm, thêm ' lên quãng tám, thêm , xuống quãng tám
//   ~ rung   / vuốt từ dưới lên   \ vuốt từ trên xuống   ^ nhấn lên rồi về   = láy   & rải chữ Á   o thêm quãng tám dưới   * vê   ! mạnh   % nhẹ
// Bắt đầu bằng '#': số là thứ tự nốt trong hợp âm của ô nhịp (cho rải và trầm).
// Kênh gõ: mỗi chữ là một tiếng, xem HITS.
const TOK = /^([0-9])([',]*)([~/\\^=&o*!%]*)$/;
const HITS = {
  T: ['tung', 1], t: ['tung', 0.5], C: ['cac', 1], c: ['cac', 0.5], D: ['cai', 1], d: ['cai', 0.55],
  M: ['mo', 1, 1.12], m: ['mo', 0.55, 0.84], n: ['mo', 0.45, 0.7], S: ['senh', 1], s: ['senh', 0.5], G: ['chieng', 1], g: ['chieng', 0.5],
  q: ['de', 1], e: ['ech', 1], r: ['mua', 1],
};
export const TICKS = 48; // chia hết cho 4, 6, 8, 12, 16 nên mọi ô nhịp đều khớp

/** Dịch một mẫu ra { bars, chord, notes: [{ tick, len, deg|hit, orn, v }] }. */
export function parse(text) {
  const chord = text.trim().startsWith('#'), bars = text.replaceAll('#', '').split('|').map((b) => b.trim().split(/\s+/)), notes = [];
  bars.forEach((toks, b) => {
    const step = TICKS / toks.length;
    if (!Number.isInteger(step)) throw new Error(`ô nhịp ${b + 1} có ${toks.length} ô: ${toks.join(' ')}`);
    toks.forEach((k, i) => {
      const tick = b * TICKS + i * step, last = notes[notes.length - 1];
      if (k === '.') return;
      if (k === '-') { if (last) last.len = tick + step - last.tick; return; }
      if (HITS[k]) return void notes.push({ tick, len: step, hit: k, v: 1, orn: '' });
      const m = TOK.exec(k);
      if (!m) throw new Error(`không hiểu nốt "${k}"`);
      const oct = [...m[2]].reduce((s, c) => s + (c === "'" ? 1 : -1), 0), orn = m[3];
      notes.push({ tick, len: step, deg: +m[1] - (chord ? 0 : 1) + oct * 5, orn, v: orn.includes('!') ? 1.25 : orn.includes('%') ? 0.6 : 1 });
    });
  });
  return { bars: bars.length, chord, notes };
}

export const SONGS = {
  // Hiên nhà buổi sớm: chậm, đàn tranh kể chuyện, sáo đáp
  nha: {
    title: 'Hiên nhà buổi sớm', bpm: 78, beats: 4, root: 65, scale: 'cung', swing: 0.14, key: 65, g: 1.05,
    ch: {
      tranh: { s: 'tranh', g: 0.72, pan: -0.2, wet: 0.32 }, sao: { s: 'sao', g: 0.5, pan: 0.18, wet: 0.4 }, dem: { s: 'nguyet', g: 0.42, pan: 0.32, wet: 0.25, soft: true },
      bass: { s: 'tram', oct: -1, g: 0.55, wet: 0.05, soft: true }, mo: { g: 0.2, pan: 0.45, wet: 0.3 }, trong: { g: 0.3, pan: -0.1, wet: 0.3 },
    },
    chords: { I: "1, 4, 1 3 4 1' 3'", V: "4,, 2, 4, 2 4 5 2'", vi: "5,, 3, 5, 1 3 5 1'", ii: "2, 5, 2 4 5 2' 4'" },
    pat: {
      A1: "3 - - 4 5 - 4 3 | 2 - 3 - 1~ - - . | 2 - - 3 4 - 3 2 | 5, - 1 - 2~ - - .",
      A2: "3 - - 4 5 - 1' - | 5 4 3 - 4~ - - . | 5 - 4 3 2 - 3 2 | 1~ - - - - - . .",
      A3: "3o - . 4 5= - 4 3 | 2 - 3/ - 1~ - 1 2 | 2& - - 3 4 5 4 2 | 5, - 1 - 2~ - - .",
      A4: "3o - . 4 5 - 1'^ - | 5 4 3 4 5~ - 4 . | 5 - 4 3 2 1 3 2 | 1&o - - - - - . .",
      B1: "1' - - 5 4 - 5 - | 1' - 2' - 5~ - - . | 4 - - 5 4 3 2 - | 3~ - - - - - . .",
      B2: "1' - - 5 4 - 5 - | 2'/ - 1' 5 1'~ - - . | 5 - 4 3 5 - 3 2 | 1~ - - - - - . .",
      C1: "5^ - - . 4 - - . | 3 - 2 - 3~ - - . | 2^ - - . 3 - 4 - | 1 - 5, - 1~ - - .",
      C2: ". . . . . . 5% 4% | . . . . . . 1' 5 | . . . . . . . . | . . . . 3% - 1' -",
      k1: ". . . . . . . . | . . . . . 3% 4% 5% | . . . . . . . . | . . . . . 5,% 1% 2%",
      k2: "5% - - - . . . . | . . . . . 5% 4% 3% | 2% - - - . . . . | . . 5, 1 3 4 1' -",
      k3: "1'~ - - - - - - - | 5~ - - - - - . . | 4~ - - - - - - - | 5 - 4 - 2~ - - .",
      r0: '# 0 - 1 - 2 - 3 - | # 0 - 1 - 2 - 1 -', r1: '# 0 1 2 3 2 3 2 1', r2: '# 0 1 2 4 3 2 3 1 | # 0 1 3 2 4 3 2 1',
      b1: '# 0 - - - 1 - - . | # 0 - - - 2 - 1 .', b2: '# 0 - . 0 1 - . 1 | # 0 - . 0 2 - 1 .',
      w1: '. . . . m . . . . . m . m . . .', w2: 'm . . . M . . m . . m . M . . . | m . . . M . . m . m . . M . m .',
      t1: 't . . . . . . . t . . c . . . . | t . . . . . . . t . t . c . . .',
    },
    form: [
      [4, 'I vi ii V', { dem: 'r0', bass: 'b1' }, 0.8],
      [4, 'I vi ii V', { tranh: 'A1', dem: 'r0', bass: 'b1', mo: 'w1' }],
      [4, 'I vi V I', { tranh: 'A2', dem: 'r1', bass: 'b1', mo: 'w1' }],
      [4, 'I vi ii V', { sao: ['A1', 'A3'], tranh: 'k1', dem: 'r1', bass: 'b2', mo: 'w2' }],
      [4, 'I vi V I', { sao: 'A2', dem: 'r1', bass: 'b2', mo: 'w2', trong: 't1' }],
      [4, 'vi ii V I', { sao: 'B1', tranh: 'k2', dem: 'r2', bass: 'b2', mo: 'w2', trong: 't1' }, 1.05],
      [4, 'vi ii V I', { sao: ['B2', 'k3'], tranh: ['k2', 'B2'], dem: 'r2', bass: 'b2', mo: 'w2', trong: 't1' }, 1.05],
      [4, 'vi I V I', { tranh: 'C1', sao: 'C2', bass: 'b1' }, 0.82],
      [4, 'I vi ii V', { tranh: ['A3', 'A1'], sao: 'k3', dem: 'r1', bass: 'b1', mo: 'w1' }],
      [4, 'I vi V I', { tranh: ['A4', 'A2'], dem: 'r1', bass: 'b1', mo: 'w1' }, 0.9],
    ],
  },
  // Nắng lên giàn mướp: vui, mõ và trống con nhún
  vuon: {
    title: 'Nắng lên giàn mướp', bpm: 112, beats: 4, root: 62, scale: 'bac', swing: 0.08, key: 67, g: 0.86,
    ch: {
      sao: { s: 'sao', oct: 1, g: 0.42, pan: 0.15, wet: 0.32 }, tranh: { s: 'tranh', g: 0.68, pan: -0.22, wet: 0.24 }, dem: { s: 'nguyet', g: 0.44, pan: 0.34, wet: 0.16, soft: true },
      bass: { s: 'tram', oct: -1, g: 0.6, wet: 0.03, soft: true }, mo: { g: 0.24, pan: 0.4, wet: 0.2 }, trong: { g: 0.42, pan: -0.08, wet: 0.2 }, senh: { g: 0.15, pan: -0.45, wet: 0.2 },
    },
    chords: { G: "3, 1 3 5 1' 3' 5'", D: "1, 4, 1 2 4 1' 2'", E: "2, 5, 2 3 5 2' 3'", A: "4, 2 4 1' 2' 4' 5'" },
    pat: {
      A1: "3 3 4 5 4 - 3 4 | 5 - 1' 5 4~ - - . | 5 5 4 3 4 - 3 2 | 3 - 2 1 2~ - - .",
      A2: "3 3 4 5 4 - 3 4 | 5 - 1' 2' 1'~ - - . | 2' 1' 5 4 5 - 4 3 | 2 - 4 - 3~ - - .",
      A3: "3o . 4 5 4= - 3 4 | 5 . 1' 5 4^ - 3 4 | 5o 5 4 3 4= - 3 2 | 3 4 2 1 2~ - - .",
      A4: "3& . 4 5 4= - 3 4 | 5 . 1' 2' 1'^ - 5 1' | 2'& 1' 5 4 5 - 4 3 | 2 - 4 - 3o~ - - .",
      B1: "1' - 5 1' 2' - 1' 5 | 4 - 5 - 3~ - - . | 4 - 3 4 5 - 4 3 | 2 - 3 - 1~ - - .",
      B2: "1' - 5 1' 2' - 1' 5 | 4 5 1' 5 4~ - - . | 5 4 3 2 3 4 5 4 | 3~ - - - - . . .",
      R1: '3 . 3% 4 3 . 2 . 3 . 5, . 1 . 2 . | 3 . 3% 4 5 . 4 . 3 . 4 . 2 . . . | 3 . 3% 4 3 . 2 . 1 . 2 . 5, . 1 . | 2 . 3% 2 1 . 5, . 3, . . . . . . .',
      R2: ". . . . . . . . . . . . . . . . | . . . . . . . . . . . . 5 - 1' - | 2'~ - - - - - - - 1' - 5 - - - . . | . . . . . . . . 1 2 3 4 5 1' 2' 3'",
      k1: ". . . . . . . . | . . . . . 1'% 5% 4% | . . . . . . . . | . . . . . 1% 2% 4%",
      k2: ". . . . . . . . | . . . . . 5 4 3 | . . . . . . . . | . . . . . 5, 1 2",
      h1: "1'~ - - - - - - - | 5 - - - 3~ - - . | 4~ - - - 5 - - - | 4 - - - 1~ - - .",
      r1: '# 0 1 2 1 3 2 1 2', r2: '# 0 . 2 3 . 2 4 . 3 . 2 3 1 . 2 . | # 0 . 2 3 . 2 5 . 4 . 3 2 3 . 2 .',
      b1: '# 0 - . 0 1 - 0 . | # 0 - . 0 1 - 2 1', b2: '# 0 . 0 1 2 - 1 . | # 0 . 0 1 2 1 0 1',
      w1: 'M . . m . . m . M . . m . . . .', w2: 'M . m m . . m . M . . m . m . . | M . m m . . m . M . m . M . m m',
      t1: 'T . . . c . . . T . T . c . . . | T . . . c . . t T . . . c . c .', t2: 'T . . t c . T . . . T . c . t . | T . . t c . T . T . T . c . c c',
      tf: 'T . . . c . . . T . T . c . . . | T . . . c . . . T . T . c . . . | T . T . c . T . T . T . c . . . | T . T T c . T . T t T t T T C .',
      s1: '. . . . s . . . . . . . s . . . | . . . . s . . . . . . . s . s s', s2: '. . s . S . s . . . s . S . s s',
    },
    form: [
      [4, 'G D E G', { dem: 'r1', bass: 'b1', mo: 'w1' }, 0.85],
      [4, 'G D E A', { tranh: 'A1', dem: 'r1', bass: 'b1', mo: 'w1', trong: 't1' }],
      [4, 'G D E G', { tranh: 'A2', dem: 'r1', bass: 'b1', mo: 'w1', trong: 't1', senh: 's1' }],
      [4, 'G D E A', { sao: 'A1', tranh: 'k1', dem: 'r2', bass: 'b2', mo: 'w2', trong: 't2', senh: 's1' }],
      [4, 'G D E G', { sao: ['A2', 'A4'], tranh: 'k1', dem: 'r2', bass: 'b2', mo: 'w2', trong: 't2', senh: 's1' }],
      [4, 'D G E D', { tranh: 'B1', sao: 'h1', dem: 'r1', bass: 'b1', mo: 'w2', trong: 't1', senh: 's2' }, 0.95],
      [4, 'D A E G', { tranh: ['B2', 'h1'], sao: ['h1', 'B2'], dem: 'r1', bass: 'b1', mo: 'w2', trong: 't2', senh: 's2' }],
      [4, 'G D G E', { tranh: 'R1', sao: 'R2', mo: 'w1', trong: 'tf' }, 0.92],
      [4, 'G D E A', { sao: ['A3', 'A1'], tranh: ['k2', 'A3'], dem: 'r2', bass: 'b2', mo: 'w2', trong: 't2', senh: 's2' }, 1.03],
      [4, 'G D E G', { tranh: ['A4', 'A2'], sao: ['k1', 'A2'], dem: 'r2', bass: 'b2', mo: 'w2', trong: 'tf', senh: 's2' }, 1.03],
    ],
  },
  // Mưa trên ruộng: nhịp 6/8 cuộn như sóng lúa
  ruong: {
    title: 'Mưa trên ruộng', bpm: 80, beats: 2, root: 57, scale: 'nam', swing: 0, key: 60, g: 0.96,
    ch: {
      dem: { s: 'tranh', g: 0.4, pan: -0.28, wet: 0.36, soft: true }, tranh: { s: 'tranh', oct: 1, g: 0.62, pan: 0.05, wet: 0.36 }, sao: { s: 'sao', oct: 1, g: 0.42, pan: 0.2, wet: 0.45 },
      nguyet: { s: 'nguyet', oct: 0, g: 0.6, pan: 0.3, wet: 0.2 }, bass: { s: 'tram', oct: 0, g: 0.52, wet: 0.05, soft: true }, mo: { g: 0.17, pan: 0.42, wet: 0.45, drip: true },
      trong: { g: 0.36, pan: -0.1, wet: 0.3 }, canh: { g: 0.3, wet: 0.15, wide: true },
    },
    chords: { Am: "1, 4, 1 2 4 1' 2'", C: "2, 5, 2 4 5 2' 4'", G: "5,, 3, 5, 3 5 1' 3'", D: "3, 1 3 4 1' 3' 4'", E: "4,, 1, 4, 5, 1 4 5" },
    pat: {
      A1: '4 - 5 4 - 3 | 2 - 3 1~ - - | 2 - 3 4 - 5 | 4~ - - - . .',
      A2: "1' - 5 4 - 3 | 4 - 5 3~ - - | 2 - 3 2 - 5, | 1~ - - - . .",
      A3: '4= - 5 4 - 3 | 2 3 2 1~ - - | 2 - 3 4 5 4 | 4^ - - - - .',
      A4: "1'& - 5 4 5 4 | 4 - 5 3~ - - | 2 3 4 2 - 5, | 1o~ - - - . .",
      B1: "1' - 2' 1' - 5 | 4 - 5 4~ - 3 | 2 - 3 4 - 3 | 2~ - - - . .",
      B2: "1' - 2' 3'/ - 2' | 1' - 5 4~ - - | 5 - 4 3 - 2 | 1~ - - - . .",
      N1: "4, - . 5, - . | 1~ - - - . . | 2 - 1 5, - 4, | 5,~ - - - . . | 4, - . 5, - . | 1 - 2 3~ - - | 2 1 5, 4, - 5, | 1,~ - - - . .",
      h1: "4~ - - - - - | 5~ - - - - - | 4 - - 5 - - | 3~ - - - - . | 2~ - - - - - | 4 - - 3 - - | 2 - - 5, - - | 1~ - - - - .",
      k1: ". . . . . . | . . . . 4% 5% | . . . . . . | . . . 5% 4% 3% | . . . . . . | . . . . 2% 3% | . . . . . . | . . . 4 5 1'",
      r1: '# 0 1 2 3 4 3 5 4 3 2 3 1 | # 0 1 2 3 4 5 4 3 4 2 3 2', r2: '# 0 2 3 4 3 2 | # 0 2 4 3 4 2', r3: '# 0 2 3 5 6 5 4 5 3 4 2 3 | # 0 1 3 2 4 3 5 4 6 5 4 2',
      b1: '# 0 - - - - . | # 0 - - 1 - .', b2: '# 0 - 0 1 - . | # 0 - 0 1 - 1',
      w1: 'm . . n . m | . m . . M .', w2: 'm . n . m . . n . M . . | . m . n . . M . . m . n',
      t1: 't . . . . c . . . . c . | t . . . . c . . t . c .', t2: 'T . . . t . c . . t . t | T . . . t . c . c T . t',
      n1: 'r . . . . . | . . . . . . | . . . . . . | r . . . . . | . . . . . . | . . . . e .', n2: 'r . . . . . | . . . . . . | . . . . . . | r . . . . . | . . e . . . | . . . . . . | r . . . . . | . . . . . .',
    },
    form: [
      [4, 'Am G C Am', { dem: 'r2', canh: 'n2' }, 0.8],
      [8, 'Am Am C E Am G C Am', { tranh: 'A1 A2', dem: 'r1', bass: 'b1', mo: 'w1', canh: 'n1' }],
      [8, 'Am Am C E Am G C Am', { sao: ['A1 A2', 'A3 A2'], tranh: 'k1', dem: 'r1', bass: 'b1', mo: 'w1', trong: 't1', canh: 'n1' }],
      [8, 'Am E C C D Am G Am', { sao: 'B1 B2', nguyet: ['', 'N1'], dem: 'r3', bass: 'b2', mo: 'w2', trong: 't2', canh: 'n1' }, 1.05],
      [8, 'Am Am C G Am D C Am', { nguyet: 'N1', dem: 'r2', bass: 'b1', mo: 'w1', canh: 'n2' }, 0.88],
      [8, 'Am Am C E Am G C Am', { tranh: 'A3 A4', sao: ['h1', 'k1'], dem: 'r1', bass: 'b2', mo: 'w2', trong: 't2', canh: 'n1' }, 1.05],
      [4, 'D Am G Am', { tranh: ['B2', 'A4'], dem: 'r3', bass: 'b1', mo: 'w1', trong: 't1', canh: 'n2' }, 0.9],
    ],
  },
  // Trăng qua kẽ lá: thưa, đàn bầu vuốt, dế kêu
  dem: {
    title: 'Trăng qua kẽ lá', bpm: 62, beats: 4, root: 62, scale: 'oan', swing: 0, key: 67, g: 1.1,
    ch: {
      bau: { s: 'bau', g: 0.62, pan: 0.08, wet: 0.5 }, sao: { s: 'sao', oct: 1, g: 0.34, pan: -0.25, wet: 0.65 }, tranh: { s: 'tranh', g: 0.42, pan: -0.3, wet: 0.55, soft: true },
      bass: { s: 'tram', oct: 0, g: 0.5, wet: 0.12, soft: true }, go: { g: 0.26, pan: 0.35, wet: 0.6 }, chieng: { g: 0.36, pan: -0.1, wet: 0.5 }, canh: { g: 0.17, wet: 0.35, wide: true },
    },
    chords: { Dm: "1,, 4,, 1, 2, 4, 1 2", F: "2,, 1, 2, 4, 1 2 4", G: "3,, 1, 3, 5, 1 3 5", A: "4,, 1, 4, 1 2 4 1'" },
    pat: {
      A1: '4/ - - - - - 3 - | 2~ - - - - - . . | 3/ - - - 4 - 2 - | 1~ - - - - - . .',
      A2: "1'/ - - - 5^ - 4 - | 3~ - - - - - . . | 2 - 3 - 4/ - - 2 | 1~ - - - - . . .",
      A3: '4/ - - - 5 4 3 - | 2~ - - - - - 1 2 | 3^ - - - 4 3 2 - | 1~ - - - - - . .',
      B1: "5~ - - - - - 4 5 | 1'~ - - - - - . . | 5 - 4 - 3 - 2 - | 3~ - - - - - . .",
      B2: "5~ - - - - - 4 5 | 2'/ - - - 1' - . . | 5 - 4 3 2 - 3 2 | 1~ - - - . . . .",
      C1: ". . . . . . . . | . . 4 - 5~ - - - | . . . . . . . . | . . 3\\ - 1~ - - .",
      r1: '# 1 - 2 - 3 - 4 - | # 5 - - 4 3 - - .', r2: '# 2 3 4 5 6 5 4 3 | # 2 3 4 - 5 - 4 .', r3: '# 6 . 4 . 5 . 3 . | # . . . . . . . .',
      k1: ". . . . . . . . | . . . . 1'% - 5% 4% | . . . . . . . . | . . . . 4,% 1% 2% 4%", k2: ". . . . . . . . | . . . . . . . 5%& | . . . . . . . . | . . . . 5,% - 2%& -",
      b1: '# 0 - - - - - - . | # 0 - - - 2 - . .', b2: '# 0 - - - - . 0 - | # 0 - - - 1 - . .',
      w1: '. . . . m . . . . . . . . . . . | . . . . . . . . . . m . n . . .', w2: 'm . . . . . n . . . m . . . . . | m . . . . . n . . m . m . . n .',
      g1: 'g . . . | . . . . | . . . . | . . . .', g2: 'G . . . | . . . . | . . . . | . . . .',
      n1: '. q . . | . . . . | . . . q | . . . .', n2: '. q . . | . . . . | . e . . | . . q .',
    },
    form: [
      [4, 'Dm F G Dm', { tranh: 'r3', bass: 'b1', chieng: 'g1', canh: 'n1' }, 0.85],
      [4, 'Dm F G Dm', { bau: 'A1', tranh: 'r1', bass: 'b1', canh: 'n1' }],
      [4, 'Dm G F Dm', { bau: 'A2', tranh: 'r1', bass: 'b1', go: 'w1', canh: 'n1' }],
      [4, 'G Dm G A', { sao: 'B1', tranh: 'r2', bass: 'b2', go: 'w2', chieng: 'g1' }],
      [4, 'G F G Dm', { sao: 'B2', tranh: 'r2', bass: 'b2', go: 'w2', canh: 'n2' }],
      [4, 'Dm F G Dm', { bau: 'C1', tranh: 'r3', chieng: 'g2', go: 'w1', canh: 'n1' }, 0.85],
      [4, 'Dm F G Dm', { bau: ['A3', 'A1'], tranh: ['k1', 'r2'], bass: 'b1', go: 'w2' }],
      [4, 'Dm G F Dm', { bau: 'A2', sao: ['', 'C1'], tranh: ['r2', 'k2'], bass: 'b2', go: 'w2', canh: 'n2' }],
      [4, 'Dm F G Dm', { bau: 'C1', tranh: ['r1', 'k1'], bass: 'b1', go: 'w1', chieng: 'g1', canh: 'n1' }, 0.88],
    ],
  },
  // Rừng động: t'rưng xoay vòng, trống giữ nhịp, căng dần
  rung: {
    title: 'Rừng động', bpm: 122, beats: 4, root: 64, scale: 'nguyen', swing: 0, key: 64, g: 0.84,
    ch: {
      trung: { s: 'trung', g: 0.76, pan: -0.24, wet: 0.24, soft: true }, trung2: { s: 'trung', oct: 1, g: 0.52, pan: 0.36, wet: 0.3, soft: true }, nguyet: { s: 'nguyet', oct: -1, g: 0.84, pan: 0.1, wet: 0.16 },
      sao: { s: 'sao', oct: 1, g: 0.46, pan: 0.2, wet: 0.5 }, bass: { s: 'tram', oct: -2, g: 0.46, wet: 0.04, soft: true }, trong: { g: 0.42, pan: -0.05, wet: 0.22 }, mo: { g: 0.22, pan: 0.45, wet: 0.25 }, chieng: { g: 0.36, wet: 0.45 },
    },
    chords: {},
    pat: {
      O1: '1 . 1% 4, 1 . 3 2 1 . 1% 4, 5, . 4, . | 1 . 1% 4, 1 . 3 4 3 . 2 1 5, . 4, .',
      O2: '1 . 4 3 2 . 3 . 1 . 5, 4, 5, . 1 . | 1 . 4 3 2 . 3 . 4 . 3 2 1 . 5, .',
      O3: "1 4, 1 . 3 . 2 1 4 . 3 2 1 . 5, . | 1 4, 1 . 3 . 2 1 5 . 4 3 4 . . .",
      O4: '3 . 3% 1 3 . 5 4 3 . 3% 1 2 . 1 . | 4 . 4% 1 4 . 5 4 3 . 2 1 5, . 4, .',
      P1: ". . . . 1' . . . . . . . 5 . 4 . | . . . . 1' . . . . . 5 . . . 4 .", P2: "4 . . 5 . . 1' . . 5 . . 4 . . . | 4 . . 5 . . 1' . . 2' . 1' 5 . 4 .",
      A1: '1 - . 1 3 - 2 1 | 4~ - - 3 2 - . . | 1 - . 1 3 - 4 5 | 4~ - - - . . . .',
      A2: "1' - . 5 4 - 5 4 | 3 - 2 - 3~ - . . | 4 3 2 1 2 - 5, - | 1~ - - - . . . .",
      B1: "1'~ - - - - - 5 4 | 5~ - - - - - . . | 4~ - - - - - 3 2 | 3 - 4~ - - - . .",
      B2: "1'~ - - - - - 2' 1' | 5~ - - - 4 - . . | 3/ - - 4 3 - 2 - | 1~ - - - - - . .",
      F1: ". . . . . . 4! - | 1'~ - - . . . . . | . . . . . . 3! - | 5~ - - - 4 - . .",
      b1: '1 - . 1 . . 4, - | 1 - . 1 5, - 4, .', b2: '1 . 1 1 . 1 4, . | 1 . 1 1 5, . 4, 5,', b3: '3, . 3, 3, . 3, 1 . | 4, . 4, 4, 5, . 4, .',
      t1: 'D . . t . . T . . t T . c . . . | D . . t . . T . . t T . c . c .', t2: 'D . t T . t T . D . t T c . T t | D . t T . t T . D T t T c . c c',
      t3: 'D . . . . . . . . . . . t . t . | D . . . . . . . . . . . t t T T', tf: 'D . T . T t T . D . T . T t T t | D . . D . . D . T t T t T T T C',
      w1: 'M . m n M . m . M n . m M . m n', w2: '. . m . . . m . . . m . . m . .',
      g1: 'G . . . | . . . . | . . . . | . . . .', g2: 'g . . . | . . . . | . . . . | . . . .',
    },
    form: [
      [4, '', { trung: 'O1', mo: 'w2', chieng: 'g2' }, 0.82],
      [4, '', { trung: 'O1', trung2: 'P1', bass: 'b1', mo: 'w1', trong: 't3' }, 0.9],
      [4, '', { nguyet: 'A1', trung: 'O1', bass: 'b1', mo: 'w1', trong: 't1' }],
      [4, '', { nguyet: 'A2', trung: 'O2', trung2: ['', 'P1'], bass: 'b1', mo: 'w1', trong: 't1' }],
      [4, '', { sao: 'B1', trung: 'O4', trung2: 'P1', bass: 'b3', mo: 'w1', trong: 't1' }],
      [4, '', { sao: 'B2', trung: 'O2', trung2: 'P2', bass: 'b2', mo: 'w1', trong: 't2' }, 1.05],
      [4, '', { trung: 'O3', sao: ['F1', ''], mo: 'w2', trong: 't3', chieng: 'g1' }, 0.85],
      [4, '', { trung: 'O3', trung2: 'P2', nguyet: ['', 'A1'], bass: 'b2', mo: 'w1', trong: 't2' }],
      [4, '', { nguyet: ['A1', 'O1'], sao: 'F1', trung: 'O2', bass: 'b2', mo: 'w1', trong: 't2' }, 1.05],
      [4, '', { nguyet: 'A2', trung: 'O4', trung2: 'P2', bass: 'b3', mo: 'w1', trong: 'tf' }, 1.05],
    ],
  },
  // Ghe trôi chợ sớm: đàn kìm khảy như mái chèo, sáo rao hàng, phách nhẹ
  cho: {
    title: 'Ghe trôi chợ sớm', bpm: 96, beats: 4, root: 65, scale: 'bac', swing: 0.1, key: 65, g: 0.95,
    ch: {
      tranh: { s: 'tranh', g: 0.66, pan: -0.24, wet: 0.28 }, sao: { s: 'sao', g: 0.48, pan: 0.2, wet: 0.38 }, dem: { s: 'nguyet', g: 0.5, pan: 0.3, wet: 0.18, soft: true },
      bass: { s: 'tram', oct: -1, g: 0.56, wet: 0.04, soft: true }, mo: { g: 0.2, pan: 0.42, wet: 0.24 }, trong: { g: 0.32, pan: -0.1, wet: 0.24 }, senh: { g: 0.14, pan: -0.45, wet: 0.24 },
    },
    chords: { I: "1, 4, 1 3 4 1' 3'", V: "4,, 2, 4, 2 4 5 2'", vi: "5,, 3, 5, 1 3 5 1'", ii: "2, 5, 2 4 5 2' 4'" },
    pat: {
      A1: "1 - 3 4 5~ - 4 3 | 4 - 5 4 3 - 1 - | 2 - 2 3 5 - 4 3 | 2 - 1 - 1~ - - .",
      A2: "1' - 5 4 5 - 1' - | 2' - 1' 5 4~ - 5 4 | 3 - 4 5 4 3 2 - | 1 - - - 1~ - . .",
      B1: "4 4 5 - 1' - 5 4 | 5~ - - - 3 - 4 - | 4 - 3 2 3 - 5, - | 1 - 2 3 2~ - - .",
      B2: "4 4 5 - 1' - 2' - | 1'~ - - 5 4 5 4 3 | 2 - 3 4 3 - 2 1 | 1~ - - - - - . .",
      C1: "5/ - - - 5 - 4 - | 5~ - - - - - . . | 1'/ - - - 1' - 5 - | 4~ - - - - - . .",
      C2: ". . . . . . 1% 3% | . . 4% 3% 4% - . . | . . . . . . 4% 5% | . . 5% 4% 3% - 1% -",
      h1: "3~ - - - - - - - | 4 - - - 1~ - - - | 2~ - - - 4 - - - | 1~ - - - - - . .",
      r1: '# 0 2 3 2 4 2 3 2', r2: '# 0 . 2 3 . 2 4 . 3 . 2 3 . 2 3 . | # 0 . 2 4 . 3 2 . 5 . 4 3 . 2 3 .',
      b1: '# 0 - - 0 2 - - . | # 0 - - 1 2 - 1 .', w1: 'm . . . . . m . M . . . . . m . | m . . . . . m . M . . m . . m .',
      t1: 'T . . . . . t . . . t . c . . . | T . . . . . t . T . t . c . c .', s1: '. . . . s . . . . . . . S . . s',
    },
    form: [
      [4, 'I vi ii V', { dem: 'r1', bass: 'b1' }, 0.82],
      [4, 'I vi ii I', { sao: ['C1', 'A1'], tranh: 'C2', dem: 'r1', bass: 'b1' }, 0.9],
      [4, 'I V ii I', { tranh: 'A1', dem: 'r1', bass: 'b1', mo: 'w1' }],
      [4, 'I V vi I', { tranh: 'A2', dem: 'r2', bass: 'b1', mo: 'w1', trong: 't1' }],
      [4, 'I V ii I', { sao: 'A1', tranh: ['h1', 'C2'], dem: 'r2', bass: 'b1', mo: 'w1', trong: 't1', senh: 's1' }],
      [4, 'I V vi I', { sao: 'A2', tranh: ['C2', 'h1'], dem: 'r2', bass: 'b1', mo: 'w1', trong: 't1', senh: 's1' }],
      [4, 'V vi ii V', { tranh: 'B1', dem: 'r1', bass: 'b1', trong: 't1', senh: 's1' }, 0.96],
      [4, 'V I ii I', { sao: ['h1', 'B2'], tranh: ['B2', 'h1'], dem: 'r2', bass: 'b1', mo: 'w1', trong: 't1', senh: 's1' }, 1.03],
      [4, 'I vi ii V', { sao: ['C1', 'h1'], tranh: 'C2', dem: 'r1', bass: 'b1' }, 0.86],
    ],
  },
  // Trống trận: trống cái dồn, đàn tranh vê, sáo thét
  trum: {
    title: 'Trống trận', bpm: 144, beats: 4, root: 62, scale: 'nam', swing: 0, key: 65, g: 0.78,
    ch: {
      tranh: { s: 'tranh', oct: 1, g: 0.72, pan: -0.15, wet: 0.2 }, sao: { s: 'sao', oct: 1, g: 0.46, pan: 0.22, wet: 0.35 }, nguyet: { s: 'nguyet', oct: -1, g: 0.78, pan: 0.28, wet: 0.1, soft: true },
      bass: { s: 'tram', oct: -2, g: 0.48, wet: 0.02, soft: true }, cai: { g: 0.54, wet: 0.2 }, cac: { g: 0.26, pan: 0.36, wet: 0.2 }, senh: { g: 0.15, pan: -0.4, wet: 0.15 }, chieng: { g: 0.42, wet: 0.4 },
    },
    chords: {},
    pat: {
      RA: '1 . 1 1 . 1 2 . 1 . 1 1 . 5, 1 . | 1 . 1 1 . 1 3 . 2 . 1 1 . 5, 4, .', RB: '3 . 3 3 . 3 4 . 3 . 3 3 . 2 3 . | 5, . 5, 5, . 5, 1 . 5, . 5, 5, . 4, 5, . | 2 . 2 2 . 2 3 . 2 . 2 2 . 1 2 . | 1 . 1 1 . 1 3 . 2 . 1 1 . 5, 4, .',
      A1: "1'o - 1' 5 4 - 5 - | 1'~ - - 5 4 3 4 - | 1'o - 1' 5 4 - 3 2 | 3* - - - 1 - . .",
      A2: "1'o - 1' 5 4 - 5 - | 2'^ - 1' 5 1'~ - - - | 4 - 4 3 2 - 3 2 | 1*o - - - . . . .",
      B1: "4!o - - 3 4 - 5 - | 4 - 3 2 3~ - - - | 3 - - 2 3 - 4 - | 5 - 4 5 1'* - - -",
      B2: "4!o - - 3 4 - 5 - | 1' - 5 4 5~ - - - | 2' - 1' 5 4 - 5 4 | 1'*& - - - - - . .",
      H1: "1'~ - - - - - - - | 5~ - - - - - 4 5 | 1'~ - - - 2' - 1' - | 5~ - - - - - . .",
      H2: "4~ - - - - - 5 - | 1'~ - - - - - - - | 3'/ - - - 2' - 1' - | 1'~ - - - - - . .",
      F1: ". . . . . . . . | . . 5! - 1'~ - - - | . . . . . . . . | . . 1' - 5~ - - .", V1: '1* - - - - - - - | 2* - - - - - - - | 3* - - - - - - - | 4* - - - 5* - - -',
      bA: '1 . 1 1 . 1 1 . | 1 . 1 1 3 . 2 5,', bB: '3 . 3 3 . 3 3 . | 5, . 5, 5, . 5, 5, . | 2 . 2 2 . 2 2 1 | 1 . 1 1 5, . 4, .',
      d1: 'D . . D . . D . T . D . T . T . | D . . D . . D . T . D . T T T t', d2: 'D . t D . t D . T t D . T . T T | D . t D . t D . T t D t T T D T',
      d3: 'D . . . D . . . D . . . D . . . | D . . . D . . . D . D . D . D .', df: 'D . . D . . D . D . . D . . D . | T t T t T T T t D . D . D D D D',
      c1: '. . c . C . . c . . c . C . c .', c2: 'c . c c C . c . c c c . C . c c', s1: '. . S . . . S . . . S . . . S .',
      g1: 'G . . . | . . . . | . . . . | . . . .', g2: 'G . . . | . . . . | . . g . | . . . .',
    },
    form: [
      [4, '', { nguyet: 'RA', cai: 'd1', chieng: 'g1' }, 0.94],
      [4, '', { nguyet: 'RA', bass: 'bA', tranh: 'V1', cai: 'd1', cac: 'c1' }, 0.92],
      [4, '', { tranh: 'A1', nguyet: 'RA', bass: 'bA', cai: 'd1', cac: 'c1', chieng: 'g1' }],
      [4, '', { tranh: 'A2', nguyet: 'RA', bass: 'bA', cai: 'd1', cac: 'c1', senh: 's1' }],
      [4, '', { tranh: ['A1', 'H1'], sao: ['H1', 'A1'], nguyet: 'RA', bass: 'bA', cai: 'd2', cac: 'c2', senh: 's1' }, 1.03],
      [4, '', { tranh: ['A2', 'H2'], sao: ['F1', 'A2'], nguyet: 'RA', bass: 'bA', cai: 'd2', cac: 'c2', senh: 's1' }, 1.03],
      [4, '', { tranh: 'V1', cai: 'd3', chieng: 'g2' }, 0.86],
      [4, '', { tranh: 'B1', nguyet: 'RB', bass: 'bB', cai: 'd1', cac: 'c1', chieng: 'g1' }],
      [4, '', { tranh: 'B2', sao: 'H2', nguyet: 'RB', bass: 'bB', cai: 'd2', cac: 'c2', senh: 's1' }, 1.03],
      [4, '', { nguyet: 'RA', cai: 'd3', cac: 'c1', sao: 'F1', chieng: 'g2' }, 0.9],
      [4, '', { tranh: ['A2', 'A1'], sao: 'H1', nguyet: 'RA', bass: 'bA', cai: 'd2', cac: 'c2', senh: 's1' }, 1.05],
      [4, '', { tranh: 'V1', nguyet: 'RA', bass: 'bA', cai: 'df', cac: 'c2' }],
    ],
  },
};
export const TRACKS = Object.keys(SONGS);

const degMidi = (root, scale, d) => root + 12 * Math.floor(d / 5) + scale[((d % 5) + 5) % 5];
export const songBars = (id) => SONGS[id].form.reduce((n, s) => n + s[0], 0);
export const songLen = (id) => (songBars(id) * SONGS[id].beats * 60) / SONGS[id].bpm;

/** Cả bản nhạc của lượt thứ `pass`: danh sách nốt theo giây, tăng dần. Mỗi lượt đổi bè, đổi láy một chút để không nhàm. */
export function compile(id, pass = 0) {
  const S = SONGS[id], scale = SCALES[S.scale], beat = 60 / S.bpm, bar = beat * S.beats, sec = bar / TICKS, total = songLen(id);
  const rnd = rng(hash(id) + pass * 7919), out = [];
  let b0 = 0;
  for (const [bars, harm, play, sv = 1] of S.form) {
    const chords = harm ? harm.split(' ').map((n) => S.chords[n].split(' ').map((t) => parse(t).notes[0].deg)) : null;
    for (const [chId, alt] of Object.entries(play)) {
      const ch = S.ch[chId], name = Array.isArray(alt) ? alt[pass % alt.length] : alt;
      if (!name) continue;
      // Tên mẫu nối nhau bằng khoảng trắng: chơi lần lượt
      const parts = name.split(' ').map((n) => parse(S.pat[n])), notes = [];
      let nb = 0;
      while (nb < bars) for (const P of parts) { for (const n of P.notes) if (nb * TICKS + n.tick < bars * TICKS) notes.push({ ...n, tick: nb * TICKS + n.tick, chord: P.chord }); nb += P.bars; }
      notes.forEach((n, i) => {
        const inBeat = (n.tick % TICKS) / (TICKS / S.beats), off = inBeat % 1;
        let t = (b0 * TICKS + n.tick) * sec + (off >= 0.5 ? S.swing * 0.5 * beat : 0);
        const down = n.tick % TICKS === 0 ? 1.08 : off === 0 ? 1 : 0.92;
        const v = n.v * sv * ch.g * down * (0.92 + 0.16 * rnd());
        if (n.hit) {
          const [s, hv, rate = 1] = HITS[n.hit];
          if (hv < 0.5 && s === 'mo' && rnd() < 0.12) return; // bỏ vài tiếng nhẹ cho đỡ máy móc
          t += (rnd() - 0.5) * 0.006;
          out.push({ t: Math.max(0, t), ch: chId, s, v: v * hv, rate: rate * (ch.drip ? 0.75 + rnd() * 0.9 : 0.985 + rnd() * 0.03) });
          return;
        }
        const deg = n.chord ? chords[Math.floor(n.tick / TICKS) % chords.length][n.deg] : n.deg, at = (d) => degMidi(S.root, scale, d) + 12 * (ch.oct || 0);
        const m = at(deg), dur = n.len * sec;
        t = Math.max(0, t + (rnd() - 0.5) * 0.012);
        let orn = n.orn;
        if (!ch.soft && dur > beat * 0.9 && !/[~/\\^=&*]/.test(orn) && rnd() < 0.3) orn += '~^=/'[Math.floor(rnd() * 4)];
        const put = (o) => out.push({ ch: chId, s: ch.s, m, d: dur, v, b: null, ...o, t: Math.max(0, o.t) });
        if (orn.includes('=')) put({ t: t - 0.075, m: at(deg + 1), d: 0.07, v: v * 0.55 });
        if (orn.includes('&')) for (let k = 5; k > 0; k--) put({ t: t - k * 0.044, m: at(deg + k), d: 0.12, v: v * (0.75 - k * 0.07) });
        if (orn.includes('o')) put({ t: t + 0.004, m: m - 12, v: v * 0.6 });
        if (orn.includes('*')) { // vê: gảy liên tục, to dần rồi nhỏ
          const n32 = Math.max(4, Math.round(dur / 0.078));
          for (let k = 0; k < n32; k++) put({ t: t + (k * dur) / n32, d: dur / n32, v: v * (0.5 + 0.35 * Math.sin((k / n32) * Math.PI)) * (k % 2 ? 0.8 : 1) });
          return;
        }
        const b = orn.includes('/') ? ['len', m - at(deg - 1)] : orn.includes('\\') ? ['len', m - at(deg + 1)] : orn.includes('^') ? ['nhan', at(deg + 1) - m] : orn.includes('~') ? ['rung', 0.38] : null;
        const p = notes[i - 1]; // sáo liền hơi: nốt sau không thổi lại từ đầu
        put({ t, b, leg: ch.s === 'sao' && !!p && p.tick + p.len === n.tick && p.deg !== n.deg && !orn.includes('=') });
      });
    }
    b0 += bars;
  }
  return out.filter((e) => e.t < total).sort((a, b) => a.t - b.t);
}

/** Các mẫu một bản nhạc cần trong `until` giây đầu, xếp theo lúc dùng tới. */
export const songSamples = (id, until = Infinity) => [...new Set([0, 1].flatMap((p) => compile(id, p)).filter((e) => e.t < until).sort((a, b) => a.t - b.t).map((e) => (e.m ? pick(e.s, e.m).s : e.s)))];

/** Đường cong tốc độ phát cho các kiểu luyến láy của tay trái. */
export function bendCurve([type, semi], dur, rate = 1) {
  const n = Math.max(8, Math.ceil(dur * 90)), c = new Float32Array(n), S = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * dur;
    const st = type === 'len' ? -semi * (1 - S((t - 0.03) / 0.13))
      : type === 'nhan' ? semi * (S((t - 0.12) / 0.1) - S((t - 0.12 - Math.min(0.22, dur * 0.4)) / 0.12))
        : semi * Math.min(1, Math.max(0, t - 0.16) / 0.25) * Math.sin(TAU * 5.6 * Math.max(0, t - 0.16));
    c[i] = rate * 2 ** (st / 12);
  }
  return c;
}

/**
 * Bộ xếp lịch thuần: pull(from, until) trả về các nốt rơi trong khoảng [from, until).
 * Nốt đã trễ hơn `from` thì bỏ, nên khi trình duyệt bóp timer nhạc chỉ hụt chứ không dồn cục.
 */
export function createSequencer(getPass, length, start, pass = 0) {
  let base = start, list = getPass(pass), i = 0;
  return {
    get pass() { return pass; },
    pull(from, until) {
      const out = [];
      if (from - base > length * 2) { const k = Math.floor((from - base) / length); base += k * length; pass += k; list = getPass(pass); i = 0; }
      for (;;) {
        if (i >= list.length) {
          if (base + length >= until) return out;
          base += length; list = getPass(++pass); i = 0;
          continue;
        }
        const at = base + list[i].t;
        if (at >= until) return out;
        if (at >= from) out.push({ at, note: list[i] });
        i++;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Sự kiện trong trận -> tiếng
// ---------------------------------------------------------------------------

// Câu nhạc ngắn, theo thang 'cung' trên giọng của bản nhạc đang phát. u: giây mỗi ô.
export const JINGLES = {
  'nang-cap': { u: 0.05, parts: [['tranh', 0.5, "1 2 3 4 5 1' 2' 3' 4'~ - - - - - - - - -", 0], ['chuong', 0.4, ". . . . . . . . 1' . 3' . 4' . . . . .", 0]] },
  'nang-cap-3': { u: 0.055, parts: [['tranh', 0.52, "1, 3, 4, 1 3 4 1' 3' 5' - 4'~o - - - - - - - - - - -", 0], ['chuong', 0.42, ". . . . . . . . 1' . 3' . 4' . 5' . 1'' . . . . .", 0], ['', 0.6, 'T . . . . . . . T . D . . . . . . . . . . .']] },
  'song-lai': { u: 0.07, parts: [['sao', 0.34, "1 2 3 5 1'~ - - - - .", 1], ['chuong', 0.3, ". . . . 1' . 3' . 5' .", 0]] },
  'hoi-mau': { u: 0.09, parts: [['chuong', 0.34, '3 5 . . . .', 1]] },
  'mua-cay': { u: 0.065, parts: [['tranh', 0.5, "1 3 4 1' - - - - -", 0], ['chuong', 0.34, ". . . 4 . 1' . . .", 1]] },
  'the': { u: 0.06, parts: [['tranh', 0.5, "4 1' 3'~ - - - - - -", 0], ['chuong', 0.32, '. . . 4 . . . . .', 1]] },
  'the-chia': { u: 0.075, parts: [['tranh', 0.36, '. . . . 1 . 4 .', 0], ['chuong', 0.26, ". . . . . . . 1' . . . .", 0]] },
  'mo': { u: 0.06, parts: [['nguyet', 0.42, '1 4 - - -', 0]] },
  'thang': { u: 0.135, dur: 3.9, parts: [
    ['tranh', 0.62, "1& . 1 3 4 - 3 4 5 - 4 5 1'*o - - - - - - - 3'% 1'% 4% 3% 1~ - - -", 0], ['sao', 0.42, ". . . . 4 - 3 4 5 - 4 5 1'~ - - - 3' - 2' - 1'~ - - - - - . .", 1],
    ['tram', 0.6, '1 - . . 4, - . . 5, - 4, - 1 - - . 4, - - - 1 - - - - - . .', -2], ['', 0.62, 'T . T . C . T . T . T T D . . . T . T . D . . . . . . .'], ['chuong', 0.3, ". . . . . . . . . . . . 1' . 3' . 4' . . . 1'' . . . . . . .", 0]] },
  'thua': { u: 0.2, dur: 4, parts: [
    ['bau', 0.62, '4 - 3\\ - 2 - 1~ - - . 5,\\ - - 4,~ - - - - . .', 0], ['tranh', 0.36, '. . . . . . . 1% 5,% 4,% . . . . 1, 4, 1% - - .', 0], ['tram', 0.55, '1 - - - 5, - - - 2, - - - - 4, - - - - - .', -2], ['', 0.5, 'd . . . . . t . . . d . . . . . . . . .']] },
};

/** Dịch câu nhạc ngắn ra nốt theo giây. */
export function compileJingle(name, key = 65) {
  const J = JINGLES[name], out = [];
  for (const [s, g, text, oct = 0] of J.parts) {
    const toks = text.split(' ');
    toks.forEach((k, i) => {
      if (k === '.' || k === '-') return;
      const t = i * J.u;
      if (HITS[k]) return void out.push({ t, s: HITS[k][0], v: g * HITS[k][1], rate: HITS[k][2] || 1 });
      const n = parse(k).notes[0];
      let e = i + 1;
      while (toks[e] === '-') e++;
      const at = (d) => degMidi(key, SCALES.cung, d) + 12 * oct, m = at(n.deg), d = (e - i) * J.u, v = g * n.v, orn = n.orn;
      if (orn.includes('&')) for (let j = 5; j > 0; j--) out.push({ t: Math.max(0, t - j * 0.04), s, m: at(n.deg + j), d: 0.1, v: v * 0.5, b: null });
      if (orn.includes('o')) out.push({ t, s, m: m - 12, d, v: v * 0.6, b: null });
      if (orn.includes('*')) { const c = Math.round(d / 0.075); for (let j = 0; j < c; j++) out.push({ t: t + (j * d) / c, s, m, d: d / c, v: v * (0.55 + 0.3 * Math.sin((j / c) * 3.14)), b: null }); return; }
      out.push({ t, s, m, d, v, b: orn.includes('\\') ? ['len', m - at(n.deg + 1)] : orn.includes('/') ? ['len', m - at(n.deg - 1)] : orn.includes('~') ? ['rung', 0.38] : null });
    });
  }
  return out.sort((a, b) => a.t - b.t);
}

// Luật chống ồn cho từng tiếng: gap giây tối thiểu giữa hai lần, cap số tiếng cùng lúc,
// p ưu tiên (cao thì vẫn kêu khi đã đông), jit độ lệch cao độ ngẫu nhiên, room vang.
const R = (gap, cap, p = 1, jit = 0.05, room = false) => ({ gap, cap, p, jit, room });
export const RULES = {
  'ban-ot': R(0.07, 3), 'ban-bacha': R(0.09, 3, 1, 0), 'ban-tre': R(0.12, 2), 'ban-mit': R(0.14, 2), 'ban-dua': R(0.18, 2), 'ban-khom': R(0.14, 2), 'phun-lua': R(0.22, 2), nuoc: R(0.6, 2, 1, 0.08), 'xit-chanh': R(0.2, 2), 'bay-macco': R(0.11, 2, 0, 0.12),
  trung: R(0.07, 3), 'trung-ot': R(0.065, 3, 1, 0.08), 'trung-bacha': R(0.08, 3, 1, 0.08), 'trung-tre': R(0.08, 3, 1, 0.07), 'trung-mit': R(0.12, 2, 2), 'trung-dua': R(0.12, 2, 2), 'trung-khom': R(0.1, 3, 1, 0.08), 'chi-mang': R(0.15, 2, 2),
  'no-lua': R(0.13, 2, 2, 0.08), 'no-mit': R(0.14, 2, 2, 0.08), 'no-dua': R(0.16, 2, 2, 0.06), chan: R(0.1, 2, 1, 0.09), 'vo-giap': R(0.2, 2, 3), 'dong-bang': R(0.25, 2, 2), chay: R(0.4, 1, 0),
  nhai: R(0.17, 2, 1, 0.12), 'cay-dau': R(0.14, 2, 1, 0.1), 'cay-chet': R(0.2, 2, 4), 'chet-mem': R(0.09, 3, 2, 0.12), 'chet-nho': R(0.08, 3, 2, 0.12), 'chet-vo': R(0.12, 2, 2, 0.08), 'chet-bay': R(0.18, 2, 2, 0.08), 'chet-heo': R(0.25, 2, 3, 0.06), 'chet-trum': R(1, 1, 6, 0, true),
  nhay: R(0.15, 2, 2, 0.12), 'heo-lao': R(0.4, 2, 4), phun: R(0.16, 2, 1, 0.1), mua: R(3, 2, 2, 0), gio: R(2, 2, 2, 0), set: R(0.3, 2, 4, 0.08), phao: R(0.1, 3, 2, 0.12), 'lot-xac': R(0.6, 1, 5),
  'gam-vuasau': R(1.2, 1, 5, 0.03, true), 'gam-cuachua': R(1.2, 1, 5, 0.03, true), 'gam-quachua': R(1.2, 1, 5, 0.03, true), 'gam-heotinh': R(1.2, 1, 5, 0.03, true), 'gam-sauchua': R(1.2, 1, 5, 0.03, true),
  'nang-roi': R(0.5, 1, 0, 0.02, true), nang: R(0.05, 4, 3, 0, true), xu: R(0.11, 3, 2, 0.02), trong: R(0.08, 2, 4), nho: R(0.1, 2, 4), giay: R(0.05, 4, 4, 0.07), go: R(0.04, 2, 4, 0.03), 'go-tram': R(0.05, 3, 4, 0),
  'trau-ro': R(0.7, 1, 5, 0.04, true), 'trau-chay': R(0.35, 2, 5, 0.03), 'tu-va': R(2, 1, 5, 0, true), chieng: R(1.5, 2, 5, 0, true), cai: R(0.08, 4, 5, 0, true), tung: R(0.05, 4, 4, 0), cac: R(0.05, 3, 4, 0), mo: R(0.05, 4, 4, 0),
  'nang-cap': R(0.18, 2, 5, 0, true), 'nang-cap-3': R(0.3, 1, 5, 0, true), 'song-lai': R(0.4, 1, 4, 0, true), 'hoi-mau': R(0.9, 1, 0, 0, true), 'mua-cay': R(0.2, 1, 5, 0, true), the: R(0.25, 1, 5, 0, true), 'the-chia': R(0.6, 1, 5, 0, true), 'mo-ra': R(0.1, 1, 4), sao: R(0.08, 4, 6, 0, true), thang: R(4, 1, 9, 0, true), thua: R(4, 1, 9, 0, true),
};

/**
 * Cổng chống ồn. ask() trả về hệ số to nhỏ (0 là bỏ).
 * Tiếng nào dồn dập thì tự nhỏ dần, nên 60 phát trúng mỗi giây vẫn dễ nghe.
 */
export function createGate(rules = RULES, max = 26) {
  const last = new Map(), heat = new Map();
  let live = [], crowd = 0, crowdT = 0;
  return {
    get live() { return live.length; },
    ask(name, now, dur) {
      const r = rules[name] || { gap: 0.05, cap: 3, p: 1 };
      live = live.filter((v) => v.end > now);
      const h = heat.get(name) || { v: 0, t: now }, hv = h.v * Math.exp(-(now - h.t) / 0.6) + 1;
      heat.set(name, { v: hv, t: now });
      if (now - (last.get(name) ?? -1e9) < r.gap) return 0;
      if (live.reduce((n, v) => n + (v.name === name), 0) >= r.cap) return 0;
      if (live.length >= max * (r.p >= 4 ? 1 : r.p >= 2 ? 0.85 : 0.65)) return 0;
      last.set(name, now);
      live.push({ name, end: now + dur });
      let k = 1 / (1 + 0.045 * Math.max(0, hv - 2));
      if (r.p <= 2) { // tiếng đánh nhau dồn lại thì cả nhóm lùi xuống, nhường chỗ cho tiếng quan trọng
        crowd = crowd * Math.exp(-(now - crowdT) / 0.5) + 1; crowdT = now;
        k /= 1 + 0.07 * Math.max(0, crowd - 4);
      }
      return k;
    },
    reset() { last.clear(); heat.clear(); live = []; crowd = 0; },
  };
}

const DEATH = { sau: ['chet-mem', 1], kien: ['chet-nho', 1.25], chuot: ['chet-nho', 0.85], oc: ['chet-vo', 1.1], caocao: ['chet-mem', 1.35], qua: ['chet-bay', 1], cua: ['chet-vo', 0.85], boxit: ['chet-mem', 0.8], buom: ['chet-mem', 1.6], heo: ['chet-heo', 1], ech: ['chet-mem', 1.18], caloc: ['chet-vo', 1.35], dia: ['chet-mem', 0.66] };
const HIT = { ot: ['trung-ot', 0.63], bacha: ['trung-bacha', 0.51], tre: ['trung-tre', 0.75], mit: ['trung-mit', 0.93], dua: ['trung-dua', 1.1], chanh: null, macco: null, saurieng: ['trung', 0.45], khom: ['trung-khom', 0.72], thanhlong: null };
const SHOOT = { ot: ['ban-ot', 0.63], bacha: ['ban-bacha', 0.6], tre: ['ban-tre', 0.63], mit: ['ban-mit', 0.75], dua: ['ban-dua', 0.83], khom: ['ban-khom', 0.6] };
/** Sự kiện cố ý để im. */
export const SILENT = ['sunGone'];
/** Sự kiện vẫn kêu khi quiet: người chơi cần biết. */
const KEY_EVENTS = new Set(['petBite', 'release', 'loot', 'place', 'upgrade', 'sell', 'sunPick', 'plantDie', 'waveStart', 'cardOffer', 'cardPick', 'buffalo', 'ram', 'ramReady', 'breach', 'win', 'lose', 'bossSkill', 'revive', 'molt']);

/**
 * Một sự kiện -> danh sách tiếng: { s: mẫu } hoặc { j: câu nhạc ngắn } hoặc { n: nhạc cụ, deg }, kèm g độ to, r tốc độ, d trễ (giây).
 * mem giữ chuỗi nhặt nắng, xu, sao để cao độ leo dần.
 */
export function cuesFor(e, mem = {}, now = 0) {
  const base = String(e.art || e.plant || '').split('-')[0];
  const climb = (k, wait, top) => { const c = mem[k] && now - mem[k].t < wait ? mem[k].n + 1 : 0; mem[k] = { n: c, t: now }; return Math.min(c, top); };
  switch (e.t) {
    case 'release': return [{ s: 'trong', g: 0.7, r: 0.8 }];
    case 'petBite': return [{ s: 'nhai', g: 0.6, r: e.id === 'meo' ? 1.3 : 1 }];
    case 'loot': return [{ s: 'xu', g: 0.6 }];
    case 'place': return [{ s: 'trong', g: 0.78 }];
    case 'upgrade': return [{ j: (e.level || 0) >= 3 || e.branch ? 'nang-cap-3' : 'nang-cap', g: 0.9 }];
    case 'sell': return [{ s: 'nho', g: 0.78 }, { s: 'xu', g: 0.45, d: 0.12 }];
    case 'shoot': { const c = SHOOT[base]; return c ? [{ s: c[0], g: c[1], tune: base === 'bacha' }] : [{ s: 'ban-ot', g: 0.5 }]; }
    case 'hit': {
      const c = base in HIT ? HIT[base] : ['trung', 0.48], out = c ? [{ s: c[0], g: c[1] }] : [];
      if (e.crit) out.push({ s: 'chi-mang', g: 0.6 });
      return out;
    }
    case 'block': return [{ s: 'chan', g: 0.54 }];
    case 'armorBreak': return [{ s: 'vo-giap', g: 0.75, r: /cua/.test(e.id || '') ? 0.85 : 1 }];
    case 'splash': return [{ s: base === 'ot' ? 'no-lua' : base === 'dua' ? 'no-dua' : 'no-mit', g: base === 'ot' ? 0.62 : 0.76 }];
    case 'spray': return base === 'thanhlong' ? [{ s: 'phun-lua', g: 0.5 }] : [{ s: 'xit-chanh', g: 0.51 }];
    case 'trap': return [{ s: 'bay-macco', g: 0.45 }];
    case 'freeze': return [{ s: 'dong-bang', g: 0.55 }];
    case 'burn': return [{ s: 'chay', g: 0.45 }];
    case 'heal': return [{ j: 'hoi-mau', g: 0.52 }];
    case 'bite': return [{ s: 'nhai', g: 0.6 }];
    case 'plantHit': return [{ s: 'cay-dau', g: 0.57 }];
    case 'plantDie': return [{ s: 'cay-chet', g: 0.8 }];
    case 'combo': return [{ j: 'nang-cap', g: 0.7 }, { s: 'dong-bang', g: 0.35, d: 0.1, r: 1.3 }];
    case 'cast': return e.kind === 'mua' ? [{ s: 'xit-chanh', g: 0.6, r: 0.8 }, { s: 'xit-chanh', g: 0.5, r: 1.1, d: 0.12 }, { s: 'dong-bang', g: 0.4, d: 0.18 }] : [{ s: 'trung-dua', g: 0.6 }, { s: 'bay-macco', g: 0.6, d: 0.06 }];
    case 'revive': return [{ j: 'song-lai', g: 0.9 }];
    case 'die': {
      if (e.boss) return [{ s: 'chet-trum', g: 0.85 }, { s: 'chieng', g: 0.7, d: 1.1 }];
      const [s, r] = DEATH[e.id] || ['chet-mem', 1];
      return [{ s, r, g: s === 'chet-heo' || s === 'chet-bay' ? 0.6 : 0.75 }];
    }
    case 'drift': return [{ s: 'nuoc', g: 0.5 }];
    case 'jump': return [{ s: 'nhay', g: 0.72 }];
    case 'charge': return [{ s: 'heo-lao', g: 0.75 }];
    case 'spit': return [{ s: 'phun', g: 0.63 }];
    case 'bossSkill': {
      const s = DRAW[`gam-${e.id}`] ? `gam-${e.id}` : 'gam-vuasau';
      if (e.kind === 'dazed') return [{ s: 'trung-dua', g: 0.8 }, { s: 'nhay', g: 0.6, d: 0.12 }, { s: 'dong-bang', g: 0.45, d: 0.22 }]; // đâm đầu choáng váng: tin vui cho người chơi
      if (e.kind === 'wave') return [{ s, g: 0.8 }, { s: 'nuoc', g: 0.9, r: 0.7, d: 0.15 }];
      if (e.kind === 'bind') return [{ s: 'giay', g: 0.7, r: 0.8 }];
      if (e.kind === 'bubble') return [{ s: 'chan', g: 0.5, r: 1.4 }];
      if (e.kind === 'steal') return [{ s: 'xu', g: 0.6, r: 0.7 }];
      if (e.kind === 'summon' || e.kind === 'shield') return [{ s, g: 0.55, r: 1.14 }, ...(e.kind === 'shield' ? [{ s: 'chan', g: 0.6, d: 0.1 }] : [])];
      return [{ s, g: 0.8 }, { s: 'cai', g: 0.6 }];
    }
    case 'molt': return [{ s: 'lot-xac', g: 0.85 }, { s: 'gam-vuasau', g: 0.75, r: 1.2, d: 0.5 }];
    case 'lixi': return [{ s: 'giay', g: 0.5, r: 1.25 }];
    case 'den': return [{ s: 'giay', g: 0.18, r: 1.4 }];
    case 'lan': return [0, 0.16, 0.32, 0.4, 0.56, 0.72, 0.88, 0.96].map((d, i) => ({ s: 'trong', g: 0.5, d, r: i % 3 ? 1.15 : 0.9 }));
    case 'lanHit': return [{ s: 'trong', g: 0.6 }];
    case 'dieu': return [{ s: 'gio', g: 0.35, r: 1.4 }];
    case 'phaoHang': return [{ s: 'giay', g: 0.45, r: 0.8 }];
    case 'phao': return [0, 0.07, 0.13, 0.22, 0.29, 0.38, 0.5].map((d, i) => ({ s: 'phao', g: 0.7 - 0.04 * i, d, r: 1.35 - 0.06 * (i % 4) }));
    case 'boom': return [{ s: 'phao', g: 0.78 }];
    case 'sunSpawn': return [{ s: 'nang-roi', g: 0.45 }];
    case 'sunPick': return [{ n: 'chuong', k: 'nang', deg: climb('sun', 0.9, 9), g: 0.74 }];
    case 'coin': return [{ s: 'xu', g: 0.54, r: 1 + 0.06 * climb('coin', 0.5, 4) }];
    case 'waveStart':
      if (e.boss) return [{ s: 'chieng', g: 0.8 }, ...[0, 0.42, 0.84, 1.05, 1.26].map((d) => ({ s: 'cai', g: 0.72, d })), { s: 'tu-va', g: 0.62, d: 0.5, r: 0.84 }];
      if (e.flag) return [{ s: 'tu-va', g: 0.7 }, ...[0, 0.2, 0.4, 0.8].map((d) => ({ s: 'tung', g: 0.65, d }))];
      return [0, 0.16, 0.28, 0.38].map((d, i) => ({ s: 'mo', g: 0.42 + 0.08 * i, d, r: i === 3 ? 1.2 : 0.95 }));
    case 'cardOffer': return [0, 0.09, 0.18].map((d, i) => ({ s: 'giay', g: 0.6, d, r: 0.95 + 0.08 * i })).concat({ j: 'the-chia', g: 0.9 });
    case 'cardPick': return [{ s: 'giay', g: 0.55 }, { j: 'the', g: 0.9 }];
    case 'buffalo': return [{ s: 'trau-chay', g: 0.72 }, { s: 'trau-ro', g: 0.7, d: 0.08 }];
    case 'ram': return [{ s: 'tu-va', g: 0.6, r: 1.1 }, { s: 'trau-chay', g: 0.8 }, { s: 'trau-ro', g: 0.8, d: 0.08 }];
    case 'ramReady': return [{ s: 'trau-ro', g: 0.5, r: 1.15 }, { s: 'chieng', g: 0.4, d: 0.1 }];
    case 'weather': return !e.on ? [] : e.kind === 'mua' ? [{ s: 'mua', g: 0.8 }, { s: 'mua', g: 0.7, d: 4.6 }, { s: 'mua', g: 0.6, d: 9.2 }] : e.kind === 'gio' ? [{ s: 'gio', g: 0.9 }, { s: 'gio', g: 0.7, d: 3.4 }] : [{ s: 'set', g: 0.5, r: 0.7 }];
    case 'bolt': return [{ s: 'set', g: 0.8 }];
    case 'breach': return [{ s: 'cai', g: 0.85 }, { s: 'cay-chet', g: 0.6 }, { s: 'chieng', g: 0.6, r: 0.8 }];
    case 'win': return [{ j: 'thang', g: 0.84 }];
    case 'lose': return [{ j: 'thua', g: 0.88 }];
    default: return [];
  }
}
export function cuesForUi(name, mem = {}, now = 0) {
  switch (name) {
    case 'tap': return [{ s: 'go', g: 0.5 }];
    case 'open': return [{ s: 'giay', g: 0.5 }, { j: 'mo', k: 'mo-ra', g: 0.7 }];
    case 'buy': return [{ s: 'xu', g: 0.5 }, { j: 'mua-cay', g: 0.9 }];
    case 'deny': return [{ s: 'go-tram', g: 0.6 }, { s: 'go-tram', g: 0.5, d: 0.11, r: 0.84 }];
    case 'star': { const c = mem.star && now - mem.star.t < 2.5 ? Math.min(2, mem.star.n + 1) : 0; mem.star = { n: c, t: now }; return [{ n: 'chuong', k: 'sao', deg: [2, 3, 5][c], g: 0.8, echo: true }, { s: 'tung', g: 0.5 + 0.1 * c }]; }
    case 'card': return cuesFor({ t: 'cardPick' });
    case 'win': case 'lose': return cuesFor({ t: name });
    default: return [];
  }
}

// ---------------------------------------------------------------------------
// 4. Bàn trộn
// ---------------------------------------------------------------------------

const vol = (x) => clamp(x === true ? 1 : +x || 0, 0, 1) ** 1.5; // nấc trượt nghe đều tai hơn
const DUCK = { thang: [0.12, 3.4], thua: [0.12, 3.6], 'nang-cap-3': [0.6, 0.9], 'chet-trum': [0.4, 1.8], 'tu-va': [0.55, 1.6], chieng: [0.6, 1.2] };
const PANS = [-0.55, -0.28, 0, 0.28, 0.55];

/** Bàn trộn trên một AudioContext bất kỳ (kể cả OfflineAudioContext để đo). Mọi giờ là giờ của ctx. */
export function createMixer(ctx, { seed = 1 } = {}) {
  const rnd = rng(seed), gate = createGate(), mem = {}, buffers = new Map();
  const gain = (v, ...to) => { const g = ctx.createGain(); g.gain.value = v; to.forEach((t) => t && g.connect(t)); return g; };

  // Đầu ra: hạ sẵn -> nén chặn đỉnh -> bo mềm. Bo mềm bảo đảm không bao giờ vượt 0.97.
  const shape = ctx.createWaveShaper(), curve = new Float32Array(2049);
  for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1), a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); }
  shape.curve = curve; shape.connect(ctx.destination);
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.14;
  const post = gain(0.62, shape), master = gain(1, lim); // post trừ phần bù to mà bộ nén tự thêm
  lim.connect(post);

  const mLevel = gain(vol(0.6), master), mWet = gain(vol(0.6)), sLevel = gain(vol(0.8), master), sWet = gain(vol(0.8) * 0.22), duckWet = gain(1, mWet);
  // Bớt siêu trầm, thêm độ rõ: loa điện thoại gần như không phát được dưới 150 Hz
  const eq = (type, f, q, db) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = db; return n; };
  const cut = eq('highpass', 58, 0.7, 0), air = eq('highshelf', 1900, 0.7, 5), duck = gain(1, cut);
  cut.connect(air); air.connect(mLevel);
  if (ctx.createConvolver) { // sân gạch nhỏ, tắt nhanh, tối dần
    const n = Math.round(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c), r = rng(91 + c);
      let lp = 0;
      for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; lp += (0.55 * Math.exp(-t * 2.2) + 0.06) * (r() * 2 - 1 - lp); d[i] = lp * Math.exp(-t / 0.3) * Math.min(1, t / 0.008); }
    }
    const room = ctx.createConvolver(); room.buffer = ir;
    mWet.connect(room); sWet.connect(room); room.connect(gain(1.4, master));
  }
  const panTo = (p, dest) => { if (!ctx.createStereoPanner || !p) return dest; const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(dest); return n; };
  const dry = PANS.map((p) => panTo(p, sLevel)), roomy = PANS.map((_, i) => gain(1, dry[i], sWet));

  const buffer = (name) => {
    let b = buffers.get(name);
    if (!b) { const d = renderSample(name); b = ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); buffers.set(name, b); }
    return b;
  };

  /** Phát một mẫu. hold: cắt sau bấy nhiêu giây; curve: đường cong tốc độ. */
  function fire(name, at, { g, rate = 1, dest, hold, rel = 0.12, att = 0, skip = 0, curve, curveDur, voices }) {
    const src = ctx.createBufferSource(), amp = ctx.createGain();
    src.buffer = buffer(name);
    if (curve) { src.playbackRate.setValueAtTime(curve[0], Math.max(0, at - 0.001)); src.playbackRate.setValueCurveAtTime(curve, at, curveDur); } else src.playbackRate.value = rate;
    if (att) { amp.gain.setValueAtTime(0, at); amp.gain.linearRampToValueAtTime(g, at + att); } else amp.gain.setValueAtTime(g, at);
    const full = src.buffer.duration / rate;
    let end = full;
    if (skip) end -= skip / rate;
    if (hold && hold + rel < full) { end = hold + rel * 6; amp.gain.setTargetAtTime(0, at + Math.max(att + 0.005, hold), rel); }
    src.connect(amp); amp.connect(dest);
    src.start(at, skip); src.stop(at + end + 0.02);
    voices?.add(src);
    src.onended = () => { amp.disconnect(); voices?.delete(src); };
    return end;
  }
  function tone(e, at, dest, k, voices) {
    const { s, rate } = pick(e.s, e.m), ring = INSTR[e.s].ring;
    return fire(s, at, { g: e.v * k, rate, dest, hold: e.d + ring, rel: e.s === 'sao' ? 0.045 : 0.12, att: e.leg ? 0.035 : e.s === 'sao' ? 0.015 : 0, skip: e.leg ? 0.09 : 0, curve: e.b && bendCurve(e.b, Math.min(e.d + 0.1, 3), rate), curveDur: Math.min(e.d + 0.1, 3), voices });
  }

  // --- nhạc ---
  let decks = [], track = null;
  const passes = {};
  function makeDeck(id, at, fresh) {
    const S = SONGS[id], voices = new Set(), out = gain(fresh ? 1 : 0, duck), wet = gain(fresh ? 1 : 0, duckWet), ch = {};
    if (!fresh) for (const n of [out, wet]) { n.gain.setValueAtTime(0, at); n.gain.setTargetAtTime(1, at, 0.12); }
    for (const [k, c] of Object.entries(S.ch)) {
      const mk = (p) => { const n = gain(S.g); n.connect(panTo(clamp(p * 1.7, -0.8, 0.8), out)); n.connect(gain(c.wet || 0, wet)); return n; };
      ch[k] = c.wide ? [mk(-0.45), mk(0.45), mk(0.15)] : [mk(c.pan || 0)];
    }
    const seq = createSequencer((p) => compile(id, p), songLen(id), at, passes[id] || 0);
    return { id, out, wet, ch, voices, seq, killAt: Infinity };
  }
  function music(id, at) {
    if (id === track) return;
    track = id;
    const had = decks.some((d) => d.killAt === Infinity);
    for (const d of decks) if (d.killAt === Infinity) {
      passes[d.id] = d.seq.pass + 1; // lần sau vào bản này sẽ nghe lượt khác
      for (const n of [d.out, d.wet]) { n.gain.cancelScheduledValues(at); n.gain.setTargetAtTime(0, at, id ? 0.4 : 0.25); }
      d.killAt = at + 2.4;
    }
    if (id) decks.push(makeDeck(id, at + (had ? 0.2 : 0.06), !had));
  }
  /** Xếp nốt tới giờ `until`. */
  function pump(now, until, audible = true) {
    decks = decks.filter((d) => {
      if (now < d.killAt) return true;
      for (const v of d.voices) { try { v.stop(); } catch { /* đã dừng */ } }
      d.out.disconnect(); d.wet.disconnect();
      return false;
    });
    for (const d of decks) {
      const list = d.seq.pull(now - 0.02, Math.min(until, d.killAt));
      if (!audible) continue;
      for (const { at, note } of list) {
        const t = Math.max(at, now), outs = d.ch[note.ch], dest = outs[outs.length > 1 ? Math.floor(rnd() * outs.length) : 0];
        if (note.m) tone(note, t, dest, 1, d.voices); else fire(note.s, t, { g: note.v, rate: note.rate, dest, voices: d.voices });
      }
    }
  }
  function duckAt(name, at) {
    const d = DUCK[name];
    if (!d) return;
    for (const n of [duck, duckWet]) { n.gain.cancelScheduledValues(at); n.gain.setTargetAtTime(d[0], at, 0.06); n.gain.setTargetAtTime(1, at + d[1], 0.4); }
  }

  // --- tiếng động ---
  const key = () => (track ? SONGS[track].key : 65);
  let finale = null; // khúc thắng hoặc thua đang phát: khúc sau thay khúc trước, không chồng lên nhau
  function cue(c, at, pan = 0, k = 1) {
    const id = c.k || c.j || c.s, rule = RULES[id] || {};
    if (!c.d) { // tiếng nối theo sau đi cùng tiếng đầu, không xét cổng lần nữa
      const dur = c.j ? (JINGLES[c.j].dur || 0.5) : c.n ? 0.5 : renderSample(c.s).length / SR;
      const ok = gate.ask(id, at, dur);
      if (!ok) return false;
      k *= ok;
    }
    duckAt(id, at + (c.d || 0));
    const slot = clamp(Math.round((pan + 0.55) / 0.275), 0, 4), out = (rule.room ? roomy : dry)[slot], t = at + (c.d || 0), jit = 1 + (rnd() * 2 - 1) * (rule.jit || 0);
    let dest = out;
    if (c.j === 'thang' || c.j === 'thua') { finale?.gain.setTargetAtTime(0, at, 0.09); dest = finale = gain(1, out); }
    if (c.j) for (const e of compileJingle(c.j, key())) e.m ? tone(e, t + e.t, dest, c.g * k) : fire(e.s, t + e.t, { g: e.v * c.g * k, rate: e.rate, dest });
    else if (c.n) {
      const m = degMidi(key() + 12, SCALES.cung, c.deg);
      tone({ s: c.n, m, d: 0.5, v: c.g }, t, dest, k);
      if (c.echo) tone({ s: c.n, m: m + 7, d: 0.5, v: c.g * 0.4 }, t + 0.09, dest, k);
    } else {
      // Bạc hà ngân đúng thang âm của bản nhạc đang phát
      const r = c.tune ? mtof(degMidi(key() + 24, SCALES.cung, [0, 1, 2, 3, 4][Math.floor(rnd() * 5)])) / 1568 : jit;
      fire(c.s, t, { g: c.g * k * (0.9 + 0.2 * rnd()), rate: (c.r || 1) * r, dest });
    }
    return true;
  }

  return {
    master, gate,
    levels(l, at = 0) {
      const set = (n, v) => { n.gain.cancelScheduledValues(at); n.gain.setTargetAtTime(v, at, 0.04); };
      if (l.music !== undefined) { set(mLevel, vol(l.music)); set(mWet, vol(l.music)); }
      if (l.sfx !== undefined) { set(sLevel, vol(l.sfx)); set(sWet, vol(l.sfx) * 0.22); }
    },
    music, pump, cue,
    get track() { return track; },
    get busy() { return decks.length > 0; },
    get voices() { return decks.reduce((n, d) => n + d.voices.size, 0); },
    play(events, at, { quiet = false } = {}) {
      const seen = new Set(); // cùng một khung hình thì mỗi tiếng chỉ xét một lần, trừ các tiếng leo cao độ
      for (const e of events) {
        if (!e || (quiet && !KEY_EVENTS.has(e.t))) continue;
        const x = Number.isFinite(e.x) ? e.x : Number.isFinite(e.col) ? e.col + 0.5 : 4.5, cues = cuesFor(e, mem, at);
        let lead = true;
        cues.forEach((c, i) => {
          const id = c.k || c.j || c.s;
          if (i === 0 || !c.d) { if (seen.has(id)) { if (i === 0) lead = false; return; } seen.add(id); const ok = cue(c, at, clamp((x / 9 - 0.5) * 1.1, -0.55, 0.55), quiet ? 0.7 : 1); if (i === 0) lead = ok; } else if (lead) cue(c, at, clamp((x / 9 - 0.5) * 1.1, -0.55, 0.55), quiet ? 0.7 : 1);
        });
      }
    },
    ui(name, at) { for (const c of cuesForUi(name, mem, at)) cue(c, at); },
  };
}

// ---------------------------------------------------------------------------
// 5. API cho game
// ---------------------------------------------------------------------------

const AHEAD = 1.5; // xếp trước 1,5 giây: tab nền chỉ cho timer chạy mỗi giây một lần

/**
 * createAudio() -> { unlock(), play(events, { quiet }), ui(name), music(track|null), setLevels({ music, sfx }), suspend(), resume() }
 * Không có WebAudio hoặc bị chặn thì mọi hàm đều im lặng bỏ qua. Trước unlock() không tạo AudioContext.
 */
export function createAudio({ context } = {}) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  let ctx = null, mix = null, dead = !context && !AC, want = null, paused = false, timer = 0, ahead = AHEAD, lastTick = 0, pending = [], hooked = false;
  const levels = { music: 0.6, sfx: 0.8 };
  const safe = (fn) => (...a) => { if (dead) return; try { fn(...a); } catch (e) { if (!safe.told) { safe.told = true; console.warn('Âm thanh lỗi:', e); } } }; // tiếng hỏng không được làm hỏng trận
  const running = () => ctx && ctx.state === 'running' && !paused;

  function tick() {
    if (!running()) return;
    const now = ctx.currentTime, gap = now - lastTick;
    if (lastTick && gap > 1) ahead = clamp(gap * 1.6, AHEAD, 8); else ahead = Math.max(AHEAD, ahead * 0.98);
    lastTick = now;
    mix.pump(now, now + ahead, levels.music > 0);
    if (!mix.busy && want === null) { clearInterval(timer); timer = 0; }
  }
  function sync() {
    if (!running()) return;
    if (want !== mix.track) {
      const id = want;
      if (!id || !warm) mix.music(id, ctx.currentTime);
      else warm.need(songSamples(id, 9), songSamples(id), safe(() => { if (want === id && running() && mix.track !== id) { mix.music(id, ctx.currentTime); if (!timer) sync(); } }));
    }
    if (mix.busy && !timer) { lastTick = 0; timer = setInterval(safe(tick), 120); }
    if (mix.busy) tick();
  }
  function onRun() {
    if (!running()) return;
    mix.master.gain.cancelScheduledValues(ctx.currentTime);
    mix.master.gain.setTargetAtTime(1, ctx.currentTime, 0.03);
    sync();
    const q = pending; pending = [];
    for (const n of q) if (Date.now() - n.at < 400) mix.ui(n.name, ctx.currentTime);
  }
  // iOS dừng ngữ cảnh khi có cuộc gọi hay khóa máy, và chỉ cho chạy lại trong một lần chạm
  function hook() {
    if (hooked || !globalThis.addEventListener) return;
    hooked = true;
    const go = () => { for (const t of ['pointerup', 'touchend', 'keydown']) removeEventListener(t, go, true); hooked = false; safe(kick)(); };
    for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, go, true);
  }
  function kick() {
    if (!ctx || paused) return;
    if (ctx.state === 'running') return onRun();
    const p = ctx.resume?.();
    p?.then?.(safe(onRun), () => {});
    setTimeout(() => { if (ctx.state !== 'running' && !paused) hook(); }, 600);
  }

  // Tiếng bấm trước, nhạc trang chủ kế, còn lại sau
  const warm = dead || context ? null : createWarmer([...new Set(['go', 'giay', 'go-tram', 'xu', ...songSamples('nha'), ...SAMPLE_NAMES])]);

  return {
    unlock: safe(() => {
      if (!ctx) {
        try { ctx = context || new AC({ latencyHint: 'interactive' }); } catch { dead = true; return; }
        mix = createMixer(ctx, { seed: (Date.now() & 0xffff) + 1 });
        mix.levels(levels, 0);
        ctx.onstatechange = safe(() => { if (ctx.state === 'running') onRun(); else if (!paused) hook(); });
        const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, SR); s.connect(ctx.destination); s.start(0); // mở khóa Safari cũ
      }
      kick();
    }),
    play: safe((events, opts) => { if (events?.length && levels.sfx > 0 && running()) mix.play(events, ctx.currentTime + 0.004, opts || {}); }),
    ui: safe((name) => {
      if (levels.sfx <= 0 || !ctx || paused) return;
      if (running()) mix.ui(name, ctx.currentTime + 0.002); else if (pending.length < 4) pending.push({ name, at: Date.now() });
    }),
    music: safe((id) => { want = id && SONGS[id] ? id : null; sync(); }),
    setLevels: safe((l) => {
      for (const k of ['music', 'sfx']) if (l?.[k] !== undefined) levels[k] = clamp(l[k] === true ? 1 : +l[k] || 0, 0, 1);
      if (mix) mix.levels(levels, ctx.currentTime);
    }),
    suspend: safe(() => {
      if (paused) return;
      paused = true;
      clearInterval(timer); timer = 0;
      if (!ctx) return;
      mix.master.gain.cancelScheduledValues(ctx.currentTime);
      mix.master.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
      setTimeout(() => { if (paused) ctx.suspend?.()?.catch?.(() => {}); }, 70);
    }),
    resume: safe(() => { if (!paused) return; paused = false; kick(); }),
  };
}
