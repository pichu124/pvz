// Chuyến Đi Buôn: bản đồ ngã rẽ, hành trang, chợ ven đường, quán nước, chuyện lạ và phần thưởng sau trận.
import { h, svg, button, modal, once, lock } from './dom.js';
import { ICON, PIC } from './icons.js';
import { plantFig, enemyFig, itemFig } from './art.js';
import { cardPic, plantField } from './bits.js';
import { backdrop } from './backdrops.js';
import { panelScene } from './panels.js';
import { PLANT } from '../data/plants.js';
import { CARD, RARITY } from '../data/cards.js';
import { ENEMY } from '../data/enemies.js';
import { GARDEN } from '../data/levels.js';
import { RUN, STOPS, ACTS, CHARM, TALE } from '../data/run.js';
import * as R from '../run.js';
import { startRun, closeRun } from '../meta.js';
import { ROLE, int } from './format.js';

const dong = (n) => h('span', { class: 'dong' }, h('i', { 'aria-hidden': 'true' }), `${int(n)}`, h('span', { class: 'sr' }, ' đồng'));
const charmPic = (c) => (c.icon ? plantFig(c.icon, { level: 2 }, { cls: 'pic-fig' }) : svg(PIC[c.pic] || ICON[c.pic] || PIC.the));
const stopPic = (s, boss, live) => (s.k === 'danh' ? enemyFig('sau') : s.k === 'du' ? enemyFig('heo') : s.k === 'trum' ? enemyFig(boss, {}, { live }) : s.k === 'cho' ? itemFig('seedbag') : s.k === 'nghi' ? enemyFig('trau') : h('b', { class: 'q' }, '?'));

/** Tên, loại, mô tả, hình của một món để vẽ thẻ. */
function face(run, it) {
  if (it.t === 'plant') { const p = PLANT[it.id]; return { cls: 'r-hiem', kind: 'Cây mới', name: p.name, desc: p.desc, pic: plantFig(it.id, {}, { cls: 'pic-fig' }), foot: ROLE[p.attack] }; }
  if (it.t === 'up') { const lv = run.plants[it.id] || 0; return { cls: 'r-thuong', kind: 'Chăm cây', name: PLANT[it.id].name, desc: 'Máu và sát thương tăng suốt chuyến.', pic: plantFig(it.id, { level: 2 }, { cls: 'pic-fig' }), foot: `Cấp ${lv} lên ${Math.min(RUN.maxLv, lv + RUN.step)}` }; }
  if (it.t === 'charm') { const c = CHARM[it.id]; return { cls: 'r-quy', kind: 'Bùa', name: c.name, desc: c.desc, pic: charmPic(c), foot: 'Theo suốt chuyến' }; }
  if (it.t === 'trau') return { cls: 'r-thuong', kind: 'Gọi trâu', name: 'Trâu về chuồng', desc: 'Gọi một con trâu đã chạy quay lại giữ hàng.', pic: enemyFig('trau', {}, { cls: 'pic-fig wide' }), foot: run.tired.length ? `Đang vắng ${run.tired.length} con` : 'Trâu còn đủ' };
  const c = CARD[it.id];
  return { cls: `r-${c.rarity}`, kind: `Thẻ ${RARITY[c.rarity].name.toLowerCase()}`, name: c.name, desc: c.desc, pic: cardPic(c), foot: run.cards[it.id] ? `Đang có ${run.cards[it.id]}` : 'Theo suốt chuyến' };
}
const itemCard = (run, it, i, on, tail) => {
  const f = face(run, it);
  return h('button', { type: 'button', class: `card ${f.cls}`, style: { '--i': i }, 'aria-label': `${f.kind}: ${f.name}. ${f.desc}`, on: { click: on } },
    h('span', { class: 'cd-r' }, f.kind), h('span', { class: 'cd-pic' }, svg(backdrop(it.id || 'trau')), f.pic),
    h('span', { class: 'cd-t' }, h('b', { class: 'cd-n' }, f.name), h('span', { class: 'cd-d' }, f.desc), h('span', { class: 'cd-have' }, tail || f.foot)));
};
const tellGot = (x) => (x.t === 'money' ? `thêm ${x.n} đồng` : x.t === 'sun' ? `mọi trận thêm ${x.n} nắng` : x.t === 'buffalo' ? (x.n > 0 ? `${x.n} con trâu về` : 'mất một con trâu') : x.t === 'plant' ? `được cây ${PLANT[x.id].name}` : x.t === 'up' ? `${PLANT[x.id].name} lên cấp` : x.t === 'charm' ? `được bùa ${CHARM[x.id].name}` : x.t === 'card' ? `được thẻ ${CARD[x.id].name}` : 'một con trâu về');
const sayGot = (got) => { const t = got.map(tellGot).join(', '); return t ? t[0].toUpperCase() + t.slice(1) : 'Không được gì, đi tiếp thôi'; };

export function tripScreen(app) {
  const back = () => app.go('home');
  return app.save.run ? road(app, back) : gate(app, back);
}

/* ---- Chưa đi: chọn cấp chuyến rồi khởi hành ---- */
function gate(app, back) {
  const t = app.save.trip;
  let tier = t.tier;
  const num = h('b', { class: 'd' }), note = h('p', {}), draw = () => { num.textContent = `Cấp ${tier}`; note.textContent = tier ? `Quái thêm ${Math.round(tier * RUN.tierHp * 100)}% máu, xu mang về thêm ${Math.round(tier * RUN.pay.perLv * 100)}%.` : 'Chuyến thường, hợp để đi lần đầu.'; };
  const step = (d) => () => { const n = Math.min(t.tier, Math.max(0, tier + d)); if (n === tier) { app.audio.ui('deny'); if (d > 0) app.toast(tier === RUN.maxTier ? 'Đây là cấp cao nhất' : `Đi trọn chuyến cấp ${tier} để mở cấp ${tier + 1}`); return; } tier = n; app.audio.ui('tap'); draw(); };
  draw();
  const go = once(() => { app.audio.ui('open'); app.update(startRun(app.save, (Math.random() * 2 ** 32) >>> 0, tier)); app.go('trip'); });
  const el = h('main', { class: 'scr trip gate f-la', 'aria-label': 'Chuyến đi buôn' }, app.beam('Đi buôn', back),
    h('div', { class: 'gate-body scroll' },
      h('div', { class: 'gate-pic', 'aria-hidden': 'true' }, h('div', { class: 'scene', html: panelScene('vuon', false).replace('xMidYMid', 'xMidYMax') }), enemyFig('trau', {}, { live: true, cls: 'gate-cow' }), itemFig('seedbag', { cls: 'gate-bag' })),
      h('section', { class: 'paper gate-t' }, h('h2', {}, 'Gánh hạt đi bán'),
        h('ul', { class: 'gate-how' },
          h('li', {}, 'Ba chặng đường, tới ngã rẽ thì tự chọn lối. Mỗi chuyến một khác.'),
          h('li', {}, 'Bắt đầu với Sen và Ớt. Thắng trận thì nhặt thêm cây, thẻ và bùa.'),
          h('li', {}, 'Trâu chạy mất là vắng luôn, tới quán nước hay hạ trùm mới về. Thua một trận là hết chuyến.')),
        t.runs ? h('p', { class: 'gate-best' }, `Đã đi ${int(t.runs)} chuyến, trọn ${int(t.wins)} chuyến. Xa nhất: bến ${t.best}/${R.TOTAL_STOPS}.`) : null,
        t.tier ? h('div', { class: 'tier' }, button('−', step(-1), { cls: 'sq', aria: 'Bớt cấp' }), h('div', { class: 'grow', 'aria-live': 'polite' }, num, note), button('+', step(1), { cls: 'sq', aria: 'Thêm cấp' })) : null,
        app.battle ? h('p', { class: 'hint' }, 'Bạn còn một trận đang dở ở chỗ khác. Vào trận mới là khép trận đó.') : null,
        button('Khởi hành', go, { cls: 'son big wide' }))));
  return { el, back };
}

/* ---- Đang đi ---- */
function road(app, back) {
  let box = null, dead = false;
  const map = h('section', { class: 'road-map' }), bag = h('section', { class: 'bag paper scroll', 'aria-label': 'Hành trang' });
  const purse = h('span', { class: 'tag purse' }), beam = h('header', { class: 'beam' }, button(null, () => { app.audio.ui('tap'); back(); }, { cls: 'sq', icon: ICON.back, aria: 'Quay lại' }), h('h1', {}), purse);
  const el = h('main', { class: 'scr trip', 'aria-label': 'Chuyến đi buôn' }, beam, h('div', { class: 'trip-body' }, map, bag));
  const run = () => app.save.run;
  /** Nhận kết quả của R.*: ghi lại, kể đã được gì, rồi vẽ tiếp bước kế. */
  function put(r, say) {
    if (!r.ok) { app.audio.ui('deny'); app.toast({ dong: 'Không đủ đồng', du: 'Trâu còn đủ, khỏi gọi', day: `Chỉ mang được ${RUN.maxPlants} loại cây` }[r.reason] || 'Chưa làm được'); return false; }
    app.update({ ...app.save, run: r.run });
    if (say) app.toast(say, 2600);
    draw();
    return true;
  }
  const close = () => { box?.close(); box = null; };
  const sheet = (cls, label, ...kids) => { close(); box = modal(el, h('div', { class: `deal ${cls}` }, ...kids), { cls: 'deal-m scroll', label }); lock('trip', app.calm ? 200 : 450); };

  const fightNow = () => { app.audio.ui('open'); app.go('battle', { mode: 'run', id: 'chuyen', ...R.battleOf(run()) }); }, fight = once(fightNow, 'trip');

  function drawMap() {
    const r = run(), act = R.actOf(r), ways = R.waysOf(r), here = r.at ? r.at[0] : -1, wide = app.mode !== 'tall';
    // Tọa độ phần trăm: ngang thì đi trái sang phải, dọc thì đi từ dưới lên.
    const pos = (f, i) => { const n = r.road[f].length, a = (wide ? 14 : 19) + (f * (wide ? 72 : 67)) / (r.road.length - 1), b = n === 1 ? 50 : n === 2 ? 30 + i * 40 : 18 + i * 32; return wide ? [a, b] : [b, 100 - a]; };
    const lines = [];
    r.road.forEach((row, f) => row.forEach((s, i) => s.to.forEach((j) => { const [x1, y1] = pos(f, i), [x2, y2] = pos(f + 1, j), on = f === here && i === r.at[1] && r.stage === 'duong'; const mid = wide ? `C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2}` : `C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2}`; lines.push([on, `M${x1} ${y1}${mid} ${x2} ${y2}`]); })));
    const path = (cls, list) => `<path class="${cls}" d="${list.join('')}"/>`;
    map.replaceChildren(h('div', { class: 'scene', 'aria-hidden': 'true', html: panelScene(act.garden, false) }), h('div', { class: 'way' },
      svg(`<svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${path('r0', lines.map((l) => l[1]))}${path('r1', lines.map((l) => l[1]))}${path('r2', lines.filter((l) => l[0]).map((l) => l[1]))}</svg>`),
      r.road.map((row, f) => row.map((s, i) => {
        const can = f === here + 1 && ways.includes(i), me = f === here && i === r.at[1], [x, y] = pos(f, i), name = s.k === 'trum' ? ENEMY[act.boss].name : STOPS[s.k].name;
        return h('button', { type: 'button', class: `stop k-${s.k} ${can ? 'can' : me ? 'me' : f <= here ? 'past' : 'far'}`, style: { left: `${x}%`, top: `${y}%` }, 'aria-label': `Bến ${f + 1}, ${name}${can ? ', đi được' : me ? ', đang ở đây' : ''}`, on: { click: () => tap(f, i, can) } },
          h('span', { class: 'puck' }, stopPic(s, act.boss, can)), me ? h('span', { class: 'flag' }, svg(ICON.flag)) : null, h('small', {}, name));
      }))));
  }
  function tap(f, i, can) {
    const s = run().road[f][i];
    if (!can) { app.audio.ui('tap'); app.toast(`${STOPS[s.k].name}: ${STOPS[s.k].desc}`, 2600); return; }
    app.audio.ui('open');
    const danger = ['danh', 'du', 'trum'].includes(s.k);
    sheet('ask', STOPS[s.k].name, h('div', { class: 'sheet stack' }, h('div', { class: 'row' }, h('span', { class: 'ask-pic' }, stopPic(s, R.actOf(run()).boss, true)), h('div', { class: 'grow' }, h('h2', {}, STOPS[s.k].name), h('p', {}, STOPS[s.k].desc))),
      app.battle && danger ? h('p', { class: 'hint' }, 'Vào trận là khép trận đang dở ở chỗ khác.') : null,
      h('div', { class: 'row end' }, button('Khoan đã', () => { app.audio.ui('tap'); close(); }), button(danger ? 'Vào trận' : 'Ghé vào', once(() => { const x = R.enter(run(), i); if (put(x) && x.run.stage === 'tran') fightNow(); }, 'trip', 200), { cls: 'son big' }))));
  }

  function drawBag() {
    const r = run(), row = (t, ...kids) => h('div', { class: 'bag-r' }, h('h3', {}, t), ...kids);
    const cards = Object.entries(r.cards);
    bag.replaceChildren(...[
      row('Trâu giữ hàng', h('ul', { class: 'cows', role: 'img', 'aria-label': `Còn ${5 - r.tired.length} trên 5 con` }, [0, 1, 2, 3, 4].map((x) => h('li', { class: r.tired.includes(x) ? 'off' : '' }, enemyFig('trau', {}, { line: r.tired.includes(x) }))))),
      row(`Cây (${Object.keys(r.plants).length}/${RUN.maxPlants})`, h('ul', { class: 'bag-p' }, Object.entries(r.plants).map(([id, lv]) => h('li', { class: `c-${plantField(id)}`, title: `${PLANT[id].name}, cấp ${lv}` }, plantFig(id, {}, { label: PLANT[id].name }), lv ? h('b', {}, `+${lv}`) : null)))),
      r.charms.length ? row('Bùa', h('ul', { class: 'bag-c' }, r.charms.map((c) => h('li', {}, h('span', { class: 'own-pic' }, charmPic(CHARM[c])), h('span', {}, h('b', {}, CHARM[c].name), h('small', {}, CHARM[c].desc)))))) : null,
      cards.length ? row('Thẻ', h('ul', { class: 'bag-t' }, cards.map(([c, n]) => h('li', { class: `r-${CARD[c].rarity}`, title: CARD[c].desc }, CARD[c].name, n > 1 ? ` x${n}` : '')))) : null,
      h('div', { class: 'bag-r' }, button('Bỏ chuyến', quit))].filter(Boolean));
  }
  function quit() {
    app.audio.ui('tap');
    const r = run();
    sheet('ask', 'Bỏ chuyến', h('div', { class: 'sheet stack' }, h('h2', {}, 'Quay về nhà?'), h('p', {}, `Chuyến này khép lại, mang về ${R.payout(r, false)} xu.`), h('div', { class: 'row end' }, button('Đi tiếp', () => { app.audio.ui('tap'); close(); draw(); }, { cls: 'hoe' }), button('Bỏ chuyến', once(() => { if (app.battle?.mode === 'run') app.keepBattle(null); const { save, gained } = closeRun(app.save, r, false); app.update(save); app.toast(`Về tới nhà, nhận ${gained.coins} xu`, 2600); app.go('trip'); }, 'trip'), { cls: 'son' }))));
  }

  /* ---- Các bước dọc đường ---- */
  const steps = {
    duong: close,
    qua() {
      const r = run(), first = !r.at && r.act === 0, items = r.offers[0], charm = items[0].t === 'charm';
      sheet('', 'Chọn một món', h('h2', {}, first ? 'Mang thêm cây nào?' : charm ? 'Chọn một lá bùa' : 'Nhặt được, chọn một món'), h('p', { class: 'deal-sub' }, charm ? 'Bùa đổi luật cả chuyến, được cái này thì mất cái kia.' : 'Có tác dụng tới hết chuyến.'),
        h('div', { class: 'deal-row' }, items.map((it, i) => itemCard(r, it, i, once((e) => { e.currentTarget.classList.add('taken'); app.audio.ui('card'); const x = R.take(run(), i); setTimeout(() => { if (!dead) put(x); }, app.calm ? 0 : 260); }, 'trip', 700)))),
        h('div', { class: 'deal-foot' }, first ? null : button('Bỏ qua, lấy', once(() => { app.audio.ui('tap'); put(R.take(run(), null)); }, 'trip'), { cls: 'hoe coin-b' })));
      box.el.querySelector('.coin-b')?.append(dong(RUN.skip));
    },
    cho() {
      const r = run();
      sheet('shop', 'Chợ ven đường', h('h2', {}, 'Chợ ven đường'), h('p', { class: 'deal-sub' }, 'Trong túi có ', dong(r.money)),
        h('div', { class: 'deal-row' }, r.shop.map((it, i) => { const cost = R.priceOf(r, it), b = itemCard(r, it, i, once(() => { if (put(R.buy(run(), i), null)) app.audio.ui('buy'); }, 'trip', 300), it.sold ? 'Đã mua' : dong(cost)); if (it.sold || (it.t === 'trau' && !r.tired.length)) b.disabled = true; else if (cost > r.money) b.classList.add('poor'); return b; })),
        h('div', { class: 'deal-foot' }, button('Đi tiếp', once(() => { app.audio.ui('open'); put(R.leave(run())); }, 'trip'), { cls: 'son big' })));
    },
    nghi() {
      const r = run(), ups = Object.keys(r.plants).filter((id) => r.plants[id] < RUN.maxLv);
      const act = (id) => once(() => { app.audio.ui('buy'); const x = R.rest(run(), id); put(x, x.ok && sayGot(x.got)); }, 'trip');
      sheet('ask', 'Quán nước', h('div', { class: 'sheet stack' }, h('h2', {}, 'Quán nước'), h('p', {}, 'Ngồi nghỉ một lát, chỉ kịp làm một việc.'),
        button(r.tired.length ? `Gọi ${r.tired.length} con trâu về` : 'Trâu còn đủ, đi tiếp luôn', act(null), { cls: r.tired.length ? 'son' : '' }),
        h('p', {}, h('b', {}, `Hoặc chăm một cây lên ${RUN.restUp} cấp:`)), h('div', { class: 'bag-p pickp' }, ups.map((id) => h('button', { type: 'button', class: `c-${plantField(id)}`, 'aria-label': `Chăm ${PLANT[id].name}, đang cấp ${r.plants[id]}`, on: { click: act(id) } }, plantFig(id, {}), r.plants[id] ? h('b', {}, `+${r.plants[id]}`) : null)))));
    },
    la() {
      const r = run(), t = TALE[r.tale], [kind, id] = t.pic;
      sheet('ask', t.name, h('div', { class: 'sheet stack tale' }, h('div', { class: 'tale-pic', 'aria-hidden': 'true' }, svg(backdrop(t.id)), kind === 'plant' ? plantFig(id, {}, { live: true }) : kind === 'enemy' ? enemyFig(id, {}, { live: true }) : itemFig(id)), h('h2', {}, t.name), h('p', {}, t.text),
        t.choices.map((c, i) => { const b = button(c.text, once(() => { const x = R.answer(run(), i); if (x.ok) app.audio.ui(x.luck === false ? 'deny' : x.got.length ? 'star' : 'tap'); put(x, x.ok && `${x.luck === null ? '' : x.luck ? 'Hên quá! ' : 'Xui rồi. '}${sayGot(x.got)}`); }, 'trip'), { cls: i ? 'wide' : 'hoe wide', disabled: (c.cost || 0) > r.money }); if (c.cost) b.append(dong(c.cost)); if (c.odds) b.append(h('small', {}, `hên ${Math.round(c.odds * 100)}%`)); return b; })));
    },
    tran() {
      const r = run(), s = R.stopOf(r), old = app.battle?.mode === 'run' ? app.battle : null;
      sheet('ask', 'Trận đang chờ', h('div', { class: 'sheet stack' }, h('h2', {}, STOPS[s.k].name), h('p', {}, old ? 'Trận ở bến này đang đánh dở.' : 'Quái vẫn đang chặn ở bến này.'), h('div', { class: 'row end' }, button('Để sau', () => { app.audio.ui('tap'); back(); }), button(old ? 'Đánh tiếp' : 'Vào trận', old ? once(() => { app.audio.ui('open'); app.go('battle', { resume: old }); }, 'trip') : fight, { cls: 'son big' }))));
    },
  };
  function draw() {
    if (dead || !run()) return;
    const r = run(), act = R.actOf(r);
    beam.querySelector('h1').textContent = app.w < 480 ? GARDEN[act.garden].name : `Chặng ${r.act + 1}/${ACTS.length}: ${GARDEN[act.garden].name}`;
    purse.replaceChildren(dong(r.money));
    drawMap(); drawBag();
    if (app.name === 'trip' && app.screen?.el === el) steps[r.stage]();
  }
  return { el, back: () => (box && run().stage === 'duong' ? close() : back()), start: draw, resize() { if (run()) drawMap(); }, destroy() { dead = true; } };
}
