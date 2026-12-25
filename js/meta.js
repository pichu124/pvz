// Tiến trình ngoài trận: mở cây, mở màn, vườn ươm, thưởng. Hàm thuần, không sửa bản lưu truyền vào.
import { PLANTS, PLANT } from './data/plants.js';
import { LEVELS, LEVEL, ENDLESS, CHALLENGES, CHALLENGE } from './data/levels.js';
import { HARD, HARD_LEVELS, HARD_LEVEL } from './data/hard.js';
import { PLANT_META, HOME, HOME_BY_ID, BASE_SLOTS } from './data/nursery.js';
import { ENEMY } from './data/enemies.js';
import { COMBO, COMBO_COINS } from './data/combos.js';
import { BADGES, BADGE } from './data/badges.js';
import { RUN } from './data/run.js';
import { newRun, afterBattle, payout, normalizeRun, TOTAL_STOPS } from './run.js';
import { RAID, RAIDS, RAID_BY_ID } from './data/raid.js';
import { PETS, PET, PET_MAX } from './data/pets.js';
import { WEAR, WEAR_BY_ID } from './data/wear.js';
import { STORY_BY_ID } from './data/story.js';
import { MAKER } from './data/maker.js';
import { customDef, readMap, mapKey, mapMine, mapWon } from './custom.js';
import { DAILY, dailyDef, dailyScore, dayNumber } from './data/daily.js';

export const REPLAY_RATE = 0.4; // thắng lại màn cũ được 40% thưởng
export const STAR_COINS = 20;
export const DUEL_COINS = 60; // thắng một lời thách lần đầu
export const SPEEDS = [1, 2, 3];

export const newSave = () => ({
  v: 1,
  coins: 0,
  levels: {},
  hard: {}, // sao ở Vườn Dữ
  plants: {},
  bought: [],
  home: {},
  endless: { best: 0, kills: 0 },
  challenges: {},
  daily: { day: '', streak: 0, days: 0, went: false, won: false, score: 0, stars: 0, top: 0 },
  run: null, // chuyến đi buôn đang dở (js/run.js)
  trip: { runs: 0, wins: 0, best: 0, tier: 0 }, // tier: cấp chuyến cao nhất đã mở
  duels: { wins: 0, best: {}, done: [] }, // best: điểm cao nhất theo khóa lời thách; done: lời thách đã thắng
  name: '', // tên ký dưới link gửi bạn bè
  pets: { own: {}, pick: '' }, // bạn đồng hành: cấp từng con và con đang dắt theo
  story: [], // các đoạn truyện đã xem
  wear: { own: [], on: {} }, // trang phục: món đã mua, và mỗi cây đang mặc gì { dau, mat, minh }
  maps: { mine: [], won: [] }, // màn tự chế: mine là id các màn của mình, won là khóa các màn đã qua
  raids: {}, // sao ở chế độ làm quái
  combos: [],
  badges: [],
  tally: { kills: 0, bosses: 0 },
  seen: { enemies: [], tips: [] },
  loadout: [],
  settings: { music: 0.6, sfx: 0.8, calm: false, speed: 1 },
});

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const int = (x, lo, hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.floor(x))) : lo);
const num = (x, lo, hi, or) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : or);
const ids = (x, ok) => (Array.isArray(x) ? [...new Set(x.filter((id) => typeof id === 'string' && ok(id)))] : []);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const table = (x, max) => {
  const out = {};
  if (isObj(x)) for (const [k, v] of Object.entries(x)) { const n = max(k); if (n && int(v, 0, n)) out[k] = int(v, 0, n); }
  return out;
};

/** Chợ hôm nay: day là ngày chơi gần nhất, went/won/score/stars là của riêng ngày đó; days và top là cả đời. */
function dailyOf(x) {
  const r = isObj(x) ? x : {}, d = newSave().daily;
  if (typeof r.day !== 'string' || dayNumber(r.day) === null) return d;
  return { day: r.day, streak: int(r.streak, 0, 99_999), days: int(r.days, 0, 99_999), went: r.went === true, won: r.won === true, score: int(r.score, 0, 1e6), stars: int(r.stars, 0, 3), top: int(r.top, 0, 1e6) };
}

const mapsOf = (x) => { const r = isObj(x) ? x : {}; return { mine: ids(r.mine, (id) => !!readMap(id)).slice(0, MAKER.keep), won: ids(r.won, (k) => /^[0-9a-z]{1,8}$/.test(k)).slice(-200) }; };

/** Món lạ, món chưa mua, món đeo sai chỗ đều bỏ. */
const wearOf = (x) => {
  const r = isObj(x) ? x : {}, own = WEAR.map((w) => w.id).filter((id) => Array.isArray(r.own) && r.own.includes(id)), on = {};
  for (const [plant, set] of Object.entries(isObj(r.on) ? r.on : {})) {
    if (!has(PLANT, plant) || !isObj(set)) continue;
    const kept = Object.entries(set).filter(([slot, id]) => own.includes(id) && WEAR_BY_ID[id].slot === slot);
    if (kept.length) on[plant] = Object.fromEntries(kept);
  }
  return { own, on };
};

const petsOf = (x) => { const r = isObj(x) ? x : {}, own = table(r.own, (k) => (has(PET, k) ? PET_MAX : 0)); return { own, pick: own[r.pick] ? r.pick : '' }; };

const DUEL_KEEP = 60; // nhớ chừng này lời thách gần nhất
function duelsOf(x) {
  const r = isObj(x) ? x : {}, key = (k) => /^[0-9a-z]{1,8}$/.test(k);
  return { wins: int(r.wins, 0, 1e6), best: Object.fromEntries(Object.entries(isObj(r.best) ? r.best : {}).filter(([k, v]) => key(k) && int(v, 0, 1e7)).slice(-DUEL_KEEP).map(([k, v]) => [k, int(v, 0, 1e7)])), done: ids(r.done, key).slice(-DUEL_KEEP) };
}

/** Nắn dữ liệu lạ (bản cũ, mã lưu bị sửa) về bản lưu hợp lệ. Không cứu được thì trả null. */
export function normalizeSave(raw) {
  if (!isObj(raw) || raw.v !== 1) return null;
  const d = newSave(), st = isObj(raw.settings) ? raw.settings : {}, seen = isObj(raw.seen) ? raw.seen : {}, en = isObj(raw.endless) ? raw.endless : {}, ta = isObj(raw.tally) ? raw.tally : {};
  const known = (id) => has(PLANT, id);
  return {
    v: 1,
    coins: int(raw.coins, 0, 9_999_999),
    levels: table(raw.levels, (k) => (has(LEVEL, k) ? 3 : 0)),
    hard: table(raw.hard, (k) => (has(HARD_LEVEL, k) ? 3 : 0)),
    plants: table(raw.plants, (k) => (known(k) ? PLANT_META.max : 0)),
    bought: ids(raw.bought, (id) => known(id) && !!PLANT[id].unlock.coins),
    home: table(raw.home, (k) => (has(HOME_BY_ID, k) ? HOME_BY_ID[k].max : 0)),
    endless: { best: int(en.best, 0, 1e6), kills: int(en.kills, 0, 1e9) },
    challenges: Object.fromEntries(Object.entries(isObj(raw.challenges) ? raw.challenges : {}).filter(([k, v]) => v === true && has(CHALLENGE, k))),
    daily: dailyOf(raw.daily),
    pets: petsOf(raw.pets),
    wear: wearOf(raw.wear),
    story: ids(raw.story, (id) => has(STORY_BY_ID, id)),
    maps: mapsOf(raw.maps),
    raids: table(raw.raids, (id) => (has(RAID_BY_ID, id) ? 3 : 0)),
    duels: duelsOf(raw.duels),
    name: typeof raw.name === 'string' ? raw.name.slice(0, 32) : '',
    run: normalizeRun(raw.run),
    trip: { runs: int(raw.trip?.runs, 0, 1e6), wins: int(raw.trip?.wins, 0, 1e6), best: int(raw.trip?.best, 0, TOTAL_STOPS), tier: int(raw.trip?.tier, 0, RUN.maxTier) },
    combos: ids(raw.combos, (id) => has(COMBO, id)),
    badges: ids(raw.badges, (id) => has(BADGE, id)),
    tally: { kills: int(ta.kills, 0, 1e9), bosses: int(ta.bosses, 0, 1e9) },
    seen: { enemies: ids(seen.enemies, (id) => has(ENEMY, id)), tips: ids(seen.tips, () => true).slice(0, 200) },
    loadout: ids(raw.loadout, known),
    settings: {
      music: num(st.music, 0, 1, d.settings.music),
      sfx: num(st.sfx, 0, 1, d.settings.sfx),
      calm: st.calm === true,
      speed: SPEEDS.includes(st.speed) ? st.speed : 1,
    },
  };
}

const won = (save, id) => (save.levels[id] || 0) > 0;

export function plantState(save, id) {
  const u = PLANT[id].unlock;
  if (u.start || save.bought.includes(id) || (u.level && won(save, u.level))) return 'open';
  if (u.level) return { need: 'level', level: u.level };
  return { need: 'coins', coins: u.coins, ready: !u.after || won(save, u.after), after: u.after };
}

export const unlocked = (save) => PLANTS.filter((p) => plantState(save, p.id) === 'open').map((p) => p.id);
export const slotCount = (save) => BASE_SLOTS + (save.home['o-cay'] || 0) * HOME_BY_ID['o-cay'].effect.slots;

export const hardOpen = (save) => won(save, HARD.after);
/** Hai chiến dịch dùng chung bản đồ: thường (save.levels) và Vườn Dữ (save.hard). */
export const campOf = (save, mode) => (mode === 'hard' ? { list: HARD_LEVELS, stars: save.hard } : { list: LEVELS, stars: save.levels });
export const isCamp = (mode) => mode === 'campaign' || mode === 'hard';

export function levelOpen(save, id, mode) {
  if (mode === 'hard') { const i = HARD_LEVELS.findIndex((l) => l.id === id); return hardOpen(save) && i >= 0 && (i === 0 || save.hard[id] > 0 || save.hard[HARD_LEVELS[i - 1].id] > 0); }
  const i = LEVELS.findIndex((l) => l.id === id);
  return i === 0 || (i > 0 && (won(save, id) || won(save, LEVELS[i - 1].id)));
}
/** Màn làm quái mở lần lượt; màn đầu mở sau khi qua RAID.after. */
export const raidOpen = (save, id) => { const n = RAIDS.findIndex((r) => r.id === id); return n === 0 ? won(save, RAID.after) : n > 0 && !!save.raids[RAIDS[n - 1].id]; };
export { mapMine, mapWon };
export const makerOpen = (save) => won(save, MAKER.after);
export const challengeOpen = (save, id) => has(CHALLENGE, id) && (!CHALLENGE[id].after || won(save, CHALLENGE[id].after));
export const dailyOpen = (save) => won(save, DAILY.after);
export const tripOpen = (save) => won(save, RUN.after);
export const endlessOpen = (save) => won(save, ENDLESS.unlockAfter);

/** Màn nên chơi tiếp: màn đầu tiên đã mở mà chưa thắng; xong hết thì null. */
export const nextLevel = (save, mode) => { const c = campOf(save, mode); return c.list.find((l) => !(c.stars[l.id] > 0)) || null; };
export const levelAfter = (id, mode) => { const { list } = campOf(newSave(), mode); return list[list.findIndex((l) => l.id === id) + 1] || null; };

export function buyPlant(save, id) {
  const st = has(PLANT, id) ? plantState(save, id) : null;
  if (!st) return { ok: false, reason: 'la', save };
  if (st === 'open') return { ok: false, reason: 'co', save };
  if (st.need !== 'coins' || !st.ready) return { ok: false, reason: 'khoa', save };
  if (save.coins < st.coins) return { ok: false, reason: 'xu', save };
  return { ok: true, save: { ...save, coins: save.coins - st.coins, bought: [...save.bought, id] } };
}

export function upPlant(save, id) {
  if (!has(PLANT, id) || plantState(save, id) !== 'open') return { ok: false, reason: 'khoa', save };
  const lv = save.plants[id] || 0;
  if (lv >= PLANT_META.max) return { ok: false, reason: 'max', save };
  const cost = PLANT_META.cost(lv);
  if (save.coins < cost) return { ok: false, reason: 'xu', save };
  return { ok: true, save: { ...save, coins: save.coins - cost, plants: { ...save.plants, [id]: lv + 1 } } };
}

export function upHome(save, id) {
  const h = has(HOME_BY_ID, id) ? HOME_BY_ID[id] : null;
  if (!h) return { ok: false, reason: 'la', save };
  const lv = save.home[id] || 0;
  if (lv >= h.max) return { ok: false, reason: 'max', save };
  if (save.coins < h.cost[lv]) return { ok: false, reason: 'xu', save };
  return { ok: true, save: { ...save, coins: save.coins - h.cost[lv], home: { ...save.home, [id]: lv + 1 } } };
}

export const petOpen = (save, id) => won(save, PET[id].after);
/** Con vật dắt vào trận, dạng { id, lv }; không dắt con nào thì null. */
export const petOf = (save) => (save.pets.pick ? { id: save.pets.pick, lv: save.pets.own[save.pets.pick] } : null);
export const pickPet = (save, id) => ({ ...save, pets: { ...save.pets, pick: save.pets.own[id] ? id : '' } });
/** Đón về (cấp 0 lên 1, tự dắt theo luôn) hoặc cho ăn lên cấp. */
export function upPet(save, id) {
  if (!has(PET, id) || !petOpen(save, id)) return { ok: false, reason: 'khoa', save };
  const lv = save.pets.own[id] || 0, cost = PET[id].cost[lv];
  if (lv >= PET_MAX) return { ok: false, reason: 'max', save };
  if (save.coins < cost) return { ok: false, reason: 'xu', save };
  return { ok: true, save: { ...save, coins: save.coins - cost, pets: { own: { ...save.pets.own, [id]: lv + 1 }, pick: lv ? save.pets.pick : id } } };
}
export const petReady = (save) => PETS.some((p) => petOpen(save, p.id) && (save.pets.own[p.id] || 0) < PET_MAX && save.coins >= p.cost[save.pets.own[p.id] || 0]);

/** Mặc hoặc cởi một món cho một cây; chỗ đó đang có món khác thì thay. */
export function putOn(save, plant, id) {
  const { [plant]: was = {}, ...rest } = save.wear.on, slot = WEAR_BY_ID[id].slot, { [slot]: old, ...set } = was;
  if (old !== id && save.wear.own.includes(id)) set[slot] = id;
  return { ...save, wear: { ...save.wear, on: Object.keys(set).length ? { ...rest, [plant]: set } : rest } };
}
/** Mua một món rồi mặc luôn cho cây đang chọn. */
export function buyWear(save, plant, id) {
  const w = has(WEAR_BY_ID, id) ? WEAR_BY_ID[id] : null;
  if (!w || save.wear.own.includes(id)) return { ok: false, reason: 'max', save };
  if (save.coins < w.cost) return { ok: false, reason: 'xu', save };
  return { ok: true, save: putOn({ ...save, coins: save.coins - w.cost, wear: { ...save.wear, own: [...save.wear.own, id] } }, plant, id) };
}

/** Chỉ số gốc của cây sau khi nâng ở vườn ươm, kèm giá trồng và thời gian hồi hạt. Dùng để hiện trước và sau. */
export function nurseryStats(id, lv) {
  const p = PLANT[id], k = 1 + PLANT_META.per * lv, stats = { ...p.stats };
  for (const key of PLANT_META.keys) if (stats[key]) stats[key] *= k;
  return {
    ...stats,
    cost: Math.round(p.cost * (lv >= 5 ? PLANT_META.costMulAt5 : 1)),
    cooldown: p.cooldown * (lv >= PLANT_META.max ? PLANT_META.cdMulAt10 : 1),
  };
}

/** Phiên chợ hôm nay nhìn từ bản lưu. streak: chuỗi ngày đang giữ; next: thưởng chuỗi nếu hôm nay đi chợ. */
export function dailyState(save, today) {
  const d = save.daily, n = dayNumber(today), gap = d.day ? n - dayNumber(d.day) : Infinity, same = gap === 0;
  const streak = same || gap === 1 ? d.streak : 0;
  return {
    went: same && d.went, won: same && d.won, score: same ? d.score : 0, stars: same ? d.stars : 0, streak, top: d.top,
    next: DAILY.streak * Math.min(DAILY.streakMax, same && d.went ? streak : streak + 1),
    back: gap < 0, // máy bị chỉnh lùi ngày: vẫn chơi được nhưng không thưởng lại
  };
}

function applyDaily(save, key, result, next, gained) {
  const d = save.daily, st = dailyState(save, key), score = dailyScore(result);
  gained.score = score;
  if (result.won && (st.won || st.back)) gained.coins -= dailyDef(key).reward;
  gained.first = result.won && !st.won && !st.back;
  if (st.back) return;
  gained.record = score > st.score;
  const go = !st.went && result.waves >= DAILY.minWaves, streak = go ? st.streak + 1 : st.streak;
  if (go) { gained.streak = streak; gained.streakCoins = DAILY.streak * Math.min(DAILY.streakMax, streak); gained.coins += gained.streakCoins; }
  next.daily = { day: key, streak, days: d.days + (go ? 1 : 0), went: st.went || go, won: st.won || result.won, score: Math.max(st.score, score), stars: Math.max(st.stars, result.stars || 0), top: Math.max(d.top, score) };
}

export const startRun = (save, seed, tier = 0) => ({ ...save, run: newRun(seed, Math.min(tier, save.trip.tier)) });
/** Khép chuyến đi buôn: trả xu, ghi sổ, đi trọn thì mở cấp kế. */
export function closeRun(save, run, won) {
  const coins = payout(run, won), t = save.trip, best = Math.max(t.best, run.stops), record = best > t.best;
  return { save: { ...save, coins: save.coins + coins, run: null, trip: { runs: t.runs + 1, wins: t.wins + (won ? 1 : 0), best, tier: won ? Math.min(RUN.maxTier, Math.max(t.tier, run.tier + 1)) : t.tier } }, gained: { coins, record } };
}

/**
 * Cộng kết quả trận vào bản lưu. def: đề của trận không tra được theo id (chuyến đi buôn...).
 * result.coins của engine đã gồm xu từ quái và đủ thưởng màn khi thắng, nên thắng lại thì trừ bớt phần thưởng.
 */
export function applyResult(save, { mode, id, result, def = defAt(mode, id) }) {
  const before = unlocked(save);
  const next = { ...save, endless: { ...save.endless } };
  const gained = { coins: Math.max(0, Math.round(result.coins || 0)), stars: 0, plants: [], first: false, record: false };

  if (isCamp(mode) && result.won) {
    const key = mode === 'hard' ? 'hard' : 'levels', old = save[key][id] || 0, stars = Math.min(3, Math.max(1, result.stars || 1));
    gained.first = old === 0;
    gained.stars = Math.max(0, stars - old);
    if (!gained.first) gained.coins -= Math.round(defAt(mode, id).reward * (1 - REPLAY_RATE));
    gained.coins += gained.stars * STAR_COINS;
    next[key] = { ...save[key], [id]: Math.max(old, stars) };
  } else if (mode === 'challenge' && result.won) {
    gained.first = !save.challenges[id];
    if (!gained.first) gained.coins -= Math.round(CHALLENGE[id].reward * (1 - REPLAY_RATE));
    next.challenges = { ...save.challenges, [id]: true };
  } else if (mode === 'run') {
    if (save.run?.stage === 'tran') {
      const x = afterBattle(save.run, result);
      gained.trip = { over: x.over, won: x.won, stops: x.run.stops, tier: x.run.tier };
      if (x.over) { const end = closeRun(save, x.run, x.won); next.run = null; next.trip = end.save.trip; gained.coins += end.gained.coins; gained.record = end.gained.record; } else next.run = x.run;
    }
  } else if (mode === 'custom') {
    gained.coins = Math.round(gained.coins * MAKER.coinRate);
    if (result.won) {
      const key = mapKey(readMap(id));
      gained.first = !save.maps.won.includes(key);
      if (gained.first && !mapMine(save, id)) gained.coins += MAKER.prize;
      next.maps = { ...save.maps, won: [...save.maps.won.filter((k) => k !== key), key] };
    }
  } else if (mode === 'raid') {
    if (result.won) {
      const old = save.raids[id] || 0, stars = Math.min(3, Math.max(1, result.stars || 1));
      gained.first = !old; gained.stars = Math.max(0, stars - old);
      if (old) gained.coins -= Math.round(def.reward * (1 - REPLAY_RATE));
      gained.coins += gained.stars * STAR_COINS;
      next.raids = { ...save.raids, [id]: Math.max(old, stars) };
    }
  } else if (mode === 'duel') {
    const score = dailyScore(result), target = def.duel.score, d = save.duels, old = d.best[id] || 0, beat = score > target, first = beat && !d.done.includes(id);
    gained.duel = { score, target, beat };
    gained.record = score > old;
    if (first) gained.coins += DUEL_COINS;
    const { [id]: _, ...rest } = d.best;
    next.duels = duelsOf({ wins: d.wins + (first ? 1 : 0), best: { ...rest, [id]: Math.max(old, score) }, done: first ? [...d.done, id] : d.done });
  } else if (mode === 'daily') applyDaily(save, id, result, next, gained);
  else if (mode === 'endless') {
    const waves = Math.max(0, Math.floor(result.waves || 0));
    gained.coins += waves * ENDLESS.coinPerWave;
    gained.record = waves > save.endless.best;
    next.endless = { best: Math.max(save.endless.best, waves), kills: Math.max(save.endless.kills, result.kills || 0) };
  }

  if (mode !== 'custom') next.tally = { kills: save.tally.kills + (result.kills || 0), bosses: save.tally.bosses + (result.bosses || 0) };
  gained.coins = Math.max(0, gained.coins);
  next.coins = save.coins + gained.coins;
  gained.plants = unlocked(next).filter((p) => !before.includes(p));
  // Cây vừa nhận tự vào ô trống của bộ đang dùng, khỏi quên mang đi thử.
  if (save.loadout.length) next.loadout = [...new Set([...save.loadout, ...gained.plants])].slice(0, Math.max(save.loadout.length, slotCount(next)));
  const { save: done, got } = award(next, mode === 'raid' || mode === 'custom' ? null : { r: result, mode, def });
  gained.badges = got;
  return { save: done, gained };
}

/** Đề của một trận theo chế độ. */
export const defAt = (mode, id) => (mode === 'campaign' ? LEVEL[id] : mode === 'hard' ? HARD_LEVEL[id] : mode === 'challenge' ? CHALLENGE[id] : mode === 'daily' ? dailyDef(id) : mode === 'endless' ? ENDLESS : mode === 'raid' ? RAID_BY_ID[id] : mode === 'custom' ? customDef(id) : null);

/** Trao mọi huy hiệu vừa đủ điều kiện, kèm xu. battle: { r, mode, def } khi vừa xong trận; không có thì chỉ xét loại đếm dần. */
export function award(save, battle = null) {
  const c = { s: save, open: unlocked(save).length, ...battle };
  const got = BADGES.filter((b) => !save.badges.includes(b.id) && (b.of ? b.of(c)[0] >= b.of(c)[1] : !!battle && b.when(c)));
  if (!got.length) return { save, got: [] };
  return { save: { ...save, coins: save.coins + got.reduce((a, b) => a + b.coins, 0), badges: [...save.badges, ...got.map((b) => b.id)] }, got: got.map((b) => b.id) };
}
/** Tiến độ [đã có, cần có] của huy hiệu đếm dần; loại một trận thì null. */
export const badgeProgress = (save, b) => { if (!b.of) return null; const [n, goal] = b.of({ s: save, open: unlocked(save).length }); return [Math.min(n, goal), goal]; };

export function markSeen(save, kind, id) {
  if (save.seen[kind].includes(id)) return save;
  return { ...save, seen: { ...save.seen, [kind]: [...save.seen[kind], id] } };
}

/** Tìm ra một cách ghép: ghi vào Sổ tay và thưởng xu, chỉ lần đầu. */
export function findCombo(save, id) {
  if (!has(COMBO, id) || save.combos.includes(id)) return save;
  return { ...save, coins: save.coins + COMBO_COINS, combos: [...save.combos, id] };
}

/** Các loại quái có thể gặp trong một màn, trùm đứng cuối. */
export function enemiesOf(def) {
  const bosses = def.boss ? [def.boss] : def.bossOrder || Object.values(def.rules?.bosses || {});
  return [...new Set([...Object.keys(def.pool), ...bosses])];
}

/**
 * Bộ cây gợi ý: đủ vai (nắng, đánh, đỡ) trước, rồi thêm cây khắc quái của màn, rồi cây cấp cao.
 */
export function suggestLoadout(save, def, slots) {
  const ban = def.rules?.ban || [], open = unlocked(save).filter((id) => !ban.includes(id)), foes = enemiesOf(def);
  const any = (...list) => foes.some((id) => list.includes(id));
  const score = {
    sen: 100, ot: 90, saurieng: any('heo', 'heotinh') ? 95 : 80,
    bacha: 62, macco: any('cua', 'cuachua', 'kien', 'caloc') ? 66 : 48, tre: any('kien', 'oc') ? 68 : 60,
    chanh: any('oc', 'cua', 'cuachua') ? 70 : 46, gung: 50,
    mit: any('kien', 'cua', 'boxit', 'caloc', 'ech') ? 72 : 64, khom: any('cua', 'cuachua', 'dia', 'sauchua') ? 73 : 58, thanhlong: any('ech', 'caloc', 'dia', 'qua') ? 69 : 56,
    dua: any('vuasau', 'cuachua', 'quachua', 'heotinh', 'heo', 'sauchua') ? 71 : 52,
  };
  return open.map((id) => [id, (score[id] || 0) + (save.plants[id] || 0)]).sort((a, b) => b[1] - a[1]).slice(0, slots).map(([id]) => id);
}

export const starTotal = (save) => Object.values(save.levels).reduce((a, b) => a + b, 0);
export { PLANTS, LEVELS, CHALLENGES, HOME };
