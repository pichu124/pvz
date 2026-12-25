// Chia ba lá thẻ giữa các đợt.
import { h, svg, button, once, lock, modal } from './dom.js';
import { backdrop } from './backdrops.js';
import { ICON } from './icons.js';
import { cardPic } from './bits.js';
import { CARD, RARITY } from '../data/cards.js';

export function cardFace(card, have, extra = null) {
  return [h('span', { class: 'cd-r' }, RARITY[card.rarity].name), h('span', { class: 'cd-pic' }, svg(backdrop(card.id)), cardPic(card)), h('span', { class: 'cd-t' }, h('b', { class: 'cd-n' }, card.name), h('span', { class: 'cd-d' }, card.desc),
    h('span', { class: 'cd-have' }, h('span', { class: 'cd-pips', 'aria-hidden': 'true' }, Array.from({ length: Math.min(card.max, 9) }, (_, i) => h('i', { class: i < have ? 'on' : '' }))), have ? `Đang có ${have}/${card.max}` : 'Chưa có')), extra];
}

/** act: { pick(id), reroll() }. Trả { close, refresh }. */
export function dealCards(app, host, state, act) {
  const row = h('div', { class: 'deal-row', role: 'group', 'aria-label': 'Ba thẻ' }), foot = h('div', { class: 'deal-foot' });
  const box = h('div', { class: 'deal' }, h('h2', {}, 'Chọn một thẻ'), h('p', { class: 'deal-sub' }, 'Thẻ có tác dụng tới hết trận, lấy trùng thì cộng dồn.'), row, foot);
  const m = modal(host, box, { cls: 'deal-m', label: 'Chọn một thẻ' });
  function refresh() {
    row.replaceChildren(...state.cards.offer.map((id, i) => {
      const c = CARD[id];
      return h('button', { type: 'button', class: `card r-${c.rarity}`, style: { '--i': i }, 'aria-label': `${c.name}, ${RARITY[c.rarity].name}. ${c.desc}`, on: { click: once((e) => {
        const el = e.currentTarget;
        el.classList.add('taken');
        for (const x of row.children) x.disabled = true;
        act.pick(id);
      }, 'the', 700) } }, cardFace(c, state.cards.owned[id] || 0));
    }));
    const n = state.cards.rerolls;
    foot.replaceChildren(...(n > 0 ? [button(`Đổi thẻ, còn ${n} lần`, () => act.reroll(), { cls: 'hoe', icon: ICON.reroll, guard: 'the' })] : []));
    if (document.activeElement === document.body) (foot.querySelector('button') || row.querySelector('button'))?.focus({ preventScroll: true });
    lock('the', app.calm ? 250 : 520); // đang chạm dở trên sân thì không lỡ tay bốc thẻ
  }
  refresh();
  return { close: () => m.close(), refresh, el: m.el };
}
