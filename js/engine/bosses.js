// Năm trùm. Mỗi đòn chạy qua các pha (e.ph): báo trước, ra đòn, lui về; hết pha thì đi và ăn như quái thường.
import { COLS, SPAWN_X, SIGHT_X, rnd, pickOne, at, isTrap, isWall, touching, clamp, REACH_FRONT } from './util.js';
import { FIERCE } from '../data/hard.js';
import { damagePlant } from './combat.js';
import { spawnEnemy, hpMulAt } from './waves.js';
import { pace } from './enemies.js';
import { wave } from './river.js';

const CAST = 1.2, MOLT = 1, MOLT_SPEED = 1.4;
const SWOOP_DOWN = 0.45, SWOOP_BACK = 1.4;
const DASH_SPEED = 7.5, DASH_END = 0.7, TROT_SPEED = 4;
const SUMMON_CAP = 8; // không để một loại quái gọi thêm chất đống vô hạn

function phase(e, ph, st, dur) {
  e.ph = ph; e.pt = 0;
  e.st = st; e.stT = 0; e.stDur = dur;
}
function endPhase(e) { e.ph = ''; e.face = -1; e.st = e.air ? 'fly' : 'walk'; e.stT = 0; e.stDur = 1; }

/** Hàng giữa hợp lệ để thân trùm 3 hàng nằm gọn trong sân. */
export function bossRow(s, row) {
  const lo = s.rows[0], hi = s.rows[s.rows.length - 1];
  return hi - lo >= 2 ? clamp(row, lo + 1, hi - 1) : row;
}

function summon(c, e, k, near) {
  const { s } = c;
  let alive = 0;
  for (const q of s.enemies) if (q.id === k.summon && !q.dead) alive++;
  const n = Math.min(k.count, SUMMON_CAP - alive);
  if (n <= 0) return;
  c.ev.push({ t: 'bossSkill', id: e.id, kind: 'summon', uid: e.uid, row: e.row, x: e.x });
  // Quái gọi thêm: vô tận thì trâu theo đợt như cả đàn, chiến dịch giữ máu gốc để trùm không gánh hai lần độ khó.
  const mul = s.def.bossEvery ? hpMulAt(s, e.w, false) : 1;
  const rows = near ? s.rows.filter((r) => Math.abs(r - e.row) <= 1) : s.rows.slice();
  for (let i = 0; i < n; i++) {
    const row = rows.splice(Math.floor(rnd(s) * rows.length), 1)[0] ?? pickOne(s, s.rows);
    spawnEnemy(s, k.summon, row, near ? Math.min(SPAWN_X, e.x + 0.3) : SPAWN_X, mul, e.w);
  }
}

const skill = (c, e, kind, extra) => c.ev.push({ t: 'bossSkill', id: e.id, kind, uid: e.uid, row: e.row, x: e.x, ...extra });
const dropWarn = (s, e) => { s.warns = s.warns.filter((w) => w.uid !== e.uid); };

function stomp(c, e, k) {
  skill(c, e, 'stomp', { r: k.stunRange });
  for (const p of c.s.plants) {
    const dx = p.col + 0.5 - e.x, dy = Math.max(0, Math.abs(p.row - e.row) - 1);
    if (!p.dead && !isTrap(p) && dx * dx + dy * dy <= k.stunRange * k.stunRange) p.stunT = Math.max(p.stunT, k.stunTime);
  }
}

/** Chiêu thêm của trùm ở Vườn Dữ, ra kèm đòn quen thuộc. */
function fierce(c, e) {
  const { s } = c, f = s.def.rules?.fierce && FIERCE[e.id];
  if (!f) return;
  if (f.bind) {
    const free = s.plants.filter((p) => !p.dead && !isTrap(p) && p.stunT <= 0);
    for (let i = 0; i < f.bind && free.length; i++) {
      const p = free.splice(Math.floor(rnd(s) * free.length), 1)[0];
      p.stunT = f.time;
      skill(c, e, 'bind', { row: p.row, x: p.col + 0.5, plant: p.uid });
    }
  } else if (f.shield) {
    for (const q of s.enemies) {
      if (q.dead || q.boss || q.shell > 0) continue;
      q.shield = Math.max(q.shield, f.shield); q.maxShield = Math.max(q.maxShield, f.shield);
      skill(c, e, 'bubble', { row: q.row, x: q.x, foe: q.uid });
    }
  } else if (f.steal) {
    const n = Math.min(f.max, Math.floor(s.sun * f.steal));
    if (n > 0) { s.sun -= n; skill(c, e, 'steal', { n, row: e.trow, x: e.tcol + 0.5 }); }
  }
}

function startSkill(c, e, k) {
  const { s } = c;
  e.skT = k.every;
  if (!k.warn) { phase(e, 'cast', 'cast', CAST); e.did = false; return; }
  const targets = s.plants.filter((p) => !p.dead && !isTrap(p) && p.col + 0.5 < e.x);
  if (!targets.length) { phase(e, 'cast', 'cast', CAST); e.did = false; return; }
  const p = pickOne(s, targets);
  e.trow = p.row; e.tcol = p.col;
  if (k.swoop) s.warns.push({ kind: 'swoop', row: p.row, col: p.col, t: 0, dur: k.warn, uid: e.uid });
  else { e.row = p.row; s.warns.push({ kind: 'charge', row: p.row, t: 0, dur: k.warn, uid: e.uid }); }
  phase(e, 'warn', 'cast', k.warn);
}

function startDash(c, e, k) {
  dropWarn(c.s, e);
  e.hx = e.x;
  e.struck = [];
  if (k.swoop) { e.row = bossRow(c.s, e.trow); phase(e, 'dash', 'charge', SWOOP_DOWN); } else {
    phase(e, 'dash', 'charge', Math.max(0.2, (e.x - DASH_END) / DASH_SPEED));
    skill(c, e, 'charge');
  }
  c.ev.push({ t: 'charge', uid: e.uid, row: e.row, x: e.x });
}

function startBack(c, e, k) {
  e.bx = e.x;
  e.row = bossRow(c.s, e.row);
  if (k.swoop) phase(e, 'back', 'fly', SWOOP_BACK); else { phase(e, 'back', 'walk', Math.max(0.8, Math.abs(e.hx - e.x) / TROT_SPEED)); e.face = 1; }
  summon(c, e, k, false);
}

function dashSwoop(c, e, k) {
  e.x = e.hx + (e.tcol + 0.9 - e.hx) * Math.min(1, e.pt / e.stDur) ** 2;
  if (e.pt < e.stDur) return;
  skill(c, e, 'swoop', { row: e.trow, col: e.tcol, x: e.tcol + 0.5 });
  const p = at(c, e.trow, e.tcol);
  if (p && !p.dead && !isTrap(p)) damagePlant(c, p, k.swoop, null);
  fierce(c, e);
  startBack(c, e, k);
}

function dashCharge(c, e, k) {
  const from = e.x;
  e.x = Math.max(DASH_END, e.x - DASH_SPEED * c.dt);
  for (let col = COLS - 1; col >= 0; col--) {
    const edge = col + 0.5 + REACH_FRONT;
    if (col + 0.5 > from || edge < e.x) continue; // so với tâm cây: đang tì sát tường mà lao thì tường vẫn chặn
    const p = at(c, e.row, col);
    if (!p || p.dead || isTrap(p) || e.struck.includes(p.uid)) continue;
    e.struck.push(p.uid);
    const solid = isWall(p) && p.hp >= k.stopHp;
    damagePlant(c, p, k.chargeDmg, null);
    if (!solid) continue;
    e.x = Math.min(from, edge);
    e.vuln = 1; e.vulnT = k.dazed;
    phase(e, 'daze', 'stunned', k.dazed);
    skill(c, e, 'dazed');
    return;
  }
  if (e.x <= DASH_END) startBack(c, e, k);
}

/** Trùm vượt cửa lúc nhà còn chịu được: bị đẩy lùi, đòn đang ra thì bỏ. */
export function repel(c, e, by) {
  dropWarn(c.s, e);
  if (e.ph) endPhase(e);
  e.x += by;
}

/** Trả về true khi trùm đang bận một pha, lúc đó nó không đi và không ăn. */
export function stepBoss(c, e, def) {
  const { s, dt } = c, k = def.skill;
  if (def.shieldRegen && e.shield <= 0 && e.maxShield > 0) {
    e.shT = (e.shT || 0) + dt;
    if (e.shT >= def.shieldRegen) { e.shT = 0; e.shield = e.maxShield; skill(c, e, 'shield'); }
  }
  if (def.molt && !e.ph && e.molts < def.molt.length && e.hp / e.maxHp <= def.molt[e.molts]) {
    e.molts++;
    e.sv *= MOLT_SPEED;
    e.slow = e.slowT = e.burn = e.burnT = e.stunT = 0;
    c.ev.push({ t: 'molt', uid: e.uid, row: e.row, x: e.x });
    phase(e, 'molt', 'cast', MOLT);
  }
  if (!e.ph) {
    if (e.stunT > 0) return false; // choáng thì đòn cũng chậm lại theo
    e.skT -= dt;
    if (e.skT > 0 || e.x > SIGHT_X) return false;
    startSkill(c, e, k);
  }
  e.pt += dt;
  e.v = 0;
  if (e.stunT > 0) e.stunT = Math.max(0, e.stunT - dt);
  switch (e.ph) {
    case 'cast':
      if (!e.did && e.pt >= CAST / 2) {
        e.did = true;
        if (k.stunRange) stomp(c, e, k);
        if (k.wash) { skill(c, e, 'wave'); wave(c, k.wash); }
        if (!k.warn) fierce(c, e);
        summon(c, e, k, e.id === 'vuasau');
      }
      if (e.pt >= CAST) endPhase(e);
      break;
    case 'molt':
      if (e.pt >= MOLT) endPhase(e);
      break;
    case 'warn':
      for (const w of s.warns) if (w.uid === e.uid) w.t = Math.min(w.dur, e.pt);
      e.x -= def.speed * pace(c, e) * dt;
      if (e.pt >= k.warn) startDash(c, e, k);
      break;
    case 'dash':
      if (k.swoop) dashSwoop(c, e, k); else dashCharge(c, e, k);
      break;
    case 'daze':
      if (e.pt >= k.dazed) startBack(c, e, k);
      break;
    case 'back': {
      const f = Math.min(1, e.pt / e.stDur);
      e.x = e.bx + (e.hx - e.bx) * f;
      if (f >= 1) {
        endPhase(e);
        const again = s.def.rules?.fierce && FIERCE[e.id]?.again;
        if (again) { e.again = !e.again; if (e.again) e.skT = again; }
      }
      break;
    }
  }
  if (e.ph) e.stT = Math.min(e.stDur, e.pt);
  return true;
}
