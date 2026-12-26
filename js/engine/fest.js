// Màn Trung Thu và mùa hè. state.fest là null ở mọi trận khác.
//   den: { row, t } hàng đang sáng; lan: { row, x, hit } hoặc null, lanT: chờ mấy giây nữa ra múa; dieu: { cd, uid, t, x0, x1 }
import { DEN, LAN, DIEU } from '../data/fest.js';
import { COLS, covers } from './util.js';
import { hurt, applyStun, applySlow, applyVuln } from './combat.js';
import { hpMulAt, isFlag } from './waves.js';
import { spawnSun } from './plants.js';

export function openFest(def) {
  const f = def.fest;
  return f ? { den: f.den ? { row: def.rows[0], t: 0 } : null, lanT: 0, lan: null, dieu: f.dieu ? { cd: DIEU.every, uid: 0, t: 0, x0: 0, x1: 0 } : null } : null;
}
export function festWave(c, i) {
  const { s } = c;
  if (s.fest && s.def.fest.lan && isFlag(s, i)) s.fest.lanT = LAN.wait;
}
const on = (e) => !e.dead && !e.under && e.x > -0.4;

export function stepFest(c) {
  const { s, dt } = c, f = s.fest;
  if (!f) return;
  if (f.den) {
    f.den.t += dt;
    if (f.den.t >= DEN.every) { f.den.t -= DEN.every; f.den.row = s.rows[(s.rows.indexOf(f.den.row) + 1) % s.rows.length]; c.ev.push({ t: 'den', row: f.den.row, x: COLS / 2 }); }
    for (const e of s.enemies) if (on(e) && covers(e, f.den.row)) { applySlow(e, DEN.slow, 0.25); applyVuln(e, DEN.vuln, 0.25); }
  }
  if (f.lanT > 0) {
    f.lanT -= dt;
    if (f.lanT <= 0) {
      const many = s.rows.map((row) => [s.enemies.filter((e) => on(e) && covers(e, row)).length, row]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0];
      f.lan = { row: many[1], x: -0.8, hit: [] };
      c.ev.push({ t: 'lan', row: f.lan.row, x: -0.8 });
    }
  }
  if (f.lan) {
    const l = f.lan;
    l.x += LAN.speed * dt;
    for (const e of s.enemies) if (on(e) && covers(e, l.row) && !l.hit.includes(e.uid) && Math.abs(e.x - l.x) < LAN.r + (e.boss ? 0.6 : 0)) {
      l.hit.push(e.uid);
      c.ev.push({ t: 'lanHit', uid: e.uid, row: e.row, x: e.x });
      hurt(c, e, LAN.dmg * hpMulAt(s, Math.max(1, s.wave.index), false), 'fest', null, 'lan');
      applyStun(c, e, LAN.stun);
    }
    if (l.x > COLS + 0.6) { f.lan = null; spawnSun(c, COLS - 1.5, l.row, LAN.gift, 'plant'); }
  }
  if (f.dieu) stepKite(c, f.dieu);
}

function stepKite(c, k) {
  const { s, dt } = c;
  if (!k.uid) {
    if ((k.cd -= dt) > 0) return;
    const e = s.enemies.filter((q) => on(q) && !q.boss && q.st !== 'jump' && q.st !== 'charge' && q.x < DIEU.reach).sort((a, b) => a.x - b.x || a.uid - b.uid)[0];
    if (!e) { k.cd = 0; return; }
    Object.assign(k, { cd: DIEU.every, uid: e.uid, t: 0, x0: e.x, x1: Math.min(COLS - 0.2, e.x + DIEU.back) });
    c.ev.push({ t: 'dieu', uid: e.uid, row: e.row, x: e.x });
    return;
  }
  k.t += dt;
  const e = s.enemies.find((q) => q.uid === k.uid && !q.dead), u = Math.min(1, k.t / DIEU.dur);
  if (e) { e.x = k.x0 + (k.x1 - k.x0) * u * u * (3 - 2 * u); applyStun(c, e, 0.15); }
  if (!e || u >= 1) { if (e) c.ev.push({ t: 'tha', uid: e.uid, row: e.row, x: e.x }); k.uid = 0; k.cd = DIEU.every - DIEU.dur; }
}
