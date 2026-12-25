// Sổ tay: cây với mọi nhánh nâng cấp, và quái đã gặp.
import { h, svg, tabs, keepFocus } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, enemyFig, itemFig } from './art.js';
import { plantField } from './bits.js';
import { PLANTS, PLANT } from '../data/plants.js';
import { COMBOS, COMBO_COINS } from '../data/combos.js';
import { ENEMIES, BOSSES, ENEMY } from '../data/enemies.js';
import { listStats, int, num, ROLE } from './format.js';
import { storyPage } from './story.js';
import { badgePage } from './badges.js';
import { plantState } from '../meta.js';

export function almanacScreen(app, params = {}) {
  const back = () => app.go('home');
  let tab = params.tab || 'cay', plant = 'sen', foe = app.save.seen.enemies[0] || 'sau';
  const bar = h('div', { class: 'nur-tabs' }), shelf = h('div', { class: 'shelf scroll', role: 'listbox', 'aria-label': 'Danh sách' }), pane = h('section', { class: 'pane paper scroll', 'aria-live': 'polite' }), body = h('div', { class: 'nur-body', data: { tab } }, shelf, pane);
  const cost = (n) => h('span', { class: 'tag' }, itemFig('sun'), int(n));

  function item(id, on, node, label, cls, go) {
    return h('button', { type: 'button', role: 'option', class: `pot-b ${cls}`, 'aria-selected': String(on), 'aria-label': label, data: { id }, on: { click: () => { app.audio.ui('tap'); go(id); draw(); } } }, node);
  }
  const draw = () => keepFocus(bar, () => keepFocus(shelf, paint));
  function paint() {
    const at = [shelf.scrollLeft, shelf.scrollTop];
    bar.replaceChildren(tabs([['cay', 'Cây'], ['ghep', 'Ghép cây'], ['quai', 'Quái'], ['huy', 'Huy hiệu'], ['truyen', 'Truyện']], tab, (t) => { tab = t; app.audio.ui('tap'); shelf.scrollLeft = shelf.scrollTop = 0; draw(); pane.scrollTop = 0; }, 'Sổ tay'));
    const flat = tab === 'ghep' || tab === 'huy' || tab === 'truyen'; // ba trang này trải hết bề ngang, không có kệ
    body.dataset.tab = flat ? 'ghep' : 'cay';
    shelf.hidden = flat;
    if (tab === 'ghep') paintMix();
    else if (tab === 'truyen') pane.replaceChildren(...storyPage(app));
    else if (tab === 'huy') pane.replaceChildren(...badgePage(app));
    else if (tab === 'cay') {
      shelf.replaceChildren(...PLANTS.map((p) => item(p.id, p.id === plant, plantFig(p.id, {}), p.name, `c-${plantField(p.id)}`, (id) => { plant = id; })));
      paintPlant(PLANT[plant]);
    } else {
      shelf.replaceChildren(...[...ENEMIES, ...BOSSES].map((e) => { const s = app.save.seen.enemies.includes(e.id); return item(e.id, e.id === foe, enemyFig(e.id, {}, { line: !s }), s ? e.name : 'Chưa gặp', `c-${e.boss ? 'son' : 'foe'}`, (id) => { foe = id; }); }));
      paintFoe(ENEMY[foe]);
    }
    [shelf.scrollLeft, shelf.scrollTop] = at;
  }
  function paintPlant(p) {
    const st = plantState(app.save, p.id);
    const got = st === 'open' ? null : h('p', { class: 'locked' }, svg(ICON.lock), st.need === 'level' ? `Nhận khi qua màn ${st.level}` : `Mua ở Vườn ươm, ${int(st.coins)} xu`);
    const step = (cls, lv, br, name, desc, c) => h('li', { class: `step ${cls}` }, h('div', { class: `portrait c-${plantField(p.id)}` }, plantFig(p.id, { level: lv, branch: br }, { live: true })), h('div', { class: 'step-t' }, h('h3', {}, name), h('p', {}, desc), cost(c)));
    pane.replaceChildren(h('div', { class: 'pane-top' }, h('div', { class: 'grow' }, h('h2', {}, p.name), h('p', { class: 'role' }, ROLE[p.attack]), got)),
      h('ol', { class: 'tree' }, step('s1', 1, null, 'Cấp 1', p.desc, p.cost), step('s2', 2, null, 'Cấp 2', p.l2.desc, p.l2.cost), step('sa', 3, 'a', p.a.name, p.a.desc, p.a.cost), step('sb', 3, 'b', p.b.name, p.b.desc, p.b.cost)),
      h('ul', { class: 'facts' }, listStats(p.stats, 8).map(([a, b]) => h('li', {}, a, h('b', {}, b))), h('li', {}, 'Hạt hồi trong', h('b', {}, `${num(p.cooldown)} giây`))));
  }
  function paintMix() {
    const got = app.save.combos;
    pane.replaceChildren(h('div', { class: 'mix-top' }, h('h2', {}, `Đã tìm ra ${got.length}/${COMBOS.length}`), h('p', {}, `Trồng hai cây hợp nhau sát cạnh (trên, dưới, trái, phải) là có chiêu mới. Mỗi cặp tìm ra lần đầu được ${COMBO_COINS} xu.`)),
      h('ul', { class: 'mixes' }, COMBOS.map((c) => { // chưa tìm ra thì chỉ gợi ý một cây
        const on = got.includes(c.id), [a, b] = c.pair, one = (id, cls) => h('span', { class: `portrait c-${plantField(id)} ${cls}` }, plantFig(id, {}));
        return h('li', { class: `mix ${on ? '' : 'off'}` }, one(a, ''), h('span', { class: 'plus d', 'aria-hidden': 'true' }, '+'), on ? one(b, '') : h('span', { class: 'portrait ask d', 'aria-hidden': 'true' }, '?'),
          h('div', { class: 'mix-t' }, h('h3', {}, on ? c.name : 'Chưa tìm ra'), h('p', {}, on ? c.desc : `${PLANT[a].name} hợp với một cây khác`)));
      })));
  }
  function paintFoe(e) {
    const s = app.save.seen.enemies.includes(e.id);
    const facts = [['Máu lúc đầu', int(e.hp)], e.shell && ['Vỏ', int(e.shell)], e.shield && ['Càng', int(e.shield)], ['Tốc độ', e.speed < 0.1 ? 'rất chậm' : e.speed < 0.21 ? 'chậm' : e.speed < 0.3 ? 'vừa' : 'nhanh'], ['Sát thương cắn', int(e.bite)], ['Xu', int(e.coin)]].filter(Boolean);
    pane.replaceChildren(h('div', { class: 'foe-page' }, h('div', { class: `portrait big ${e.boss ? 'c-son' : 'c-foe'}` }, enemyFig(e.id, {}, { live: s, line: !s })),
      h('div', { class: 'grow stack' }, h('h2', {}, s ? e.name : 'Chưa gặp'), h('p', { class: 'role' }, e.boss ? 'Trùm' : e.air ? 'Quái bay' : 'Quái đất'), h('p', {}, s ? e.desc : 'Gặp loại này trong trận thì trang sổ mới lên màu.'), s ? h('ul', { class: 'facts' }, facts.map(([a, b]) => h('li', {}, a, h('b', {}, b)))) : null, s ? h('p', { class: 'role' }, e.boss ? 'Trong Vô tận, trùm ra sau trâu hơn trùm ra trước.' : 'Càng về đợt cuối máu càng nhiều.') : null)));
  }
  draw();
  return { el: h('main', { class: 'scr nursery almanac f-la', 'aria-label': 'Sổ tay' }, app.beam('Sổ tay', back), h('div', { class: 'nur-wrap' }, bar, body)), back };
}
