// Khung điều khiển trong trận: đồng hồ nắng, khay hạt, thanh đợt, nút gọi đợt, xẻng, tốc độ, tạm dừng.
// Chỉ chạm vào DOM khi giá trị thật sự đổi, vì hàm update chạy mỗi khung hình.
import { h, svg, clamp } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, itemFig, enemyFig } from './art.js';
import { plantField } from './bits.js';
import { PLANT } from '../data/plants.js';
import { ENEMY } from '../data/enemies.js';
import { int } from './format.js';
import { canCallWave, canRam } from '../engine/battle.js';

const memo = () => { const m = {}; return (k, v, f) => { if (m[k] !== v) { m[k] = v; f(v); } }; };

export function createHud(app, state, act) {
  const set = memo();
  const sunN = h('b', {}, '0'), sun = h('div', { class: 'b-sun paper', role: 'img', 'aria-label': 'Nắng' }, itemFig('sun'), sunN);
  const seeds = h('div', { class: 'b-seeds', role: 'toolbar', 'aria-label': 'Hạt giống' });
  const btn = (cls, icon, label, fn, ...kids) => h('button', { type: 'button', class: `btn ${cls}`, 'aria-label': label, title: label, on: { click: fn } }, icon && svg(icon), ...kids);
  const shovel = btn('sq b-shovel', ICON.shovel, 'Xẻng: chạm vào cây để bán (S)', act.shovel), raid = state.raid;
  if (raid) shovel.style.display = 'none';
  const ramFill = h('i', { class: 'ram-fill' }), ram = state.def.rules?.noBuffalo ? null : btn('sq b-ram', null, 'Húc: hạ quái để đầy thanh (R)', act.ram, ramFill, svg(ICON.ram));
  const speedN = h('span', { class: 'btn-t' }, 'x1'), speed = btn('sq b-speed', null, 'Đổi tốc độ (F)', act.speed, speedN);
  const pause = btn('sq b-pause', ICON.pause, 'Tạm dừng (dấu cách)', act.pause);
  const bonus = h('span', { class: 'cost' }, itemFig('sun'), h('b', {}, '0'));
  const call = btn('hoe b-call', ICON.horn, 'Gọi đợt kế ngay để nhận thêm nắng (N)', act.call, h('span', { class: 'btn-t call-t' }, 'Gọi sớm'), bonus);
  const waveN = h('span', { class: 'wave-n d' }), fill = h('i', { class: 'wave-fill' }), head = h('i', { class: 'wave-head' }, enemyFig('sau', {}, { cls: 'wh' })), track = h('div', { class: 'wave-track' }, fill), lives = h('span', { class: 'lives' });
  const wave = h('div', { class: 'b-wave', role: 'img' }, h('div', { class: 'wave-top' }, waveN, lives), h('div', { class: 'wave-bar' }, track, head));
  const beams = [h('div', { class: 'b-beam top', 'aria-hidden': 'true' }), h('div', { class: 'b-beam bot', 'aria-hidden': 'true' })];

  const endless = state.wave.total == null, every = state.def.bossEvery || 10;
  const marks = endless ? [[state.def.flagEvery, 'flag'], [every, 'boss']] : [...(state.def.flags || []).map((f) => [f, 'flag']), ...(state.def.boss ? [[state.wave.total, 'boss']] : []), ...Object.entries(state.def.rules?.bosses || {}).map(([k, id]) => [Number(k), 'boss', id])];
  const span = endless ? every : state.wave.total;
  for (const [i, kind] of marks) track.after(h('i', { class: `mark ${kind}`, style: { left: `${clamp(((endless ? i : i - 1) / span) * 100, 0, 98)}%` } }, svg(kind === 'boss' ? BOSS_MARK : ICON.flag)));

  let cards = [], peak = 1, bumpT = 0;
  const live = new Map();
  const keyOf = (slot) => slot.uid || slot.id;
  function makeSeed(s, slot) {
      const sweep = h('i', { class: 'sweep' }), cost = h('b', {}, String(slot.cost)), num = h('span', { class: 'seed-k', 'aria-hidden': 'true' });
      const el = h('button', { type: 'button', class: `seed ${slot.foe ? 'foe c-dat' : `c-${plantField(slot.id)}`} ${slot.uid ? 'free' : ''}`, 'aria-label': `${(slot.foe ? ENEMY : PLANT)[slot.id].name}, ${slot.uid ? 'không tốn nắng' : `giá ${slot.cost} nắng`}`, 'aria-pressed': 'false' },
        slot.foe ? enemyFig(slot.id, {}) : plantFig(slot.id, {}), sweep, slot.uid ? h('span', { class: 'seed-c name' }, PLANT[slot.id].name) : h('span', { class: 'seed-c' }, itemFig('sun'), cost), num);
      act.bindSeed(el, () => state.slots.findIndex((x) => keyOf(x) === keyOf(slot)));
      return { el, sweep, cost, num, set: memo() };
  }
  /** Hạt nào còn thì giữ nguyên nút của nó: đang kéo dở mà chợ phát hạt mới cũng không tuột tay. */
  function buildSeeds(s) {
    cards = s.slots.map((slot) => { const k = keyOf(slot); if (!live.has(k)) live.set(k, makeSeed(s, slot)); return live.get(k); });
    for (const [k, c] of live) if (!cards.includes(c)) { c.el.remove(); live.delete(k); }
    cards.forEach((c, i) => { c.num.textContent = String(i + 1); if (seeds.children[i] !== c.el) seeds.insertBefore(c.el, seeds.children[i] || null); });
    seeds.dataset.n = state.def.rules?.belt ? state.def.rules.belt.max : cards.length;
    if (state.def.rules?.belt) seeds.classList.add('belt');
  }

  function update(s, ui) {
    set('slots', s.slots.map((x) => x.uid || x.id).join(), () => buildSeeds(s));
    set('sun', Math.floor(s.sun), (v) => { sunN.textContent = int(v); sun.setAttribute('aria-label', `${v} nắng`); });
    for (const [i, c] of cards.entries()) {
      const slot = s.slots[i];
      if (!slot) continue;
      const cd = slot.cdMax > 0 && slot.cd > 0 ? slot.cd / slot.cdMax : 0;
      c.set('cd', Math.round(cd * 120), (v) => { c.sweep.style.transform = `scaleY(${v / 120})`; });
      c.set('cool', cd > 0, (v, had) => { c.el.classList.toggle('cool', v); if (!v && c.was) { c.el.classList.remove('ripe'); void c.el.offsetWidth; c.el.classList.add('ripe'); } c.was = v; });
      c.set('poor', s.sun < slot.cost, (v) => c.el.classList.toggle('poor', v));
      c.set('cost', slot.cost, (v) => { c.cost.textContent = String(v); });
      c.set('on', ui.slot === i, (v) => { c.el.classList.toggle('on', v); c.el.setAttribute('aria-pressed', String(v)); });
    }
    set('shovel', ui.shovel, (v) => { shovel.classList.toggle('down', v); shovel.classList.toggle('son', v); shovel.setAttribute('aria-pressed', String(v)); });
    if (ram) {
      set('rage', Math.floor((s.rage || 0) * 100), (v) => { ramFill.style.transform = `scaleY(${v / 100})`; });
      set('ramOn', canRam(s), (v) => { ram.classList.toggle('full', v); ram.setAttribute('aria-disabled', String(!v)); ram.title = v ? 'Húc: chọn một hàng cho trâu húc sạch (R)' : 'Húc: hạ quái để đầy thanh (R)'; ram.setAttribute('aria-label', ram.title); });
      set('ramPick', !!ui.ram, (v) => { ram.classList.toggle('down', v); ram.classList.toggle('son', v); ram.setAttribute('aria-pressed', String(v)); });
    }
    set('speed', ui.speed, (v) => { speedN.textContent = `x${v}`; speed.classList.toggle('hoe', v > 1); });

    const w = s.wave, more = w.total == null || w.index < w.total;
    peak = w.left > 0 ? Math.max(peak, w.left) : 1;
    const inWave = w.index === 0 ? 0 : more ? 1 - clamp(w.timer / (w.gap || 1), 0, 1) : 1 - w.left / peak;
    const at = w.index === 0 ? 0 : endless ? ((w.index - 1) % every) + inWave : w.index - 1 + inWave;
    if (!s.raid) set('p', Math.round((endless ? (at + (w.index ? 1 : 0)) / span : at / span) * 200), (v) => { const p = clamp(v / 2, 0, 100); fill.style.width = `${p}%`; head.style.left = `${p}%`; });
    if (s.raid) { const n = s.raid.done.length, all = s.rows.length, k = (n / all) * 100; set('p', k, (v) => { fill.style.width = `${v}%`; head.style.left = `${v}%`; }); set('wave', `Phá ${n}/${all} hàng`, (v) => { waveN.textContent = v; wave.setAttribute('aria-label', v); }); }
    else set('wave', w.index === 0 ? 'Chuẩn bị' : w.total == null ? `Đợt ${w.index}` : `Đợt ${w.index}/${w.total}`, (v) => { waveN.textContent = v; wave.setAttribute('aria-label', v); });
    set('lives', s.lives, (v) => { lives.replaceChildren(...(v > 0 ? [svg(ICON.door), h('b', {}, String(v))] : [])); lives.title = v > 0 ? `Cửa còn chịu được ${v} lần quái lọt` : ''; });
    set('bonus', Math.max(0, Math.floor(w.timer)), (v) => { bonus.lastChild.textContent = `+${v}`; });
    const soon = !canCallWave(s);
    set('call', !more || ui.noCall ? 'off' : soon ? 'soon' : 'on', (v) => { call.classList.toggle('gone', v === 'off'); call.classList.toggle('dim', v !== 'on'); call.disabled = v === 'off'; call.setAttribute('aria-disabled', String(v !== 'on')); });
  }
  /** Đồng hồ nắng nảy nhẹ khi nắng bay về tới nơi. */
  function bump() {
    const now = performance.now();
    if (app.calm || now - bumpT < 120) return;
    bumpT = now;
    sun.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 180 });
  }
  return { els: [...beams, sun, seeds, ram, shovel, wave, call, speed, pause].filter(Boolean), sun, seeds, shovel, ram, call, speed, update, bump, seedEl: (i) => cards[i]?.el };
}

const BOSS_MARK = '<svg class="ic" viewBox="0 0 40 40" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M7 15L4 3L14 9C17 7 23 7 26 9L36 3L33 15C36 26 30 35 20 36C10 35 4 26 7 15Z" fill="#d83a26" stroke="#2a1a14" stroke-width="3.400"/><path d="M11 18L17 21M29 18L23 21" stroke="#2a1a14" stroke-width="4"/><path d="M15 29Q20 26 25 29" stroke="#2a1a14" stroke-width="3.400"/></svg>';

/** Thanh máu trùm ở mép trên sân. */
export function createBossBar() {
  const tell = h('small', { hidden: true }), name = h('b', { class: 'd' }), hp = h('i', { class: 'hp' }), sh = h('i', { class: 'sh' }), el = h('div', { class: 'boss-bar', role: 'img', hidden: true }, name, h('div', { class: 'boss-track' }, hp, sh), tell);
  const set = memo();
  let tellT = 0;
  const telling = () => !el.hidden && !tell.hidden;
  return { el, telling, /** Mẹo đánh trùm, chỉ hiện lúc đầu. */ tell(text) { tell.textContent = text; tell.hidden = false; clearTimeout(tellT); tellT = setTimeout(() => { tell.hidden = true; }, 8000); }, update(s) {
    const e = s.enemies.find((x) => x.boss);
    set('on', !!e, (v) => { el.hidden = !v; });
    if (!e) return;
    set('id', e.id, (v) => { name.textContent = ENEMY[v].name; });
    set('hp', Math.ceil((e.hp / e.maxHp) * 200), (v) => { hp.style.width = `${v / 2}%`; el.setAttribute('aria-label', `${ENEMY[e.id].name}, còn ${Math.round(v / 2)}% máu`); });
    set('sh', e.maxShield ? Math.ceil((e.shield / e.maxShield) * 200) : 0, (v) => { sh.style.width = `${v / 2}%`; });
  } };
}
