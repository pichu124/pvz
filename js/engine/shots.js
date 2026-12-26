// Đạn đang bay: bắn thẳng, lao tre, múi ném, nước hôi của bọ xít.
import { PLANT } from '../data/plants.js';
import { newUid, covers, grounded, touching, SIGHT_X, ROWS, COLS } from './util.js';
import { drift } from './weather.js';
import { hurt, onHit, splash, applyStun, damagePlant } from './combat.js';

const HIT_R = 0.28, BOSS_R = 0.85, OUT_X = COLS + 0.75;
const LOB_R = 0.6;           // bán kính tìm con bị rơi trúng
const SPIT_SPEED = 5;
const MINI_DUR = 0.32, MINI_R = 0.8;
export const MUZZLE = 0.3;

export function fireStraight(c, p, st, row, dmg, back = 0) {
  const x0 = p.col + 0.5 - MUZZLE - back, x = p.col + 0.5 + MUZZLE - back;
  const x1 = st.returns ? Math.min(OUT_X, x0 + MUZZLE + st.range) : OUT_X;
  const shot = {
    uid: newUid(c.s), kind: PLANT[p.id].attack, art: p.id, row, x, x0, x1, t: 0, dur: (x1 - x) / st.projSpeed,
    branch: p.branch, level: p.level, dmg, fx: st, freeze: 0, mix: p.mix || '',
  };
  if (shot.kind === 'lance') shot.hit = [];
  if (st.freezeEvery) { p.n = (p.n || 0) + (back ? 0 : 1); if (!back && p.n % st.freezeEvery === 0) shot.freeze = st.freezeTime; }
  c.s.shots.push(shot);
  sweepStraight(c, shot, x0, x); // con đứng sát mặt cây nằm sau đầu nòng
}

/** Con quái để ném: gần nhà nhất, hoặc trâu nhất nếu cây nhắm con khỏe. */
export function lobTarget(c, p, st) {
  let best = null, score = -Infinity;
  const from = p.col + 0.5 - 0.3;
  for (const e of c.s.enemies) {
    if (e.dead || !grounded(e) || !covers(e, p.row) || e.x <= from || e.x > SIGHT_X || e.x > p.col + 0.5 + st.range) continue;
    const v = st.targetStrongest ? e.hp + e.shell + e.shield - e.x * 0.01 : -e.x;
    if (v > score) { score = v; best = e; }
  }
  return best;
}

export function fireLob(c, p, st, dmg, late = 0) {
  const e = lobTarget(c, p, st);
  if (!e) return false;
  const x0 = p.col + 0.5, dur = 0.85 + 0.05 * Math.max(0, e.x - x0) + late;
  const x1 = Math.max(x0 - 0.3, e.x - (e.v || 0) * dur);
  c.s.shots.push({ uid: newUid(c.s), kind: 'lob', art: p.id, row: p.row, x: x0, x0, x1, t: 0, dur, branch: p.branch, level: p.level, dmg, fx: st, freeze: 0, mix: p.mix || '', target: e.uid });
  return true;
}

export function fireSpit(c, e, dmg) {
  const x = e.x - 0.4;
  c.s.shots.push({ uid: newUid(c.s), kind: 'spit', art: e.id, row: e.row, x, x0: x, x1: 0, t: 0, dur: Math.max(0.1, x / SPIT_SPEED), branch: null, level: 1, dmg });
}

function strike(c, shot, e, kind) {
  hurt(c, e, shot.dmg, kind, shot.fx, shot.art);
  onHit(c, e, shot.fx);
  if (shot.freeze) applyStun(c, e, shot.freeze, 'freeze');
}

function sweepStraight(c, shot, from, to) {
  if (shot.kind === 'lance') {
    for (const e of c.s.enemies) {
      const r = e.boss ? BOSS_R : HIT_R;
      if (e.dead || e.under || e.x + r < from || e.x - r > to || !covers(e, shot.row) || shot.hit.includes(e.uid)) continue;
      shot.hit.push(e.uid);
      strike(c, shot, e, shot.ret ? 'back' : 'lance');
    }
    return;
  }
  let first = null, fx = Infinity;
  for (const e of c.s.enemies) {
    const r = e.boss ? BOSS_R : HIT_R;
    if (e.dead || e.under || e.x + r < from || e.x - r > to || !covers(e, shot.row)) continue;
    if (e.x - r < fx) { fx = e.x - r; first = e; }
  }
  if (!first) return;
  shot.done = true;
  const x = first.x;
  strike(c, shot, first, 'shot');
  if (shot.fx.splash) splash(c, shot.row, x, shot.fx.splash, shot.dmg * shot.fx.splashMul, 'shot', shot.fx, shot.art, first);
}

function land(c, shot) {
  const { s } = c, { fx } = shot;
  let main = null, best = Infinity;
  for (const e of s.enemies) {
    if (e.dead || !grounded(e) || !covers(e, shot.row)) continue;
    const d = Math.abs(e.x - shot.x1) - (e.boss ? 0.5 : 0);
    if (d > LOB_R) continue;
    const v = e.uid === shot.target ? -1 : d;
    if (v < best) { best = v; main = e; }
  }
  const x = shot.x1, r = shot.mini ? MINI_R : fx.splash;
  // Múi con chỉ nổ lan, không có con trúng trực tiếp.
  if (main && !shot.mini) strike(c, shot, main, 'lob');
  if (r) splash(c, shot.row, x, r, shot.dmg * (shot.mini ? 1 : fx.splashMul), 'lob', fx, shot.art, shot.mini ? null : main);
  if (shot.mini) return;
  if (fx.sapTime) s.puddles.push({ uid: newUid(s), row: shot.row, x, r: fx.splash * 0.7, ttl: fx.sapTime, slow: fx.sapSlow });
  for (let i = 0; i < (fx.cluster || 0); i++) {
    // Ba múi con: một về phía trước, hai sang hàng trên và hàng dưới.
    const row = shot.row + [0, -1, 1][i % 3], dx = [0.75, -0.25, -0.25][i % 3];
    const to = row < 0 || row >= ROWS ? shot.row : row;
    s.shots.push({ uid: newUid(s), kind: 'lob', art: shot.art, row: to, x, x0: x, x1: x + dx, t: 0, dur: MINI_DUR + i * 0.05, branch: shot.branch, level: shot.level, dmg: shot.dmg * fx.clusterMul, fx, freeze: 0, target: 0, mini: true });
  }
}

export function stepShots(c) {
  const { s, dt } = c;
  const n = s.shots.length;
  let gone = false;
  for (let i = 0; i < n; i++) {
    const k = s.shots[i];
    if (k.done) { gone = true; continue; } // đã trúng ngay lúc rời nòng
    k.t += dt;
    if (k.kind === 'lob') {
      const f = k.t / k.dur;
      if (f >= 1) { k.x = k.x1; k.done = true; land(c, k); } else k.x = k.x0 + (k.x1 - k.x0) * f;
    } else if (k.kind === 'spit') {
      k.x -= SPIT_SPEED * dt;
      const p = touching(c, k.row, k.x);
      if (p) { damagePlant(c, p, k.dmg, null); k.done = true; } else if (k.x < 0) k.done = true;
    } else {
      const from = k.x;
      drift(c, k);
      k.x += k.fx.projSpeed * dt * (k.ret ? -1 : 1);
      if (k.ret) sweepStraight(c, k, k.x, from); else sweepStraight(c, k, from, k.x);
      if (k.ret ? k.x < k.x0 : k.x > k.x1) {
        // Khóm bay hết tầm thì vòng về, đánh thêm lượt nữa từ sau lưng.
        if (k.fx.returns && !k.ret) { k.ret = true; k.hit = []; k.dmg *= k.fx.backMul || 1; } else k.done = true;
      }
    }
    if (k.done) gone = true;
  }
  if (gone) s.shots = s.shots.filter((k) => !k.done);
}

export function stepPuddles(c) {
  const { s, dt } = c;
  if (!s.puddles.length) return;
  for (const p of s.puddles) p.ttl -= dt;
  s.puddles = s.puddles.filter((p) => p.ttl > 0);
}
