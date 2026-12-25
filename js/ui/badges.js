// Huy hiệu: tấm triện tròn, trang trong Sổ tay, dải huy hiệu mới ở màn kết quả.
import { h, svg } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, enemyFig, petFig, wearFig, itemFig } from './art.js';
import { BADGES, BADGE, DECOR_NAME } from '../data/badges.js';
import { badgeProgress } from '../meta.js';
import { int } from './format.js';

const DRAW = { plant: (id, o) => plantFig(id, { level: 2 }, o), enemy: (id, o) => enemyFig(id, {}, o), pet: (id, o) => petFig(id, {}, o), wear: (id, o) => wearFig(id, o), item: (id, o) => itemFig(id, o), icon: (id) => svg(ICON[id]) };
export const medal = (b, on = true) => h('span', { class: `medal t-${on ? b.tier : 'off'} p-${b.pic[0]}`, 'aria-hidden': 'true' }, DRAW[b.pic[0]](b.pic[1], { line: !on }));

export function badgeToast(app, ids) {
  const coins = ids.reduce((a, id) => a + BADGE[id].coins, 0);
  app.toast(`${ids.length > 1 ? `${ids.length} huy hiệu mới` : `Huy hiệu mới: ${BADGE[ids[0]].name}`}, thêm ${int(coins)} xu`, 3200);
}

/** Dải huy hiệu vừa nhận ở màn kết quả. */
export const medalStrip = (ids) => h('section', { class: 'medals paper', role: 'status', 'aria-label': 'Huy hiệu mới' }, ids.map((id) => {
  const b = BADGE[id];
  return h('div', { class: 'medal-new' }, medal(b), h('div', {}, h('p', { class: 'role' }, 'Huy hiệu mới'), h('h2', {}, b.name), h('p', {}, b.desc, b.decor ? `. Trang chủ có thêm ${DECOR_NAME[b.decor].toLowerCase()}` : '')), h('span', { class: 'tag' }, itemFig('coin'), `+${int(b.coins)}`));
}));

/** Trang Huy hiệu trong Sổ tay: cái đã có lên trước, rồi tới cái gần đạt nhất. */
export function badgePage(app) {
  const s = app.save, near = (b) => { const p = badgeProgress(s, b); return p ? p[0] / p[1] : 0; };
  const list = BADGES.map((b) => ({ b, on: s.badges.includes(b.id) })).sort((x, y) => y.on - x.on || (x.on ? 0 : near(y.b) - near(x.b)));
  return [h('div', { class: 'mix-top' }, h('h2', {}, `Đã có ${s.badges.length}/${BADGES.length}`), h('p', {}, 'Vài huy hiệu kèm đồ trang trí, nhận rồi thì hiện ở trang chủ.')),
    h('ul', { class: 'badges' }, list.map(({ b, on }) => {
      const p = on ? null : badgeProgress(s, b);
      return h('li', { class: `badge ${on ? '' : 'off'}` }, medal(b, on), h('div', { class: 'mix-t' }, h('h3', {}, b.name), h('p', {}, b.desc),
        p && p[1] > 1 ? h('p', { class: 'prog' }, h('i', { style: { '--k': `${(100 * p[0]) / p[1]}%` } }), `${int(p[0])}/${int(p[1])}`) : null,
        b.decor ? h('p', { class: 'gift' }, `Trang trí: ${DECOR_NAME[b.decor]}`) : null), on ? null : h('span', { class: 'tag' }, itemFig('coin'), int(b.coins)));
    }))];
}
