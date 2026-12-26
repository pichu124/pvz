// Quái thường: đi, ăn, nhảy, lao, phun, bay, hồi máu cho đàn; và chuyện lọt vào nhà.
import { ENEMY, BUFFALO, RAM } from '../data/enemies.js';
import { COLS, REACH_FRONT, pickOne, at, touching, isTrap, spanOf, covers } from './util.js';
import { hurt, kill, damagePlant, applySlow } from './combat.js';
import { WEATHER } from '../data/weather.js';
import { blowing } from './weather.js';
import { fireSpit } from './shots.js';
import { stepBoss, repel } from './bosses.js';
import { breakRow } from './raid.js';
import { riverRow } from './river.js';

const CHARGE_SIGHT = 3.5;  // heo thấy cây trong tầm này thì lấy đà
const CHARGE_WIND = 0.5;
const JUMP_TIME = 0.55;
const SPIT_AT = 0.4;
const HOP_TIME = 0.6, HOP_FROM = 8.8, HOP_TO = 1.5; // ếch chỉ nhảy hàng khi ở trong khoảng này, sát nhà thì thôi cho người chơi kịp đỡ
const LINGER = 45, CREEP = 0.1; // đợt cuối kéo quá lâu thì bọ xít mỗi giây tiến gần thêm chừng này ô, khỏi đứng phun mãi vào một bức tường
const SPIT_X = 9;          // phải vào hẳn tầm nhìn của cây rồi mới dừng phun, không thì hai bên chờ nhau mãi
const BUFFALO_R = 0.65;
const BOSS_BREACH_PUSH = 3;
const BOSS_PUSH = 2;       // trùm tới cửa thì không cây nào với tới nữa; trâu phải đẩy nó lùi thì cú húc mới có nghĩa

export function setState(e, st, dur = 1) {
  if (e.st === st) return;
  e.st = st; e.stT = 0; e.stDur = dur;
}
const home = (e) => (e.air ? 'fly' : 'walk');

export const slowFactor = (e) => (e.slowT > 0 ? 1 - e.slow : 1);
export const pace = (c, e) => slowFactor(e) * e.sv * ((c.s.def.rules && c.s.def.rules.speedMul) || 1) * c.d.sp.enemySpeedMul * (e.air && !e.boss && blowing(c.s, 'gio') ? WEATHER.gio.airMul : 1);

function move(c, e, speed) {
  e.v = speed * pace(c, e);
  e.x -= e.v * c.dt;
}

function eat(c, e, def, plants) {
  if (e.st !== 'eat') setState(e, 'eat', def.biteEvery);
  e.v = 0;
  e.stT += c.dt * slowFactor(e);
  if (e.stT < e.stDur) return;
  e.stT -= e.stDur;
  for (const p of plants) {
    if (e.dead) return;
    c.ev.push({ t: 'bite', uid: e.uid, plant: p.uid, row: p.row, x: e.x });
    damagePlant(c, p, def.bite, e);
    const fed = e.fed || 0; // hút no rồi thì thôi hồi, để không thành con đỉa bất tử
    if (def.leech && !e.dead && e.hp < e.maxHp && fed < def.full * e.maxHp) { const got = Math.min(e.maxHp - e.hp, def.leech * (e.maxHp / def.hp)); e.hp += got; e.fed = fed + got; c.ev.push({ t: 'heal', uid: e.uid, row: e.row, x: e.x }); }
  }
}

/** Cây gần nhất phía trước (về phía nhà) trong tầm, bỏ qua bẫy. */
function plantAhead(c, e, range) {
  for (let col = Math.min(COLS - 1, Math.floor(e.x - 0.5)); col >= 0; col--) {
    if (e.x - (col + 0.5) > range) return null;
    const p = at(c, e.row, col);
    if (p && !p.dead && !isTrap(p)) return p;
  }
  return null;
}

function tickStatus(c, e) {
  const { dt } = c;
  if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 6);
  if (e.slowT > 0) e.slowT = Math.max(0, e.slowT - dt);
  if (e.slowT <= 0) e.slow = 0;
  if (e.vulnT > 0) e.vulnT = Math.max(0, e.vulnT - dt);
  if (e.vulnT <= 0) e.vuln = 0;
  if (e.burnT > 0) {
    hurt(c, e, e.burn * Math.min(dt, e.burnT), 'burn', null, 'burn', true);
    e.burnT = Math.max(0, e.burnT - dt);
    if (e.burnT <= 0) e.burn = 0;
  }
  if (!e.air) for (const p of c.s.puddles) if (Math.abs(e.x - p.x) <= p.r && covers(e, p.row)) applySlow(e, p.slow, 0.15);
}

/** Ếch nhảy sang hàng bên cạnh. */
function hop(c, e) {
  const { s } = c, rows = s.rows.filter((r) => Math.abs(r - e.row) === 1);
  if (!rows.length) return;
  e.row = pickOne(s, rows);
  setState(e, 'jump', HOP_TIME);
  e.jx0 = e.x; e.jx1 = e.x - 0.35; e.v = 0;
  c.ev.push({ t: 'jump', uid: e.uid, row: e.row, x: e.x });
}

function act(c, e, def) {
  const { dt } = c;
  if (def.dive) e.under = riverRow(c.s, e.row) && e.stunT <= 0 && !plantAhead(c, e, def.dive);
  if (e.st === 'jump') {
    e.stT = Math.min(e.stDur, e.stT + dt);
    e.x = e.jx0 + (e.jx1 - e.jx0) * (e.stT / e.stDur);
    if (e.stT >= e.stDur) setState(e, 'walk');
    return;
  }
  if (e.boss && stepBoss(c, e, def)) return;
  if (e.stunT > 0) {
    if (e.st !== 'stunned' || e.stunT > e.stDur) { e.st = 'stunned'; e.stDur = e.stunT; }
    e.stT = e.stDur - e.stunT;
    e.stunT = Math.max(0, e.stunT - dt);
    e.v = 0;
    return;
  }

  if (def.hop && (e.hopT = (e.hopT ?? def.hop * 0.6) - dt * slowFactor(e)) <= 0) {
    e.hopT = def.hop;
    if (e.x < HOP_FROM && e.x > HOP_TO) { hop(c, e); return; }
  }
  const plants = [];
  if (!e.air) for (let r = e.row - spanOf(e); r <= e.row + spanOf(e); r++) { const p = touching(c, r, e.x); if (p) plants.push(p); }

  if (e.charged === 1) {
    if (plants.length) {
      e.charged = 2;
      damagePlant(c, plants[0], def.charge.dmg, e);
      setState(e, 'walk');
      e.v = 0;
      return;
    }
    setState(e, 'charge', CHARGE_WIND);
    e.stT = Math.min(e.stDur, e.stT + dt);
    if (e.stT < e.stDur) e.v = 0; else move(c, e, def.charge.speed);
    return;
  }
  if (plants.length) {
    if (e.jumps > 0) {
      e.jumps--;
      setState(e, 'jump', JUMP_TIME);
      e.jx0 = e.x; e.jx1 = plants[0].col + 0.5 - REACH_FRONT - 0.05; e.v = 0;
      c.ev.push({ t: 'jump', uid: e.uid, row: e.row, x: e.x });
      return;
    }
    eat(c, e, def, plants);
    return;
  }
  if (def.charge && !e.charged && plantAhead(c, e, CHARGE_SIGHT)) {
    e.charged = 1;
    setState(e, 'charge', CHARGE_WIND);
    e.v = 0;
    c.ev.push({ t: 'charge', uid: e.uid, row: e.row, x: e.x });
    return;
  }
  if (def.spit && e.x <= SPIT_X && plantAhead(c, e, def.spit.range - c.creep)) {
    if (e.st !== 'spit') { setState(e, 'spit', def.spit.every); e.load = true; }
    e.v = 0;
    e.stT += dt * slowFactor(e);
    if (e.load && e.stT >= e.stDur * SPIT_AT) {
      e.load = false;
      fireSpit(c, e, def.spit.dmg);
      c.ev.push({ t: 'spit', uid: e.uid, row: e.row, x: e.x });
    }
    if (e.stT >= e.stDur) { e.stT -= e.stDur; e.load = true; }
    return;
  }
  setState(e, home(e));
  if (def.holdX && e.x <= def.holdX && c.herd) { e.v = 0; return; }
  // Trùm vào sân nhanh cho đỡ chờ, tới mép vườn thì về đúng tốc độ.
  move(c, e, def.speed * (e.boss && e.x > COLS - 0.2 ? 5 : 1));
}

function healHerd(c, healers) {
  const { s, dt } = c;
  for (const e of s.enemies) {
    if (e.dead || e.hp >= e.maxHp) continue;
    let best = 0;
    for (const h of healers) {
      const def = ENEMY[h.id].heal, dx = h.x - e.x, dy = h.row - e.row;
      if (h !== e && !h.dead && h.stunT <= 0 && dx * dx + dy * dy <= def.radius * def.radius) best = Math.max(best, def.perSec);
    }
    if (!best) continue;
    e.hp = Math.min(e.maxHp, e.hp + best * dt);
    e.healT = (e.healT || 0) + dt;
    if (e.healT >= 1) { e.healT -= 1; c.ev.push({ t: 'heal', uid: e.uid, row: e.row, x: e.x }); }
  }
}

function reachHome(c, e) {
  const { s } = c;
  if (s.raid) { if (e.x <= BUFFALO.triggerX) breakRow(c, e); return; }
  if (e.x <= BUFFALO.triggerX) {
    const b = s.buffalo.find((q) => q.row === e.row);
    if (b && b.st === 'ready') {
      b.st = 'run'; b.x = -0.7; b.hit = [];
      s.stats.buffaloUsed++;
      c.ev.push({ t: 'buffalo', row: e.row, x: b.x });
    }
  }
  if (e.x > BUFFALO.loseX) return;
  const hold = e.boss && s.lives > 0; // trùm lọt cửa không được tính là đã hạ
  if (hold) repel(c, e, BOSS_BREACH_PUSH); else { e.dead = true; c.dirty = true; }
  if (s.lives > 0) {
    s.lives--;
    c.ev.push({ t: 'breach', uid: e.uid, row: e.row, x: e.x, lives: s.lives });
  } else {
    s.status = 'lost';
    c.ev.push({ t: 'lose', row: e.row, x: e.x });
  }
}

export function stepEnemies(c) {
  const { s } = c;
  const healers = s.enemies.filter((e) => ENEMY[e.id].heal);
  // Bướm chỉ đứng chờ khi còn bạn; không thì trận kẹt mãi ở hàng không có cây bắn.
  c.herd = s.queue.length > 0 || s.enemies.some((e) => !ENEMY[e.id].holdX && !e.dead);
  const last = s.wave.total !== null && s.wave.index >= s.wave.total && !s.queue.length;
  c.creep = last ? Math.max(0, s.time - s.wave.at - LINGER) * CREEP : 0;
  if (healers.length) healHerd(c, healers);
  for (const e of s.enemies) {
    if (e.dead) continue;
    tickStatus(c, e);
    if (e.dead) continue;
    act(c, e, ENEMY[e.id]);
    if (!e.dead && e.x <= BUFFALO.triggerX) reachHome(c, e);
    if (s.status !== 'play') return;
  }
}

/** Con trâu của chiêu Húc: chạy hết hàng, quái thường chết ngay, trùm mất một mảng máu và lùi lại. */
export function stepRam(c) {
  const { s, dt } = c, b = s.ram;
  if (!b) return;
  b.x += RAM.speed * dt;
  for (const e of s.enemies) {
    if (e.dead || !covers(e, b.row) || b.hit.includes(e.uid) || Math.abs(e.x - b.x) > BUFFALO_R + (e.boss ? 0.6 : 0)) continue;
    b.hit.push(e.uid);
    if (e.boss && e.hp > RAM.bossDmg) {
      e.hp -= RAM.bossDmg; e.flash = 1;
      if (!e.ph) e.x += 1;
      c.ev.push({ t: 'hit', uid: e.uid, dmg: RAM.bossDmg, art: 'trau', crit: false, row: b.row, x: e.x });
    } else { kill(c, e, null, 'ram'); b.n++; }
  }
  s.stats.bestRam = Math.max(s.stats.bestRam || 0, b.n);
  if (b.x > COLS + 1.2) s.ram = null;
}

export function stepBuffalo(c, backAfter) {
  const { s, dt } = c;
  for (const b of s.buffalo) {
    if (b.st === 'gone' && b.backT > 0) {
      b.backT = Math.max(0, b.backT - dt);
      if (b.backT <= 0) { b.st = 'ready'; b.x = -0.7; }
    }
    if (b.st !== 'run') continue;
    b.x += BUFFALO.speed * dt;
    for (const e of s.enemies) {
      if (e.dead || !covers(e, b.row) || b.hit.includes(e.uid) || Math.abs(e.x - b.x) > BUFFALO_R + (e.boss ? 0.6 : 0)) continue;
      b.hit.push(e.uid);
      if (e.boss && e.hp > BUFFALO.bossDmg) {
        e.hp -= BUFFALO.bossDmg; e.flash = 1;
        if (!e.ph) e.x += BOSS_PUSH;
        c.ev.push({ t: 'hit', uid: e.uid, dmg: BUFFALO.bossDmg, art: 'trau', crit: false, row: b.row, x: e.x });
      } else kill(c, e, null);
    }
    if (b.x > COLS + 1.2) { b.st = 'gone'; b.backT = backAfter; b.hit = []; }
  }
}
