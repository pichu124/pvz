// Cửa vào duy nhất của engine. Xem docs/CONTRACT.md mục 2.
// Thuần tính toán: không DOM, không giờ thật, không số ngẫu nhiên ngoài state.rng.
import { PLANT } from '../data/plants.js';
import { GARDEN } from '../data/levels.js';
import { HOME_BY_ID } from '../data/nursery.js';
import { COLS, context, rnd, weighted, newUid } from './util.js';
import { homeLevel, plantCost, seedCooldown } from './stats.js';
import { stepPlants, spawnSun } from './plants.js';
import { stepShots, stepPuddles } from './shots.js';
import { stepEnemies, stepBuffalo, stepRam } from './enemies.js';
import { flushBooms, sweep } from './combat.js';
import { stepWeather, blowing } from './weather.js';
import { stepWaves, firstWait, describeNext, callBlock, openWaves } from './waves.js';
import { takeSun } from './actions.js';
import { openRiver, stepRiver } from './river.js';
import { openTet, stepTet } from './tet.js';
import { openFest, stepFest } from './fest.js';
import { openPet, stepPet } from './pets.js';
import { openRaid, stepRaid, raidStars } from './raid.js';

export { effective } from './stats.js';
export { canPlace, place, upgrade, upgradeInfo, sell, pickSun, pickCard, rerollCards, callWave, ram, canRam } from './actions.js';

/** Nút Gọi sớm có bấm được lúc này không. */
export const canCallWave = (s) => s.status === 'play' && !s.cards.offer && callBlock(s) === null;

const MAX_DT = 1 / 20;
const BELT_START = 2;

export function createBattle({ mode, def, garden, loadout = [], meta = {}, seed = 1 }) {
  def = JSON.parse(JSON.stringify(def)); // state giữ bản riêng để lưu trận dở và không đụng dữ liệu gốc
  const rules = def.rules || {}, rows = def.rows.slice(), sky = GARDEN[def.garden || garden];
  Object.assign(def, def.cells?.[sky.id]); // vô tận: ô ngập, gốc cây tùy vườn được chọn
  let ids = rules.belt ? Object.keys(rules.belt.pool) : [...new Set(loadout)].filter((id) => PLANT[id] && !(rules.ban || []).includes(id));
  if (rules.slots) ids = ids.slice(0, rules.slots);
  const s = {
    v: 1, mode, defId: def.id, def, garden: sky.id, time: 0, status: 'play', rows, cols: COLS,
    sun: 0, lives: 0, slots: [], plants: [], enemies: [], shots: [], suns: [], puddles: [], warns: [],
    buffalo: rows.map((row) => ({ row, st: rules.noBuffalo ? 'none' : (rules.tired || []).includes(row) ? 'gone' : 'ready', x: -0.7, backT: 0, hit: [] })),
    wave: { index: 0, total: def.waves || null, timer: firstWait(def), gap: firstWait(def), left: 0, flagNext: false, bossAlive: false, offered: 0, at: 0 },
    river: openRiver(def), // { t, boats: [{ row, cols, off, dir, swing }] }
    tet: openTet(def), // { phao: [{ row, x, on }] }, chỉ có ở màn Tết
    fest: openFest(def), // Trung Thu, mùa hè: đèn kéo quân, lân, diều
    pet: null, // { id, lv, cd, act }, con vật dắt theo
    weather: null, // { kind, t, dur, dir, next, bolts: [{ row, col, t, dur }] }
    rage: 0, ram: null, // thanh húc (0..1) và con trâu đang húc
    cards: { owned: { ...def.deck }, offer: null, rerolls: 0 },
    stats: { kills: 0, plantsLost: 0, buffaloUsed: 0, sunSpent: 0, sunEarned: 0, coins: 0, upgrades: 0, bosses: 0, calls: 0, bestRam: 0, used: [], mixes: [] },
    // Phần dưới là sổ tay của engine, giao diện không cần đọc.
    seed: seed >>> 0, rng: seed >>> 0, nextUid: 1, loadout: ids, meta: { plants: { ...meta.plants }, home: { ...meta.home } },
    queue: [], skyT: sky.skyEvery * 0.5, beltT: 0,
  };
  s.sun = def.startSun + HOME_BY_ID.giong.effect.startSun * homeLevel(s, 'giong');
  s.lives = HOME_BY_ID['cua-lim'].effect.lives * homeLevel(s, 'cua-lim');
  s.cards.rerolls = HOME_BY_ID['boc-the'].effect.rerolls * homeLevel(s, 'boc-the');
  if (rules.belt) for (let i = 0; i < BELT_START; i++) dealSeed(s);
  else s.slots = ids.map((id) => ({ id, cost: plantCost(s, id), cd: 0, cdMax: seedCooldown(s, id) }));
  if (def.raid) openRaid(s);
  s.pet = openPet(s, meta.pet);
  if (s.pet) s.meta.pet = { id: s.pet.id, lv: s.pet.lv };
  describeNext(s);
  return s;
}

const dealSeed = (s) => s.slots.push({ id: weighted(s, s.def.rules.belt.pool), cost: 0, cd: 0, cdMax: 1, uid: newUid(s) });

function stepSupply(c) {
  const { s, dt } = c, rules = s.def.rules || {}, sky = GARDEN[s.garden];
  if (rules.belt) {
    s.beltT += dt;
    const every = rules.belt.every * c.d.sp.seedCdMul;
    if (s.beltT >= every) { s.beltT -= every; if (s.slots.length < rules.belt.max) dealSeed(s); }
  } else for (const slot of s.slots) if (slot.cd > 0) slot.cd = Math.max(0, slot.cd - dt);
  if (!rules.noSky && !blowing(s, 'mua')) {
    s.skyT -= dt;
    if (s.skyT <= 0) { s.skyT += sky.skyEvery / (rules.skyMul || 1); spawnSun(c, 0.8 + rnd(s) * 7.2, s.rows[Math.floor(rnd(s) * s.rows.length)], sky.skyAmount, 'sky'); }
  }
  if (!s.suns.length) return;
  const lv = homeLevel(s, 'gui'), auto = lv ? HOME_BY_ID.gui.effect.autoSun[lv - 1] : 0;
  for (const u of s.suns.slice()) {
    u.age += dt;
    if (auto && u.age >= auto) takeSun(s, u, c.ev);
    else if (u.age >= u.ttl) { s.suns.splice(s.suns.indexOf(u), 1); c.ev.push({ t: 'sunGone', uid: u.uid, row: u.row, x: u.x }); }
  }
}

export function step(s, dt) {
  if (s.status !== 'play' || s.cards.offer || !(dt > 0)) return [];
  const c = context(s, Math.min(dt, MAX_DT));
  s.time += c.dt;
  stepRiver(c);
  stepSupply(c);
  stepWeather(c);
  stepPlants(c);
  stepShots(c);
  stepPuddles(c);
  stepEnemies(c);
  stepTet(c);
  stepFest(c);
  stepPet(c);
  if (s.status === 'play') {
    const lv = homeLevel(s, 'chuong');
    stepBuffalo(c, lv ? HOME_BY_ID.chuong.effect.buffaloBack[lv - 1] : 0);
    stepRam(c);
    flushBooms(c);
  }
  // Trùm chết giữa lúc báo đòn thì vạch cảnh báo cũng phải tắt.
  if (s.warns.length) s.warns = s.warns.filter((w) => s.enemies.some((e) => e.uid === w.uid && !e.dead));
  sweep(c);
  if (s.status === 'play') { if (s.raid) stepRaid(c); else stepWaves(c); }
  return c.ev;
}

/** coins gồm xu nhặt từ quái và phần thưởng khi thắng; kill và reward tách sẵn cho phần tiến trình. */
export function result(s) {
  const won = s.status === 'won', { kills, plantsLost, buffaloUsed, upgrades, bosses, calls, bestRam, used, mixes } = s.stats;
  const stars = !won ? 0 : buffaloUsed === 0 && plantsLost <= 5 ? 3 : buffaloUsed <= 1 ? 2 : 1;
  const killCoins = Math.floor(s.stats.coins + 1e-6), reward = won ? s.def.reward || 0 : 0;
  if (s.raid) return { won, stars: won ? raidStars(s) : 0, coins: reward, waves: s.raid.done.length, kills: 0, plantsLost, buffaloUsed: 0, time: s.time, killCoins: 0, reward, upgrades: 0, bosses: 0, calls: 0, bestRam: 0, used: [], mixes: [], gone: [], maxed: 0, left: Math.floor(s.sun) };
  const passed = Math.max(0, s.wave.index - openWaves(s).size); // đợt còn sót quái thì chưa qua
  return { won, stars, coins: killCoins + reward, waves: won ? s.wave.index : passed, kills, plantsLost, buffaloUsed, time: s.time, killCoins, reward,
    upgrades, bosses, calls, bestRam, used, mixes, gone: s.buffalo.filter((b) => b.st === 'gone' || b.st === 'run').map((b) => b.row), maxed: s.plants.filter((p) => p.level === 3).length }; // phần này để xét huy hiệu
}
