// Vườn ươm: nâng cây vĩnh viễn, mua cây mới, nâng nhà vườn.
import { h, svg, button, once, tabs, keepFocus } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, petFig, wearFig, itemFig, printPlates } from './art.js';
import { homePic, plantField } from './bits.js';
import { PLANTS, PLANT } from '../data/plants.js';
import { HOME, PLANT_META } from '../data/nursery.js';
import { PETS, PET_MAX } from '../data/pets.js';
import { WEAR, SLOTS } from '../data/wear.js';
import { LEVEL } from '../data/levels.js';
import { plantState, upPlant, upHome, upPet, pickPet, petOpen, buyWear, putOn, buyPlant, nurseryStats } from '../meta.js';
import { diffStats, listStats, int, ROLE } from './format.js';

const price = (n, poor) => h('span', { class: `cost ${poor ? 'poor' : ''}` }, itemFig('coin'), int(n));
export const diffRows = (rows) => h('ul', { class: 'diffs' }, rows.map((d) => h('li', { class: d.up ? '' : 'down' }, h('span', {}, d.label), h('span', { class: 'v' }, h('s', {}, d.now), h('i', { 'aria-label': 'thành' }), h('b', {}, d.after)))));

export function nurseryScreen(app, params) {
  let tab = params.tab || 'cay', pick = params.plant || 'sen';
  const back = () => app.go(params.from || 'home');
  const beam = app.beam('Vườn ươm', back), body = h('div', { class: 'nur-body' });
  const bar = h('div', { class: 'nur-tabs' });

  function setTab(t) { tab = params.tab = t; app.audio.ui('tap'); keepFocus(bar, draw); }
  function spend(r, after) {
    if (!r.ok) { app.audio.ui('deny'); app.toast(r.reason === 'xu' ? 'Chưa đủ xu. Chơi thêm vài màn nhé.' : 'Chưa mở được.'); return false; }
    app.audio.ui('buy');
    app.update(r.save);
    beam.setCoins(app.save.coins);
    after();
    return true;
  }

  function draw() {
    bar.replaceChildren(tabs([['cay', 'Cây'], ['do', 'Trang phục'], ['ban', 'Bạn nhỏ'], ['nha', 'Nhà vườn']], tab, setTab, 'Vườn ươm'));
    body.replaceChildren(...(tab === 'cay' ? plants() : tab === 'do' ? closet() : tab === 'ban' ? [pets()] : [homes()]));
    body.dataset.tab = tab === 'do' ? 'cay' : tab;
    if (tab === 'cay') detail();
  }

  let pane, shelf;
  function plants() {
    shelf = h('div', { class: 'shelf scroll', role: 'listbox', 'aria-label': 'Cây trong vườn ươm' });
    pane = h('section', { class: 'pane paper scroll', 'aria-live': 'polite' });
    fill();
    return [shelf, pane];
  }
  const fill = () => keepFocus(shelf, paintShelf), detail = () => keepFocus(pane, paintPane);
  function paintShelf() {
    const at = shelf.scrollLeft, top = shelf.scrollTop;
    shelf.replaceChildren(...PLANTS.map((p) => {
      const st = plantState(app.save, p.id), ok = st === 'open', lv = app.save.plants[p.id] || 0;
      const can = ok ? lv < PLANT_META.max && app.save.coins >= PLANT_META.cost(lv) : st.need === 'coins' && st.ready && app.save.coins >= st.coins;
      return h('button', { type: 'button', role: 'option', class: `pot-b c-${plantField(p.id)} ${ok ? '' : 'shut'}`, 'aria-selected': String(p.id === pick), 'aria-label': `${p.name}, ${ok ? `cấp ${lv}` : 'chưa có'}${can ? ', nâng được' : ''}`, data: { id: p.id }, on: { click: () => { pick = params.plant = p.id; app.audio.ui('tap'); fill(); detail(); } } },
        plantFig(p.id, {}, { line: !ok }), h('span', { class: 'pot-n' }, ok ? `Cấp ${lv}` : st.need === 'coins' ? 'Mua' : 'Khóa'), can ? h('span', { class: 'can' }, svg(ICON.up)) : null);
    }));
    shelf.scrollLeft = at; shelf.scrollTop = top;
  }

  function paintPane() {
    const p = PLANT[pick], st = plantState(app.save, pick), ok = st === 'open', lv = app.save.plants[pick] || 0, max = lv >= PLANT_META.max;
    const act = { state: 'attack', every: 2.6, dur: 0.6 };
    const fig = plantFig(pick, { level: 1 }, { live: ok, line: !ok, act: ok && p.attack !== 'wall' && p.attack !== 'aura' && p.attack !== 'trap' ? act : null });
    const head = h('div', { class: 'pane-top' }, h('div', { class: `portrait c-${plantField(pick)}` }, fig), h('div', { class: 'grow' }, h('h2', {}, p.name), h('p', { class: 'role' }, ROLE[p.attack]), h('p', {}, p.desc)));
    if (!ok) {
      const need = st.need === 'level' ? `Thắng màn ${st.level} (${LEVEL[st.level].name}) để nhận cây này.` : st.ready ? 'Trả xu một lần, dùng mãi mãi.' : `Người bán giống ghé vườn sau khi bạn thắng màn ${st.after}.`;
      pane.replaceChildren(head, h('ul', { class: 'facts' }, listStats(nurseryStats(pick, 0)).map(([a, b]) => h('li', {}, a, h('b', {}, b)))), h('div', { class: 'pane-buy' }, h('p', {}, need),
        st.need === 'coins' && st.ready ? buy('Mua giống', st.coins, () => spend(buyPlant(app.save, pick), () => { fill(); detail(); printPlates(pane.querySelector('.portrait .fig'), { onPlate: () => app.audio.ui('card') }); }))
          : h('p', { class: 'locked' }, svg(ICON.lock), st.need === 'coins' ? `Giá ${int(st.coins)} xu` : 'Chưa mở')));
      return;
    }
    const now = nurseryStats(pick, lv), track = h('ol', { class: 'track', 'aria-label': `Cấp ${lv} trên ${PLANT_META.max}` }, Array.from({ length: PLANT_META.max }, (_, i) => {
      const m = PLANT_META.milestones[i + 1];
      return h('li', { class: `${i < lv ? 'on' : i === lv ? 'next' : ''} ${m ? 'mile' : ''}` }, h('span', {}, String(i + 1)));
    }));
    const miles = h('ul', { class: 'miles' }, Object.entries(PLANT_META.milestones).map(([k, text]) => h('li', { class: lv >= k ? 'on' : '' }, h('span', { class: 'seal' }, String(k)), text)));
    const rows = max ? null : diffStats(now, nurseryStats(pick, lv + 1), 6);
    pane.replaceChildren(head, track, miles, h('div', { class: 'pane-buy' },
      max ? h('ul', { class: 'facts' }, listStats(now).map(([a, b]) => h('li', {}, a, h('b', {}, b)))) : diffRows(rows),
      max ? h('p', { class: 'maxed d' }, 'Đã lên cấp cao nhất') : buy(`Lên cấp ${lv + 1}`, PLANT_META.cost(lv), () => spend(upPlant(app.save, pick), () => { fill(); detail(); bump(); }))));
  }
  const buy = (text, cost, fn) => h('button', { type: 'button', class: `btn big ${app.save.coins >= cost ? 'son' : 'paper'}`, on: { click: once(fn, 'uom', 450) } }, h('span', { class: 'btn-t' }, text), price(cost, app.save.coins < cost));
  function bump() {
    const li = pane.querySelectorAll('.track .on');
    li[li.length - 1]?.classList.add('fresh');
    if (!app.calm) pane.querySelector('.portrait .fig')?.animate([{ transform: 'scale(1.16,.88)' }, { transform: 'scale(.94,1.1)' }, { transform: 'none' }], { duration: 320 });
  }

  function homes() {
    const list = h('div', { class: 'homes scroll' });
    const paint = () => keepFocus(list, () => list.replaceChildren(...HOME.map((u) => {
      const lv = app.save.home[u.id] || 0, max = lv >= u.max, cost = u.cost[lv];
      return h('article', { class: 'home-u paper', data: { id: u.id } }, h('div', { class: 'home-pic' }, homePic(u.id)), h('div', { class: 'home-t' }, h('h3', {}, u.name), h('p', {}, u.desc), h('ol', { class: 'pips', 'aria-label': `Cấp ${lv} trên ${u.max}` }, Array.from({ length: u.max }, (_, i) => h('li', { class: i < lv ? 'on' : '' })))),
        max ? h('p', { class: 'maxed d' }, 'Đủ cấp') : h('button', { type: 'button', class: `btn ${app.save.coins >= cost ? 'son' : 'paper'}`, 'aria-label': `Nâng ${u.name}, giá ${cost} xu`, on: { click: once(() => spend(upHome(app.save, u.id), () => { const at = list.scrollTop; paint(); list.scrollTop = at; }), 'uom', 450) } }, h('span', { class: 'btn-t' }, 'Nâng'), price(cost, app.save.coins < cost)));
    })));
    paint();
    return list;
  }

  /** Tủ đồ: chọn cây bên trái, chạm món đồ để mặc hoặc cởi. */
  function closet() {
    const open = PLANTS.filter((p) => plantState(app.save, p.id) === 'open');
    if (!open.some((p) => p.id === pick)) pick = open[0].id;
    const rack = h('div', { class: 'shelf scroll', role: 'listbox', 'aria-label': 'Cây để thử đồ' }), room = h('section', { class: 'pane paper scroll closet' });
    const paint = () => {
      const at = [rack.scrollLeft, rack.scrollTop, room.scrollTop], wear = app.save.wear, on = wear.on[pick] || {};
      keepFocus(rack, () => rack.replaceChildren(...open.map((p) => h('button', { type: 'button', role: 'option', class: `pot-b c-${plantField(p.id)}`, 'aria-selected': String(p.id === pick), 'aria-label': p.name, data: { id: p.id }, on: { click: () => { pick = params.plant = p.id; app.audio.ui('tap'); paint(); } } }, plantFig(p.id, {}), h('span', { class: 'pot-n' }, p.name)))));
      keepFocus(room, () => room.replaceChildren(
        h('div', { class: 'pane-top' }, h('div', { class: `portrait c-${plantField(pick)}` }, plantFig(pick, { level: 1 }, { live: true })), h('div', { class: 'grow' }, h('h2', {}, PLANT[pick].name), h('p', {}, 'Mua một lần, cây nào cũng mặc được. Chỉ để ngắm, không đổi sức đánh.'))),
        ...SLOTS.map(([slot, name]) => h('section', { class: 'rail-s' }, h('h3', {}, name), h('div', { class: 'wears' }, WEAR.filter((w) => w.slot === slot).map((w) => {
          const own = wear.own.includes(w.id), worn = on[slot] === w.id, poor = app.save.coins < w.cost;
          return h('button', { type: 'button', class: `wear ${own ? 'own' : ''}`, 'aria-pressed': own ? String(worn) : null, 'aria-label': `${w.name}, ${own ? (worn ? 'đang mặc, chạm để cởi' : 'chạm để mặc') : `giá ${w.cost} xu`}`, data: { id: w.id },
            on: { click: own ? () => { app.audio.ui('card'); app.update(putOn(app.save, pick, w.id)); paint(); } : once(() => spend(buyWear(app.save, pick, w.id), paint), 'uom', 450) } },
          wearFig(w.id), h('b', {}, w.name), own ? h('span', { class: 'wear-s' }, worn ? 'Đang mặc' : 'Mặc') : price(w.cost, poor));
        }))))));
      [rack.scrollLeft, rack.scrollTop, room.scrollTop] = at;
    };
    paint();
    shelf = rack;
    return [rack, room];
  }

  function pets() {
    const list = h('div', { class: 'pets scroll' });
    const paint = (fresh) => keepFocus(list, () => {
      list.replaceChildren(...PETS.map((p) => {
        const ok = petOpen(app.save, p.id), lv = app.save.pets.own[p.id] || 0, max = lv >= PET_MAX, cost = p.cost[lv], on = app.save.pets.pick === p.id, i = Math.max(0, lv - 1);
        const again = (r, tell) => { const at = list.scrollTop; paint(tell); list.scrollTop = at; };
        return h('article', { class: `pet paper ${on ? 'on' : ''} ${ok ? '' : 'shut'}`, data: { id: p.id } },
          h('div', { class: 'pet-pic' }, petFig(p.id, { state: 'idle' }, { live: ok && !!lv, line: !ok, act: lv ? { state: 'attack', every: 3.4, dur: 0.6 } : null })), on ? h('span', { class: 'tag pet-on' }, 'Đi cùng') : null,
          h('div', { class: 'pet-t' }, h('h3', {}, p.name), h('p', {}, p.desc), h('p', { class: 'pet-now' }, p.tell(p, i)), lv && !max ? h('p', { class: 'pet-next' }, `Cấp ${lv + 1}: ${p.tell(p, lv)}`) : null,
            h('ol', { class: 'pips', 'aria-label': `Cấp ${lv} trên ${PET_MAX}` }, Array.from({ length: PET_MAX }, (_, k) => h('li', { class: k < lv ? 'on' : '' })))),
          h('div', { class: 'pet-go' }, !ok ? h('p', { class: 'locked' }, svg(ICON.lock), `Qua màn ${p.after}`) : [
            lv ? button(on ? 'Để ở nhà' : 'Dắt theo', () => { app.audio.ui('tap'); app.update(pickPet(app.save, on ? '' : p.id)); again(); }, { cls: on ? '' : 'hoe' }) : null,
            max ? h('p', { class: 'maxed d' }, 'Đủ cấp') : h('button', { type: 'button', class: `btn ${app.save.coins >= cost ? 'son' : 'paper'}`, 'aria-label': `${lv ? 'Cho ăn' : 'Đón về'} ${p.name}, giá ${cost} xu`, on: { click: once(() => spend(upPet(app.save, p.id), () => again()), 'uom', 450) } }, h('span', { class: 'btn-t' }, lv ? 'Cho ăn' : 'Đón về'), price(cost, app.save.coins < cost))]));
      }), h('p', { class: 'pet-note' }, 'Mỗi trận dắt theo một con. Phiên chợ, đi buôn và làm quái thì để con vật ở nhà.'));
    });
    paint();
    return list;
  }

  const el = h('main', { class: 'scr nursery f-son', 'aria-label': 'Vườn ươm' }, beam, h('div', { class: 'nur-wrap' }, bar, body));
  draw();
  requestAnimationFrame(() => shelf?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  return { el, back };
}
