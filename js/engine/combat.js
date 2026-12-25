// Sát thương, giáp, trạng thái, cái chết của cây và quái.
import { loot } from './raid.js';
import { ENEMY, RAM } from '../data/enemies.js';
import { waveBudget } from './waves.js';
import { lootLixi } from './tet.js';
import { COLS, SIGHT_X, rnd, covers, grounded } from './util.js';
import { statsOf, coinMul } from './stats.js';

const CRIT_MUL = 2.5;            // khớp lời thẻ "Trúng Phóc"
const FRONT = { shot: 1, lance: 1, spray: 1 }; // đòn bị khiên trước chặn
const DIRECT = { back: 1, shot: 1, lance: 1, spray: 1, lob: 1, trap: 1 }; // đòn được tính chí mạng
const BOOM_R = 1.2;

export function addSun(c, amount, from) {
  c.s.sun += amount;
  c.s.stats.sunEarned += amount;
  if (from) c.ev.push({ t: 'sunPick', uid: 0, amount, row: from.row, x: from.x });
}

/**
 * Trừ máu quái qua lớp giáp. fx: bảng chỉ số của đòn (armorMul, bossMul, sunOnKill).
 * quiet: không báo sự kiện từng lần (đòn đốt trừ máu liên tục).
 */
export function hurt(c, e, raw, kind, fx, art, quiet) {
  if (e.dead || !(raw > 0)) return;
  const sp = c.d.sp;
  let dmg = raw, crit = false;
  if (e.vulnT > 0) dmg *= 1 + e.vuln;
  if (e.boss) dmg *= (1 + sp.bossDmg) * ((fx && fx.bossMul) || 1);
  if (sp.crit > 0 && DIRECT[kind] && rnd(c.s) < sp.crit) { dmg *= CRIT_MUL; crit = true; }
  const armor = e.shell > 0 ? 'shell' : e.shield > 0 && FRONT[kind] ? 'shield' : null;
  if (!quiet) e.flash = 1;
  if (armor) {
    e[armor] -= dmg * ((fx && fx.armorMul) || 1);
    if (!quiet) c.ev.push({ t: 'block', uid: e.uid, row: e.row, x: e.x, art });
    if (e[armor] <= 0) { e[armor] = 0; c.ev.push({ t: 'armorBreak', uid: e.uid, id: e.id, row: e.row, x: e.x }); }
    return;
  }
  e.hp -= dmg;
  if (!quiet) c.ev.push({ t: 'hit', uid: e.uid, dmg: Math.round(dmg), art, crit, row: e.row, x: e.x });
  if (e.hp <= 0) kill(c, e, fx, kind);
}

export function kill(c, e, fx, kind) {
  if (e.dead) return;
  const { s } = c, def = ENEMY[e.id], sp = c.d.sp;
  e.dead = true; c.dirty = true; e.hp = 0;
  s.stats.kills++;
  if (e.boss) s.stats.bosses = (s.stats.bosses || 0) + 1;
  c.ev.push({ t: 'die', id: e.id, uid: e.uid, boss: !!e.boss, row: e.row, x: e.x });
  if (kind !== 'ram') addRage(c, e, def);
  const coin = def.coin * coinMul(s);
  s.stats.coins += coin;
  c.ev.push({ t: 'coin', n: Math.max(1, Math.round(coin)), row: e.row, x: e.x });
  const sun = sp.sunOnKill + ((fx && fx.sunOnKill) || 0);
  if (sun > 0) addSun(c, sun, e);
  lootLixi(c, e);
  // Con chết vì nổ thì không nổ tiếp: ở Vô Tận quái chen chúc, nổ dây chuyền sẽ dọn sạch mọi đợt.
  if (kind !== 'boom' && sp.boomChance > 0 && rnd(s) < sp.boomChance) c.booms.push({ row: e.row, x: e.x });
}

/** Hạ quái làm đầy thanh húc. Quái do chính cú húc hạ thì không tính, kẻo húc nối húc. */
function addRage(c, e, def) {
  const { s } = c, was = s.rage || 0;
  if (was >= 1 || s.def.rules?.noBuffalo) return;
  s.rage = Math.min(1, was + (1 + c.d.sp.rageMul) * (e.boss ? RAM.boss : (RAM.perWave * def.cost) / (def.group || 1) / waveBudget(s, Math.max(1, e.w || 1))));
  if (s.rage >= 1) c.ev.push({ t: 'ramReady' });
}

export function flushBooms(c) {
  for (let i = 0; i < c.booms.length; i++) {
    const b = c.booms[i];
    c.ev.push({ t: 'boom', r: BOOM_R, row: b.row, x: b.x });
    for (const e of c.s.enemies) if (!e.dead && within(e, b.row, b.x, BOOM_R)) hurt(c, e, c.d.sp.boomDmg, 'boom', null, 'boom');
  }
  c.booms.length = 0;
}

export function within(e, row, x, r) {
  const span = covers(e, row) ? 0 : Math.abs(e.row - row) - (e.boss ? 1 : 0), dx = e.x - x;
  return dx * dx + span * span <= r * r;
}

// --- Trạng thái ---
export function applySlow(e, v, t) {
  if (e.boss) v *= 0.5;
  if (e.slowT <= 0 || v > e.slow) { e.slow = v; e.slowT = t; } else if (v === e.slow && t > e.slowT) e.slowT = t;
}
export function applyStun(c, e, t, type) {
  if (e.dead) return;
  if (e.boss) t /= 3;
  if (t > e.stunT) e.stunT = t;
  if (type) c.ev.push({ t: type, uid: e.uid, row: e.row, x: e.x });
}
export function applyVuln(e, v, t) {
  if (e.vulnT <= 0 || v > e.vuln) { e.vuln = v; e.vulnT = t; } else if (v === e.vuln && t > e.vulnT) e.vulnT = t;
}
export function applyBurn(c, e, v, t) {
  if (e.dead) return;
  if (e.burnT <= 0) { e.burn = v; c.ev.push({ t: 'burn', uid: e.uid, row: e.row, x: e.x }); } else if (v > e.burn) e.burn = v;
  if (t > e.burnT) e.burnT = t;
}

/** Hiệu ứng đi kèm đòn trúng, đọc thẳng từ bảng chỉ số. */
export function onHit(c, e, fx) {
  if (e.dead) return;
  if (fx.slow && fx.slowTime) applySlow(e, fx.slow, fx.slowTime);
  if (fx.vuln) applyVuln(e, fx.vuln, fx.vulnTime);
  if (fx.burn) applyBurn(c, e, fx.burn, fx.burnTime);
  if (fx.stun) applyStun(c, e, fx.stun);
  // Không đẩy ra khỏi tầm nhìn của cây, kẻo hai bụi Tre Đực giữ quái lơ lửng ngoài rìa mãi.
  if (fx.knock && !e.boss && e.st !== 'jump') e.x = Math.max(e.x, Math.min(e.x + fx.knock, SIGHT_X - 0.1));
}

/** Nổ lan quanh một điểm. main: con trúng trực tiếp đã ăn đủ đòn, không ăn thêm phần lan. */
export function splash(c, row, x, r, dmg, kind, fx, art, main) {
  c.ev.push({ t: 'splash', r, art, row, x });
  for (const e of c.s.enemies) {
    if (e.dead || e === main || !within(e, row, x, r)) continue;
    if (kind === 'lob' && !grounded(e)) continue;
    hurt(c, e, dmg, kind === 'lob' ? 'lob' : 'splash', fx, art);
    onHit(c, e, fx);
  }
}

// --- Cây chịu đòn ---
export function damagePlant(c, p, dmg, by) {
  if (p.dead) return;
  p.hp -= dmg;
  p.flash = 1;
  c.ev.push({ t: 'plantHit', uid: p.uid, row: p.row, x: p.col + 0.5, dmg: Math.round(dmg) });
  if (by) {
    const st = statsOf(c, p);
    if (st.reflect) hurt(c, by, st.reflect, 'reflect', null, p.id);
    if (st.reflect && st.burn) applyBurn(c, by, st.burn, st.burnTime);
  }
  if (p.hp > 0) return;
  if (c.d.sp.revive > 0 && !p.revived) {
    p.revived = true;
    p.hp = p.maxHp * Math.min(1, c.d.sp.revive);
    c.ev.push({ t: 'revive', uid: p.uid, row: p.row, x: p.col + 0.5 });
    return;
  }
  removePlant(c, p);
  c.s.stats.plantsLost++;
  if (c.s.raid) loot(c, p);
  c.ev.push({ t: 'plantDie', id: p.id, uid: p.uid, col: p.col, row: p.row, x: p.col + 0.5 });
}

export function removePlant(c, p) {
  p.dead = true; c.dirty = true; p.hp = 0;
  c.grid[p.row * COLS + p.col] = null;
}

/** Bỏ những gì đã chết khỏi state ở cuối bước. */
export function sweep(c) {
  if (!c.dirty) return;
  const { s } = c;
  s.enemies = s.enemies.filter((e) => !e.dead);
  s.plants = s.plants.filter((p) => !p.dead);
  c.dirty = false;
}
