// Cây hành động: tạo nắng, bắn, ném, xịt, chích, hào quang, hồi máu.
import { PLANT } from '../data/plants.js';
import { newUid, rnd, covers, grounded, SIGHT_X } from './util.js';
import { statsOf, auraAt, auraSources } from './stats.js';
import { hurt, onHit, applyStun, applySlow, within } from './combat.js';
import { link, stepCast } from './combos.js';
import { fireStraight, fireLob, lobTarget } from './shots.js';

const ANIM = 0.35;      // thời gian một động tác đánh
const RELEASE = 0.4;    // đạn rời cây ở 40% động tác
const TRAP_R = 0.6;
export const SUN_TTL = 10;

export function spawnSun(c, x, row, amount, from) {
  const { s } = c, u = { uid: newUid(s), x, row, amount: Math.round(amount), age: 0, ttl: SUN_TTL, from };
  s.suns.push(u);
  c.ev.push({ t: 'sunSpawn', uid: u.uid, from, row, x, amount: u.amount });
}

const lanesOf = (s, row, lanes) => (lanes ? [row - lanes, row, row + lanes].filter((r) => s.rows.includes(r)) : [row]);

function seesInRow(c, row, x, range) {
  for (const e of c.s.enemies) if (!e.dead && !e.under && e.x > x - 0.3 && e.x <= SIGHT_X && e.x <= x + range && covers(e, row)) return true;
  return false;
}

function hasTarget(c, p, st, kind) {
  if (kind === 'lob') return !!lobTarget(c, p, st);
  if (!st.lanes) return seesInRow(c, p.row, p.col + 0.5, st.range);
  return lanesOf(c.s, p.row, st.lanes).some((r) => seesInRow(c, r, p.col + 0.5, st.range));
}

function release(c, p, st, kind, dmg) {
  const { s } = c, x = p.col + 0.5;
  if (kind === 'spray') {
    const rows = lanesOf(s, p.row, st.lanes);
    c.ev.push({ t: 'spray', plant: p.id, uid: p.uid, range: st.range, rows, row: p.row, x });
    for (const e of s.enemies) {
      if (e.dead || e.under || e.x <= x - 0.3 || e.x > x + st.range || !rows.some((r) => covers(e, r))) continue;
      hurt(c, e, dmg, 'spray', st, p.id);
      onHit(c, e, st);
    }
    return;
  }
  const twice = c.d.sp.doubleShot > 0 && rnd(s) < c.d.sp.doubleShot;
  if (kind === 'lob') {
    if (!fireLob(c, p, st, dmg)) { p.atkT = 0; return; } // mục tiêu vừa mất: giữ đòn, chờ con khác
    if (twice) fireLob(c, p, st, dmg, 0.18);
  } else {
    for (const row of lanesOf(s, p.row, st.lanes)) {
      fireStraight(c, p, st, row, dmg);
      if (twice) fireStraight(c, p, st, row, dmg, 0.35);
    }
  }
  c.ev.push({ t: 'shoot', plant: p.id, uid: p.uid, row: p.row, x });
}

function stepTrap(c, p, st, dmg, rate) {
  const { s } = c, x = p.col + 0.5;
  p.atkT -= rate;
  p.rootT = Math.max(0, (p.rootT || 0) - rate);
  if (p.atkT > 0) return;
  let any = false;
  const root = st.rootEvery && p.rootT <= 0;
  for (const e of s.enemies) {
    if (e.dead || !grounded(e) || e.air || Math.abs(e.x - x) > TRAP_R || !covers(e, p.row)) continue;
    any = true;
    hurt(c, e, dmg, 'trap', st, p.id);
    onHit(c, e, st);
    if (root) applyStun(c, e, st.rootTime);
  }
  if (!any) { p.atkT = 0; return; }
  if (root) p.rootT = st.rootEvery;
  p.atkT += st.every;
  p.atkAnim = 0.001;
  c.ev.push({ t: 'trap', uid: p.uid, row: p.row, x, root: !!root });
}

const AURA = {}; // dùng lại một ô nhớ cho mọi cây trong bước

export function stepPlants(c) {
  link(c);
  const { s, dt } = c, sources = auraSources(s, c.d);
  for (const p of s.plants) {
    if (p.dead) continue;
    const st = statsOf(c, p), kind = PLANT[p.id].attack, a = auraAt(sources, p, AURA);
    const old = p.age;
    p.age += dt;
    p.haste = a.haste;
    if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 6);
    const heal = (st.regen || 0) + a.healAura;
    if (heal > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + heal * dt);
      if (Math.floor(old) !== Math.floor(p.age)) c.ev.push({ t: 'heal', uid: p.uid, row: p.row, x: p.col + 0.5 });
    }
    if (st.slowAura) for (const e of s.enemies) if (!e.dead && within(e, p.row, p.col + 0.5, st.auraRadius)) applySlow(e, st.slowAura, 0.15);
    if (p.stunT > 0) { p.stunT = Math.max(0, p.stunT - dt); p.atkAnim = 0; p.load = false; continue; }
    const rate = dt * (1 + a.haste), dmg = st.dmg ? st.dmg * (1 + a.dmgAura) : 0;
    if (p.atkAnim > 0) {
      p.atkAnim += dt / Math.min(ANIM, st.every ? (st.every / (1 + a.haste)) * 0.9 : ANIM);
      if (p.load && p.atkAnim >= RELEASE) { p.load = false; release(c, p, st, kind, dmg); }
      if (p.atkAnim >= 1) p.atkAnim = 0;
    }
    if (st.castEvery) stepCast(c, p, st, rate, dmg);
    if (kind === 'sun') {
      if (s.raid) continue; // vườn của máy: Sen chỉ để cướp
      p.atkT -= rate;
      if (p.atkT <= 0) {
        p.atkT += st.sunEvery;
        p.atkAnim = 0.001;
        spawnSun(c, p.col + 0.5 + (rnd(s) - 0.5) * 0.5, p.row, st.sunAmount, 'plant');
      }
    } else if (kind === 'trap') stepTrap(c, p, st, dmg, rate);
    else if (kind !== 'wall' && kind !== 'aura') {
      p.atkT -= rate;
      if (p.atkT <= 0) {
        if (!p.load && hasTarget(c, p, st, kind)) { p.atkT += st.every; p.atkAnim = 0.001; p.load = true; } else p.atkT = 0;
      }
    }
  }
}
