// Thẻ giữa các đợt: khi nào đưa ra, rút thẻ nào, áp dụng ra sao.
import { CARDS, CARD, RARITY } from '../data/cards.js';
import { PLANT } from '../data/plants.js';
import { weighted, rnd } from './util.js';
import { baseStats, derived, plantCost, seedCooldown } from './stats.js';
import { addSun } from './combat.js';

export function cardDue(s, i) {
  if (i < 1) return false;
  const { def } = s;
  if (def.rules && def.rules.cardEveryWave) return true;
  if (def.cardEvery) return i % def.cardEvery === 0;
  return (def.cardsAfter || []).includes(i);
}

const bossAhead = (s) => {
  const { def } = s;
  return !!(def.bossEvery || def.boss || (def.rules && def.rules.bosses));
};

/** Bỏ thẻ mà cầm lên cũng không làm được gì trong trận này. */
function useful(s, card) {
  if ((s.cards.owned[card.id] || 0) >= card.max) return false;
  const kinds = s.loadout.map((id) => PLANT[id]);
  if (card.mods && !card.mods.some((m) => kinds.some((p) => (!m.plant || m.plant === p.id) && (!m.tag || p.tags.includes(m.tag))))) return false;
  const sp = card.special || {};
  if (sp.buffaloNow) return s.buffalo.some((b) => b.st === 'gone');
  if (sp.bossDmg) return bossAhead(s);
  if (sp.doubleShot) return kinds.some((p) => ['shot', 'lance', 'lob'].includes(p.attack));
  return true;
}

function draw(s, avoid) {
  let pool = CARDS.filter((c) => useful(s, c));
  const others = pool.filter((c) => !avoid.includes(c.id));
  if (others.length >= 3) pool = others;
  const out = [];
  while (out.length < 3 && pool.length) {
    const w = {};
    for (const c of pool) w[c.rarity] = RARITY[c.rarity].weight;
    const rarity = weighted(s, w), same = pool.filter((c) => c.rarity === rarity);
    const card = same[Math.floor(rnd(s) * same.length)];
    out.push(card.id);
    pool = pool.filter((c) => c !== card);
  }
  return out;
}

export function makeOffer(c) {
  const offer = draw(c.s, []);
  if (!offer.length) return false;
  c.s.cards.offer = offer;
  c.ev.push({ t: 'cardOffer' });
  return true;
}

export function reroll(c) {
  const { cards } = c.s;
  if (!cards.offer) return { ok: false, reason: 'het' };
  if (cards.rerolls <= 0) return { ok: false, reason: 'luot' };
  cards.rerolls--;
  cards.offer = draw(c.s, cards.offer);
  c.ev.push({ t: 'cardOffer' });
  return { ok: true };
}

/** Tính lại những thứ đã ghi sẵn trong state sau khi bảng chỉ số đổi. */
export function refresh(s) {
  const d = derived(s);
  for (const slot of s.slots) {
    if (slot.uid) continue; // cây chợ phát: miễn phí, không có thời gian hồi
    const max = seedCooldown(s, slot.id);
    slot.cost = plantCost(s, slot.id);
    slot.cd *= slot.cdMax ? max / slot.cdMax : 1;
    slot.cdMax = max;
  }
  for (const p of s.plants) {
    const max = baseStats(s, d, p.id, p.level, p.branch, p.mix).hp;
    if (max === p.maxHp) continue;
    p.hp *= max / p.maxHp;
    p.maxHp = max;
  }
}

export function choose(c, cardId) {
  const { s } = c;
  if (!s.cards.offer || !s.cards.offer.includes(cardId)) return { ok: false };
  s.cards.offer = null;
  s.cards.owned[cardId] = (s.cards.owned[cardId] || 0) + 1;
  const sp = CARD[cardId].special || {};
  if (sp.sunNow) addSun(c, sp.sunNow);
  if (sp.buffaloNow) for (const b of s.buffalo) if (b.st === 'gone') { b.st = 'ready'; b.x = -0.7; b.backT = 0; }
  refresh(s);
  c.ev.push({ t: 'cardPick', id: cardId });
  return { ok: true };
}
