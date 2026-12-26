// Vẽ trận đấu lên canvas. Chỉ đọc state, không sửa; mọi thứ nhớ thêm (độ nhún, xác đang đổ) nằm ở đây.
import { dress } from '../art/wear.js';
import { DIEU } from '../data/fest.js';
import { PET_ACT, PET_HOME } from '../data/pets.js';
import { RAID } from '../data/raid.js';
import { C, INK } from '../art/ink.js';
import { PLANT } from '../data/plants.js';
import { ENEMY } from '../data/enemies.js';
import { SpriteBank, layerOn } from './sprites.js';
import { makeLayout, ROWS, COLS } from './layout.js';
import { createSky } from './weather.js';
import { paintGround as paintScene, paintAmbient } from './scenery.js';
import { PLANT_ART, ENEMY_ART, ITEM_ART, PET_ART } from '../art/index.js';
import { linksOf } from '../engine/combos.js';
import { boatAt, riverRow } from '../engine/river.js';
import { comboOf, COMBO } from '../data/combos.js';
import { canPlace, effective } from '../engine/battle.js';
import { createFx } from './fx.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const out = (k) => 1 - (1 - k) ** 3;
const seedOf = (uid) => (uid * 0.61803) % 1;
const SUN_LIFE = 10;
const FROZEN = 1, DAZED = 2, ROOTED = 3, NONE = [];

// ---- Bộ vẽ nhân vật cho trận đông: như SpriteBank nhưng lớp hình cắt sát phần có mực và tự nhân ma trận, đỡ save/restore từng lớp.
const MAX = 64, M = new Float64Array(MAX * 6), done = new Int32Array(MAX);
let pass = 0, probe = null;

/** Khung chứa mực của một lớp, tính theo đơn vị khung nhân vật. Dò trên bản thu nhỏ cho nhẹ. */
function inkBox(img, w, h) {
  const k = Math.min(1, 72 / Math.max(img.width, img.height)), W = Math.max(1, Math.ceil(img.width * k)), H = Math.max(1, Math.ceil(img.height * k));
  probe = probe || document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const c = probe.canvas;
  if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); }
  probe.clearRect(0, 0, c.width, c.height);
  probe.drawImage(img, 0, 0, W, H);
  const d = probe.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W, x1 + 2); y1 = Math.min(H, y1 + 2);
  return { x: (x0 / W) * w, y: (y0 / H) * h, w: ((x1 - x0) / W) * w, h: ((y1 - y0) / H) * h };
}

export class Puppets extends SpriteBank {
  /** Cắt mỗi lớp sát phần có mực: vẽ nhanh hơn hẳn và đỡ tốn bộ nhớ. */
  finish(e, s) {
    e.layers.forEach((l, i) => {
      l.i = i;
      const b = inkBox(l.img, s.w, s.h);
      l.box = b;
      if (!b) return;
      // Cắt theo điểm ảnh nguyên để hình không nhòe.
      const kx = l.img.width / s.w, ky = l.img.height / s.h;
      const px = Math.floor(b.x * kx), py = Math.floor(b.y * ky), pw = Math.min(l.img.width - px, Math.ceil(b.w * kx) + 1), ph = Math.min(l.img.height - py, Math.ceil(b.h * ky) + 1);
      const c = document.createElement('canvas');
      c.width = Math.max(1, pw); c.height = Math.max(1, ph);
      c.getContext('2d').drawImage(l.img, -px, -py);
      l.img = c; l.box = { x: px / kx, y: py / ky, w: pw / kx, h: ph / ky };
    });
  }

  /** Như SpriteBank.draw. o.base: ma trận nền [a, d, e, f] nếu người gọi đã biết, khỏi phải hỏi canvas. */
  draw(g, id, x, y, size, t, s, o = {}) {
    const en = this.map.get(id);
    if (!en) return false;
    const { sprite, layers, byId } = en, st = s.seed === undefined || !s.flags ? { state: 'idle', k: 0, level: 1, branch: null, flags: {}, seed: 0, ...s } : s;
    const pose = (sprite.motion && sprite.motion(t, st)) || {}, alpha0 = g.globalAlpha, alpha = alpha0 * (o.alpha ?? 1);
    let a, b, c, d, e, f, back = null;
    if (o.base) [a, d, e, f] = o.base, b = c = 0; else { back = g.getTransform(); ({ a, b, c, d, e, f } = back); }
    e += a * x + c * y; f += b * x + d * y;
    if (o.rot) { const co = Math.cos(o.rot), si = Math.sin(o.rot), a2 = a * co + c * si, b2 = b * co + d * si; c = c * co - a * si; d = d * co - b * si; a = a2; b = b2; }
    const kx = size * (o.sx ?? 1) * (o.flip ? -1 : 1), ky = size * (o.sy ?? 1);
    a *= kx; b *= kx; c *= ky; d *= ky;
    e -= a * sprite.anchor[0] + c * sprite.anchor[1]; f -= b * sprite.anchor[0] + d * sprite.anchor[1];
    pass++;

    const matrix = (l) => {
      const n = l.i * 6;
      if (done[l.i] === pass) return n;
      done[l.i] = pass;
      let A = a, B = b, C = c, D = d, E = e, F = f;
      const par = l.parent && byId[l.parent];
      if (par) { const q = matrix(par); A = M[q]; B = M[q + 1]; C = M[q + 2]; D = M[q + 3]; E = M[q + 4]; F = M[q + 5]; }
      const p = pose[l.id];
      if (p) {
        const pv = l.pivot || sprite.anchor, cx = pv[0], cy = pv[1], tx = cx + (p.dx || 0), ty = cy + (p.dy || 0);
        E += A * tx + C * ty; F += B * tx + D * ty;
        if (p.r) { const co = Math.cos(p.r), si = Math.sin(p.r), A2 = A * co + C * si, B2 = B * co + D * si; C = C * co - A * si; D = D * co - B * si; A = A2; B = B2; }
        const sx = p.sx ?? 1, sy = p.sy ?? 1;
        A *= sx; B *= sx; C *= sy; D *= sy;
        E -= A * cx + C * cy; F -= B * cx + D * cy;
      }
      M[n] = A; M[n + 1] = B; M[n + 2] = C; M[n + 3] = D; M[n + 4] = E; M[n + 5] = F;
      return n;
    };

    for (const l of layers) {
      if (!l.box || !layerOn(l.when, st)) continue;
      const op = pose[l.id]?.o ?? 1;
      if (op <= 0) continue;
      const n = matrix(l), q = l.box;
      g.setTransform(M[n], M[n + 1], M[n + 2], M[n + 3], M[n + 4], M[n + 5]);
      g.globalAlpha = alpha * op;
      g.drawImage(l.img, q.x, q.y, q.w, q.h);
      if (o.tint && o.tintAlpha !== 0) { g.globalAlpha = alpha * op * (o.tintAlpha ?? 0.6); g.drawImage(SpriteBank.tinted(l, o.tint), q.x, q.y, q.w, q.h); }
    }
    if (back) g.setTransform(back); else g.setTransform(o.base[0], 0, 0, o.base[1], o.base[2], o.base[3]);
    g.globalAlpha = alpha0;
    return true;
  }
}

export function createBoard(canvas) {
  const g = canvas.getContext('2d');
  const bank = new Puppets(), fx = createFx(), base = [1, 1, 0, 0]; // base: tỉ lệ và độ rung của khung hình đang vẽ
  let L = null, u = 1, scene = null, ground = null, tiles = null;
  let clock = 0, frame = 0, lastTime = -1, lastStatus = 'play', wonAt = 0;
  let calm = false, sunTarget = null;
  const plants = new Map(), foes = new Map(), shots = new Map(), suns = new Map(), herd = new Map();
  let dying = [], picked = [];
  const box = new Map(), ghosts = new Map(), loading = new Set();
  const order = [], sky = createSky();

  // ---- nạp ------------------------------------------------------------
  const bossK = () => (L.portrait ? Math.min(1.3, (L.cellH * 2.9) / (290 * u)) : Math.min(1, (L.cellH * 3.1) / (290 * u)));
  const spriteOf = (id) => dress(PLANT_ART[id]) || ENEMY_ART[id] || ITEM_ART[id] || PET_ART[id];

  async function load(ids) {
    const px = u * L.dpr, small = [], big = [];
    for (const id of new Set(ids)) { const s = spriteOf(id); if (s) (s.w > 220 ? big : small).push(s); }
    await Promise.all([bank.load(small, Math.min(3, Math.max(0.6, px * 1.06))), bank.load(big, Math.min(2.2, Math.max(0.5, px * bossK())))]);
    for (const s of [...small, ...big]) if (!box.has(s.id)) box.set(s.id, measure(s));
    ghosts.clear();
  }
  /** Id lạ (băng chuyền, trùm gọi quái) thì nạp dần, khung hình này bỏ qua. */
  function need(id) {
    if (bank.has(id)) return true;
    if (!loading.has(id)) { loading.add(id); load([id]).catch(() => {}); }
    return false;
  }

  /** Khung bao thật của hình (đơn vị khung, so với chân đất), để đặt thanh máu, bóng, vết trúng đúng chỗ. */
  function measure(s) {
    const k = 0.35, pad = 20, c = document.createElement('canvas');
    c.width = Math.ceil((s.w + pad * 2) * k); c.height = Math.ceil((s.h + pad * 2) * k);
    const q = c.getContext('2d', { willReadFrequently: true });
    bank.draw(q, s.id, (s.anchor[0] + pad) * k, (s.anchor[1] + pad) * k, k, 0.2, { state: 'walk', flags: {} });
    const d = q.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, x1 = 0, y0 = c.height;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 90) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; }
    if (x1 <= x0) return { l: -s.w / 2, r: s.w / 2, top: s.anchor[1] };
    return { l: x0 / k - pad - s.anchor[0], r: x1 / k - pad - s.anchor[0], top: s.anchor[1] - (y0 / k - pad) };
  }
  const boxOf = (id) => box.get(id) || { l: -50, r: 50, top: 100 };

  function paintGround() {
    if (!L || !scene) return;
    ground = ground || document.createElement('canvas');
    ground.width = canvas.width; ground.height = canvas.height;
    const q = ground.getContext('2d');
    q.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    paintScene(q, L, scene.garden, scene.def);
    if (scene.def?.hard) { q.globalCompositeOperation = 'multiply'; q.globalAlpha = 0.42; q.fillStyle = C.sonSang; q.fillRect(0, 0, L.w, L.h); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; } // Vườn Dữ: trời đỏ
  }

  function reset() {
    for (const m of [plants, foes, shots, suns, herd, flow]) m.clear();
    dying = []; picked = []; lastTime = -1; lastStatus = 'play'; wonAt = 0;
    fx.clear(); sky.clear();
  }

  let ids = [];
  async function prepare({ garden, def, plants: pl = [], enemies: en = [] }) {
    if (!L) resize(canvas.clientWidth || canvas.width || 800, canvas.clientHeight || canvas.height || 450, Math.min(3, window.devicePixelRatio || 1));
    scene = { garden: def?.garden || garden || 'vuon', def };
    ids = [...pl, ...en, ...(def?.boss ? [def.boss] : []), 'trau', ...Object.keys(ITEM_ART)];
    reset();
    const font = Promise.race([document.fonts?.load("400 40px 'Lalezar'", 'Vỡ Đùng CẤP 0123').catch(() => {}), new Promise((ok) => setTimeout(ok, 1200))]);
    await Promise.all([load(ids), font]);
    fx.refont();
    paintGround();
  }

  function resize(w, h, dpr = 1) {
    w = Math.max(1, w); h = Math.max(1, h);
    if (L && L.w === w && L.h === h && L.dpr === dpr) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    L = makeLayout(w, h, dpr); u = L.unit;
    fx.resize(L); ghosts.clear(); sunTarget = null;
    tiles = makeTiles();
    if (scene) { paintGround(); load(ids).catch(() => {}); }
  }

  /** Ô gợi ý khi đặt cây, in sẵn: hợp lệ, đang trỏ, hỏng. */
  function makeTiles() {
    const mk = (fill, edge, dash, lw) => {
      const c = document.createElement('canvas'), d = L.dpr, w = L.cellW, h = L.cellH, m = Math.max(2, Math.min(w, h) * 0.06), r = Math.min(w, h) * 0.16;
      c.width = Math.ceil(w * d); c.height = Math.ceil(h * d);
      const q = c.getContext('2d'); q.scale(d, d); q.lineCap = 'round';
      q.beginPath(); q.roundRect(m, m, w - m * 2, h - m * 2, r); q.fillStyle = fill; q.fill();
      if (dash) q.setLineDash([dash, dash * 0.9]);
      if (lw) { q.strokeStyle = 'rgba(42,26,20,.55)'; q.lineWidth = lw + 2; q.stroke(); q.strokeStyle = edge; q.lineWidth = lw; q.stroke(); }
      return c;
    };
    const s = Math.max(1.4, 3 * u);
    return { ok: mk('rgba(255,248,231,.26)', C.diep, 7 * u + 2, s), on: mk('rgba(255,215,106,.5)', C.hoeSang, 0, s * 1.5), bad: mk('rgba(168,38,24,.42)', C.son, 0, s * 1.3), reach: mk('rgba(255,215,106,.3)', '', 0, 0), sell: mk('rgba(216,58,38,.32)', C.sonSang, 7 * u + 2, s * 1.2) };
  }

  // ---- vị trí -----------------------------------------------------------
  // Khổ dọc ô hẹp: đẩy quái sang phải chút để miệng chạm cây chứ không đè lên cây.
  const nudge = () => Math.max(0, 92 * u - 0.62 * L.cellW) * 0.55;
  const AIR = { qua: 26, buom: 22, quachua: 14 };
  const jitter = (uid) => (seedOf(uid * 7 + 3) - 0.5) * L.cellH * 0.13;

  // Chợ Nổi: luật dời ghe một ô ngay tức khắc, hình thì trôi theo cho mượt. lag là phần còn chưa trôi tới.
  const flow = new Map(), COAST = 0.75;
  const shift = (row) => flow.get(row)?.lag || 0;
  const settle = (lag, dt) => { const d = Math.abs(lag); return d < 0.004 ? 0 : Math.sign(lag) * Math.max(0, d - (dt / COAST) * (0.35 + 1.3 * Math.min(1, d * 1.6))); };
  const pc = (p) => (plants.get(p.uid)?.vc ?? p.col) + 0.5;
  const WADE = 13, UNDER = 62; // chân lội dưới nước, và cá lặn chỉ hở vây

  let kite = null; // con diều đang quắp quái
  function foePos(e, r) {
    if (e.boss) return { x: L.px(e.x + (r.ox || 0)) + nudge() * 1.4, y: L.py(r.row + 0.82), lift: e.air ? AIR.quachua * u + Math.sin(clock * 1.7) * 6 * u : 0, k: bossK() };
    let lift = 0;
    if (e.air) lift = (AIR[e.id] || 24) * u + Math.sin(clock * 2.3 + r.seed * TAU) * 5 * u;
    else if (e.st === 'jump' && e.stDur > 0) lift = Math.sin(clamp(e.stT / e.stDur) * Math.PI) * 66 * u; // hình tự nhún 46, thêm cho qua đầu cây
    if (kite?.uid === e.uid) lift += Math.sin(clamp(kite.t / DIEU.dur) * Math.PI) * 60 * u;
    return { x: L.px(e.x + (r.ox || 0)) + nudge(), y: L.py(r.row) + jitter(e.uid), lift: lift - (r.sink || 0) * u, k: 1 };
  }
  function sunPos(s) {
    const base = L.py(s.row) - 34 * u + ((s.uid * 37) % 11 - 5) * u, x = L.px(s.x);
    if (s.from === 'sky') {
      const T = 1.5 + s.row * 0.28, k = clamp(s.age / T);
      if (k < 1) return { x: x + Math.sin(s.age * 2.6 + s.uid) * 12 * u * (1 - k), y: -40 * u + (base + 40 * u) * k, k: 1 };
      const b = clamp((s.age - T) / 0.4);
      return { x, y: base - Math.sin(b * Math.PI) * 9 * u * (1 - b) + (b >= 1 ? Math.sin(clock * 2.4 + s.uid) * 3 * u : 0), k: 1 };
    }
    const k = clamp(s.age / 0.55);
    return { x, y: base - Math.sin(k * Math.PI) * 56 * u - (1 - k) * 30 * u + (k >= 1 ? Math.sin(clock * 2.4 + s.uid) * 3 * u : 0), k: 0.35 + 0.65 * out(k) };
  }
  // Nắng phải đủ to cho ngón tay dù ô bé.
  const sunSize = (amount) => Math.max(1.02 * u, 34 / 60) * clamp(0.86 + amount / 180, 0.86, 1.3);
  const sunLeft = (s) => (s.ttl >= SUN_LIFE - 1e-6 && s.age > 0.05 ? s.ttl - s.age : s.ttl);

  // ---- nhún nhảy ----------------------------------------------------------
  const spring = () => ({ q: 0, v: 0, kx: 0, kv: 0 });
  function relax(r, dt) {
    // Chia nhỏ bước để lò xo không vỡ khi khung hình rớt.
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, b = r.b;
    for (let i = 0; i < n; i++) { b.v += (-420 * b.q - 17 * b.v) * h; b.q += b.v * h; b.kv += (-300 * b.kx - 22 * b.kv) * h; b.kx += b.kv * h; }
    b.q = clamp(b.q, -0.4, 0.4);
  }

  // ---- đồng bộ với state --------------------------------------------------
  function sync(state, dt) {
    frame++;
    if (state.river) for (const b of state.river.boats) {
      const f = flow.get(b.row) || flow.set(b.row, { off: b.off, lag: 0 }).get(b.row);
      if (f.off !== b.off) { f.lag += f.off - b.off; f.off = b.off; }
      f.lag = settle(f.lag, dt);
    }
    for (const p of state.plants) {
      let r = plants.get(p.uid);
      if (!r) {
        r = { b: spring(), at: Math.random() * 9, seed: seedOf(p.uid), level: p.level, grow: p.age < 0.3 ? 0 : 1, flash: 0, last: null, cause: null, warm: Math.random() * 2, hp: p.hp, ice: 0 };
        plants.set(p.uid, r); r.vc = p.col + shift(p.row);
        if (p.age < 0.3) { r.b.v = -5; fx.plant(L.px(pc(p)), L.py(p.row), isWater(state, p.row, p.col) || riverRow(state, p.row)); }
      }
      r.seen = frame; r.last = p; r.row = p.row; r.col = p.col; r.vc = p.col + shift(p.row);
      if (p.level > r.level) {
        r.level = p.level; r.b.v = -7; r.up = 0.5;
        fx.upgrade(L.px(pc(p)), L.py(p.row), p.level, p.branch && PLANT[p.id][p.branch]?.name, p.branch);
      }
      r.grow = Math.min(1, r.grow + dt / 0.28); r.flash = Math.max(0, r.flash - dt); r.up = Math.max(0, (r.up || 0) - dt);
      r.at += dt * (1 + (p.haste || 0) * 0.6);
      if (p.haste > 0 && dt > 0 && (r.warm -= dt) < 0) { r.warm = 1.1 + Math.random() * 1.4; fx.bit(fx.stamp('seed', C.hoeSang), L.px(pc(p)) + (Math.random() - 0.5) * 60 * u, L.py(p.row) - 20 * u, { g: -30, vy: -50, vr: 0, life: 0.9, size: 0.9, sway: 0.8 }); }
      relax(r, dt);
    }
    for (const e of state.enemies) {
      let r = foes.get(e.uid);
      if (!r) {
        r = { b: spring(), at: Math.random() * 9, seed: seedOf(e.uid), row: e.row, flash: 0, cool: 0, was: 0, armor: e.shield + e.shell > 0, ice: 0, drip: Math.random(), step: 0, art: null, cause: null };
        foes.set(e.uid, r);
        if (e.boss && e.x > COLS - 0.4) { fx.rumble(1.4); fx.jolt(0.55); for (let i = 0; i < 4; i++) fx.dust(L.px(COLS - i * 0.35), L.py(clamp(e.row - 1 + i, 0, 4)), 4, { v: 2, size: 1.7, life: 1.5, delay: i * 0.13 }); }
      }
      if (state.river) {
        const dx = r.last ? e.x - r.last0 : 0;
        r.ox = settle((r.ox || 0) - (Math.abs(dx) > 0.75 && !e.boss ? Math.round(dx) : 0), dt); r.last0 = e.x;
        const deep = e.boss || e.air || e.st === 'jump' || !riverRow(state, e.row) ? 0 : e.under ? UNDER : WADE;
        r.sink = (r.sink ?? deep) + (deep - (r.sink ?? deep)) * Math.min(1, dt * (deep > (r.sink || 0) ? 5 : 11));
        if (r.sink > 2 && dt > 0 && (r.wake = (r.wake || 0) - dt) < 0) { r.wake = 0.5 + Math.random() * 0.4; const p = foePos(e, r); fx.ring(p.x, p.y, 40 * u, C.diep, { life: 0.8, w: 4, sq: 0.3 }); }
      }
      r.seen = frame; r.last = e;
      r.row += (e.row - r.row) * Math.min(1, dt * 7);
      if (Math.abs(e.row - r.row) < 0.01) r.row = e.row;
      r.flash = Math.max(0, r.flash - dt); r.cool = Math.max(0, r.cool - dt);
      if (e.flash > r.was + 0.01 && r.cool <= 0) { r.flash = 0.07; r.cool = 0.16; }
      r.was = e.flash;
      if (e.stunT <= 0 && r.ice) { if (r.ice === FROZEN) { const p = foePos(e, r); fx.shatter(p.x, p.y - p.lift, boxOf(e.id).top * u * p.k); r.b.v = 3; } r.ice = 0; }
      const slow = e.slowT > 0 ? e.slow : 0;
      if (r.ice !== FROZEN && r.ice !== ROOTED) r.at += dt * (e.st === 'walk' ? 1 - slow * 0.75 : 1 - slow * 0.4);
      ooze(e, r, dt);
      relax(r, dt);
    }
    for (const [uid, r] of plants) if (r.seen !== frame) { plants.delete(uid); if (r.last) buryPlant(r); }
    for (const [uid, r] of foes) if (r.seen !== frame) { foes.delete(uid); buryFoe(r, state); }
    for (const s of state.shots) {
      let r = shots.get(s.uid);
      if (!r) { shots.set(s.uid, (r = { x: s.x, row0: s.row, row: s.row, t: 0 })); if (s.kind === 'shot' || s.kind === 'lance') r.row0 = sourceRow(state, s); }
      if (r.row !== s.row && s.kind !== 'lob') { r.row0 = r.row; r.row = s.row; r.t = 0; } // gió vừa thổi dạt
      r.seen = frame; r.t += dt;
    }
    for (const [uid, r] of shots) if (r.seen !== frame) shots.delete(uid);
    for (const s of state.suns) { const r = suns.get(s.uid) || suns.set(s.uid, {}).get(s.uid); r.seen = frame; const p = sunPos(s); r.x = p.x; r.y = p.y; r.amount = s.amount; }
    for (const [uid, r] of suns) if (r.seen !== frame) suns.delete(uid);
    for (const d of dying) d.t += dt;
    dying = dying.filter((d) => d.t < d.life);
    for (const q of picked) q.t += dt;
    picked = picked.filter((q) => q.t < 0.6);
  }

  const isWater = (state, row, col) => (state.def?.water || []).some(([a, b]) => a === row && b === col);

  /** Đạn của cây bắn ba hàng: tìm hàng của cây mẹ để đạn lượn từ nòng ra. */
  function sourceRow(state, s) {
    const col = Math.floor(s.x0);
    let best = s.row;
    for (const p of state.plants) if (p.id === s.art && p.branch === s.branch && p.col === col) { if (p.row === s.row) return s.row; if (Math.abs(p.row - s.row) === 1) best = p.row; }
    return best;
  }

  /** Mẩu vụn rỉ ra theo trạng thái: lửa, tuyết, chua, bụi chạy. */
  function ooze(e, r, dt) {
    if (dt <= 0) return;
    r.drip -= dt;
    if (r.drip > 0) return;
    r.drip = 0.16 + Math.random() * 0.1;
    const p = foePos(e, r), b = boxOf(e.id), k = u * p.k, rx = p.x + (b.l + Math.random() * (b.r - b.l)) * k * 0.8, h = b.top * k, roll = Math.random();
    if (e.burnT > 0 && roll < 0.75) fx.bit(fx.stamp('seed', Math.random() < 0.5 ? C.hoeSang : C.son), rx, p.y - p.lift - h * Math.random() * 0.8, { g: -120, vy: -60, life: 0.5, size: 1, sway: 0.8 });
    else if (e.slowT > 0 && !r.ice && roll < 0.3) fx.bit(fx.stamp('snow', C.diep), rx, p.y - p.lift - h * (0.3 + Math.random() * 0.6), { g: 70, vy: -10, life: 0.7, size: 0.8, sway: 0.5, vr: 2 });
    else if (e.vulnT > 0 && roll < 0.55) fx.bit(fx.stamp('drop', C.laSang, C.diep), rx, p.y - p.lift - h * (0.2 + Math.random() * 0.4), { g: 420, vy: 0, rot: 0, vr: 0, life: 0.45, size: 0.62, floor: p.y });
    if (e.st === 'charge') { r.drip = 0.05; fx.dust(p.x + b.r * k * 0.7, p.y, 1, { v: 1.2, size: e.boss ? 1.7 : 1.05 }); if (e.boss) fx.rumble(0.12); }
    else if (e.boss && e.st === 'walk' && !e.air && roll < 0.16) fx.dust(p.x + (Math.random() - 0.5) * 180 * k, p.y, 2, { size: 1.1 });
  }

  // ---- cái chết --------------------------------------------------------------
  function buryPlant(r) {
    const p = r.last, x = L.px(pc(p)), y = L.py(p.row);
    const d = { plant: true, id: p.id, x, y, row: p.row, k: 1, t: 0, st: { level: p.level, branch: p.branch, state: 'stunned', seed: r.seed, flags: {} }, at: r.at };
    if (r.cause === 'sell') {
      fx.spray('clod', [C.dat, C.datSang], 6, x, y, { c2: C.datDam, dir: -Math.PI / 2, spread: 2.2, v: [140, 260], floor: y }); fx.dust(x, y, 4);
      dying.push({ ...d, mode: 'pull', life: 0.42, st: { ...d.st, state: 'idle' } });
    } else {
      const leaf = p.id === 'saurieng' ? 'thorn' : p.id === 'sen' ? 'petal' : 'leaf', c = { ot: [C.son, C.la], bacha: [C.bang, C.laSang], saurieng: [C.hoe, C.la], sen: [C.hong, C.hongSang], gung: [C.hoe, C.datSang], dua: [C.la, C.dat], mit: [C.la, C.hoe], chanh: [C.laSang, C.hoeSang], khom: [C.hoe, C.la], thanhlong: [C.hong, C.laSang] }[p.id] || [C.la, C.laSang];
      fx.spray(leaf, c, 9, x, y - 45 * u, { c2: C.laDam, r: 14, dir: -Math.PI / 2, spread: 4, v: [130, 300], g: 340, sway: 1.3, floor: y, life: 0.9 });
      fx.puff(x, y - 26 * u, 5, INK, { kind: 'ink', c2: C.giay, size: 0.8, v: 1.1 });
      fx.decal(x, y, 'rgba(42,26,20,.4)', 0.8, 3);
      dying.push({ ...d, mode: 'wilt', life: 0.4 });
    }
  }

  const TOPPLE = { heo: 1, cua: 1, oc: 1, caocao: 1, chuot: 1, boxit: 1, ech: 1, caloc: 1 };
  function buryFoe(r, state) {
    r.sink = 0;
    const e = r.last, p = foePos(e, r), b = boxOf(e.id), k = u * p.k, y = p.y - p.lift, h = b.top * k;
    const d = { id: e.id, x: p.x, y: p.y, lift: p.lift, row: e.boss ? e.row + 1 : e.row, k: p.k, t: 0, at: r.at, st: { state: 'stunned', seed: r.seed, flags: { hurt: true }, level: 1 }, burnt: e.burnT > 0 };
    if (r.cause !== 'die') { // lọt vào nhà
      dying.push({ ...d, mode: 'slip', life: 0.35, st: { ...d.st, state: 'walk' } });
      return;
    }
    const cow = [...state.buffalo, state.ram].find((q) => q && (q.st === 'run' || q === state.ram) && q.row === e.row && Math.abs(q.x - e.x) < 1.6);
    if (e.boss) dying.push({ ...d, mode: 'boss', life: 2.1, h, next: 0 });
    else if (cow) { dying.push({ ...d, mode: 'fling', life: 0.75, vx: (380 + Math.random() * 260) * u, vy: -(620 + Math.random() * 240) * u, vr: 9 + Math.random() * 6 }); fx.impact('trau', p.x, y - h * 0.5, p.y); }
    else if (r.ice === FROZEN) { fx.shatter(p.x, y, h); fx.inkPop(e.id, p.x, y - h * 0.45, p.y, 0.75, { pale: C.bang }); }
    else if (e.air) dying.push({ ...d, mode: 'fall', life: 0.42 });
    else if (TOPPLE[e.id]) dying.push({ ...d, mode: 'topple', life: 0.46 });
    else { dying.push({ ...d, mode: 'pop', life: 0.17 }); }
  }

  /** Trả về biến dạng của xác theo thời gian; tới lúc thì nổ mực một lần. */
  function corpse(d, dt) {
    const k = clamp(d.t / d.life), o = { sx: 1, sy: 1, rot: 0, dx: 0, dy: 0, tint: null, a: 0 }, h = boxOf(d.id).top * u * d.k;
    const burst = (at, size, kind) => { if (!d.done && d.t >= at) { d.done = true; fx.inkPop(d.id, d.x + (d.ox || 0), d.y - (d.lift0 ?? d.lift ?? 0) - h * 0.42, d.y, size, { kind }); } };
    if (d.burnt) { o.tint = INK; o.a = 0.72; }
    switch (d.mode) {
      case 'pop': o.sx = 1 + 0.35 * Math.sin(k * 2.6); o.sy = 1 - 0.42 * k; if (!d.burnt) { o.tint = C.diep; o.a = 0.75 * (1 - k); } burst(d.life * 0.55, d.id === 'kien' ? 0.7 : 1); break;
      case 'topple': { const q = k * k; o.rot = q * 1.35; o.dy = -Math.sin(k * Math.PI) * 16 * u; o.dx = q * 14 * u; o.sy = 1 - 0.1 * q; burst(d.life * 0.78, d.id === 'heo' ? 1.35 : 1); if (d.id === 'heo' && d.done && !d.thud) { d.thud = true; fx.jolt(0.3); fx.dust(d.x, d.y, 5, { v: 1.8, size: 1.3 }); } break; }
      case 'fall': o.dy = d.lift * k * k; o.rot = -k * 2.6; if (d.done !== true && k > 0.8) { d.lift0 = 0; burst(0, 0.95, 'feather'); } break;
      case 'fling': d.vy += 900 * u * dt; d.ox = (d.ox || 0) + d.vx * dt; d.oy = (d.oy || 0) + d.vy * dt; o.dx = d.ox; o.dy = d.oy - 30 * u; o.rot = d.t * d.vr; o.sx = o.sy = 1 - 0.5 * k; if (k > 0.86 && !d.done) { d.done = true; fx.pop(fx.stamp('star', C.hoeSang), d.x + d.ox, d.y + d.oy - 40 * u, { size: 1.5, life: 0.3 }); fx.comb(d.x + d.ox, d.y + d.oy - 40 * u, 10, 34, 8, C.diep, { life: 0.26 }); } break;
      case 'slip': o.dx = -k * 46 * u; o.sx = o.sy = 1 - 0.5 * k; break;
      case 'boss': {
        const fallAt = 1.35, q = clamp((d.t - fallAt) / 0.5);
        if (d.t < fallAt) {
          o.dx = Math.sin(d.t * 60) * 5 * u; o.sx = 1 + 0.03 * Math.sin(d.t * 44); o.sy = 1 - 0.03 * Math.sin(d.t * 44);
          o.tint = C.diep; o.a = calm ? 0.25 : Math.sin(d.t * 26) > 0.2 ? 0.7 : 0;
          if (d.t > d.next) { d.next = d.t + 0.17; const a = Math.random() * TAU; fx.inkPop(d.id, d.x + Math.cos(a) * 78 * u * d.k, d.y - d.lift - h * (0.45 + Math.sin(a) * 0.3), d.y, 0.8); fx.jolt(0.35); }
        } else { o.rot = q * q * 1.1; o.dy = d.lift * q * q; o.sy = 1 - 0.15 * q; }
        if (!d.done && d.t > 1.78) { d.done = true; fx.inkPop(d.id, d.x, d.y - h * 0.35, d.y, 2.3, { decal: true }); fx.ring(d.x, d.y, 230 * u, C.hoeSang, { life: 0.7, w: 14 }); fx.comb(d.x, d.y - h * 0.35, 70, 250, 18, C.hoeSang, { life: 0.6, w: 12 }); fx.spray('petal', [C.hoeSang, C.son, C.hong], 26, d.x, d.y - h * 0.4, { c2: C.sonDam, v: [260, 620], g: 420, sway: 1.4, life: 1.5 }); fx.jolt(1); }
        break;
      }
      case 'pull': o.dy = -out(k) * 46 * u; o.rot = k * 0.5; o.sx = o.sy = k < 0.5 ? 1 : 1 - (k - 0.5) * 2; break;
      case 'wilt': o.rot = -out(k) * 0.85; o.sy = 1 - 0.75 * k * k; o.sx = 1 + 0.15 * k; o.tint = INK; o.a = 0.5 * k; break;
    }
    return o;
  }

  // ---- sự kiện ----------------------------------------------------------------
  function foeSpot(ev) {
    const r = ev.uid && foes.get(ev.uid);
    if (r && r.last) { const p = foePos(r.last, r), b = boxOf(r.last.id), k = u * p.k; return { r, e: r.last, x: p.x, y: p.y - p.lift, floor: p.y, h: b.top * k, l: b.l * k, boss: r.last.boss }; }
    const y = L.py(ev.row ?? 2);
    return { r: null, e: null, x: L.px(ev.x ?? 0) + nudge(), y, floor: y, h: 96 * u, l: -46 * u };
  }

  function handle(events, state) {
    for (const ev of events) {
      switch (ev.t) {
        case 'hit': {
          const s = foeSpot(ev), aoe = ev.art === 'macco' || ev.art === 'chanh', big = s.boss ? 1.25 : 1;
          if (s.r) { s.r.art = ev.art; s.r.b.v += ev.dmg > 60 ? -5 : -2.4; s.r.b.kv += s.boss ? 20 * u : Math.min(190, 60 + ev.dmg) * u; }
          let hx = s.x + s.l * (s.boss ? 0.62 : 0.55), hy = s.y - clamp(s.h * 0.5, 24 * u, 62 * u);
          if (s.boss) hy = L.py(ev.row) - 60 * u + (Math.random() - 0.5) * 70 * u;
          if (ev.art === 'macco') { hx = s.x + (Math.random() - 0.5) * 40 * u; hy = s.floor - 14 * u; }
          else if (aoe) { hx = s.x + s.l * 0.4 + (Math.random() - 0.5) * 30 * u; hy += (Math.random() - 0.5) * 30 * u; }
          else if (ev.art === 'dua' || ev.art === 'mit') { hx = s.x; hy = s.y - s.h * 0.75; }
          if (ev.art !== 'boom') fx.impact(ev.art, hx, hy, s.floor, big);
          if (ev.art === 'dua') fx.jolt(0.22);
          if (ev.crit) fx.crit(hx, hy, ev.dmg);
          break;
        }
        case 'block': { const s = foeSpot(ev); if (s.r) { s.r.art = ev.art; s.r.b.v -= 1.6; } fx.block(s.x + s.l * 0.8, s.y - s.h * 0.45 + (Math.random() - 0.5) * 24 * u); break; }
        case 'armorBreak': { const s = foeSpot(ev); if (s.r) s.r.b.v = -6; fx.armorBreak(s.x + s.l * 0.3, s.y - s.h * 0.55, s.floor, ev.id); if (s.boss) fx.jolt(0.6); break; }
        case 'splash': fx.splash(L.px(ev.x) + nudge(), L.py(ev.row) - 12 * u, ev.r * L.cellW, ev.art, L.py(ev.row)); if (ev.art === 'mit' || ev.art === 'dua') fx.jolt(0.14); break;
        case 'combo': { const x = L.px(ev.x), y = L.py(ev.row) - 40 * u; for (const q of [ev.uid, ev.uid2]) { const r = plants.get(q); if (r) { r.b.v = -5; r.up = 0.4; } } fx.ring(x, y + 30 * u, 74 * u, C.hoeSang, { life: 0.5, w: 8 }); fx.comb(x, y, 26, 74, 12, C.laSang, { life: 0.42, w: 6 }); fx.word(COMBO[ev.id].name, x, y - 62 * u, Math.max(15, 25 * u), C.hoeSang, { life: 1.3, rim: C.laDam }); break; }
        case 'cast': cast(ev); break;
        case 'boom': fx.boom(L.px(ev.x) + nudge(), L.py(ev.row) - 46 * u, ev.r * L.cellW, L.py(ev.row)); break;
        case 'spray': squirt(ev); break;
        case 'shoot': muzzle(ev); break;
        case 'trap': { const x = L.px(ev.x), y = L.py(ev.row), r = plants.get(ev.uid); if (r) r.b.v = 4.5; fx.comb(x, y - 10 * u, 16, ev.root ? 64 : 44, ev.root ? 12 : 8, ev.root ? C.hong : C.laSang, { sq: 0.55, a0: Math.PI, a1: TAU, life: 0.24 }); if (ev.root) fx.ring(x, y, 0.62 * L.cellW, C.hong, { life: 0.5 }); break; }
        case 'freeze': { const s = foeSpot(ev); if (!s.r) break; s.r.ice = { bacha: FROZEN, macco: ROOTED }[s.r.art] || DAZED; if (s.r.ice === FROZEN) fx.freezeIn(s.x, s.y, s.h); break; }
        case 'burn': { const s = foeSpot(ev); fx.spray('flame', [C.son, C.hoe], 3, s.x, s.y - s.h * 0.4, { c2: C.hoeSang, dir: -Math.PI / 2, spread: 1.6, v: [60, 140], g: -80, vr: 1, size: 0.8, life: 0.45 }); break; }
        case 'heal': { const p = plants.get(ev.uid); if (p) fx.heal(L.px(pc(p)), L.py(p.row), false); else { const s = foeSpot(ev); if (s.r) fx.heal(s.x, s.y, true); } break; }
        case 'bite': { const s = foeSpot(ev); if (s.e) fx.pop(fx.stamp('bite', C.diep), s.x + s.l * 0.95, s.y - Math.min(s.h * 0.45, 60 * u), { size: s.boss ? 1.7 : 0.85, life: 0.2, rot: -0.15 }); break; }
        case 'plantHit': {
          const r = plants.get(ev.uid);
          if (!r) break;
          r.flash = 0.07; r.b.v -= 3; r.b.kv -= 110 * u;
          if (Math.random() < 0.7) fx.spray(r.last.id === 'saurieng' ? 'thorn' : 'leaf', [C.la, C.laSang], 2, L.px(r.vc + 0.72), L.py(r.row) - 42 * u, { c2: C.laDam, dir: -1.2, spread: 2, v: [90, 200], g: 420, floor: L.py(r.row), size: 0.75 });
          break;
        }
        case 'plantDie': case 'sell': { const r = plants.get(ev.uid) || findPlant(ev); if (r) r.cause = ev.t; break; }
        case 'revive': { const r = plants.get(ev.uid); if (r) { r.b.v = -7; r.grow = 0.2; const x = L.px(r.vc + 0.5), y = L.py(r.row); fx.ring(x, y, 70 * u, C.laSang, { life: 0.5 }); fx.spray('leaf', [C.laSang, C.la], 10, x, y - 30 * u, { c2: C.laDam, dir: -Math.PI / 2, spread: 3, v: [140, 300], g: 260, sway: 1.5, life: 1 }); fx.word('Hồi xuân', x, y - 96 * u, Math.max(15, 26 * u), C.laSang); } break; }
        case 'die': { const r = foes.get(ev.uid); if (r) r.cause = 'die'; if (ev.boss) fx.jolt(0.7); break; }
        case 'coin': { const y = L.py(ev.row); fx.coins(ev.n, L.px(ev.x) + nudge(), y - 40 * u, y); break; }
        case 'jump': { const s = foeSpot(ev); fx.dust(s.x, s.floor, 4, { v: 1.2 }); break; }
        case 'charge': { const s = foeSpot(ev); fx.dust(s.x + 30 * u, s.floor, 5, { v: 1.6, size: 1.2 }); fx.comb(s.x + s.l * 0.6, s.y - s.h * 0.4, 20, 60, 6, C.diep, { a0: 2.5, a1: 3.8, life: 0.3 }); fx.jolt(s.boss ? 0.55 : 0.2); break; }
        case 'spit': { const s = foeSpot(ev); fx.spray('drop', [C.laSang, C.hoe], 3, s.x + s.l * 0.9, s.y - s.h * 0.5, { dir: Math.PI, spread: 0.9, v: [90, 200], size: 0.6, face: true, life: 0.3 }); break; }
        case 'bossSkill': bossSkill(ev, state); break;
        case 'drift': { const y = L.py(ev.row) + 6 * u; for (const b of state.river?.boats || []) if (b.row === ev.row) for (const c of b.cols) fx.ring(L.px(c + 0.5 - ev.dir * 0.8), y, 46 * u, C.diep, { life: 0.8, w: 4, sq: 0.26 }); break; }
        case 'molt': molt(ev); break;
        case 'sunPick': pickAt(ev); break;
        case 'loot': { const x = L.px(ev.x), y = L.py(ev.row) - 60 * u; fx.spray('petal', [C.hoeSang, C.hoe], 8, x, y, { c2: C.hoeDam, v: [90, 220], g: 300, sway: 1.4, life: 0.9 }); fx.word(`+${ev.amount}`, x, y - 20 * u, Math.max(20, 38 * u), C.hoeSang, { life: 1.2 }); break; }
        case 'petBite': { const s = foeSpot(ev); fx.pop(fx.stamp(ev.id === 'meo' ? 'bang' : 'bite', C.diep, C.hoeSang), s.x, s.y - Math.min(s.h * 0.5, 60 * u), { size: 1.1, life: 0.35 }); fx.dust(s.x, s.floor, 3, { v: 1.2 }); break; }
        case 'release': for (let i = 0; i < 2; i++) fx.dust(L.px(ev.x) + i * 20 * u, L.py(ev.row), 4, { v: 1.4, size: 1.2 }); break;
        case 'sunGone': { const s = suns.get(ev.uid); if (s) fx.puff(s.x, s.y, 3, C.hoeSang, { c2: C.hoeDam, size: 0.6 }); break; }
        case 'sunSpawn': if (ev.from === 'plant') { const y = L.py(ev.row) - 84 * u; fx.comb(L.px(ev.x), y, 16, 42, 9, C.hoeSang, { life: 0.3, w: 4 }); } break;
        case 'phao': popPhao(ev); break;
        case 'lanHit': { const s = foeSpot(ev); fx.pop(fx.stamp('bang', C.hoeSang, C.son), s.x, s.y - 40 * u, { size: 1.1, life: 0.3 }); fx.dust(s.x, s.floor, 3, { v: 1.4 }); break; }
        case 'tha': fx.dust(L.px(ev.x) + nudge(), L.py(ev.row), 5, { v: 1.4, size: 1.2 }); fx.jolt(0.15); break;
        case 'phaoHang': fx.puff(L.px(ev.x) + nudge(), L.py(ev.row) - 60 * u, 5, C.hoeSang, { c2: C.hoeDam }); fx.ring(L.px(ev.x) + nudge(), L.py(ev.row), 46 * u, C.son, { life: 0.5 }); break;
        case 'lixi': fx.spray('petal', [C.hoeSang, C.hoe], 7, L.px(ev.x), L.py(ev.row) - 60 * u, { c2: C.hoeDam, v: [90, 220], g: 300, sway: 1.4, life: 0.9 }); break;
        case 'waveStart': if (ev.flag || ev.boss) { fx.rumble(ev.boss ? 1.6 : 0.7); for (const row of state.rows) fx.dust(L.px(COLS + 0.1), L.py(row), 4, { v: 1.8, size: 1.3, life: 1.3, delay: row * 0.05 }); } break;
        case 'cardPick': for (const r of plants.values()) { r.b.v = -5; fx.comb(L.px(r.vc + 0.5), L.py(r.row) - 50 * u, 40, 72, 10, C.hoeSang, { life: 0.4, delay: r.col * 0.035 }); } break;
        case 'buffalo': { const x = L.px(-0.3), y = L.py(ev.row); fx.jolt(0.5); fx.dust(x, y, 6, { v: 2, size: 1.4 }); break; }
        case 'bolt': { const x = L.px(ev.x), y = L.py(ev.row); sky.bolt(x, y); fx.jolt(0.45); fx.pop(fx.stamp('bang', C.diep, C.hoeSang), x, y - 24 * u, { size: 1.8, life: 0.26 }); fx.ring(x, y, 92 * u, C.hoeSang, { life: 0.4, w: 9, sq: 0.44 }); fx.spray('clod', [C.dat, C.datDam], 5, x, y, { dir: -Math.PI / 2, spread: 2.6, v: [140, 300], floor: y, life: 0.5 }); break; }
        case 'ram': { const x = L.px(-0.3), y = L.py(ev.row); fx.jolt(0.65); fx.rumble(0.5); fx.dust(x, y, 9, { v: 2.2, size: 1.6 }); fx.word('Húc!', L.px(1.2), y - 80 * u, Math.max(22, 40 * u), C.hoeSang); break; }
        case 'breach': case 'lose': fx.breach(); fx.dust(L.px(-0.5), L.py(ev.row ?? 2), 6, { v: 2, size: 1.4 }); break;
      }
    }
  }
  const findPlant = (ev) => { const col = ev.col ?? Math.floor(ev.x); for (const r of plants.values()) if (r.row === ev.row && r.col === col) return r; return null; };

  function muzzle(ev) {
    const sp = PLANT_ART[ev.plant], r = plants.get(ev.uid);
    if (!sp || !r) return;
    const x = L.px(r.vc + 0.5) + ((sp.muzzle?.[0] ?? 100) - sp.anchor[0]) * u, y = L.py(r.row) - (sp.anchor[1] - (sp.muzzle?.[1] ?? 60)) * u;
    const c = { ot: C.hoeSang, bacha: C.diep, tre: C.laSang, mit: C.hoeSang, dua: C.diep, khom: C.hoeSang }[ev.plant] || C.diep;
    if (PLANT[ev.plant].attack === 'lob') { r.b.v = 3.5; return; }
    r.b.kv -= 46 * u;
    fx.comb(x, y, 5, 24, 4, c, { a0: -0.8, a1: 0.8, life: 0.15, w: 4 });
  }

  /** Chiêu ghép tự tung: mưa chua lạnh trút xuống, hoặc măng đâm lên. */
  function cast(ev) {
    const x = L.px(ev.x) + nudge(), y = L.py(ev.row), R = ev.r * L.cellW, r = plants.get(ev.uid);
    if (r) r.b.v = -6;
    if (ev.kind === 'mua') {
      fx.ring(x, y, R, C.bangDam, { life: 0.55, w: 9, sq: 0.46 });
      fx.puff(x, y - 190 * u, 7, C.diep, { c2: C.bangDam, size: 1.5, v: 1.2 });
      for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * R, fy = y + Math.sin(a) * d * 0.46; fx.bit(i % 3 ? fx.stamp('drop', i % 2 ? C.laSang : C.bang, C.diep) : fx.stamp('snow', C.diep), x + Math.cos(a) * d, fy - 190 * u, { vx: 0, vy: 560, g: 300, rot: Math.PI, vr: 0, size: 0.8 + Math.random() * 0.4, life: 0.3 + Math.random() * 0.12, delay: Math.random() * 0.35, floor: fy }); }
    } else {
      fx.jolt(0.3); fx.ring(x, y, R, C.laSang, { life: 0.4, w: 9, sq: 0.46 });
      fx.dust(x, y, 6, { v: 1.8, size: 1.2 });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, d = R * (0.3 + 0.55 * Math.random()), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.46; fx.pop(fx.stamp('thorn', i % 2 ? C.laSang : C.hoe, C.laDam), px, py - 26 * u, { size: 2.6, rot: Math.cos(a) * 0.3, life: 0.42 }); }
      fx.spray('clod', [C.dat, C.datSang], 9, x, y - 6 * u, { c2: C.datDam, dir: -Math.PI / 2, spread: 2.2, v: [180, 380], floor: y, life: 0.6 });
    }
  }

  /** Chanh xịt: vài tia lượn và giọt bay hết tầm. */
  function squirt(ev) {
    const sp = PLANT_ART[ev.plant], r = plants.get(ev.uid);
    if (!sp || !r) return;
    const x = L.px(r.vc + 0.5) + ((sp.muzzle?.[0] ?? 100) - sp.anchor[0]) * u, y0 = L.py(r.row) - (sp.anchor[1] - (sp.muzzle?.[1] ?? 60)) * u;
    const reach = ev.range * L.cellW - (x - L.px(r.vc + 0.5)), fire = ev.plant === 'thanhlong', n = fire ? 8 : ev.rows.length > 1 ? 3 : 5;
    for (const row of ev.rows) {
      const dy = (row - r.row) * L.cellH;
      for (let i = 0; i < n; i++) {
        const T = 0.24 + Math.random() * 0.08, q = 0.45 + 0.55 * ((i + Math.random()) / n);
        if (fire) { fx.bit(fx.stamp('flame', i % 2 ? C.son : C.hoe, C.hoeSang), x, y0, { vx: (reach * q) / T / u, vy: (dy / T) / u + (Math.random() - 0.5) * 120, g: -40, vr: 3, rot: 1.2, size: 0.8 + q * 0.7, life: T * 1.25 }); continue; }
        fx.bit(fx.stamp('drop', i % 2 ? C.laSang : C.hoeSang, C.diep), x, y0, { vx: (reach * q) / T / u, vy: (dy / T) / u + (Math.random() - 0.62) * 170, g: 520, face: true, size: 0.7 + Math.random() * 0.3, life: T, floor: L.py(row) });
      }
    }
    fx.mark((q, k) => { // ba nét khắc cong của tia nước
      q.lineCap = 'round';
      for (const [c, w] of [[INK, 6.5 * u], [fire ? C.hoe : C.laSang, 3 * u]]) {
        q.strokeStyle = c; q.lineWidth = w * (1 - k); q.beginPath();
        for (const row of ev.rows) for (let i = -1; i <= 1; i++) {
          const dy = (row - r.row) * L.cellH, a = k * 0.75, b = Math.min(1, k * 1.3 + 0.3), f = (z) => [x + reach * 0.92 * z, y0 + dy * z + i * 15 * u * z - Math.sin(z * Math.PI) * 12 * u];
          q.moveTo(...f(a)); q.quadraticCurveTo(...f((a + b) / 2), ...f(b));
        }
        q.stroke();
      }
    }, 0.2, false);
  }

  function bossSkill(ev, state) {
    const s = foeSpot(ev), kind = String(ev.kind || '');
    if (kind === 'stomp') {
      fx.jolt(0.85);
      const R = (ev.r || ENEMY.cuachua.skill.stunRange) * L.cellW;
      for (let i = 0; i < 3; i++) fx.ring(s.x, s.floor, R * (0.45 + i * 0.28), i % 2 ? C.diep : C.hoeSang, { life: 0.6, delay: i * 0.09, w: 11, sq: 0.62, lobes: 15 });
      fx.dust(s.x, s.floor, 8, { v: 3, size: 1.6 });
    } else if (kind === 'swoop') { // bổ xuống đúng ô đã đánh dấu
      const x = L.px(ev.x), y = L.py(ev.row);
      fx.jolt(0.75); fx.dust(x, y, 8, { v: 2.4, size: 1.5 }); fx.ring(x, y, 1.1 * L.cellW, C.diep, { life: 0.5, w: 11 });
      fx.pop(fx.stamp('bang', C.son, C.hoeSang), x, y - 40 * u, { size: 1.8, life: 0.3 }); fx.spray('feather', fx.gore('quachua'), 9, x, y - 50 * u, { c2: C.thanSang, v: [120, 320], g: 160, sway: 1.8, life: 1.2 });
    } else if (kind === 'wave') { // Sấu Chúa quẫy đuôi: sóng tràn dọc mọi hàng sông
      fx.jolt(0.9); fx.rumble(0.5);
      for (const b of state?.river?.boats || []) {
        const y = L.py(b.row);
        fx.mark((q, k) => {
          const x = L.px(COLS + 0.6 - k * (COLS + 1.6)), h = L.cellH * 0.8 * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.1)), w = L.cellW * 0.95;
          if (h <= 0) return;
          q.lineJoin = 'round'; q.beginPath(); q.moveTo(x + w * 1.5, y + 8 * u); q.quadraticCurveTo(x + w * 0.5, y - h * 0.3, x + w * 0.35, y - h); q.quadraticCurveTo(x - w * 0.35, y - h * 1.05, x - w * 0.28, y - h * 0.5); q.quadraticCurveTo(x + w * 0.05, y - h * 0.7, x - w * 0.12, y + 8 * u); q.closePath();
          q.fillStyle = C.cham; q.fill(); q.strokeStyle = INK; q.lineWidth = Math.max(2, 5 * u); q.stroke();
          q.strokeStyle = C.diep; q.lineWidth = Math.max(1.5, 4 * u); q.beginPath(); q.moveTo(x + w * 0.8, y - 2 * u); q.quadraticCurveTo(x + w * 0.3, y - h * 0.4, x + w * 0.2, y - h * 0.82); q.stroke();
        }, 0.95, false);
        for (let i = 0; i < COLS; i++) fx.spray('drop', [C.diep, C.bang], 1, L.px(COLS - 0.5 - i), y - 20 * u, { c2: C.bangDam, dir: -Math.PI / 2, spread: 1.6, v: [160, 340], size: 0.8, face: true, floor: y, delay: i * 0.09 });
      }
    } else if (kind === 'charge') { fx.jolt(0.6); fx.rumble(0.5); fx.dust(s.x + 60 * u, s.floor, 7, { v: 2.4, size: 1.6 }); }
    else if (kind === 'dazed') { // húc trúng tường gai
      fx.jolt(1); const x = s.x + s.l * 0.8, y = s.y - s.h * 0.35;
      fx.pop(fx.stamp('bang', C.hoeSang, C.diep), x, y, { size: 2.6, life: 0.4 }); fx.comb(x, y, 50, 160, 14, C.diep, { life: 0.45, w: 10 });
      fx.spray('star', [C.hoeSang, C.diep], 8, x, y, { v: [180, 420], g: 420, size: 1.1, life: 0.9 }); fx.word('Choáng!', s.x, s.y - s.h * 0.9, Math.max(20, 40 * u), C.hoeSang, { life: 1.2 });
    } else if (kind === 'shield') { fx.comb(s.x + s.l * 0.5, s.y - s.h * 0.4, 30, 96, 12, C.sonSang, { life: 0.5, w: 8 }); if (s.r) s.r.b.v = 4; }
    else if (kind === 'bind' || kind === 'bubble') { // Vườn Dữ: tơ trói cây, bọt bọc quái
      const x = L.px(ev.x), y = L.py(ev.row) - 44 * u, c = kind === 'bind' ? C.giay : C.bang;
      fx.ring(x, y, 62 * u, c, { life: 0.5, w: 9, sq: 1 }); fx.comb(x, y, 18, 64, 12, c, { life: 0.4, w: 6 }); fx.word(kind === 'bind' ? 'Trói!' : 'Bọt!', x, y - 46 * u, Math.max(15, 24 * u), c, { life: 0.8 });
    } else if (kind === 'steal') fx.word(`Mất ${ev.n} nắng`, L.px(ev.x), L.py(ev.row) - 120 * u, Math.max(18, 32 * u), C.hoeSang, { life: 1.3 });
    else { // gọi quân
      fx.jolt(0.3); fx.ring(s.x, s.floor, 190 * u, fx.gore(ev.id)[0], { life: 0.55, w: 9 });
      fx.comb(s.x + s.l * 0.3, s.y - s.h * 0.55, 50, 130, 12, C.diep, { life: 0.4, w: 8 });
    }
  }
  function molt(ev) {
    const s = foeSpot(ev);
    if (!s.r) return;
    const e = s.e, p = foePos(e, s.r);
    dying.push({ id: e.id, x: p.x, y: p.y, lift: p.lift, row: e.row + 1, k: p.k, t: 0, at: s.r.at, life: 0.7, mode: 'shed', st: { state: 'stunned', seed: s.r.seed, flags: {} } });
    s.r.b.v = -8; fx.jolt(0.6);
    fx.comb(s.x, s.y - s.h * 0.5, 80, 210, 16, C.laSang, { life: 0.5, w: 10 });
    fx.spray('leaf', [C.laSang, C.hoeSang, C.diep], 16, s.x, s.y - s.h * 0.5, { c2: C.laDam, r: 60, v: [200, 480], g: 360, sway: 1.6, life: 1.1, floor: s.floor });
  }

  // ---- nắng bay về đồng hồ -------------------------------------------------------
  const defaultTarget = () => ({ x: Math.min(40, L.w * 0.08), y: -24 });
  function launch(x, y, amount) {
    const t = sunTarget || defaultTarget(), size = sunSize(amount);
    fx.fly(x, y, t.x, t.y, amount, (q, fx0, fy0, k) => drawSun(q, fx0, fy0, size * k, 1));
  }
  function pickAt(ev) {
    const s = ev.uid ? suns.get(ev.uid) : null;
    const x = s ? s.x : L.px(ev.x ?? 4) + nudge(), y = s ? s.y : L.py(ev.row ?? 2) - 44 * u;
    // Giao diện có thể đã gọi sunFly cho nắng này ngay lúc chạm: không bay hai lần.
    const done = picked.find((q) => q.ui && Math.hypot(q.x - x, q.y - y) < 60 && q.amount === ev.amount);
    if (done) { done.ui = false; return; }
    picked.push({ x, y, amount: ev.amount, t: 0, ui: false });
    launch(x, y, ev.amount);
  }
  /** (px, py) là chỗ nắng được nhặt. Đích bay lấy từ setSunTarget, mặc định góc trái trên. */
  function sunFly(px, py, amount) {
    if (!L) return;
    const dup = picked.find((q) => !q.ui && q.t < 0.25 && Math.hypot(q.x - px, q.y - py) < 60 && q.amount === amount);
    if (dup) { dup.t = 9; return; }
    picked.push({ x: px, y: py, amount, t: 0, ui: true });
    launch(px, py, amount);
  }

  // ---- vẽ từng thứ ------------------------------------------------------------------
  function stampAt(s, x, y, k, a = 1, rot = 0, sx = 1) {
    const co = Math.cos(rot) * k * base[0], si = Math.sin(rot) * k * base[0];
    g.setTransform(co * sx, si * sx, -si, co, x * base[0] + base[2], y * base[0] + base[3]);
    g.globalAlpha = a; g.drawImage(s.img, -s.hw, -s.hh, s.hw * 2, s.hh * 2); g.globalAlpha = 1;
    g.setTransform(base[0], 0, 0, base[0], base[2], base[3]);
  }
  const drawShadow = (x, y, w, a = 1) => { const s = fx.stamp('shadow', 'rgba(42,26,20,.3)'); g.globalAlpha = a; g.drawImage(s.img, x - w * 0.5 + 4 * u, y - w * 0.105, w, w * 0.25); g.globalAlpha = 1; };

  function drawSun(q, x, y, size, a) {
    const s = fx.stamp('halo', C.hoeSang, C.hoeDam), pulse = 1 + 0.06 * Math.sin(clock * 3.4 + x);
    q.save(); q.globalAlpha = a; q.translate(x, y); q.save(); q.rotate(clock * 0.5); q.scale(size * pulse, size * pulse); q.drawImage(s.img, -s.hw, -s.hh, s.hw * 2, s.hh * 2); q.restore(); q.restore();
    bank.draw(q, 'sun', x, y, size, clock, { state: 'idle' }, { alpha: a });
  }

  function drawPlant(p, r, joy) {
    if (!need(p.id)) return;
    const stun = p.stunT > 0, st = r.st || (r.st = { state: 'idle', k: 0, level: 1, branch: null, flags: {}, seed: r.seed });
    st.state = stun ? 'stunned' : p.atkAnim > 0 ? 'attack' : 'idle'; st.k = p.atkAnim > 0 ? p.atkAnim : 0; st.level = p.level; st.branch = p.branch; st.flags.hurt = p.hp < p.maxHp * 0.4;
    const br = Math.sin(clock * 2.1 + r.seed * TAU) * 0.014, gr = r.grow < 1 ? 0.35 + 0.65 * (1 + 1.6 * (r.grow - 1) ** 3 + 0.6 * (r.grow - 1) ** 2) : 1;
    let rot = 0, dy = 0;
    if (r.wig) rot = Math.sin(clock * 34) * 0.06;
    if (st.flags.hurt && !stun) rot += Math.sin(clock * 21 + r.seed * 9) * 0.014;
    if (joy) { const h = Math.abs(Math.sin(clock * 5.2 + p.col * 0.7)); dy = -h * 20 * u; r.b.q += (0.05 - h * 0.08) * 0.2; }
    const o = { sx: gr * (1 - br - r.b.q), sy: gr * (1 + br + r.b.q), rot, tint: null, tintAlpha: 0, base };
    if (r.flash > 0) { o.tint = C.diep; o.tintAlpha = calm ? 0.25 : 0.5; } else if (r.up > 0) { o.tint = C.hoeSang; o.tintAlpha = r.up * 1.3; }
    bank.draw(g, p.id, L.px(pc(p)) + r.b.kx, L.py(p.row) + dy, u, r.at, st, o);
    if (stun) daze(L.px(pc(p)), L.py(p.row) - Math.min(boxOf(p.id).top, 116) * u, r.seed);
    if (p.level > 1) pips(p);
  }
  function pips(p) {
    const x = L.px(pc(p)) - Math.min(44 * u, L.cellW * 0.42), y = L.py(p.row) + 2 * u, k = Math.max(u, 0.62);
    if (p.level === 2) { const s = fx.stamp('pip', C.hoeSang, C.diep); stampAt(s, x, y, k * 1.1); stampAt(s, x + 10 * k, y + 2 * k, k * 1.1); }
    else stampAt(fx.stamp('pipSeal', p.branch === 'b' ? C.cham : C.son, C.diep), x + 3 * k, y, k * 1.12, 1, -0.1);
  }
  function daze(x, y, seed) {
    const s = fx.stamp('star', C.hoeSang);
    for (let i = 0; i < 3; i++) { const a = clock * 4.4 + seed * 6 + (i * TAU) / 3; stampAt(s, x + Math.cos(a) * 26 * u, y + Math.sin(a) * 7 * u, u * (0.62 + 0.16 * Math.sin(a)), 1, a); }
  }

  function drawFoe(e, r) {
    if (!need(e.id)) return;
    const p = foePos(e, r), k = u * p.k, b = boxOf(e.id), y = p.y - p.lift, iced = r.ice === FROZEN;
    const st = r.st || (r.st = { state: 'walk', k: 0, flags: {}, seed: r.seed, level: 1 });
    if (!iced) { st.state = r.ice === ROOTED && e.st === 'stunned' ? 'walk' : e.st; st.k = e.stDur > 0 && st.state !== 'walk' ? clamp(e.stT / e.stDur) : 0; }
    st.flags.shield = e.shield + e.shell > 0; st.flags.hurt = e.hp < e.maxHp * 0.4; st.flags.charging = e.st === 'charge';
    const o = { sx: 1 - r.b.q * (e.boss ? 0.4 : 1), sy: 1 + r.b.q * (e.boss ? 0.4 : 1), flip: e.face === 1, tint: null, tintAlpha: 0, rot: 0, base };
    if (r.flash > 0) { o.tint = C.diep; o.tintAlpha = (e.boss ? 0.34 : 0.58) * (calm ? 0.5 : 1); }
    else if (iced) { o.tint = C.chamSang; o.tintAlpha = 0.36; }
    else if (e.burnT > 0) { o.tint = C.sonDam; o.tintAlpha = 0.2 + 0.1 * Math.sin(clock * 16 + r.seed * 9); }
    else if (e.slowT > 0) { o.tint = C.chamSang; o.tintAlpha = e.boss ? 0.1 : 0.08 + e.slow * 0.3; }
    else if (e.vulnT > 0) { o.tint = C.laSang; o.tintAlpha = 0.24; }
    const x = p.x + r.b.kx;
    if (e.st === 'charge' && !iced) { const s = fx.stamp('tailWind', C.diep, 'rgba(42,26,20,.5)'); stampAt(s, x + b.r * k + 30 * k, y - b.top * k * 0.45, k * 1.2, 0.9, 0, -1); }
    const wet = !e.boss && r.sink > 1; // lội sông: cắt phần dưới mặt nước
    if (wet) { g.save(); g.beginPath(); g.rect(x - 200 * u, p.y - 400 * u, 400 * u, 400 * u); g.clip(); }
    bank.draw(g, e.id, x, y, k, r.at, st, o);
    if (wet) { g.restore(); ripple(x + ((b.l + b.r) / 2) * k, p.y, (b.r - b.l) * k * (e.under ? 0.36 : 0.5), r.seed); }
    if (e.burnT > 0 && !iced) flames(x, y, b, k, r.seed, Math.min(1, e.burnT * 3));
    if (iced) { const s = fx.stamp('ice', C.bang, C.diep), w = (b.r - b.l) * k, h = b.top * k; g.save(); g.translate(x + ((b.l + b.r) / 2) * k, y - 22 * k); g.scale((w * 1.12) / 116, (58 * k) / 98); g.drawImage(s.img, -s.hw, -s.hh, s.hw * 2, s.hh * 2); g.restore(); }
    else if (e.slowT > 0 && !e.air && !e.boss && e.slow >= 0.4) { const s = fx.stamp('snowcap', C.diep, C.bangDam); stampAt(s, x + ((b.l + b.r) / 2) * k, p.y - 1 * u, k * Math.min(1.2, (b.r - b.l) / 88)); }
    else if (r.ice === ROOTED) { const s = fx.stamp('leaf', C.laSang, C.laDam); for (let i = -1; i <= 1; i++) stampAt(s, x + i * 24 * k, p.y - 5 * u, k * 1.3, 1, -1.2 + i * 0.7 + Math.sin(clock * 9 + i) * 0.08); }
    if (e.stunT > 0 && r.ice === DAZED) daze(x + b.l * k * 0.35, y - b.top * k * 0.98, r.seed);
  }
  /** Vệt nước quanh chỗ quái lội. */
  function ripple(x, y, w, seed) {
    const q = 1 + 0.08 * Math.sin(clock * 5 + seed * 9);
    g.lineCap = 'round';
    for (const [c, lw] of [[INK, 5 * u], [C.bang, 2.6 * u]]) {
      g.strokeStyle = c; g.lineWidth = Math.max(lw, c === INK ? 2 : 1); g.beginPath();
      g.moveTo(x + Math.cos(0.15) * w * q, y + 1); g.ellipse(x, y, w * q, w * 0.2, 0, 0.15, Math.PI - 0.15);
      g.moveTo(x + w * 1.3 * q, y + 3 * u); g.lineTo(x + w * 1.55 * q, y + 3 * u); g.moveTo(x - w * 1.3 * q, y + 3 * u); g.lineTo(x - w * 1.5 * q, y + 3 * u); g.stroke();
    }
  }
  function drawPhao(p) {
    const id = p.on ? 'day-phao' : 'neu';
    if (need(id)) bank.draw(g, id, L.px(p.x) + nudge(), L.py(p.row) + 3 * u, u * 0.86, clock, { state: 'idle', seed: p.row * 0.23 }, { base });
  }
  /** Tết: cánh mai rơi lác đác, đêm giao thừa thì có pháo hoa trên trời. */
  function festive(state, dt) {
    if (dt <= 0) return;
    if (Math.random() < dt * (calm ? 0.3 : 1.5)) fx.bit(fx.stamp('petal', C.hoeSang, C.hoeDam), Math.random() * L.w, -12, { g: 14, vy: 46, vx: -16, drag: 0.2, sway: 1.6, life: 6, size: 0.75, vr: 1.6 });
    if (state.def.tet.sky && !calm && Math.random() < dt * 0.55) firework();
  }
  /** Trung Thu, mùa hè: hoa giấy theo con lân, diều lượn trên trời hoặc đang quắp quái. */
  function feast(state, dt) {
    const l = state.fest.lan;
    if (l && dt > 0 && Math.random() < dt * (calm ? 4 : 16)) fx.bit(fx.stamp(Math.random() < 0.5 ? 'petal' : 'paper', [C.son, C.hoeSang, C.laSang][(Math.random() * 3) | 0], C.diep), L.px(l.x) - 50 * u, L.py(l.row) - 90 * u * Math.random(), { g: 120, vy: -60, vx: -60, drag: 0.8, sway: 1, life: 1.4, size: 0.8, vr: 5 });
  }
  function drawKite(state) {
    const k = state.fest?.dieu;
    if (!k || !need('dieu')) return;
    const e = k.uid && state.enemies.find((q) => q.uid === k.uid), r = e && foes.get(e.uid);
    if (e && r) {
      const p = foePos(e, r), top = p.y - p.lift - 96 * u, down = clamp(k.t / 0.25);
      g.strokeStyle = INK; g.lineWidth = Math.max(1.5, 3 * u); g.beginPath(); g.moveTo(p.x, top + 26 * u); g.lineTo(p.x, top - 40 * u * down); g.stroke();
      bank.draw(g, 'dieu', p.x, top - 46 * u - (1 - down) * 120 * u, 0.85 * u, clock, {}, { base, rot: 0.12 * Math.sin(clock * 5) });
    } else bank.draw(g, 'dieu', L.w * (0.62 + 0.12 * Math.sin(clock * 0.5)), Math.max(34 * u, L.y0 * 0.42) + 9 * u * Math.sin(clock * 1.3), 0.6 * u, clock, {}, { base, rot: 0.16 * Math.sin(clock * 0.9) });
  }
  /** Vệt sáng của đèn kéo quân trên hàng đang được soi, mờ dần lúc sang hàng khác. */
  function paintBeam(d) {
    const y = L.y0 + d.row * L.cellH, w = L.px(COLS) - L.px(0), x = L.px(0), k = Math.min(1, d.t / 0.3, (5 - d.t) / 0.3 + 0.15);
    g.save(); g.globalAlpha = 0.34 * Math.max(0, k); g.fillStyle = C.hoeSang; g.fillRect(x, y + 3 * u, w, L.cellH - 6 * u);
    g.globalAlpha = 0.3 * Math.max(0, k); g.fillStyle = C.datDam;
    for (let i = 0; i < 4; i++) { const px = x + ((i / 4 + clock * 0.05) % 1) * w, py = y + L.cellH * 0.62; g.beginPath(); g.ellipse(px, py, 20 * u, 8 * u, 0, 0, TAU); g.ellipse(px + 21 * u, py - 11 * u, 9 * u, 6 * u, -0.6, 0, TAU); g.fill(); g.fillRect(px - 15 * u, py, 4 * u, 17 * u); g.fillRect(px + 10 * u, py, 4 * u, 17 * u); }
    g.restore();
  }
  function firework() {
    const x = L.w * (0.1 + 0.8 * Math.random()), y = L.y0 * (0.25 + 0.4 * Math.random()), c = [C.son, C.hoeSang, C.hongSang, C.laSang, C.bang][(Math.random() * 5) | 0];
    fx.comb(x, y, 5, 34, 12, c, { life: 0.75, w: 4 }); fx.comb(x, y, 3, 18, 8, C.diep, { life: 0.5, w: 3, delay: 0.1 });
  }
  function popPhao(ev) {
    const x = L.px(ev.x) + nudge(), y = L.py(ev.row);
    fx.boom(x + 14 * u, y - 46 * u, ev.r * L.cellW, y);
    for (let i = 0; i < 4; i++) fx.comb(x + (6 + (i % 2) * 22) * u, y - (92 - i * 20) * u, 6, 30, 7, i % 2 ? C.hoeSang : C.son, { life: 0.24, delay: 0.06 + i * 0.07, w: 4 });
  }
  const boatFit = () => Math.min(1.15, (L.cellW * 1.04) / (150 * u));
  function drawBoat(q) {
    const x = L.px(q.c + 0.5), y = L.py(q.row) + Math.sin(clock * 1.9 + q.i * 0.9) * 1.6 * u;
    bank.draw(g, 'ghe', x, y, u, 0, { state: 'idle' }, { sx: boatFit(), sy: 1, rot: Math.sin(clock * 1.5 + q.i) * 0.012, base });
  }
  /** Sắp trôi: mũi tên nước chạy trước đầu dãy ghe để kịp tính. */
  function paintFlow(state) {
    const r = state.river, k = clamp(1 - r.t / 3.2);
    if (k <= 0 || state.status !== 'play') return;
    for (const b of r.boats) {
      const dir = b.off + b.dir > b.swing || b.off + b.dir < 0 ? -b.dir : b.dir, h = L.cellH * 0.13, y = L.y0 + (b.row + 0.5) * L.cellH;
      g.save(); g.lineCap = g.lineJoin = 'round'; g.globalAlpha = 0.35 + 0.65 * k; g.beginPath();
      for (const c of b.cols) if (!b.cols.includes(c + dir)) for (let i = 0; i < 2; i++) { const x = L.px(c + 0.5 + dir * (0.72 + i * 0.22 + 0.1 * ((clock * 2) % 1))); g.moveTo(x - dir * h, y - h); g.lineTo(x, y); g.lineTo(x - dir * h, y + h); }
      g.strokeStyle = INK; g.lineWidth = Math.max(3.5, 9 * u); g.stroke(); g.strokeStyle = C.hoeSang; g.lineWidth = Math.max(1.8, 4.5 * u); g.stroke(); g.restore();
    }
  }
  function flames(x, y, b, k, seed, a) {
    const s = fx.stamp('flame', C.son, C.hoeSang), t = fx.stamp('flame', C.hoe, C.diep), w = (b.r - b.l) * k;
    for (let i = 0; i < 3; i++) {
      const f = Math.sin(clock * 15 + i * 2.1 + seed * 9), q = k * (i === 1 ? 1 : 0.78) * a * Math.min(1.5, w / (110 * u));
      g.save(); g.translate(x + (b.l + (b.r - b.l) * (0.56 + i * 0.19)) * k, y + (i === 1 ? -b.top * 0.34 * k : 3 * u)); g.rotate(f * 0.08); g.scale(q * (1 - f * 0.1), q * (1 + f * 0.2));
      const z = i === 1 ? t : s; g.drawImage(z.img, -z.hw, -z.hh * 2 + 4, z.hw * 2, z.hh * 2); g.restore();
    }
  }

  function drawCorpse(d, dt) {
    if (!bank.has(d.id)) return;
    if (d.mode === 'shed') { // lớp da cũ bay lên rồi mờ
      const k = d.t / d.life; bank.draw(g, d.id, d.x + k * 40 * u, d.y - d.lift - out(k) * 70 * u, u * d.k * (1 + k * 0.12), d.at, d.st, { alpha: 1 - k, tint: C.diep, tintAlpha: 0.85, rot: k * 0.2, base }); return;
    }
    const o = corpse(d, dt);
    if (d.done && d.mode !== 'fling') return;
    bank.draw(g, d.id, d.x + o.dx, d.y - (d.lift || 0) + o.dy, u * d.k, d.at + (d.mode === 'boss' ? d.t : 0), d.st, { sx: o.sx, sy: o.sy, rot: o.rot, tint: o.tint, tintAlpha: o.a, base });
  }

  // ---- đạn --------------------------------------------------------------------
  const TAIL = { ot: ['tailFire', C.son, C.hoeSang], bacha: ['tailCold', C.diep, C.bangDam], tre: ['tailWind', C.diep, 'rgba(42,26,20,.45)'] };
  const GLOW = { ot: [C.hoeSang, C.son], bacha: [C.diep, C.chamSang], tre: [C.laSang, C.la] };
  function shotId(s) {
    const base = `${s.kind}-${s.art}`;
    return s.branch && ITEM_ART[`${base}-${s.branch}`] ? `${base}-${s.branch}` : base;
  }
  const muzzleH = (id) => { const sp = PLANT_ART[id] || ENEMY_ART[id]; return sp ? (sp.anchor[1] - (sp.muzzle?.[1] ?? 62)) * u : 58 * u; };
  function lobPos(s, k) {
    const mini = s.mini, h0 = mini ? 12 * u : muzzleH(s.art), h1 = 34 * u, y0 = L.py(s.row);
    const top = Math.min(y0 - h0 - 8, (mini ? 0.55 : 0.95 + 0.06 * Math.abs(s.x1 - s.x0)) * Math.max(L.cellH, 90 * u));
    const x0 = L.px(s.x0) + (mini ? nudge() : 0), x1 = L.px(s.x1) + nudge();
    return { x: x0 + (x1 - x0) * k, h: h0 + (h1 - h0) * k + 4 * k * (1 - k) * top, y0 };
  }
  function fizzle(s) {
    const lob = s.kind === 'lob' && lobPos(s, clamp(s.t / s.dur)), x = lob ? lob.x : L.px(s.x), y = lob ? lob.y0 - lob.h : L.py(s.row) - 52 * u;
    fx.puff(x, y, 3, C.diep, { size: 0.55 }); fx.comb(x, y, 8, 26, 7, C.hoeSang, { life: 0.25 });
  }
  function drawShot(s, r) {
    const id = shotId(s), up = 1 + 0.12 * ((s.level || 1) - 1);
    if (s.kind === 'lob') {
      const k = clamp(s.t / s.dur), p = lobPos(s, k), sz = u * (s.mini ? 0.6 : 1.08 * up);
      const dot = fx.stamp('seed', s.art === 'dua' ? C.diep : C.hoeSang);
      for (let i = 1; i <= 4; i++) { const q = k - i * 0.055; if (q <= 0) break; const b = lobPos(s, q); stampAt(dot, b.x, b.y0 - b.h, u * (1.15 - i * 0.2) * (s.mini ? 0.7 : 1)); }
      bank.draw(g, id, p.x, p.y0 - p.h, sz, clock, { state: 'idle', level: s.level, branch: s.branch }, { rot: k * (s.art === 'dua' ? 5.2 : 7), base });
      return;
    }
    const e = out(clamp(r.t / 0.22)), row = r.row0 + (s.row - r.row0) * e;
    const x = L.px(s.x) + (s.kind === 'spit' ? nudge() * clamp((s.x - s.x0 + 1)) : nudge() * clamp((s.x - r.x) / 1.2));
    // Nòng mỗi cây cao thấp khác nhau; đạn lượn về ngang thân quái trong khoảng một ô.
    const h0 = muzzleH(s.art), h1 = s.kind === 'lance' ? 46 * u : 52 * u, z = clamp(Math.abs(s.x - r.x) / 1.1), y = L.py(row) - h0 + (h0 - h1) * z * z * (3 - 2 * z);
    const tilt = z < 1 && s.kind !== 'spit' ? Math.atan2((h0 - h1) * 6 * z * (1 - z) + (s.row - r.row0) * L.cellH * (1 - e) * 1.2, 1.1 * L.cellW) : 0;
    // Đạn của cây đang ghép có quầng sáng phía sau
    if (s.mix) stampAt(fx.stamp('halo', ...(GLOW[s.art] || [C.hoeSang, C.hoe])), x, y, u * (0.62 + 0.06 * Math.sin(clock * 22 + s.uid)), 0.85, clock * 3);
    if (s.art === 'khom') { // xoay tít, kéo bóng mờ phía sau
      const back = s.ret ? 1 : -1, spin = (clock * 15 + s.uid) * -back, st = { state: 'idle', level: s.level, branch: s.branch }, sz = u * up * (s.branch === 'b' ? 1.25 : 1);
      for (let i = 2; i >= 1; i--) bank.draw(g, id, x + back * i * 17 * u, y, sz * (1 - i * 0.1), 0, st, { rot: spin + back * i * 0.5, alpha: 0.42 - i * 0.12, base });
      bank.draw(g, id, x, y, sz, 0, st, { rot: spin, base });
      return;
    }
    const t = TAIL[s.art];
    if (t && s.kind !== 'spit') {
      const st = fx.stamp(...t), run = Math.min(1, Math.max(0, L.px(s.x) - L.px(r.x)) / (st.hw * 2 * u)), lance = s.kind === 'lance';
      if (run > 0.12) { g.save(); g.translate(x, y); g.rotate(tilt); g.translate((lance ? -40 : -8) * u, 0); g.scale(u * run * up, u * up * (lance ? 1 : 1 + 0.12 * Math.sin(clock * 40 + s.uid))); g.drawImage(st.img, -st.hw * 2, -st.hh, st.hw * 2, st.hh * 2); g.restore(); }
    }
    bank.draw(g, id, x, y, u * up * (s.kind === 'spit' ? 0.95 : 1.05), clock + s.uid, { state: 'idle', level: s.level, branch: s.branch, seed: seedOf(s.uid) }, { rot: tilt, base });
    if (s.freeze && s.kind === 'shot') stampAt(fx.stamp('snow', C.diep), x, y, u * 1.7, 0.95, clock * 3);
  }

  // ---- trên mặt đất ---------------------------------------------------------------
  function paintWarn(w) {
    const k = clamp(w.t / w.dur), beat = 0.55 + 0.45 * Math.sin(k * k * 46), y = L.py(w.row);
    if (w.kind === 'swoop' && w.col != null) {
      const x = L.px(w.col + 0.5 + shift(w.row)), rad = (1.75 - 0.85 * out(k)) * Math.max(58 * u, L.cellW * 0.5), sq = 0.46;
      tile(tiles.bad, w.row, w.col, 0.35 + 0.5 * beat);
      g.save(); g.translate(x, y - 4 * u);
      g.globalAlpha = 0.24 + 0.34 * k; g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, 60 * u * (0.35 + 0.75 * k), 60 * u * (0.35 + 0.75 * k) * 0.34, 0, 0, TAU); g.fill();
      g.globalAlpha = 0.55 + 0.45 * beat; g.lineCap = 'round';
      for (const [c, lw] of [[INK, 11 * u], [C.son, 6 * u]]) {
        g.strokeStyle = c; g.lineWidth = lw; g.beginPath();
        for (let i = 0; i < 4; i++) { const a = clock * 0.9 + (i * TAU) / 4; g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad * sq); g.ellipse(0, 0, rad, rad * sq, 0, a, a + 1.05); }
        for (let i = 0; i < 4; i++) { const a = clock * 0.9 + ((i + 0.83) * TAU) / 4; g.moveTo(Math.cos(a) * rad * 1.08, Math.sin(a) * rad * sq * 1.08); g.lineTo(Math.cos(a) * rad * 0.74, Math.sin(a) * rad * sq * 0.74); }
        g.stroke();
      }
      g.restore();
      return;
    }
    // Lao: dải đỏ dọc hàng, mũi răng lược chạy sang trái.
    const y0 = L.y0 + w.row * L.cellH, h = L.cellH, x0 = Math.max(0, L.x0 - L.cellW * 0.5), x1 = L.w, m = h * 0.12;
    g.save();
    g.beginPath(); g.rect(x0, y0 + m, x1 - x0, h - m * 2); g.clip();
    g.globalAlpha = 0.2 + 0.26 * beat * (0.4 + 0.6 * k); g.fillStyle = C.son; g.fillRect(x0, y0, x1 - x0, h);
    g.globalAlpha = 0.65 + 0.35 * beat; g.lineCap = g.lineJoin = 'round';
    const step = Math.max(40, 66 * u), off = (clock * (60 + 150 * k) * Math.max(0.6, u)) % step;
    g.beginPath();
    for (let x = x1 + step - off; x > x0 - step; x -= step) { g.moveTo(x + h * 0.2, y0 + h * 0.24); g.lineTo(x, y0 + h * 0.5); g.lineTo(x + h * 0.2, y0 + h * 0.76); }
    g.strokeStyle = INK; g.lineWidth = 11 * u; g.stroke(); g.strokeStyle = C.sonSang; g.lineWidth = 5.5 * u; g.stroke();
    g.restore();
    g.globalAlpha = 0.6 + 0.4 * beat; g.fillStyle = C.sonDam; g.fillRect(x0, y0 + m - 1.5 * u, x1 - x0, 3 * u); g.fillRect(x0, y0 + h - m - 1.5 * u, x1 - x0, 3 * u); g.globalAlpha = 1;
  }

  const tile = (c, row, col, a = 1) => { g.globalAlpha = a; g.drawImage(c, L.x0 + col * L.cellW, L.y0 + row * L.cellH, L.cellW, L.cellH); g.globalAlpha = 1; };

  /** Tầm với của cây khi đặt hoặc đang chọn: ô phía trước hoặc ô xung quanh. */
  function paintReach(attack, st, row, col, rows, a) {
    const chev = fx.stamp('chev', C.hoeSang), sun = fx.stamp('aura', C.hoeSang);
    const lane = (r, n) => { for (let c = col + 1; c <= Math.min(COLS - 1, col + n); c++) { tile(tiles.reach, r, c, a); const w = 0.5 + 0.5 * Math.sin(clock * 6 - c * 1.1); stampAt(chev, L.px(c + 0.5), L.y0 + (r + 0.5) * L.cellH, Math.max(u * 1.25, 0.6), a * (0.4 + 0.6 * w)); } };
    if (st.range) for (let r = row - (st.lanes || 0); r <= row + (st.lanes || 0); r++) if (rows.includes(r)) lane(r, attack === 'spray' ? Math.ceil(st.range - 0.2) : st.range);
    if (st.auraRadius) for (const r of rows) for (let c = 0; c < COLS; c++) if ((r !== row || c !== col) && Math.abs(r - row) <= st.auraRadius && Math.abs(c - col) <= st.auraRadius) { tile(tiles.reach, r, c, a); stampAt(sun, L.px(c + 0.5), L.y0 + (r + 0.5) * L.cellH, Math.max(u * 1.25, 0.6), a * (0.72 + 0.28 * Math.sin(clock * 4)), clock * 0.4); }
  }

  /** Nút thắt lá: dấu của chiêu ghép. */
  const knot = (x, y, k = 1) => stampAt(fx.stamp('knot', C.laSang, C.hoeSang), x, y, Math.max(u, 0.55) * k);
  function drawLinks(state) {
    for (const { a, b } of linksOf(state.plants)) {
      const same = a.row === b.row, x = L.px((pc(a) + pc(b)) / 2), y = (L.py(a.row) + L.py(b.row)) / 2;
      knot(x, same ? y - 4 * u : y - L.cellH * 0.5 + 8 * u, 0.8 + 0.05 * Math.sin(clock * 3 + a.uid));
    }
  }

  /** Ô đặt được hay không, bỏ qua chuyện thiếu nắng hoặc hạt đang hồi. */
  function cellOpen(state, slot, row, col) {
    const r = canPlace(state, slot, row, col);
    if (r && (r.ok || (r.reason !== 'nang' && r.reason !== 'hoi'))) return r.ok;
    if (state.raid) return r.reason === 'nang' || r.reason === 'hoi';
    if (!state.rows.includes(row) || state.plants.some((p) => p.row === row && p.col === col)) return false;
    if ((state.def?.blocked || []).some(([a, b]) => a === row && b === col)) return false;
    if (riverRow(state, row)) return boatAt(state, row, col);
    return !isWater(state, row, col) || !!PLANT[state.slots[slot]?.id]?.waterOk;
  }
  /** Chọn hàng để húc: mọi hàng có vệt mờ, hàng đang nhắm sáng hẳn, mũi tên chạy về phía quái. */
  function paintLane(row, on) {
    const x = L.px(0), y = L.y0 + row * L.cellH, w = L.cellW * COLS, m = L.cellH * 0.1;
    g.save(); g.globalAlpha = on ? 0.62 : 0.24; g.fillStyle = on ? C.hoe : C.hoeSang; g.fillRect(x, y + m, w, L.cellH - m * 2);
    g.globalAlpha = on ? 1 : 0.5; g.strokeStyle = on ? C.son : C.diep; g.lineWidth = Math.max(2.4, 6 * u); g.lineCap = g.lineJoin = 'round'; g.beginPath();
    const h = L.cellH * 0.17, step = L.cellW * 1.5, go = ((clock * (on ? 1.5 : 0.5)) % 1) * step, cy = y + L.cellH / 2;
    for (let k = x + go; k < x + w - h; k += step) { g.moveTo(k, cy - h); g.lineTo(k + h, cy); g.lineTo(k, cy + h); }
    g.stroke(); g.restore();
  }
  /** Làm quái: vạch rào để biết thả từ đâu, hàng đã phá thì in dấu chân đi vào nhà. */
  function paintRaid(state) {
    const x = L.px(RAID.line), top = L.y0 + state.rows[0] * L.cellH, h = state.rows.length * L.cellH;
    g.save(); g.lineCap = 'round'; g.setLineDash([L.cellH * 0.2, L.cellH * 0.17]);
    for (const [c, w] of [[INK, 10 * u], [C.son, 5.5 * u]]) { g.strokeStyle = c; g.lineWidth = Math.max(w, c === INK ? 4 : 2); g.beginPath(); g.moveTo(x, top + 6 * u); g.lineTo(x, top + h - 6 * u); g.stroke(); }
    g.setLineDash([]); g.globalAlpha = 0.5; g.fillStyle = C.datDam || INK;
    for (const row of state.raid.done) for (let i = 0; i < COLS * 2; i++) { const y = L.y0 + (row + 0.5) * L.cellH + (i % 2 ? 1 : -1) * L.cellH * 0.13; g.beginPath(); g.ellipse(L.px(COLS - 0.3 - i * 0.5), y, L.cellW * 0.1, L.cellH * 0.055, 0, 0, TAU); g.fill(); }
    g.restore();
  }
  function paintHints(state, ui) {
    if (state.raid) paintRaid(state);
    for (const r of plants.values()) r.wig = false;
    const slot = ui.slot != null ? state.slots[ui.slot] : null, hv = ui.hover;
    if (slot) {
      const a = 0.62 + 0.2 * Math.sin(clock * 3.2);
      for (const row of state.rows) for (let c = 0; c < COLS; c++) if (!(hv && hv.row === row && hv.col === c) && cellOpen(state, ui.slot, row, c)) tile(tiles.ok, row, c, a);
      if (hv) { const ok = cellOpen(state, ui.slot, hv.row, hv.col); if (ok && !slot.foe) paintReach(PLANT[slot.id].attack, PLANT[slot.id].stats, hv.row, hv.col, state.rows, 0.85); tile(ok ? tiles.on : tiles.bad, hv.row, hv.col); }
    } else if (ui.ram) { for (const row of state.rows) paintLane(row, hv?.row === row ? 1 : 0); } else if (ui.shovel && hv) { const r = findPlant(hv); if (r) { r.wig = true; tile(tiles.sell, hv.row, hv.col); } }
    if (slot && !slot.foe && ui.known) { // ô nào đặt xuống là ra chiêu ghép đã biết thì cắm dấu
      for (const p of state.plants) if (ui.known.includes(comboOf(slot.id, p.id)?.id)) for (const [r, c] of [[p.row, p.col - 1], [p.row, p.col + 1], [p.row - 1, p.col], [p.row + 1, p.col]]) if (c >= 0 && c < COLS && cellOpen(state, ui.slot, r, c)) knot(L.px(c + 0.5), L.y0 + (r + 0.5) * L.cellH, 1.25 + 0.12 * Math.sin(clock * 5));
    }
    const f = ui.focus != null && plants.get(ui.focus);
    if (f) {
      const p = f.last, st = effective(state, p);
      if (!slot) paintReach(PLANT[p.id].attack, st, p.row, p.col, state.rows, 0.8);
      tile(tiles.on, p.row, p.col, 0.9);
      const x = L.px(pc(p)), y = L.py(p.row), R0 = Math.max(56 * u, L.cellW * 0.5) * (1 + 0.03 * Math.sin(clock * 5));
      g.save(); g.lineCap = 'round';
      g.globalAlpha = 0.42; g.fillStyle = C.hoeSang; g.beginPath(); g.ellipse(x, y, R0, R0 * 0.36, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
      for (const [c, lw] of [[INK, 9 * u], [C.hoeSang, 4.6 * u]]) { g.strokeStyle = c; g.lineWidth = Math.max(lw, c === INK ? 3 : 1.5); g.beginPath(); for (let i = 0; i < 6; i++) { const q = clock * 0.8 + (i * TAU) / 6; g.moveTo(x + Math.cos(q) * R0, y + Math.sin(q) * R0 * 0.36); g.ellipse(x, y, R0, R0 * 0.36, 0, q, q + 0.72); } g.stroke(); }
      g.restore();
    }
  }
  /** Bóng cây sắp trồng: gộp các lớp thành một ảnh trước để trong suốt đều. */
  function ghostOf(id) {
    let q = ghosts.get(id);
    if (!q) {
      const s = spriteOf(id), pad = 10, c = document.createElement('canvas'), k = u * L.dpr;
      c.width = Math.ceil((s.w + pad * 2) * k); c.height = Math.ceil((s.h + pad * 2) * k);
      bank.draw(c.getContext('2d'), id, (s.anchor[0] + pad) * k, (s.anchor[1] + pad) * k, k, 0.2, {});
      ghosts.set(id, (q = { c, w: c.width / L.dpr, h: c.height / L.dpr, ax: (s.anchor[0] + pad) * u, ay: (s.anchor[1] + pad) * u }));
    }
    return q;
  }
  function paintCursor(state, ui) {
    const hv = ui.hover;
    if (!hv) return;
    const x = L.px(hv.col + 0.5), y = L.py(hv.row), slot = ui.slot != null ? state.slots[ui.slot] : null;
    if (slot && need(slot.id)) {
      const ok = cellOpen(state, ui.slot, hv.row, hv.col), q = ghostOf(slot.id), lift = ok ? (5 + 3 * Math.sin(clock * 5)) * u : 0;
      if (ok) drawShadow(x, y, 78 * u, 0.8);
      g.globalAlpha = ok ? 0.78 : 0.38; g.drawImage(q.c, x - q.ax, y - q.ay - lift, q.w, q.h); g.globalAlpha = 1;
      if (!ok) stampAt(fx.stamp('cross', C.son), x, y - 44 * u, Math.max(u, 0.6), 1, 0);
    } else if (ui.shovel) {
      const dig = Math.sin(clock * 6), s = fx.stamp('shovel', C.chamSang), on = !!findPlant(hv);
      stampAt(s, x + 34 * u, y - (52 + (on ? dig * 7 : 0)) * u, Math.max(u, 0.55), on ? 1 : 0.7, 0.55 + (on ? dig * 0.06 : 0));
    }
  }

  function bar(x, y, w, h, k, color, extra, extraColor) {
    const m = Math.max(1, 1.7 * u);
    g.fillStyle = INK; g.fillRect(x - w / 2 - m, y - m, w + m * 2, h + m * 2);
    g.fillStyle = 'rgba(255,248,231,.32)'; g.fillRect(x - w / 2, y, w, h);
    g.fillStyle = color; g.fillRect(x - w / 2, y, w * clamp(k), h);
    if (extra > 0) { const h2 = h * 0.8; g.fillStyle = INK; g.fillRect(x - w / 2 - m, y - h2 - m * 2, w + m * 2, h2 + m * 2); g.fillStyle = extraColor; g.fillRect(x - w / 2, y - h2 - m, w * clamp(extra), h2); }
  }
  function bars(state) {
    const h = Math.max(2.6, 5 * u);
    for (const p of state.plants) if (p.hp < p.maxHp - 0.5 && PLANT[p.id].attack !== 'trap') { const k = p.hp / p.maxHp; bar(L.px(pc(p)), L.py(p.row) + 7 * u, 62 * u, h, k, k > 0.5 ? C.laSang : k > 0.25 ? C.hoe : C.son); }
    for (const e of state.enemies) {
      if (e.boss) continue;
      const armor = e.maxShield + e.maxShell > 0 ? (e.shield + e.shell) / (e.maxShield + e.maxShell) : 0;
      if (e.hp >= e.maxHp - 0.5 && !(armor > 0 && armor < 1)) continue;
      const r = foes.get(e.uid); if (!r) continue;
      const p = foePos(e, r), b = boxOf(e.id);
      bar(p.x + r.b.kx + ((b.l + b.r) / 2) * u * 0.6, p.y - p.lift - (b.top + 9) * u, 54 * u, h, e.hp / e.maxHp, C.son, armor, C.chamSang);
    }
  }

  // ---- khung hình -----------------------------------------------------------------
  const COW_X = -0.46;
  function cows(state, dt) {
    for (const b of state.buffalo) {
      if (b.st === 'none') continue;
      let r = herd.get(b.row);
      if (!r) herd.set(b.row, (r = { st: b.st, at: Math.random() * 5, run: 0, back: 1, dust: 0 }));
      if (r.st !== b.st) { if (b.st === 'ready') r.back = 0; r.st = b.st; }
      r.at += dt; r.back = Math.min(1, r.back + dt / 0.7);
      r.run = b.st === 'run' ? Math.min(1, r.run + dt / 0.22) : 0;
      if (b.st === 'gone') continue;
      const rest = L.portrait ? 0.62 : 0.72, k = u * (rest + (0.98 - rest) * r.run), y = L.py(b.row) + 2 * u;
      const x = b.st === 'run' ? L.px(Math.max(b.x, COW_X)) : L.px(COW_X) - (1 - out(r.back)) * 1.2 * L.cellW;
      if (b.st === 'run' && dt > 0 && (r.dust -= dt) < 0) { r.dust = 0.045; fx.dust(x - 60 * k, y, 1, { v: 1.5, size: 1.25 }); fx.rumble(0.1); }
      push(b.row * 10 + (b.st === 'run' ? 5 : 1), 4, { x, y, k, run: b.st === 'run' }, r);
    }
  }
  /** Con vật dắt theo: nằm góc dưới bên trái, tới lượt thì chạy ra rồi chạy về. */
  let petT = 0;
  function petAt(state, dt) {
    const p = state.pet;
    if (!p) return;
    petT += dt;
    const a = p.act, x0 = L.px(PET_HOME.x), y0 = L.y0 + (PET_HOME.row + 0.36) * L.cellH, k = u * (L.portrait ? 0.62 : 0.7);
    if (!a) { push(PET_HOME.row * 10 + 6, 6, { id: p.id, x: x0, y: y0, k, state: 'idle', q: 0, sx: 1 }, null); return; }
    const x1 = L.px(a.x) - (p.id === 'ga' ? 20 : 74) * k, y1 = L.py(a.row), go = clamp(a.t / PET_ACT.hit), home = clamp((a.t - PET_ACT.hit - 0.18) / (PET_ACT.end - PET_ACT.hit - 0.18)), w = home > 0 ? 1 - home : go;
    const e = w * w * (3 - 2 * w), hit = go >= 1 && home <= 0, row = home > 0 || go < 1 ? 9 : a.row;
    push(row * 10 + 8, 6, { id: p.id, x: x0 + (x1 - x0) * e, y: y0 + (y1 - y0) * e - Math.sin(w * Math.PI) * 26 * u, k, state: hit ? 'attack' : 'walk', q: hit ? (a.t - PET_ACT.hit) / 0.18 : 0, sx: home > 0 ? -1 : 1 }, null);
  }
  function drawPet(q) {
    if (!need(q.id)) return;
    drawShadow(q.x, q.y, 62 * u, 0.9);
    bank.draw(g, q.id, q.x, q.y, q.k, petT, { state: q.state, k: q.q, seed: 0.3 }, { base, sx: q.sx, sy: 1 });
  }
  let ramR = null;
  function ramCow(state, dt) {
    const b = state.ram;
    if (!b) { ramR = null; return; }
    const r = ramR || (ramR = { at: 0, dust: 0 }), k = u * 1.16, y = L.py(b.row) + 2 * u, x = L.px(Math.max(b.x, -0.8));
    r.at += dt * 1.2;
    if (dt > 0 && (r.dust -= dt) < 0) { r.dust = 0.035; fx.dust(x - 60 * k, y, 1, { v: 1.8, size: 1.5 }); fx.rumble(0.16); }
    push(b.row * 10 + 5.5, 4, { x, y, k, run: true }, r);
  }
  function drawCow(q, r) {
    if (!need('trau')) return;
    if (q.run) stampAt(fx.stamp('tailWind', C.diep, 'rgba(42,26,20,.5)'), q.x - 120 * q.k, q.y - 62 * q.k, q.k * 1.3, 0.95);
    bank.draw(g, 'trau', q.x, q.y, q.k, r.at, { state: q.run ? 'charge' : 'idle', k: 0, seed: q.y * 0.013 % 1, flags: { charging: q.run } }, { base });
  }

  const pool = []; let used = 0;
  function push(k, f, o, r) { const q = pool[used] || (pool[used] = {}); used++; q.k = k; q.f = f; q.o = o; q.r = r; order.push(q); }

  function draw(state, events, dt, ui = {}) {
    if (!L || !scene || !state) return;
    dt = clamp(dt || 0, 0, 0.1); calm = !!ui.calm; clock += dt;
    // Vào trận khác hoặc nạp lại trận cũ: bỏ hết trí nhớ, đừng cho cả sân cùng "chết".
    if (state.time < lastTime - 1e-6) reset();
    lastTime = state.time;
    if (events && events.length) handle(events, state);
    kite = state.fest?.dieu || null;
    sync(state, dt);
    if (state.status !== lastStatus) { lastStatus = state.status; if (state.status === 'won') wonAt = clock; if (state.status !== 'play') state.shots.forEach(fizzle); }
    const flying = state.status === 'play' ? state.shots : NONE; // hết trận thì engine đứng yên, đạn không được treo giữa trời
    const joy = state.status === 'won';
    if (joy && dt > 0 && clock - wonAt < 4 && Math.random() < dt * (calm ? 10 : 34)) fx.bit(fx.stamp(Math.random() < 0.5 ? 'petal' : 'paper', [C.son, C.hoeSang, C.hong, C.laSang][(Math.random() * 4) | 0], C.diep), Math.random() * L.w, -20, { g: 40, vy: 130, drag: 0.4, sway: 1.8, life: 3.4, size: 1.2, vr: 3 });
    if (state.tet) festive(state, dt);
    if (state.fest) feast(state, dt);
    fx.update(dt, calm);

    const d = L.dpr, sx = fx.shake.x, sy = fx.shake.y;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    if (ground) { g.drawImage(ground, 0, 0); if (sx || sy) g.drawImage(ground, Math.round(sx * d), Math.round(sy * d)); }
    g.setTransform(d, 0, 0, d, sx * d, sy * d);
    base[0] = base[1] = d; base[2] = sx * d; base[3] = sy * d;
    paintAmbient(g, L, scene.garden, clock, 'back', calm);

    // mặt đất
    for (const p of state.puddles) { const s = fx.stamp('sap', C.hoe, C.hoeDam), k = Math.min(1, p.ttl / 0.5), w = Math.max(p.r * L.cellW, 50 * u) / 38; g.save(); g.translate(L.px(p.x) + nudge(), L.py(p.row)); g.scale(w * k, Math.min(w, u * 1.7) * k); g.drawImage(s.img, -s.hw, -s.hh, s.hw * 2, s.hh * 2); g.restore(); }
    for (const w of state.warns) paintWarn(w);
    sky.ground(g, L, state, clock);
    if (state.river) paintFlow(state);
    fx.draw(g, true);
    g.setTransform(d, 0, 0, d, sx * d, sy * d);

    if (state.river) {
      if (need('ghe')) for (const b of state.river.boats) b.cols.forEach((c, i) => drawBoat({ row: b.row, c: c + shift(b.row), i: i + b.row * 3 }));
      g.setTransform(d, 0, 0, d, sx * d, sy * d);
    }
    if (state.fest?.den) paintBeam(state.fest.den);
    paintHints(state, ui);

    // bóng đổ vẽ hết trước, để không đè lên nhân vật hàng bên
    for (const p of state.plants) if (PLANT[p.id].attack !== 'trap') { const r = plants.get(p.uid); drawShadow(L.px(pc(p)), L.py(p.row), 92 * u * r.grow); }
    for (const e of state.enemies) { const r = foes.get(e.uid), p = foePos(e, r), b = boxOf(e.id), up = p.lift / (90 * u); if (r.sink > 1 && !e.boss) continue; drawShadow(p.x + ((b.l + b.r) / 2) * u * p.k, p.y, (b.r - b.l) * 0.86 * u * p.k * (1 - up * 0.3), 1 - up * 0.35); }
    for (const s of flying) if (s.kind === 'lob') { const k = clamp(s.t / s.dur), p = lobPos(s, k); drawShadow(p.x, L.py(s.row), (s.mini ? 24 : 44) * u * (1 - 0.35 * Math.sin(k * Math.PI)), 0.9); }

    order.length = 0; used = 0;
    for (const p of state.plants) push(p.row * 10 + (PLANT[p.id].attack === 'trap' ? 0 : 2), 0, p, plants.get(p.uid));
    for (const e of state.enemies) { const r = foes.get(e.uid); push(e.boss ? (e.row + 1) * 10 + 4.6 : r.row * 10 + (e.air ? 7 : 4) + jitter(e.uid) / L.cellH, 1, e, r); }
    if (state.tet) for (const p of state.tet.phao) push(p.row * 10 + 1, 5, p, null);
    if (state.fest) { for (const [row, c] of state.def.fest.den || []) push(row * 10 + 2, 7, { id: 'den-keo', x: L.px(c + 0.5), y: L.py(row) + 6 * u, k: 0.78 * u, at: clock }, null); const l = state.fest.lan; if (l) { drawShadow(L.px(l.x), L.py(l.row), 130 * u); push(l.row * 10 + 5, 7, { id: 'lan', x: L.px(l.x), y: L.py(l.row) + 4 * u, k: 0.95 * u, at: clock }, null); } }
    for (const q of dying) push(q.row * 10 + (q.plant ? 2 : 4.5), 2, q, null);
    for (const s of flying) push(s.kind === 'lob' ? 90 : s.row * 10 + 6, 3, s, shots.get(s.uid));
    cows(state, dt); ramCow(state, dt); petAt(state, dt);
    for (const b of state.buffalo) if (b.st === 'ready') drawShadow(L.px(COW_X), L.py(b.row), 78 * u);
    order.sort((a, b) => a.k - b.k);
    for (const q of order) switch (q.f) {
      case 0: drawPlant(q.o, q.r, joy); break;
      case 1: drawFoe(q.o, q.r); break;
      case 2: drawCorpse(q.o, dt); break;
      case 3: drawShot(q.o, q.r); break;
      case 4: drawCow(q.o, q.r); break;
      case 5: drawPhao(q.o); break;
      case 6: drawPet(q.o); break;
      case 7: if (need(q.o.id)) bank.draw(g, q.o.id, q.o.x, q.o.y, q.o.k, q.o.at, {}, { base }); break;
    }
    drawLinks(state);
    bars(state);
    // Cây che mất dấu trên đất nên chỉ thêm một mũi nhọn trên đầu cây sắp bị bổ.
    for (const w of state.warns) if (w.kind === 'swoop' && w.col != null) { const k = clamp(w.t / w.dur); stampAt(fx.stamp('dive', C.son, C.hongSang), L.px(w.col + 0.5 + shift(w.row)), L.py(w.row) - (136 - Math.abs(Math.sin(clock * (6 + 6 * k))) * 20) * u, Math.max(u, 0.6) * (1 + 0.35 * k)); }
    paintAmbient(g, L, scene.garden, clock, 'front', calm);
    sky.front(g, L, state, clock, dt, calm);
    drawKite(state);
    fx.draw(g, false);
    g.setTransform(d, 0, 0, d, sx * d, sy * d);

    for (const s of state.suns) {
      const p = sunPos(s), left = sunLeft(s);
      if (left < 2.6 && Math.sin(left * 11) < -0.35) continue; // sắp tắt thì chớp
      if (s.lixi) { if (need('lixi')) { const q = fx.stamp('halo', C.hoeSang, C.hoeDam); stampAt(q, p.x, p.y, sunSize(50) * p.k, 0.9, clock * 0.4); bank.draw(g, 'lixi', p.x, p.y, sunSize(60) * p.k, clock + s.uid, { state: 'idle' }, { base }); } continue; }
      drawSun(g, p.x, p.y, sunSize(s.amount) * p.k * (left < 0.4 ? Math.max(0.1, left / 0.4) : 1), 1);
    }
    paintCursor(state, ui);
    g.setTransform(d, 0, 0, d, 0, 0);
    fx.drawEdge(g);
  }

  // ---- chạm -----------------------------------------------------------------------
  function sunAt(px, py, state) {
    let best = null, bd = Infinity;
    for (const s of state.suns) { const p = sunPos(s), rad = Math.max(27, sunSize(s.amount) * 36), q = Math.hypot(p.x - px, p.y - py); if (q < rad && q < bd) { bd = q; best = s.uid; } }
    return best;
  }
  /** Ưu tiên cây trong đúng ô chạm; ô trống thì nhận cả phần đầu cây hàng dưới thò lên. */
  function plantAt(px, py, state) {
    const c = L.cell(px, py), at = (row, col) => state.plants.find((p) => p.row === row && p.col === col);
    if (c) { const p = at(c.row, c.col); if (p) return p.uid; }
    const row = c ? c.row + 1 : py < L.y0 ? 0 : -1, col = Math.floor((px - L.x0) / L.cellW), q = row >= 0 && row < ROWS ? at(row, col) : null;
    return q && py > L.py(row) - boxOf(q.id).top * u ? q.uid : null;
  }

  return {
    get layout() { return L; },
    prepare, resize, draw, sunAt, plantAt, sunFly,
    /** Chỗ đồng hồ nắng, tọa độ canvas (được nằm ngoài canvas). */
    setSunTarget(x, y) { sunTarget = { x, y }; },
    fx, bank,
  };
}
