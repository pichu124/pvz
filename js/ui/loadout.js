// Chọn cây mang vào trận.
import { h, svg, button } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, petFig, itemFig } from './art.js';
import { foeList, gardenText, plantField } from './bits.js';
import { PLANTS, PLANT } from '../data/plants.js';
import { GARDENS, GARDEN } from '../data/levels.js';
import { unlocked, slotCount, suggestLoadout, enemiesOf, defAt, isCamp, plantState, nurseryStats, pickPet } from '../meta.js';
import { leaveMap } from './maker.js';
import { FIERCE } from '../data/hard.js';
import { PETS, PET } from '../data/pets.js';
import { HOME_BY_ID } from '../data/nursery.js';
import { WEATHER } from '../data/weather.js';
import { ROLE, num } from './format.js';

export const defOf = defAt;

/** Trận băng chuyền không chọn cây: chợ phát gì dùng nấy. */
export const needsLoadout = (def) => !def.rules?.belt;

export function loadoutScreen(app, { mode, id }) {
  const def = defOf(mode, id), ban = def.rules?.ban || [];
  const open = unlocked(app.save).filter((p) => !ban.includes(p));
  const slots = Math.min(def.rules?.slots || 99, slotCount(app.save)), room = Math.min(slots, open.length);
  // Thử thách cấm cây hay bớt ô thì nhớ bộ cây riêng trong phiên, không ghi đè bộ quen dùng.
  const tight = !!(ban.length || def.rules?.slots);
  let chosen = ((tight && app.picks?.[id]) || app.save.loadout).filter((p) => open.includes(p)).slice(0, slots);
  if (!chosen.length) chosen = suggestLoadout(app.save, def, slots);
  let garden = def.garden || app.params.garden || 'vuon';

  const back = () => mode === 'custom' ? leaveMap(app, id) : app.go(isCamp(mode) ? 'map' : mode === 'challenge' ? 'challenges' : 'home', isCamp(mode) ? { id, mode } : {});
  const title = isCamp(mode) ? `${id}${mode === 'hard' ? ' Dữ' : ''}. ${def.name}` : def.name;
  const grid = h('div', { class: 'packs', role: 'group', 'aria-label': 'Cây đã mở' }), tray = h('ol', { class: 'tray-slots', 'aria-label': 'Cây mang theo' });
  const say = h('p', { class: 'say', 'aria-live': 'polite' });
  const start = button('Vào vườn', () => {
    if (!chosen.length) return;
    app.audio.ui('open');
    if (tight) app.picks = { ...app.picks, [id]: chosen }; else app.update({ ...app.save, loadout: chosen });
    app.go('battle', { mode, id, loadout: chosen, garden });
  }, { cls: 'son big start' });

  const packs = {};
  for (const p of PLANTS) {
    const ok = open.includes(p.id), st = plantState(app.save, p.id), lv = app.save.plants[p.id] || 0;
    const why = ban.includes(p.id) ? 'Màn này không cho mang' : st.need === 'level' ? `Mở khi qua màn ${st.level}` : st.need === 'coins' ? (st.ready ? 'Mua ở Vườn ươm' : `Bán sau màn ${st.after}`) : '';
    const b = h('button', { type: 'button', class: `pack c-${plantField(p.id)} ${ok ? '' : 'shut'}`, 'aria-pressed': 'false', 'aria-label': `${p.name}, ${ok ? `giá ${p.cost} nắng` : why}`, on: { click: () => (ok ? toggle(p.id) : deny(p, why)) } },
      plantFig(p.id, { level: 1 }, { line: !ok }), h('span', { class: 'pack-n' }, p.name),
      ok ? h('span', { class: 'pack-c' }, itemFig('sun'), String(nurseryStats(p.id, lv).cost)) : h('span', { class: 'pack-c' }, svg(ICON.lock)), lv ? h('span', { class: 'pack-lv', 'aria-label': `cấp vườn ươm ${lv}` }, `+${lv}`) : null);
    packs[p.id] = b;
    grid.append(b);
  }
  const tell = (p) => say.replaceChildren(h('b', {}, `${p.name}, ${ROLE[p.attack].toLowerCase()}. `), p.desc);
  function deny(p, why) { app.audio.ui('deny'); say.replaceChildren(h('b', {}, `${p.name}. `), `${why}.`); }
  function toggle(pid) {
    const i = chosen.indexOf(pid);
    if (i >= 0) chosen = chosen.filter((x) => x !== pid);
    else if (chosen.length >= slots) { app.audio.ui('deny'); say.textContent = `Chỉ mang được ${slots} loại. Bỏ bớt một cây đã chọn trước.`; return; }
    else chosen = [...chosen, pid];
    app.audio.ui('tap');
    tell(PLANT[pid]);
    draw();
  }
  function draw() {
    for (const [pid, b] of Object.entries(packs)) { const i = chosen.indexOf(pid); b.setAttribute('aria-pressed', String(i >= 0)); }
    tray.replaceChildren(...Array.from({ length: slots }, (_, i) => {
      const pid = chosen[i];
      return h('li', {}, pid ? h('button', { type: 'button', class: `slot c-${plantField(pid)}`, 'aria-label': `Bỏ ${PLANT[pid].name}`, on: { click: () => toggle(pid) } }, plantFig(pid, {})) : h('span', { class: 'slot empty' }));
    }));
    start.disabled = !chosen.length;
    start.querySelector('.btn-t').textContent = 'Vào vườn';
    if (!say.textContent) say.textContent = app.battle ? 'Bạn còn một trận đang dở. Vào trận mới là khép trận đó, xu đã nhặt vẫn giữ.' : chosen.length < room ? `Chạm để chọn, mang tối đa ${slots} loại.` : 'Chạm một cây để xem và chọn.';
  }
  const suggest = button('Gợi ý', () => { app.audio.ui('tap'); chosen = suggestLoadout(app.save, def, slots); say.textContent = 'Đã chọn bộ cây hợp với quái trong màn.'; draw(); }, { cls: 'hoe', icon: ICON.hand });

  const gardenPick = mode === 'endless' && h('div', { class: 'gpick', role: 'radiogroup', 'aria-label': 'Chọn khu vườn' }, GARDENS.map((g) => h('button', { type: 'button', role: 'radio', class: `gp g-${g.id}`, 'aria-checked': String(g.id === garden), on: { click: (e) => { garden = g.id; app.audio.ui('tap'); for (const x of e.currentTarget.parentNode.children) x.setAttribute('aria-checked', String(x === e.currentTarget)); tellGarden(); } } }, g.name)));
  const rule = h('p', { class: 'rule' });
  const tellGarden = () => { const g = GARDEN[garden]; rule.replaceChildren(h('b', {}, `${g.name}: `), gardenText(g, def)); };
  tellGarden();
  const enemies = enemiesOf(def);
  const facts = mode === 'endless' ? `Càng về sau càng đông. Trùm ra mỗi ${def.bossEvery} đợt.${app.save.endless.best ? ` Kỷ lục ${app.save.endless.best} đợt.` : ''}` : `${def.waves} đợt, vào trận có ${def.startSun + HOME_BY_ID.giong.effect.startSun * (app.save.home.giong || 0)} nắng.`;
  const tough = 1 + (def.hpPerWave || 0) * ((def.waves || 10) - def.hpFrom);
  const warn = tough < 1.5 ? '' : mode === 'endless' ? ` Quái mỗi đợt một lì đòn, tới đợt 10 đã gấp ${num(Math.round(tough))} lần máu ghi trong sổ tay.` : ` Quái mỗi đợt một lì đòn, đợt cuối gấp ${num(Math.round(tough * 2) / 2)} lần máu ghi trong sổ tay.`;
  const skies = [...new Set((def.weather || []).map(([, k]) => k))];
  const sky = skies.length ? h('ul', { class: 'skies' }, skies.map((k) => h('li', {}, svg(ICON[k]), h('span', {}, h('b', {}, `${WEATHER[k].name} `, h('small', {}, `đợt ${def.weather.filter(([, x]) => x === k).map(([w]) => w).join(', ')}`)), WEATHER[k].desc))))
    : def.weatherEvery > 1 ? h('p', {}, `Từ đợt ${def.weatherFrom}, trời có thể đổ mưa, nổi gió hay giông sét.`) : null;
  const brief = mode === 'endless' ? h('section', { class: 'brief endless paper scroll' }, h('h2', {}, 'Chọn khu vườn'), gardenPick, rule, h('p', {}, facts, warn), sky, foeList(app, enemies))
    : h('section', { class: 'brief paper scroll' }, h('h2', {}, 'Quái sắp tới'), foeList(app, enemies), h('p', {}, facts, warn), mode === 'challenge' ? h('p', { class: 'rule' }, h('b', {}, 'Luật: '), def.desc) : null, def.hard && def.boss ? h('p', { class: 'rule' }, h('b', {}, `Chiêu mới, ${FIERCE[def.boss].name}: `), FIERCE[def.boss].desc) : null, sky, rule);

  const belt = !needsLoadout(def);
  // Dắt theo con nào: chạm để đổi vòng qua các con đã nuôi rồi tới không dắt.
  const mates = PETS.filter((p) => app.save.pets.own[p.id]).map((p) => p.id), mate = h('button', { type: 'button', class: 'mate', on: { click: () => { const at = mates.indexOf(app.save.pets.pick), id = mates[at + 1] || ''; app.audio.ui('tap'); app.update(pickPet(app.save, id)); drawMate(); say.replaceChildren(id ? h('b', {}, `${PET[id].name}. `) : 'Để con vật ở nhà.', id ? `${PET[id].tell(PET[id], app.save.pets.own[id] - 1)}.` : ''); } } });
  const drawMate = () => { const id = app.save.pets.pick; mate.replaceChildren(petFig(id || mates[0], {}, { line: !id })); mate.setAttribute('aria-label', id ? `${PET[id].name} đi cùng, chạm để đổi` : 'Không dắt con vật nào, chạm để đổi'); mate.classList.toggle('off', !id); };
  if (mates.length) drawMate();
  if (belt) { say.textContent = app.battle ? 'Bạn còn một trận đang dở. Vào trận mới là khép trận đó, xu đã nhặt vẫn giữ.' : 'Chợ phát cây liên tục, không cần chọn trước.'; chosen = []; }
  const el = h('main', { class: `scr load f-la ${belt ? 'belt' : ''}`, 'aria-label': 'Chọn cây' }, app.beam(title, back),
    h('div', { class: 'load-body' }, brief,
      belt ? h('section', { class: 'packs-box scroll belt-note' }, itemFig('seedbag'), h('p', {}, 'Mỗi vài giây chợ đưa một hạt. Trồng không tốn nắng, có gì dùng nấy. Nắng rơi để dành nâng cấp.'))
        : h('section', { class: 'packs-box scroll' }, grid),
      h('footer', { class: 'tray' }, say, belt ? null : tray, h('div', { class: 'tray-go' }, mates.length ? mate : null, belt ? null : suggest, start))));
  if (belt) { start.disabled = false; start.replaceWith(button('Vào chợ', () => { app.audio.ui('open'); app.go('battle', { mode, id, loadout: [], garden }); }, { cls: 'son big start' })); } else draw();
  return { el, back };
}
