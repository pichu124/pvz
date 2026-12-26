// Xếp đợt quái theo ngân sách, thả quái, chuyển đợt, thắng trận.
import { LONG } from '../data/field.js';
import { ENEMY } from '../data/enemies.js';
import { SPAWN_X, nextRandom, rnd, weighted, newUid } from './util.js';
import { turnSky } from './weather.js';
import { tetWave } from './tet.js';
import { festWave } from './fest.js';
import { makeOffer, cardDue } from './cards.js';

export const FLAG_MUL = 1.7;    // khớp chú thích trong js/data/levels.js
const FIRST_WAIT = 14, TUTORIAL_WAIT = 18;
const CLEAR_WAIT = 3;           // sân sạch thì chờ thêm chừng này rồi tới đợt kế
const SPREAD = 0.6;
const GROUP_GAP = 0.5;
const CROWD = 48;               // quá đông thì quái chồng khít lên nhau và máy yếu bị giật; phần ngân sách dư đổi thành máu
const CALL_GUARD = 3;           // chạm đúp nút gọi đợt không được thả hai đợt

const rulesOf = (s) => s.def.rules || {};

export function bossOf(s, i) {
  const { def } = s, r = rulesOf(s);
  if (r.bosses) return r.bosses[i] || null;
  if (def.bossEvery) return i % def.bossEvery === 0 ? def.bossOrder[(i / def.bossEvery - 1) % def.bossOrder.length] : null;
  return def.boss && i === def.waves ? def.boss : null;
}
export function isFlag(s, i) {
  const { def } = s;
  if (def.flagEvery) return i % def.flagEvery === 0 && !bossOf(s, i);
  return (def.flags || []).includes(i);
}
export const waveBudget = (s, i) => s.def.budget * s.def.growth ** (i - 1) * (isFlag(s, i) ? FLAG_MUL : 1) * (rulesOf(s).budgetMul || 1);

/** Đợt mà một loại quái mới chắc chắn có mặt: đợt đầu tiên nó được phép ra và đủ ngân sách. */
function introWave(s, id) {
  const from = (s.def.from && s.def.from[id]) || 1;
  if (from <= 1 && s.def.meet !== id) return 0;
  for (let i = from; i < from + 40; i++) if (waveBudget(s, i) >= ENEMY[id].cost) return i;
  return 0;
}

/** Danh sách quái của đợt i, chỉ phụ thuộc seed và số đợt. at: giây tính từ đầu đợt. */
export function planWave(s, i) {
  const { def } = s, box = { rng: (Math.imul(s.seed ^ 0x9e3779b9, 0x85ebca6b) + Math.imul(i, 0xc2b2ae35)) >>> 0 };
  const open = Object.keys(def.pool).filter((id) => ((def.from && def.from[id]) || 1) <= i);
  const total = waveBudget(s, i);
  let left = total;
  const picks = [];
  const take = (id) => { picks.push(id); left -= ENEMY[id].cost; };
  for (const id of open) if (introWave(s, id) === i && ENEMY[id].cost <= left + 1e-9) take(id);
  while (picks.length < CROWD) {
    const w = {};
    let any = false;
    for (const id of open) if (ENEMY[id].cost <= left + 1e-9) { w[id] = def.pool[id]; any = true; }
    if (!any) break;
    take(weighted(box, w));
  }
  if (!picks.length && open.length) picks.push(open.reduce((a, b) => (ENEMY[b].cost < ENEMY[a].cost ? b : a)));

  const cheapest = Math.min(...open.map((id) => ENEMY[id].cost));
  const tough = picks.length >= CROWD && left > cheapest ? total / (total - left) : 1;

  // Xáo thứ tự, chia đều theo thời gian, rồi luôn thả vào hàng đang nhẹ gánh nhất.
  for (let k = picks.length - 1; k > 0; k--) { const j = Math.floor(nextRandom(box) * (k + 1)); [picks[k], picks[j]] = [picks[j], picks[k]]; }
  const span = def.gap * SPREAD, load = new Map(s.rows.map((r) => [r, 0])), out = [];
  picks.forEach((id, k) => {
    let row = s.rows[0], best = Infinity;
    for (const [r, v] of load) { const q = v + nextRandom(box) * 0.8; if (q < best) { best = q; row = r; } }
    load.set(row, load.get(row) + ENEMY[id].cost);
    const at = k === 0 ? 0 : ((k + nextRandom(box) * 0.8) / picks.length) * span;
    const n = ENEMY[id].group || 1;
    for (let j = 0; j < n; j++) {
      const u = { id, row, at: at + j * GROUP_GAP };
      if (j) u.tail = true;
      if (tough > 1) u.tough = tough;
      out.push(u);
    }
  });
  const boss = bossOf(s, i);
  if (boss) out.push({ id: boss, row: s.rows[Math.floor(s.rows.length / 2)], at: 1 });
  return out.sort((a, b) => a.at - b.at);
}

/** w: quái thuộc đợt nào, để biết đợt đó đã dọn sạch chưa. */
export function spawnEnemy(s, id, row, x = SPAWN_X, hpMul = 1, w = s.wave.index) {
  const def = ENEMY[id];
  const hp = def.hp * hpMul, shield = (def.shield || 0) * hpMul, shell = (def.shell || 0) * hpMul;
  const e = {
    uid: newUid(s), id, row, x, w, hp, maxHp: hp, shield, maxShield: shield, shell, maxShell: shell,
    st: def.air ? 'fly' : 'walk', stT: 0, stDur: 1, slow: 0, slowT: 0, stunT: 0, burn: 0, burnT: 0, vuln: 0, vulnT: 0,
    flash: 0, air: !!def.air, boss: !!def.boss, face: -1,
    sv: def.boss ? 1 : 0.93 + rnd(s) * 0.14, // lệch tốc độ chút ít để cả đàn không đi chồng khít lên nhau
    v: 0, jumps: def.jump || 0, charged: 0,
  };
  if (def.boss) Object.assign(e, { ph: '', pt: 0, skT: def.skill.every * 0.5, molts: 0, did: false });
  s.enemies.push(e);
  return e;
}

/** Máu quái tăng theo đợt (hpPerWave, hpFrom). Trùm chiến dịch giữ đúng số máu ghi trong sổ tay, chỉ vô tận mới tăng. */
export const hpMulAt = (s, w, boss) => (s.def.hpPerWave && !(boss && !s.def.bossEvery) ? 1 + s.def.hpPerWave * Math.max(0, w - (s.def.hpFrom || 0)) : 1) * ((boss ? rulesOf(s).bossHp : rulesOf(s).hpMul) || 1);
export const firstWait = (def) => (def.tutorial ? TUTORIAL_WAIT : FIRST_WAIT);
const hasMore = (s) => s.wave.total === null || s.wave.index < s.wave.total;

export function describeNext(s) {
  const w = s.wave, i = w.index + 1;
  w.flagNext = hasMore(s) && (isFlag(s, i) || !!bossOf(s, i));
}

function beginNext(c) {
  const { s } = c, w = s.wave;
  if (cardDue(s, w.index) && w.offered !== w.index) {
    w.offered = w.index;
    if (makeOffer(c)) return;
  }
  w.index++;
  w.timer = w.gap = s.def.gap;
  w.at = s.time;
  for (const u of planWave(s, w.index)) s.queue.push({ id: u.id, row: u.row, w: w.index, at: s.time + u.at, hp: hpMulAt(s, w.index, ENEMY[u.id].boss) * (ENEMY[u.id].boss ? LONG.bossHp : LONG.hp) * (u.tough || 1) });
  s.queue.sort((a, b) => a.at - b.at);
  c.ev.push({ t: 'waveStart', index: w.index, flag: isFlag(s, w.index), boss: bossOf(s, w.index) });
  turnSky(c, w.index);
  tetWave(c, w.index);
  festWave(c, w.index);
  describeNext(s);
}

export function stepWaves(c) {
  const { s, dt } = c, w = s.wave;
  let n = 0;
  while (n < s.queue.length && s.queue[n].at <= s.time) { const u = s.queue[n++]; spawnEnemy(s, u.id, u.row, SPAWN_X, u.hp, u.w); }
  if (n) s.queue.splice(0, n);
  w.left = s.queue.length + s.enemies.length;
  w.bossAlive = s.enemies.some((e) => e.boss);
  if (hasMore(s)) {
    w.timer -= dt;
    if (w.index > 0 && w.left === 0 && w.timer > CLEAR_WAIT) w.timer = CLEAR_WAIT;
    if (w.timer <= 1e-9) { w.timer = 0; beginNext(c); }
  } else if (w.left === 0) {
    s.status = 'won';
    c.ev.push({ t: 'win' });
  }
}

/** Các đợt còn quái trên sân hoặc đang chờ ra. */
export function openWaves(s) {
  const left = new Set();
  for (const u of s.queue) left.add(u.w);
  for (const e of s.enemies) if (!e.dead) left.add(e.w);
  return left;
}

/** Vì sao chưa gọi sớm được, null là gọi được. Chỉ cho chồng hai đợt: gọi dồn cả màn thì trâu húc một lượt là thắng. */
export function callBlock(s) {
  const w = s.wave;
  if (!hasMore(s)) return 'het';
  if (w.index > 0 && s.time - w.at < CALL_GUARD) return 'som';
  for (const i of openWaves(s)) if (i < w.index) return 'con';
  return null;
}

export function callEarly(c) {
  const { s } = c, w = s.wave, no = callBlock(s);
  if (no) return { ok: false, reason: no, bonus: 0 };
  const bonus = Math.max(0, Math.floor(w.timer + 1e-6));
  s.sun += bonus;
  s.stats.sunEarned += bonus;
  w.timer = 0;
  s.stats.calls = (s.stats.calls || 0) + 1;
  beginNext(c);
  return { ok: true, bonus };
}
