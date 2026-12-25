// Mảnh ghép dùng lại ở nhiều màn hình.
import { h, svg } from './dom.js';
import { ICON, PIC } from './icons.js';
import { plantFig, enemyFig, figure, ENEMY_ART } from './art.js';
import { PLANT } from '../data/plants.js';
import { ENEMY } from '../data/enemies.js';
import { GARDEN } from '../data/levels.js';

export const seal = (on, label) => h('span', { class: `seal ${on ? '' : 'off'}`, 'aria-label': label }, svg(on ? ICON.star.replace('#f4b52e', '#fff8e7').replace(/<path d="M12 18[^>]*>/, '') : ICON.starOff));
export const stars = (n, max = 3) => h('span', { class: 'stars', role: 'img', 'aria-label': `${n} trên ${max} sao` }, Array.from({ length: max }, (_, i) => seal(i < n)));

/** Dải mặt quái trong màn; loại chưa gặp chỉ in nét. */
export function foes(app, ids) {
  return h('ul', { class: 'foes', 'aria-label': 'Quái trong màn' }, ids.map((id) => {
    const seen = app.save.seen.enemies.includes(id), e = ENEMY[id], art = ENEMY_ART[id];
    return h('li', { class: e.boss ? 'boss' : '', title: seen ? e.name : 'Chưa gặp' }, figure(art, { state: 'walk', flags: { shield: true } }, { line: !seen, label: seen ? e.name : 'Quái chưa gặp' }));
  }));
}

/** Như trên nhưng kèm tên và mẹo đánh; màn hẹp thì CSS chỉ giữ hình. */
export function foeList(app, ids) {
  return h('ul', { class: 'foe-list', 'aria-label': 'Quái trong màn' }, ids.map((id) => {
    const seen = app.save.seen.enemies.includes(id), e = ENEMY[id];
    return h('li', { class: e.boss ? 'boss' : '', title: seen ? e.name : 'Chưa gặp' }, figure(ENEMY_ART[id], { state: 'walk', flags: { shield: true } }, { line: !seen, label: seen ? e.name : 'Quái chưa gặp' }),
      h('span', {}, h('b', {}, seen ? e.name : e.boss ? 'Trùm lạ' : 'Chưa gặp'), seen ? h('small', {}, e.desc) : null));
  }));
}

/** Mô tả vườn, chỉ nhắc ô ngập hay gốc cây khi trận đó có thật. */
export function gardenText(g, def) {
  const at = def.cells?.[g.id] || def;
  return [g.desc, ...Object.entries(g.cell || {}).filter(([k]) => at[k]?.length).map(([, t]) => t)].join(' ');
}
export function gardenRule(def) {
  const g = GARDEN[def.garden];
  return g ? h('p', { class: 'rule' }, h('b', {}, `${g.name}: `), gardenText(g, def)) : null;
}

/** Hình minh họa của thẻ: cây liên quan, trâu, hoặc tranh nhỏ. */
export function cardPic(card) {
  if (card.icon) return plantFig(card.icon, { level: 2 }, { cls: 'pic-fig' });
  if (card.id === 'trau-ve') return enemyFig('trau', { state: 'walk' }, { cls: 'pic-fig wide' });
  return svg(PIC[card.id] || PIC.the);
}
export const homePic = (id) => svg(PIC[id] || PIC.the);

// Nền thẻ cây theo họ, để nhìn màu là nhớ.
export const plantField = (id) => {
  const a = PLANT[id].attack;
  return a === 'sun' ? 'hoe' : a === 'wall' ? 'dat' : a === 'aura' ? 'tim' : id === 'bacha' ? 'cham' : a === 'lob' || a === 'trap' ? 'la' : id === 'ot' || id === 'thanhlong' ? 'son' : id === 'khom' ? 'la' : 'cham';
};
