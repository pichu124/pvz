// Bảng nâng cấp mở cạnh cây đang chạm (điện thoại dọc: trượt lên từ đáy).
import { h, svg, once, lock, clamp } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, itemFig } from './art.js';
import { plantField } from './bits.js';
import { PLANT } from '../data/plants.js';
import { diffStats, listStats, int } from './format.js';
import { COMBO } from '../data/combos.js';
import { diffRows } from './nursery.js';
import { upgradeInfo, effective } from '../engine/battle.js';

/** act: { upgrade(uid, branch), sell(uid), close() } */
export function createPopover(app, act) {
  const el = h('section', { class: 'pop paper', role: 'dialog', 'aria-label': 'Nâng cấp cây', hidden: true });
  let uid = null, sig = '';

  const title = (p) => PLANT[p.id][p.branch]?.name || PLANT[p.id].name;
  const pips = (n) => h('span', { class: 'lv-pips', role: 'img', 'aria-label': `Cấp ${n} trên 3` }, [1, 2, 3].map((i) => h('i', { class: i <= n ? 'on' : '' })));
  function pay(n, p, text) {
    return h('button', { type: 'button', class: `btn up ${n.afford ? 'son' : 'paper'}`, data: { b: n.branch || '' }, 'aria-label': `${text}, giá ${n.cost} nắng${n.afford ? '' : ', chưa đủ nắng'}`, on: { click: once(() => act.upgrade(p.uid, n.branch), 'nang', 650) } }, h('span', { class: 'btn-t' }, text), h('span', { class: `cost ${n.afford ? '' : 'poor'}` }, itemFig('sun'), int(n.cost)));
  }
  function render(state, p) {
    const info = upgradeInfo(state, p.uid), field = `c-${plantField(p.id)}`;
    const head = h('header', { class: 'pop-h' }, h('div', { class: 'grow' }, h('h2', {}, title(p)), pips(p.level)),
      h('button', { type: 'button', class: 'btn pop-sell', 'aria-label': `Bán cây, nhận lại ${info.sell} nắng`, on: { click: once(() => act.sell(p.uid), 'nang', 650) } }, h('span', { class: 'btn-t' }, 'Bán'), h('span', { class: 'cost' }, itemFig('sun'), `+${int(info.sell)}`)),
      h('button', { type: 'button', class: 'btn sq pop-x', 'aria-label': 'Đóng', on: { click: act.close } }, svg(ICON.close)));
    let body;
    if (info.next.length === 1) {
      const n = info.next[0];
      body = h('div', { class: 'pop-one' }, h('div', { class: `portrait ${field}` }, plantFig(p.id, { level: 2 }, { live: true })), h('div', { class: 'grow' }, h('p', { class: 'pop-d' }, n.desc), diffRows(diffStats(n.now, n.after, 4))), pay(n, p, 'Lên cấp 2'));
    } else if (info.next.length) {
      body = h('div', { class: 'pop-two' }, info.next.map((n) => h('article', { class: 'branch' }, h('div', { class: `portrait ${field}` }, plantFig(p.id, { level: 3, branch: n.branch }, { live: true })), h('h3', {}, n.name), h('p', { class: 'pop-d' }, n.desc), diffRows(diffStats(n.now, n.after, 4)), pay(n, p, 'Chọn'))));
    } else body = h('ul', { class: 'facts' }, listStats(effective(state, p), 6).map(([a, b]) => h('li', {}, a, h('b', {}, b))));
    const act0 = document.activeElement, keep = el.contains(act0) && act0.dataset?.b;
    const mix = (p.mix || '').split(',').filter(Boolean);
    el.replaceChildren(head, ...(mix.length ? [h('p', { class: 'pop-mix' }, 'Đang ghép: ', h('b', {}, mix.map((id) => COMBO[id].name).join(', ')))] : []), body);
    el.classList.toggle('two', info.next.length === 2);
    if (keep != null && keep !== false) (el.querySelector(`.up[data-b="${keep}"]`) || el.querySelector('.up') || el.querySelector('.pop-x')).focus({ preventScroll: true });
  }
  const signature = (state, p) => { const i = upgradeInfo(state, p.uid); return `${p.uid}|${p.level}|${p.mix || ''}|${i.sell}|${i.next.map((n) => `${n.cost}${n.afford}${JSON.stringify(n.after)}`)}`; };

  function placeAt(p, layout, stage, host) {
    el.style.left = el.style.top = '';
    if (app.mode === 'tall') return;
    const s = stage.getBoundingClientRect(), o = host.getBoundingClientRect(), w = el.offsetWidth, hh = el.offsetHeight;
    const cx = s.left - o.left + layout.px(p.col + 0.5), cy = s.top - o.top + layout.py(p.row) - layout.unit * 52, gap = layout.unit * 64;
    const right = cx + gap + w < o.width - 8;
    el.style.left = `${clamp(right ? cx + gap : cx - gap - w, 8, o.width - w - 8)}px`;
    el.style.top = `${clamp(cy - hh * 0.45, app.mode === 'rail' ? 6 : s.top - o.top + 8, Math.max(6, o.height - hh - 10))}px`;
    el.dataset.side = right ? 'r' : 'l';
  }
  return {
    el,
    get uid() { return uid; },
    open(state, p, layout, stage, host, focus) {
      uid = p.uid; sig = signature(state, p);
      el.hidden = false;
      render(state, p);
      placeAt(p, layout, stage, host);
      el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
      lock('nang', 260); // ngón tay vừa chạm cây không được trúng luôn nút trong bảng
      if (focus) (el.querySelector('.up') || el.querySelector('.pop-x')).focus({ preventScroll: true });
    },
    sync(state, layout, stage, host) {
      if (uid == null) return;
      const p = state.plants.find((x) => x.uid === uid);
      if (!p) return act.close();
      const now = signature(state, p);
      if (now === sig) return;
      sig = now;
      render(state, p);
      placeAt(p, layout, stage, host);
    },
    replace(state, layout, stage, host) { const p = state.plants.find((x) => x.uid === uid); if (p) placeAt(p, layout, stage, host); },
    close() { uid = null; sig = ''; el.hidden = true; el.replaceChildren(); },
  };
}
