// Người chơi giả để đo độ khó. Chỉ dùng API công khai của engine và những gì người chơi nhìn thấy trên màn hình.
// Giới hạn như người: tối đa một thao tác mỗi 0,7 giây, nhặt nắng 1 giây sau khi nó chạm đất, đôi lúc lơ đãng,
// không tính trước đợt kế sẽ có gì ngoài danh sách quái hiện ở màn chọn cây.
import { createBattle, step, place, upgrade, pickSun, pickCard, canPlace, upgradeInfo, effective, result, ram, canRam } from '../js/engine/battle.js';
import { PLANTS, PLANT } from '../js/data/plants.js';
import { ENEMY } from '../js/data/enemies.js';
import { CARD } from '../js/data/cards.js';

const ACT_EVERY = 0.7;
const LAND = { sky: 1.5, plant: 0.6 };
const NOTICE = 1;          // giây để nhận ra quái mới vào sân
const isTrap = (id) => PLANT[id].attack === 'trap';
const isWall = (id) => PLANT[id].attack === 'wall';
const fights = (id) => ['shot', 'lance', 'lob', 'spray', 'trap'].includes(PLANT[id].attack);

function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Đọc danh sách quái của màn: bao nhiêu phần có giáp, biết bay, có heo. */
function readPool(def) {
  const pool = def.pool;
  let sum = 0, armor = 0, air = 0;
  for (const id in pool) {
    const e = ENEMY[id], w = pool[id] * e.cost;
    sum += w;
    if (e.shield || e.shell) armor += w;
    if (e.air) air += w;
  }
  const boss = def.boss ? ENEMY[def.boss] : null;
  return { armor: armor / sum + (boss && boss.shield ? 0.2 : 0), air: air / sum + (boss && boss.air ? 0.3 : 0), heo: !!pool.heo || (boss && boss.id === 'heotinh'), boss };
}

/** Sức đánh ước chừng mỗi giây lên cả hàng, theo cảm nhận của người chơi quen game. */
function power(id, st, look) {
  const kind = PLANT[id].attack;
  if (!st.dmg) return 0;
  let v = st.dmg / st.every;
  if (st.burn) v += st.burn;
  if (kind === 'lance') v *= 1.7;
  if (st.returns) v *= 1 + (st.backMul || 1) * 0.5;
  if (kind === 'spray') v *= 1.3;
  if (kind === 'trap') v *= 1.2;
  if (st.splash) v *= 1 + st.splash * (st.splashMul || 0) * 1.5;
  if (st.cluster) v *= 1 + st.cluster * st.clusterMul * 0.5;
  if (st.lanes) v *= 1.9;
  if (st.slow && kind === 'shot') v += 12 * st.slow * (st.lanes ? 2 : 1);
  if (st.freezeEvery) v += 8;
  if (st.sapTime) v += 12;
  if (st.stun) v += 5 * st.stun;
  if (st.vuln) v += 25 * st.vuln;
  if (st.knock) v += 4;
  if (st.bossMul && look.boss) v *= 1.4;
  if (st.armorMul) v *= 1 + (st.armorMul - 1) * look.armor * 0.8;
  if (kind === 'lob' || kind === 'trap') v *= 1 - look.air * 0.9;
  if ((kind === 'shot' || kind === 'lance') && !st.armorMul) v *= 1 - look.armor * 0.25;
  return v;
}

/** Chọn cây mang theo: Sen, Ớt, Sầu Riêng, rồi cây hợp với quái của màn. */
export function chooseLoadout(def, owned, slots) {
  const look = readPool(def), rules = def.rules || {};
  if (rules.slots) slots = Math.min(slots, rules.slots);
  const score = (id) => ({ sen: 100, ot: 90, saurieng: 80 }[id] ?? {
    bacha: 50, tre: 52 + look.armor * 10, chanh: 40 + look.armor * 45, macco: 38 - look.air * 40,
    mit: 60 - look.air * 25, dua: 58 + (look.boss ? 8 : 0) - look.air * 25, gung: 30,
    khom: 57 + look.armor * 12, thanhlong: 53,
  }[id]);
  return PLANTS.map((p) => p.id).filter((id) => owned.includes(id) && !(rules.ban || []).includes(id)).sort((a, b) => score(b) - score(a)).slice(0, slots);
}

const CARD_LIKE = {
  'song-sinh': 9, 'dai-thu': 8, 'hoi-xuan': 7, 'trau-ve': 7, 'chi-mang': 7, 'no-xac': 7, 'dat-tot': 7, 'tuoi-deu': 7, 'lua-to': 6.5,
  'tre-gia': 6, 'chua-loet': 6, 'dam-lay': 6, 'tay-nem': 6, 'san-trum': 5.5, 'tho-lanh-nghe': 5, 'thu-hoach': 5, 'nang-som': 4.5,
  'gio-lanh': 4.5, 'gai-nhon': 4, 'tui-nang': 4, 'moc-lai': 4, 'vo-day': 3.5, 'hat-giong': 2, 'xu-le': 1,
};

export function createBot({ seed = 1, upgrades = true } = {}) {
  const rand = random(seed * 7919 + 13);
  let nextAct = 1.5, look = null, seen = new Map();

  const wobble = () => 0.85 + rand() * 0.3;

  function pickBestCard(s) {
    const n = {};
    for (const p of s.plants) n[p.id] = (n[p.id] || 0) + 1;
    const late = s.wave.total && s.wave.index >= s.wave.total - 2;
    const score = (id) => {
      const c = CARD[id];
      let v = (CARD_LIKE[id] || 3) * wobble();
      const plants = (c.mods || []).map((m) => m.plant).filter(Boolean);
      if (plants.length) v *= 0.4 + Math.min(1, plants.reduce((a, p) => a + (n[p] || 0), 0) / 4) * 0.7;
      if (id === 'nang-som' && late) v *= 0.2;
      if (id === 'dai-thu') v *= s.plants.some((p) => p.level === 3) ? 1.1 : 0.4;
      if (id === 'tho-lanh-nghe' && !upgrades) v = 0;
      return v;
    };
    pickCard(s, s.cards.offer.map((id) => [score(id), id]).sort((a, b) => b[0] - a[0])[0][1]);
  }

  function survey(s) {
    const rows = {};
    for (const r of s.rows) rows[r] = { r, foes: [], threat: 0, power: 0, fighters: 0, walls: [], plants: [], close: 99, heo: false };
    for (const p of s.plants) {
      const st = effective(s, p), pw = power(p.id, st, look);
      rows[p.row].plants.push(p);
      if (isWall(p.id)) rows[p.row].walls.push(p);
      for (const r of st.lanes ? [p.row - 1, p.row, p.row + 1] : [p.row]) if (rows[r]) { rows[r].power += st.lanes ? pw / 1.9 : pw; if (fights(p.id)) rows[r].fighters += r === p.row ? 1 : 0.7; }
    }
    for (const e of s.enemies) {
      if (!seen.has(e.uid)) seen.set(e.uid, s.time + NOTICE * (0.6 + rand() * 0.8));
      if (seen.get(e.uid) > s.time) continue;
      const ehp = e.hp + e.shell + e.shield * 0.7;
      for (const r of e.boss ? [e.row - 1, e.row, e.row + 1] : [e.row]) {
        if (!rows[r]) continue;
        rows[r].foes.push(e);
        rows[r].threat += (e.boss ? ehp / 4 : ehp) * (1 + Math.max(0, 7 - e.x) * 0.25);
        rows[r].close = Math.min(rows[r].close, e.x);
        if (e.id === 'heo' && e.charged !== 2) rows[r].heo = true;
      }
    }
    return rows;
  }

  const slotOf = (s, id) => s.slots.findIndex((x) => x.id === id);
  const free = (s, slot, row, col) => canPlace(s, slot, row, col).ok;
  const openCell = (s, id, row, cols) => { const slot = slotOf(s, id); if (slot < 0) return null; const col = cols.find((c) => free(s, slot, row, c)); return col === undefined ? null : { slot, row, col }; };
  const ready = (s, id) => { const x = s.slots.find((q) => q.id === id); return !!x && x.cd <= 0; };
  const has = (s, id) => slotOf(s, id) >= 0;

  function colsFor(id) {
    if (isWall(id)) return [6, 5, 7, 4];
    switch (PLANT[id].attack) {
      case 'sun': return [0, 1, 2];
      case 'lob': return [2, 1, 3, 4];
      case 'spray': return [5, 4, 3];
      case 'trap': return [7, 6, 5];
      case 'aura': return [3, 2];
      default: return [2, 3, 4, 1, 5];
    }
  }

  /** Dựng tường trước mặt con quái gần nhất của hàng. */
  function wallAhead(s, row, x) {
    const slot = slotOf(s, 'saurieng');
    if (slot < 0) return null;
    for (let col = Math.min(6, Math.floor(x - 1.2)); col >= 2; col--) if (free(s, slot, row, col)) return { slot, row, col };
    return null;
  }

  const put = (s, c) => c && place(s, c.slot, c.row, c.col).ok;

  function bestFighter(s, row, info, budget) {
    let best = null;
    for (const slot of s.slots) {
      if (!fights(slot.id) || slot.cd > 0) continue;
      const cell = openCell({ ...s, sun: 1e9 }, slot.id, row, colsFor(slot.id));
      if (!cell) continue;
      const groundOnly = isTrap(slot.id) || PLANT[slot.id].attack === 'lob';
      if (groundOnly && info.foes.length && info.foes.every((e) => e.air)) continue;
      // Cây tầm ngắn cần tường che, cây đất trống thì nên bắn xa trước.
      if ((PLANT[slot.id].attack === 'spray' || isTrap(slot.id)) && !info.fighters) continue;
      let v = power(slot.id, PLANT[slot.id].stats, look);
      if (!info.fighters && slot.cost > 120) v *= 0.5; // hàng trống cần một cây rẻ ngay bây giờ
      if (slot.id === 'bacha' && info.plants.some((p) => p.id === 'bacha')) v *= 0.45;
      if (isTrap(slot.id) && info.plants.some((p) => isTrap(p.id))) v *= 0.5;
      const eff = (v / Math.max(25, slot.cost)) * (1 - 0.13 * info.fighters) * wobble();
      if (!best || eff > best.eff) best = { eff, cost: slot.cost, do: () => put(s, openCell(s, slot.id, row, colsFor(slot.id))) };
    }
    return best;
  }

  function bestUpgrade(s, info) {
    if (!upgrades) return null;
    let best = null;
    for (const p of info.plants) {
      if (!fights(p.id) || p.level >= 3) continue;
      const u = upgradeInfo(s, p.uid), cur = effective(s, p), base = power(p.id, cur, look);
      for (const n of u.next) {
        const to = { ...cur, ...n.after };
        let gain = power(p.id, to, look) - base;
        if (p.level === 1) gain *= 1.35; // cấp 2 mở đường cho nhánh cấp 3
        const eff = (gain / n.cost) * wobble();
        if (!best || eff > best.eff) best = { eff, cost: n.cost, do: () => upgrade(s, p.uid, n.branch).ok };
      }
    }
    return best;
  }

  function economy(s, danger) {
    if (!has(s, 'sen')) return false;
    const sens = s.plants.filter((p) => p.id === 'sen'), left = s.wave.total ? s.wave.total - s.wave.index : 99;
    const goal = (s.garden === 'dem' ? 8 : 6) + (s.wave.total ? 0 : 1);
    if (danger || left <= 2) return false;
    const early = s.wave.index <= 1 ? 4 : 99;
    if (sens.length < Math.min(goal, early) && ready(s, 'sen')) {
      const slot = slotOf(s, 'sen'), wet = (s.def.water || []).filter(([r, c]) => free(s, slot, r, c));
      if (wet.length) return place(s, slot, wet[0][0], wet[0][1]).ok;
      for (const col of [0, 1]) for (const row of [...s.rows].sort((a, b) => sens.filter((p) => p.row === a).length - sens.filter((p) => p.row === b).length)) if (free(s, slot, row, col)) return place(s, slot, row, col).ok;
    }
    return false;
  }

  function richerSun(s) {
    const left = s.wave.total ? s.wave.total - s.wave.index : 99;
    if (!upgrades || left < 4) return false;
    const p = s.plants.filter((q) => q.id === 'sen' && q.level < 3).sort((a, b) => b.level - a.level)[0];
    if (!p) return false;
    const n = upgradeInfo(s, p.uid).next[0];
    return n.afford && s.sun >= n.cost + 40 && upgrade(s, p.uid, n.branch).ok;
  }

  function useBelt(s, rows) {
    if (!s.slots.length) return false;
    const order = Object.values(rows).sort((a, b) => b.threat / (b.power + 8) - a.threat / (a.power + 8) || a.fighters - b.fighters);
    for (const info of order) for (const slot of [...s.slots].sort((a, b) => (info.fighters && !info.walls.length ? isWall(b.id) - isWall(a.id) : isWall(a.id) - isWall(b.id)))) {
      if (isWall(slot.id) && (info.walls.length > 1 || !info.fighters)) continue;
      if (s.slots.length < 4 && !info.foes.length && info.fighters) continue;
      const cell = openCell(s, slot.id, info.r, colsFor(slot.id));
      if (cell) return place(s, s.slots.indexOf(slot), cell.row, cell.col).ok;
    }
    return false;
  }

  function decide(s) {
    const rows = survey(s), list = Object.values(rows), belt = !!(s.def.rules && s.def.rules.belt);

    // 1. Trùm báo lao: chặn bằng tường khỏe.
    for (const w of s.warns) {
      if (w.kind !== 'charge' || !rows[w.row]) continue;
      if (rows[w.row].walls.some((p) => p.hp >= 1500)) continue;
      const boss = s.enemies.find((e) => e.boss);
      if (put(s, wallAhead(s, w.row, boss ? boss.x : 8))) return true;
    }
    // Thanh húc đầy: dùng khi có hàng sắp vỡ hoặc quá đông.
    if (canRam(s)) { const w = list.filter((i) => i.foes.length).sort((a, b) => b.threat - a.threat)[0]; if (w && (w.close < 4 || w.threat > w.power * 12 || w.foes.length >= 5) && ram(s, w.r).ok) return true; }
    // 2. Heo sắp lao vào hàng không có tường.
    for (const i of list) if (i.heo && !i.walls.some((p) => p.hp > 900) && put(s, wallAhead(s, i.r, i.close))) return true;
    // 3. Hàng có quái mà chưa có cây đánh.
    const bare = list.filter((i) => i.foes.length && !i.fighters && i.close < 8.6).sort((a, b) => a.close - b.close);
    for (const i of bare) {
      if (belt) break;
      const f = bestFighter(s, i.r, i);
      if (f && f.cost <= s.sun && f.do()) return true;
      const ot = openCell(s, 'ot', i.r, colsFor('ot'));
      if (put(s, ot)) return true;
      if (i.close < 4.5 && put(s, wallAhead(s, i.r, i.close))) return true;
    }
    // 4. Quái sắp cắn cây yếu: chắn tường, hoặc vá tường sắp gãy bằng nâng cấp.
    for (const i of list.filter((q) => q.foes.some((e) => !e.air)).sort((a, b) => b.threat - a.threat)) {
      const front = Math.max(-1, ...i.plants.filter((p) => !isTrap(p.id)).map((p) => p.col));
      const ground = i.foes.filter((e) => !e.air && !e.boss), x = Math.min(99, ...ground.map((e) => e.x));
      const wall = i.walls[0];
      // Tường đứng một mình không giết được ai: hàng chưa có cây đánh thì chỉ dựng tường khi quái đã sát nhà.
      if (!i.walls.length && (i.fighters ? x - (front + 0.5) < 2 || i.threat > i.power * 14 : x < 4) && put(s, wallAhead(s, i.r, x))) return true;
      if (upgrades && wall && wall.hp < wall.maxHp * 0.35 && wall.level < 3) { const n = upgradeInfo(s, wall.uid).next[0]; if (n.afford && upgrade(s, wall.uid, n.branch).ok) return true; }
    }
    const danger = bare.length > 0;
    if (belt && useBelt(s, rows)) return true;
    if (economy(s, danger)) return true;
    if (belt) return richBelt(s, list);

    // Mở trận: chưa thấy quái thì để dành nắng cho Sen, đừng trồng mò vào một hàng.
    if (has(s, 'sen') && s.wave.index <= 1 && !list.some((i) => i.foes.length) && s.plants.filter((p) => p.id === 'sen').length < 3) return false;

    // 5. Củng cố hàng yếu nhất so với sức ép, có tính quái sẽ còn đông thêm.
    const base = 60 + 45 * s.wave.index;
    const weak = list.map((i) => ({ i, need: ((i.threat + base) / (i.power + 6)) * wobble() })).sort((a, b) => b.need - a.need);
    const calm = !list.some((i) => i.threat > i.power * 9);
    if (calm && list.every((i) => i.fighters) && s.plants.filter((p) => p.id === 'sen').length >= 4 && rand() < 0.45 && richerSun(s)) return true;
    for (const { i } of weak.slice(0, 2)) {
      if (i.fighters >= 1 && !i.walls.length && s.wave.index >= 2 && put(s, openCell(s, 'saurieng', i.r, colsFor('saurieng')))) return true;
      if (has(s, 'gung') && i.fighters >= 2 && s.plants.filter((p) => p.id === 'gung').length < 2 && !s.plants.some((p) => p.id === 'gung' && Math.abs(p.row - i.r) < 2) && put(s, openCell(s, 'gung', i.r, colsFor('gung')))) return true;
      const a = bestFighter(s, i.r, i), b = bestUpgrade(s, i), best = !b || (a && a.eff > b.eff) ? a : b;
      if (!best) continue;
      if (best.cost <= s.sun) { if (best.do()) return true; } else {
        const other = best === a ? b : a;
        // Đang yên thì để dành cho món tốt hơn, đang gấp thì mua cái vừa túi.
        if (!calm && other && other.cost <= s.sun && other.do()) return true;
        return false;
      }
    }
    return false;
  }

  // Chợ không tốn nắng để trồng, nên nắng có bao nhiêu dồn hết vào nâng cấp.
  function richBelt(s, list) {
    const b = list.map((i) => bestUpgrade(s, i)).filter((x) => x && x.cost <= s.sun).sort((x, y) => y.eff - x.eff)[0];
    return !!b && b.do();
  }

  return {
    act(s) {
      if (s.status !== 'play') return;
      if (!look) look = readPool(s.def);
      if (s.cards.offer) { pickBestCard(s); return; }
      for (let k = s.suns.length - 1; k >= 0; k--) { const u = s.suns[k]; if (u.age >= LAND[u.from] + 1) pickSun(s, u.uid); }
      if (s.time < nextAct) return;
      if (rand() < 0.05) { nextAct = s.time + 1.5 + rand() * 1.5; return; } // lơ đãng
      nextAct = s.time + (decide(s) ? ACT_EVERY + rand() * 0.4 : 0.35);
    },
  };
}

/** Đánh trọn một trận. Trả về kết quả của engine kèm số phút và đợt tới được. */
export function playBattle(cfg, { upgrades = true, dt = 1 / 60, maxMin = 45 } = {}) {
  const s = createBattle(cfg), bot = createBot({ seed: cfg.seed, upgrades });
  let n = 0;
  while (s.status === 'play' && s.time < maxMin * 60) {
    if (n++ % 3 === 0 || s.cards.offer) bot.act(s);
    step(s, dt);
  }
  return { ...result(s), minutes: s.time / 60, wave: s.wave.index, status: s.status, upgrades: s.stats.upgrades, sunEarned: s.stats.sunEarned };
}
