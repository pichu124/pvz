// Chuyến Đi Buôn: đường đi, nhặt đồ, chợ, chuyện lạ. Hàm thuần: nhận chuyến, trả chuyến mới, số ngẫu nhiên nằm trong run.rng.
import { RUN, STOPS, ROAD, ACTS, LAND, POWER, CHARMS, CHARM, TALES, TALE, foesOf } from './data/run.js';
import { PLANTS, PLANT } from './data/plants.js';
import { CARDS, CARD, RARITY } from './data/cards.js';
import { nextRandom, weighted } from './engine/util.js';

const copy = (x) => JSON.parse(JSON.stringify(x));
const ROWS = [0, 1, 2, 3, 4];
const pick = (r, list) => list[Math.floor(nextRandom(r) * list.length)];
const no = (run, reason) => ({ ok: false, reason, run });
const yes = (run, got = []) => ({ ok: true, run, got });

/** Đường của một chặng: mỗi bến có { k: loại, to: [lối đi tiếp ở bến sau] }. */
function makeRoad(r, act) {
  const road = ROAD.map((f) => {
    const kinds = Object.keys(f.kinds);
    if (f.all) { const flip = nextRandom(r) < 0.5; return kinds.map((_, i) => ({ k: kinds[flip ? i : kinds.length - 1 - i], to: [] })); }
    const out = [], left = { ...f.kinds };
    for (let i = 0; i < f.n; i++) { const k = weighted(r, left); out.push({ k, to: [] }); if (k !== 'danh') left[k] *= 0.25; } // đừng để cả ba lối giống nhau
    if (act === 0) for (const s of out) if (s.k === 'du') { s.k = 'danh'; break; } // chặng đầu tối đa hai ổ dữ
    return out;
  });
  for (let f = 0; f < road.length - 1; f++) {
    const a = road[f], b = road[f + 1];
    a.forEach((s, i) => {
      const near = Math.round((i / Math.max(1, a.length - 1)) * (b.length - 1));
      s.to = [near];
      const side = near + (nextRandom(r) < 0.5 ? -1 : 1);
      if (b[side] && nextRandom(r) < 0.6) s.to.push(side);
    });
    b.forEach((_, j) => { if (!a.some((s) => s.to.includes(j))) a[Math.min(a.length - 1, Math.round((j / Math.max(1, b.length - 1)) * (a.length - 1)))].to.push(j); });
    for (const s of a) s.to = [...new Set(s.to)].sort((x, y) => x - y);
  }
  return road;
}
function openAct(r, act) {
  r.act = act; r.at = null; r.stage = 'duong';
  r.place = Math.floor(nextRandom(r) * ACTS[act].length);
  r.road = makeRoad(r, act);
}

export function newRun(seed, tier = 0) {
  const r = { v: 1, seed: seed >>> 0, rng: seed >>> 0, tier, act: 0, place: 0, at: null, road: [], stage: 'duong', plants: { ...RUN.start.plants }, cards: {}, charms: [], tired: [], money: RUN.start.money, sun: 0, offers: [], shop: null, tale: null, stops: 0, bosses: 0, kills: 0 };
  openAct(r, 0);
  // Trước khi lên đường được chọn thêm một cây: luôn có Sầu Riêng để người mới khỏi thiếu tường.
  const others = PLANTS.map((p) => p.id).filter((id) => !(id in r.plants) && id !== 'saurieng' && id !== 'gung'), a = pick(r, others);
  r.offers = [['saurieng', a, pick(r, others.filter((id) => id !== a))].map((id) => ({ t: 'plant', id }))];
  r.stage = 'qua';
  return r;
}
export const actOf = (r) => ACTS[r.act][r.place];
export const stopOf = (r) => (r.at ? r.road[r.at[0]][r.at[1]] : null);
/** Các lối đi được lúc này, là chỉ số ở bến kế. */
export const waysOf = (r) => (r.stage !== 'duong' ? [] : r.at ? stopOf(r).to : r.road[0].map((_, i) => i));
export const depthOf = (r, floor = r.at ? r.at[0] : 0) => r.act * ROAD.length + floor;
export const TOTAL_STOPS = ACTS.length * ROAD.length;

/* ---- Đồ nhặt ---- */
const owns = (r, id) => id in r.plants;
/** Thẻ có ích cho bộ cây đang có; thẻ dùng ngay trong trận thì không mang theo được. */
function cardFits(r, c) {
  if ((r.cards[c.id] || 0) >= c.max) return false;
  const sp = c.special || {};
  if (sp.sunNow || sp.buffaloNow || sp.coinMul) return false;
  const mine = Object.keys(r.plants).map((id) => PLANT[id]);
  return !c.mods || c.mods.some((m) => mine.some((p) => (!m.plant || m.plant === p.id) && (!m.tag || p.tags.includes(m.tag))));
}
const newPlants = (r) => (Object.keys(r.plants).length >= RUN.maxPlants ? [] : PLANTS.filter((p) => !owns(r, p.id)).map((p) => p.id));
const upable = (r) => Object.keys(r.plants).filter((id) => r.plants[id] < RUN.maxLv);
const charmsLeft = (r) => CHARMS.filter((c) => !r.charms.includes(c.id) && (!c.need || c.need.some((id) => owns(r, id)))).map((c) => c.id);

function drawItem(r, kind, taken, rarity) {
  const free = (t) => (id) => !taken.some((x) => x.t === t && x.id === id);
  if (kind === 'plant') { const l = newPlants(r).filter(free('plant')); return l.length ? { t: 'plant', id: pick(r, l) } : null; }
  if (kind === 'up') { const l = upable(r).filter(free('up')); return l.length ? { t: 'up', id: pick(r, l) } : null; }
  if (kind === 'charm') { const l = charmsLeft(r).filter(free('charm')); return l.length ? { t: 'charm', id: pick(r, l) } : null; }
  const l = CARDS.filter((c) => cardFits(r, c) && free('card')(c.id) && (!rarity || c.rarity === rarity));
  if (!l.length) return null;
  const w = {};
  for (const c of l) w[c.rarity] = RARITY[c.rarity].weight * (c.rarity === 'thuong' ? 1 : 1.3);
  const at = weighted(r, w);
  return { t: 'card', id: pick(r, l.filter((c) => c.rarity === at)).id };
}
function drawThree(r, kinds) {
  const out = [];
  for (const k of kinds) { const it = drawItem(r, k, out) || drawItem(r, 'card', out) || drawItem(r, 'up', out); if (it) out.push(it); }
  return out;
}
const lootOf = (r) => {
  const few = Object.keys(r.plants).length;
  return drawThree(r, few < 4 ? ['plant', 'plant', nextRandom(r) < 0.5 ? 'up' : 'card'] : few < 6 ? ['plant', 'up', 'card'] : [nextRandom(r) < 0.4 ? 'plant' : 'card', 'up', 'card']);
};
function gain(r, it) {
  if (it.t === 'plant') r.plants[it.id] = Math.min(4, r.act * 2); // cây nhặt muộn đã được chăm sẵn, khỏi thua kém
  else if (it.t === 'up') r.plants[it.id] = Math.min(RUN.maxLv, r.plants[it.id] + RUN.step);
  else if (it.t === 'card') r.cards[it.id] = (r.cards[it.id] || 0) + 1;
  else if (it.t === 'charm') r.charms.push(it.id);
}
export const priceOf = (r, it) => Math.round((it.t === 'card' ? RUN.price[CARD[it.id].rarity] : RUN.price[it.t]) * r.charms.reduce((a, c) => a * (CHARM[c].shop || 1), 1));

/* ---- Đi đường ---- */
export function enter(run, i) {
  if (!waysOf(run).includes(i)) return no(run, 'loi');
  const r = copy(run);
  r.at = [r.at ? r.at[0] + 1 : 0, i];
  const k = stopOf(r).k;
  if (k === 'cho') {
    const out = [];
    for (const kind of ['plant', 'up', 'card', 'card', 'charm']) { const it = drawItem(r, kind, out); if (it) out.push(it); }
    r.shop = [...out, { t: 'trau' }].map((it) => ({ ...it, sold: false }));
    r.stage = 'cho';
  } else if (k === 'la') { r.tale = pick(r, TALES).id; r.stage = 'la'; } else r.stage = k === 'nghi' ? 'nghi' : 'tran';
  return yes(r);
}
function moveOn(r) { r.stops++; r.shop = r.tale = null; r.stage = 'duong'; return r; }

/** Đề trận ở bến đang đứng: { def, garden, loadout, meta, seed }. Cùng một chuyến thì gọi mấy lần cũng ra y nhau. */
export function battleOf(run) {
  const { k } = stopOf(run), act = actOf(run), foes = foesOf(act.garden), d = depthOf(run), dice = { rng: (run.seed ^ Math.imul(d + 1, 0x9e3779b1) ^ Math.imul(run.at[1] + 1, 0x85ebca6b)) >>> 0 };
  const hard = POWER.hard[k], waves = POWER.waves[k], rules = { hpMul: POWER.hp(d) * (1 + RUN.tierHp * run.tier), bossHp: act.bossHp * (1 + RUN.tierHp * run.tier), tired: run.tired.slice() };
  let sun = POWER.startSun + run.sun;
  for (const id of run.charms) {
    const c = CHARM[id];
    sun += c.sun || 0;
    for (const [key, v] of Object.entries(c.rules || {})) rules[key] = typeof v === 'number' ? (rules[key] || 1) * v : v;
  }
  const pool = { ...foes.pool, ...(k === 'du' ? foes.dread : {}) }, from = {};
  if (pool.heo) from.heo = 3;
  if (pool.buom) from.buom = 3;
  const def = {
    id: `chuyen-${d}`, name: STOPS[k].name, garden: act.garden, rows: ROWS.slice(), water: [], blocked: [], ...copy(pick(dice, LAND[act.garden] || [{}])),
    waves, budget: POWER.budget(d) * hard * (1 + RUN.tierBudget * run.tier), growth: POWER.growth, hpPerWave: POWER.hpPerWave, hpFrom: 1, gap: POWER.gap, startSun: Math.max(50, sun + (act.garden === 'dem' ? 50 : 0)),
    pool, from, flags: k === 'trum' ? [] : [waves], cardsAfter: [], reward: 0, rules, deck: { ...run.cards }, charms: run.charms.slice(), ...(k === 'trum' ? { boss: act.boss } : {}),
  };
  if (d % 3 === 2 && k !== 'trum') def.weather = [[3, pick(dice, ['mua', 'gio', 'sam'])]];
  return { def, garden: act.garden, loadout: Object.keys(run.plants), meta: { plants: { ...run.plants }, home: { ...RUN.meta } }, seed: Math.floor(nextRandom(dice) * 4294967296) >>> 0 };
}

export const payout = (r, won) => Math.round((r.stops * RUN.pay.stop + r.bosses * RUN.pay.boss + (won ? RUN.pay.win : 0)) * (1 + RUN.pay.perLv * r.tier));

/** Trận vừa xong. Trả { run, over, won }: over là chuyến đã kết thúc (thua, hoặc hạ trùm cuối). */
export function afterBattle(run, result) {
  const r = copy(run), { k } = stopOf(r);
  r.kills += result.kills || 0;
  if (!result.won) return { run: r, over: true, won: false };
  r.tired = (result.gone || []).filter((x) => ROWS.includes(x));
  for (const c of r.charms) if (CHARM[c].back) r.tired.splice(0, CHARM[c].back);
  r.money += RUN.money[k] + RUN.moneyPerAct * r.act;
  moveOn(r);
  if (k === 'trum') {
    r.bosses++;
    if (r.act === ACTS.length - 1) return { run: r, over: true, won: true };
    r.tired = [];
    openAct(r, r.act + 1);
  }
  r.offers = [lootOf(r)];
  if (k !== 'danh') r.offers.push(drawThree(r, ['charm', 'charm', 'charm']).filter((x) => x.t === 'charm'));
  r.offers = r.offers.filter((o) => o.length);
  r.stage = r.offers.length ? 'qua' : 'duong';
  return { run: r, over: false, won: true };
}

/** Lấy món thứ i trong phần thưởng đang đưa ra; null là bỏ qua, đổi lấy ít đồng. */
export function take(run, i) {
  if (run.stage !== 'qua' || !run.offers.length || (i !== null && !run.offers[0][i])) return no(run, 'la');
  const r = copy(run), offer = r.offers.shift(), it = i === null ? { t: 'money', n: RUN.skip } : offer[i];
  if (i === null) r.money += RUN.skip; else gain(r, it);
  if (!r.offers.length) r.stage = 'duong';
  return yes(r, [it]);
}

export function buy(run, i) {
  const it = run.stage === 'cho' && run.shop?.[i];
  if (!it || it.sold) return no(run, 'la');
  if (it.t === 'trau' && !run.tired.length) return no(run, 'du');
  if (it.t === 'plant' && !newPlants(run).includes(it.id)) return no(run, 'day');
  const cost = priceOf(run, it);
  if (run.money < cost) return no(run, 'dong');
  const r = copy(run);
  r.money -= cost;
  if (it.t === 'trau') r.tired.shift(); else { r.shop[i].sold = true; gain(r, it); }
  return yes(r, [it]);
}
export const leave = (run) => (run.stage === 'cho' ? yes(moveOn(copy(run))) : no(run, 'la'));

/** Quán nước: plant = null thì gọi mọi con trâu về, không thì chăm cây đó. */
export function rest(run, plant = null) {
  if (run.stage !== 'nghi' || (plant !== null && !upable(run).includes(plant))) return no(run, 'la');
  const r = copy(run);
  if (plant === null) r.tired = []; else r.plants[plant] = Math.min(RUN.maxLv, r.plants[plant] + RUN.restUp);
  return yes(moveOn(r), [plant === null ? { t: 'buffalo', n: run.tired.length } : { t: 'up', id: plant }]);
}

/** Chọn trong Chuyện lạ. got kể lại đã được hay mất gì, luck là hên hay xui (nếu có đánh cược). */
export function answer(run, i) {
  const c = run.stage === 'la' && TALE[run.tale]?.choices[i];
  if (!c) return no(run, 'la');
  if ((c.cost || 0) > run.money) return no(run, 'dong');
  const r = copy(run), got = [];
  r.money -= c.cost || 0;
  const luck = c.odds ? nextRandom(r) < c.odds : null, fx = luck === null ? c.do : luck ? c.win : c.lose;
  if (fx.money) { r.money += fx.money; got.push({ t: 'money', n: fx.money }); }
  if (fx.sun) { r.sun += fx.sun; got.push({ t: 'sun', n: fx.sun }); }
  if (fx.buffalo > 0) { const n = Math.min(fx.buffalo, r.tired.length); r.tired.splice(0, n); if (n) got.push({ t: 'buffalo', n }); else { r.money += 20; got.push({ t: 'money', n: 20 }); } }
  for (let n = 0; n < -(fx.buffalo || 0); n++) { const left = ROWS.filter((x) => !r.tired.includes(x)); if (left.length) { r.tired.push(pick(r, left)); got.push({ t: 'buffalo', n: -1 }); } }
  for (const [key, kind] of [['plant', 'plant'], ['up', 'up'], ['charm', 'charm'], ['card', 'card']]) {
    const times = key === 'card' ? (fx.card ? 1 : 0) : fx[key] || 0;
    for (let n = 0; n < times; n++) { const it = drawItem(r, kind, [], key === 'card' ? fx.card : null) || drawItem(r, 'card', []) || drawItem(r, 'up', []); if (it) { gain(r, it); got.push(it); } }
  }
  return { ...yes(moveOn(r), got), luck };
}

/** Đọc lại chuyến từ bản lưu; lạ hay hỏng thì trả null (coi như chưa đi chuyến nào). */
export function normalizeRun(x) {
  try {
    if (!x || x.v !== 1 || !ACTS[x.act]?.[x.place] || !Array.isArray(x.road) || x.road.length !== ROAD.length) return null;
    const n = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, table = (o, has, max) => Object.entries(o).every(([k, v]) => Object.hasOwn(has, k) && n(v, 0, max));
    if (!x.road.every((f, i) => f.length > 0 && f.length <= 3 && f.every((s) => Object.hasOwn(STOPS, s.k) && s.to.every((t) => n(t, 0, x.road[i + 1].length - 1))))) return null;
    if (x.at && !x.road[x.at[0]]?.[x.at[1]]) return null;
    if (!table(x.plants, PLANT, RUN.maxLv) || !Object.keys(x.plants).length || Object.keys(x.plants).length > RUN.maxPlants || !table(x.cards, CARD, 9) || !x.charms.every((c) => Object.hasOwn(CHARM, c))) return null;
    const item = (it) => ({ plant: PLANT, up: x.plants, card: CARD, charm: CHARM }[it.t] ? Object.hasOwn({ plant: PLANT, up: x.plants, card: CARD, charm: CHARM }[it.t], it.id) : it.t === 'trau');
    if (!x.offers.every((o) => o.length && o.every(item)) || (x.shop && !x.shop.every(item))) return null;
    if (![x.money, x.stops, x.bosses, x.kills].every((v) => n(v, 0, 1e6)) || !n(x.sun, 0, 1000) || !n(x.tier, 0, RUN.maxTier) || !n(x.rng, 0, 2 ** 32) || !n(x.seed, 0, 2 ** 32)) return null;
    const fine = { duong: true, qua: x.offers.length > 0, cho: !!x.shop && !!x.at, la: Object.hasOwn(TALE, x.tale) && !!x.at, nghi: !!x.at, tran: !!x.at && ['danh', 'du', 'trum'].includes(x.road[x.at[0]][x.at[1]].k) };
    if (!Object.hasOwn(fine, x.stage) || !fine[x.stage]) return null;
    return { ...newRun(0), ...copy(Object.fromEntries(Object.keys(newRun(0)).map((k) => [k, x[k]]))), tired: [...new Set(x.tired)].filter((q) => ROWS.includes(q)) };
  } catch { return null; }
}
