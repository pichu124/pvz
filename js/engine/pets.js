// Bạn đồng hành trong trận. state.pet = { id, lv, cd, act } hoặc null; act = { t, uid, row, x, done } khi đang chạy ra.
import { PET, PET_ACT, normalizePet } from '../data/pets.js';
import { hurt, applyStun, kill } from './combat.js';
import { hpMulAt } from './waves.js';
import { takeSun } from './actions.js';

const FIRST = 0.4; // lần đầu chỉ chờ chừng này phần nhịp
export function openPet(s, pet) {
  const p = s.raid ? null : normalizePet(pet);
  return p && { ...p, cd: PET[p.id].every[p.lv - 1] * FIRST, act: null };
}
const seen = (e) => !e.dead && e.x > -0.5 && !e.under && e.st !== 'jump';

/** Chọn việc để làm: nắng cũ nhất, con quái sát nhà nhất, hay con mồi đi đầu. */
function aim(s, p, d) {
  if (p.id === 'ga') return s.suns.filter((u) => u.age > 0.9 && !u.lixi).sort((a, b) => b.age - a.age)[0] || null;
  const list = s.enemies.filter((e) => seen(e) && e.x < d.reach).sort((a, b) => a.x - b.x || a.uid - b.uid);
  return p.id === 'meo' ? list.find((e) => d.prey.includes(e.id)) || list[0] || null : list[0] || null;
}

export function stepPet(c) {
  const { s, dt } = c, p = s.pet;
  if (!p) return;
  const d = PET[p.id], a = p.act;
  if (!a) {
    if ((p.cd -= dt) > 0) return;
    const q = aim(s, p, d);
    if (!q) { p.cd = 0; return; }
    p.act = { t: 0, uid: q.uid, row: q.row, x: q.x, done: false };
    c.ev.push({ t: 'petGo', id: p.id, row: q.row, x: q.x });
    return;
  }
  a.t += dt;
  const q = (p.id === 'ga' ? s.suns : s.enemies).find((x) => x.uid === a.uid && !x.dead);
  if (q && !a.done) { a.row = q.row; a.x = q.x; }
  if (!a.done && a.t >= PET_ACT.hit) {
    a.done = true;
    if (q) strike(c, p, d, q);
  }
  if (a.t >= PET_ACT.end) { p.act = null; p.cd = Math.max(0.05, d.every[p.lv - 1] - PET_ACT.end); }
}

function strike(c, p, d, q) {
  const { s } = c, i = p.lv - 1;
  if (p.id === 'ga') { q.amount += d.extra[i]; takeSun(s, q, c.ev); return; }
  c.ev.push({ t: 'petBite', id: p.id, uid: q.uid, row: q.row, x: q.x });
  if (p.id === 'meo' && d.prey.includes(q.id)) { kill(c, q, null, 'pet'); return; }
  hurt(c, q, d.dmg[i] * (q.boss ? 1 : hpMulAt(s, q.w || 1, false)), 'pet', null, p.id);
  if (d.stun && !q.dead) applyStun(c, q, d.stun);
}
