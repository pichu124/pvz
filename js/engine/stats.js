// Bảng chỉ số của cây sau mọi nâng cấp, và tổng hiệu ứng riêng của thẻ.
// Thứ tự: gốc, cấp 2, nhánh, ghép cây, vườn ươm, thẻ, rồi hào quang.
import { PLANT } from '../data/plants.js';
import { COMBO } from '../data/combos.js';
import { CARD } from '../data/cards.js';
import { CHARM } from '../data/run.js';
import { PLANT_META, HOME_BY_ID } from '../data/nursery.js';

export function applyMods(st, m) {
  if (m.set) for (const k in m.set) st[k] = m.set[k];
  // Nhân vào chỉ số cây không có thì bỏ qua: thẻ "+15% sát thương" không biến tường thành cây bắn.
  if (m.mul) for (const k in m.mul) if (k in st) st[k] *= m.mul[k];
  if (m.add) for (const k in m.add) st[k] = (st[k] || 0) + m.add[k];
  if (m.max) for (const k in m.max) st[k] = Math.max(st[k] || 0, m.max[k]);
}

export const metaLevel = (s, id) => s.meta.plants[id] || 0;
export const homeLevel = (s, id) => Math.min(s.meta.home[id] || 0, HOME_BY_ID[id].max);

const matches = (m, plant, level) => (!m.plant || m.plant === plant.id) && (!m.tag || plant.tags.includes(m.tag)) && (!m.minLevel || level >= m.minLevel);

function build(s, id, level, branch, mix) {
  const def = PLANT[id], st = { ...def.stats };
  if (level >= 2) applyMods(st, def.l2);
  if (level >= 3 && branch) applyMods(st, def[branch]);
  if (mix) for (const m of mix.split(',')) if (COMBO[m]?.to[id]) applyMods(st, COMBO[m].to[id]);
  const up = 1 + PLANT_META.per * metaLevel(s, id);
  for (const k of PLANT_META.keys) if (k in st) st[k] *= up;
  for (const cid in s.cards.owned) {
    for (const m of CARD[cid].mods || []) {
      if (matches(m, def, level)) for (let i = 0; i < s.cards.owned[cid]; i++) applyMods(st, m);
    }
  }
  for (const id of s.def.charms || []) for (const m of CHARM[id].mods || []) if (matches(m, def, level)) applyMods(st, m); // bùa của chuyến đi buôn
  const r = s.def.rules || {};
  if (r.plantHp && 'hp' in st) st.hp *= r.plantHp;
  if (r.plantDmg && 'dmg' in st) st.dmg *= r.plantDmg;
  return st;
}
const ruleOf = (s, k) => (s.def.rules && s.def.rules[k]) || 1;

const SPECIAL0 = { crit: 0, boomChance: 0, boomDmg: 0, sunOnKill: 0, coinMul: 0, bossDmg: 0, doubleShot: 0, revive: 0, rageMul: 0, upgradeMul: 1, seedCdMul: 1, enemySpeedMul: 1 };

function specialsOf(s) {
  const out = { ...SPECIAL0 };
  for (const id of s.def.charms || []) for (const [k, v] of Object.entries(CHARM[id].special || {})) out[k] = SPECIAL0[k] === 1 ? out[k] * v : out[k] + v;
  for (const cid in s.cards.owned) {
    const sp = CARD[cid].special, n = s.cards.owned[cid];
    // Khóa khởi đầu bằng 1 thì nhân dồn, còn lại cộng dồn.
    for (const k in sp) if (k in out) out[k] = SPECIAL0[k] === 1 ? out[k] * sp[k] ** n : out[k] + sp[k] * n;
  }
  return out;
}

// Bộ nhớ đệm chỉ suy ra từ state (thẻ đang có), nên mất đi thì tính lại vẫn y như cũ.
const CACHE = new WeakMap();
export function derived(s) {
  let sig = '';
  for (const k in s.cards.owned) sig += k + s.cards.owned[k];
  let d = CACHE.get(s);
  if (!d || d.sig !== sig) CACHE.set(s, d = { sig, base: new Map(), sp: specialsOf(s) });
  return d;
}

/** mix: danh sách cặp ghép đang có, như p.mix. */
export function baseStats(s, d, id, level, branch, mix = '') {
  const key = `${id}${level}${branch || ''}|${mix}`;
  let st = d.base.get(key);
  if (!st) d.base.set(key, st = build(s, id, level, branch, mix));
  return st;
}
export const statsOf = (c, p) => baseStats(c.s, c.d, p.id, p.level, p.branch, p.mix);

/** Những cây đang phủ hào quang lên cây khác; gom một lần rồi dùng cho cả sân. */
export function auraSources(s, d) {
  const out = [];
  for (const q of s.plants) {
    if (q.dead || q.stunT > 0) continue; // cây choáng thì thôi che chở
    const st = baseStats(s, d, q.id, q.level, q.branch, q.mix);
    if (st.auraRadius && (st.haste || st.dmgAura || st.healAura)) out.push({ q, st });
  }
  return out;
}

/** Hào quang phủ lên một ô: mỗi loại lấy cái mạnh nhất. Cây không tự phủ mình. */
export function auraAt(sources, p, out = {}) {
  out.haste = out.dmgAura = out.healAura = 0;
  for (const { q, st } of sources) {
    const r = st.auraRadius;
    if (q.uid === p.uid || q.dead || Math.abs(q.row - p.row) > r || Math.abs(q.col - p.col) > r) continue;
    if (st.haste > out.haste) out.haste = st.haste;
    if (st.dmgAura > out.dmgAura) out.dmgAura = st.dmgAura;
    if (st.healAura > out.healAura) out.healAura = st.healAura;
  }
  return out;
}

export function effectiveAs(s, p, level, branch) {
  const d = derived(s), st = { ...baseStats(s, d, p.id, level, branch, p.mix) }, a = auraAt(auraSources(s, d), p);
  if (st.every) st.every /= 1 + a.haste;
  if (st.sunEvery) st.sunEvery /= 1 + a.haste;
  if (st.dmg) st.dmg *= 1 + a.dmgAura;
  return st;
}
export const effective = (s, plant) => effectiveAs(s, plant, plant.level, plant.branch);

// --- Giá và thời gian hồi ---
export const plantCost = (s, id) => Math.round(PLANT[id].cost * (metaLevel(s, id) >= 5 ? PLANT_META.costMulAt5 : 1) * ruleOf(s, 'costMul'));
export const seedCooldown = (s, id) => PLANT[id].cooldown * (metaLevel(s, id) >= 10 ? PLANT_META.cdMulAt10 : 1)
  * (1 - HOME_BY_ID.phan.effect.seedCd * homeLevel(s, 'phan')) * derived(s).sp.seedCdMul * ruleOf(s, 'cdMul');
export const upgradeCost = (s, step) => Math.round(step.cost * (1 - HOME_BY_ID.nghe.effect.upgradeCost * homeLevel(s, 'nghe')) * derived(s).sp.upgradeMul);
export const coinMul = (s) => 1 + HOME_BY_ID.cho.effect.coin * homeLevel(s, 'cho') + derived(s).sp.coinMul;
