// Màn trận đấu: vòng lặp bước cố định, chạm và phím, nối engine với bảng vẽ và các bảng nổi.
import { h, svg, button, modal, clamp } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, itemFig, enemyFig } from './art.js';
import { createHud, createBossBar } from './hud.js';
import { createPopover } from './popover.js';
import { dealCards } from './deal.js';
import { createTutor } from './tutor.js';
import { soundControls } from './settings.js';
import { cardPic } from './bits.js';
import { defOf } from './loadout.js';
import { createBoard } from '../render/board.js';
import * as E from '../engine/battle.js';
import { ENEMY, BOSSES } from '../data/enemies.js';
import { WEATHER } from '../data/weather.js';
import { CARD } from '../data/cards.js';
import { PLANT } from '../data/plants.js';
import { DAILY } from '../data/daily.js';
import { RAID } from '../data/raid.js';
import { COMBO, COMBO_COINS } from '../data/combos.js';
import { ticketOf } from '../duel.js';
import { applyResult, enemiesOf, findCombo, SPEEDS, isCamp, petOf } from '../meta.js';

const DT = 1 / 60, MAX_STEPS = 5, SLOW = 0.25;
const WHY = { vach: 'Chỉ thả được bên phải vạch đỏ', xong: 'Hàng này phá xong rồi', nang: 'Chưa đủ nắng', hoi: 'Hạt đang hồi', day: 'Ô này có cây rồi', nuoc: 'Ô ngập chỉ trồng được Sen', ghe: 'Hàng sông chỉ trồng được trên ghe', chan: 'Gốc cây chắn ô này', hang: 'Hàng này chưa có đất trồng', max: 'Cây đã lên cấp cao nhất', het: 'Hết lượt rồi' };
const DRAG = 9;

export function battleScreen(app, params) {
  if (!params.resume) app.settle();
  const saved = params.resume, mode = saved?.mode || params.mode, id = saved?.id || params.id;
  const base = params.def || defOf(mode, id);
  const state = saved ? JSON.parse(JSON.stringify(saved.state)) : E.createBattle({
    mode, def: base, garden: params.garden || base.garden || 'vuon', loadout: params.loadout || app.save.loadout,
    // Phiên chợ: ai cũng cây gốc, cùng một đề, thì điểm mới so được với nhau.
    meta: params.meta ? params.meta : mode === 'raid' ? {} : mode === 'daily' ? DAILY.meta : { plants: app.save.plants, home: app.save.home, pet: petOf(app.save) }, seed: params.seed ?? base.seed ?? (Math.random() * 2 ** 32) >>> 0,
  });
  const def = state.def, ui = { slot: null, hover: null, shovel: false, ram: false, focus: null, calm: app.calm, speed: app.save.settings.speed, noCall: false };
  let ready = false, paused = !!saved, over = false, dead = false, raf = 0, last = 0, acc = 0, pend = [], lastSave = 0, dealt = null, menu = null, cursor = null, noTapUntil = 0, killer = null;

  /* ---- Dựng khung ---- */
  const canvas = h('canvas', { class: 'field', tabindex: '0', 'aria-label': 'Sân vườn. Dùng phím mũi tên để chọn ô, đi vào ô có nắng là nhặt, Enter để trồng.' });
  const banner = h('div', { class: 'banner', role: 'status', 'aria-live': 'polite' }), boss = createBossBar(), veil = h('div', { class: 'veil' }, h('p', { class: 'd' }, 'Đang trải chiếu, pha màu…'));
  const stage = h('div', { class: 'stage' }, canvas, boss.el, banner, veil);
  const ghost = h('div', { class: 'ghost', hidden: true, 'aria-hidden': 'true' });
  const hud = createHud(app, state, { shovel: toggleShovel, ram: toggleRam, speed: cycleSpeed, pause: () => setPause(true), call: callWave, bindSeed });
  const pop = createPopover(app, { upgrade: doUpgrade, sell: doSell, close: closePop });
  const el = h('main', { class: `scr battle g-${state.garden}`, 'aria-label': 'Trận đấu' }, ...hud.els, stage, pop.el, ghost);
  const board = createBoard(canvas);
  const tutor = createTutor({ app, stage, root: () => el, ui, state: () => state, layout: () => board.layout, seedEl: hud.seedEl, callEl: hud.call, ramEl: hud.ram, canRam: () => E.canRam(state), canCall: () => E.canCallWave(state), bossTelling: boss.telling, info: (uid) => E.upgradeInfo(state, uid), popOpen: () => pop.uid != null, bossTell: boss.tell });
  stage.append(...tutor.els);
  // Bấm nút bằng chuột hay tay xong thì trả bàn phím về sân, để dấu cách và Enter vẫn đúng việc.
  el.addEventListener('click', (e) => { if (e.detail > 0 && [hud.seeds, hud.shovel, hud.ram, hud.call, hud.speed].some((b) => b?.contains(e.target)) && pop.uid == null) canvas.focus({ preventScroll: true }); });
  el.append(tutor.hand);

  const emit = (r) => { if (r.events?.length) pend.push(...r.events); return r; };
  const deny = (why) => { app.audio.ui('deny'); if (why) app.toast(WHY[why] || (why.includes(' ') ? why : 'Chưa làm được lúc này'), 1300); };
  const busy = () => !ready || paused || over || !!state.cards.offer;

  /* ---- Hành động ---- */
  const aiming = () => ui.slot != null || ui.shovel || ui.ram;
  function clearHold() { ui.slot = null; ui.shovel = ui.ram = false; if (!cursor) ui.hover = null; }
  function chooseSeed(i) {
    if (busy()) return;
    const slot = state.slots[i];
    if (!slot) return;
    closePop();
    if (ui.slot === i) { clearHold(); return; }
    if (slot.cd > 0) return deny('hoi');
    if (state.sun < slot.cost) return deny('nang');
    ui.shovel = ui.ram = false; ui.slot = i;
    app.audio.ui('tap');
  }
  function plantAt(i, cell) {
    const r = emit(E.place(state, i, cell.row, cell.col));
    if (!r.ok) { deny(r.reason); if (r.reason === 'nang' || r.reason === 'hoi' || r.reason === 'het') clearHold(); return false; }
    clearHold();
    noTapUntil = performance.now() + 380; // chạm đúp lúc trồng không được mở luôn bảng nâng cấp
    return true;
  }
  function toggleRam() {
    if (busy()) return;
    if (!E.canRam(state)) return deny(state.ram ? 'Trâu đang húc rồi' : 'Hạ thêm quái cho trâu hăng lên đã');
    const on = !ui.ram;
    closePop(); clearHold(); ui.ram = on;
    if (on && cursor) ui.hover = cursor;
    app.audio.ui('tap');
  }
  function ramRow(row) { const r = emit(E.ram(state, row)); if (!r.ok) return; clearHold(); noTapUntil = performance.now() + 380; }
  function toggleShovel() { if (busy() || state.raid) return; closePop(); ui.slot = null; ui.ram = false; ui.shovel = !ui.shovel; app.audio.ui('tap'); }
  function doSell(uid) {
    const r = emit(E.sell(state, uid));
    if (!r.ok) return false;
    app.toast(r.refund ? `Bán cây, nhận lại ${r.refund} nắng` : 'Đã nhổ cây', 1300);
    if (pop.uid != null) app.guardTap(); // bán từ bảng: chạm đúp không được rơi xuống hạt nằm sau bảng
    closePop();
    ui.shovel = false;
    return true;
  }
  function doUpgrade(uid, branch) {
    const r = emit(E.upgrade(state, uid, branch || undefined));
    if (!r.ok) { deny(r.reason); return false; }
    const p = state.plants.find((x) => x.uid === uid);
    if (p?.level === 3) { closePop(); app.guardTap(); noTapUntil = performance.now() + 380; }
    return true;
  }
  function openPop(uid, focus) {
    const p = state.plants.find((x) => x.uid === uid);
    if (!p) return;
    if (state.raid) { app.audio.ui('tap'); app.toast(`${PLANT[p.id].name}${p.level > 1 ? ` cấp ${p.level}` : ''}: ${PLANT[p.id].desc}`, 2800); return; }
    clearHold();
    ui.focus = uid;
    app.audio.ui('open');
    pop.open(state, p, board.layout, stage, el, focus);
  }
  function closePop() { if (pop.uid == null) return; pop.close(); ui.focus = null; if (!document.activeElement || document.activeElement === document.body) canvas.focus({ preventScroll: true }); }
  function callWave() {
    if (busy() || ui.noCall) return;
    const r = emit(E.callWave(state));
    if (!r.ok) return deny(r.reason === 'som' ? 'Đợt này vừa ra, chờ chút đã' : r.reason === 'con' ? 'Dẹp xong đợt trước rồi mới gọi được' : null);
    app.audio.ui('tap');
    if (r.bonus) app.toast(`Gọi sớm, thêm ${r.bonus} nắng`, 1300);
  }
  function cycleSpeed() {
    ui.speed = SPEEDS[(SPEEDS.indexOf(ui.speed) + 1) % SPEEDS.length];
    app.update({ ...app.save, settings: { ...app.save.settings, speed: ui.speed } });
    app.audio.ui('tap');
  }

  /* ---- Chạm trên sân ---- */
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const cellAt = (x, y) => (board.layout ? board.layout.cell(x, y) : null);
  function sweep(x, y) {
    const uid = board.sunAt(x, y, state);
    if (uid == null) return false;
    const r = emit(E.pickSun(state, uid));
    if (r.ok) setTimeout(hud.bump, 420);
    return r.ok;
  }
  let press = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (busy() || e.button > 0) return;
    const [x, y] = local(e);
    cursor = null;
    canvas.setPointerCapture?.(e.pointerId);
    const took = sweep(x, y);
    press = { id: e.pointerId, x, y, took, moved: false };
    if (!took && aiming()) ui.hover = cellAt(x, y);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (busy()) return;
    const [x, y] = local(e);
    if (press?.id === e.pointerId) {
      if (Math.hypot(x - press.x, y - press.y) > 12) press.moved = true;
      if (sweep(x, y)) press.took = true;
    } else if (e.pointerType === 'mouse') sweep(x, y); // chuột chỉ cần lướt qua nắng
    if (e.pointerType === 'mouse' || press) { cursor = null; ui.hover = aiming() ? cellAt(x, y) : null; canvas.style.cursor = board.sunAt(x, y, state) != null || aiming() || board.plantAt(x, y, state) != null ? 'pointer' : ''; }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (press?.id !== e.pointerId) return;
    const p = press; press = null;
    if (busy() || p.took) return;
    const [x, y] = local(e);
    tapField(x, y, p.moved);
    if (e.pointerType !== 'mouse' && ui.slot == null) ui.hover = null;
  });
  canvas.addEventListener('pointercancel', () => { press = null; ui.hover = null; });
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !press && !cursor) ui.hover = null; });
  function tapField(x, y, moved) {
    const cell = cellAt(x, y);
    if (ui.slot != null) { if (cell) plantAt(ui.slot, cell); else clearHold(); return; }
    if (ui.ram) { if (cell) ramRow(cell.row); else clearHold(); return; }
    const uid = board.plantAt(x, y, state);
    if (ui.shovel) { if (uid != null) doSell(uid); else ui.shovel = false; return; }
    if (performance.now() < noTapUntil || moved) return;
    if (uid != null && uid !== pop.uid) openPop(uid); else closePop();
  }

  /* ---- Khay hạt: chạm để cầm, kéo để thả thẳng vào ô ---- */
  function bindSeed(node, index) {
    let d = null, skip = false;
    node.addEventListener('pointerdown', (e) => { if (e.button > 0) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; skip = false; });
    node.addEventListener('pointermove', (e) => {
      if (!d || d.id !== e.pointerId || busy()) return;
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < DRAG) return;
        const i = index(), slot = state.slots[i];
        skip = true;
        if (!slot || slot.cd > 0 || state.sun < slot.cost) { deny(slot?.cd > 0 ? 'hoi' : 'nang'); d = null; return; }
        d.on = true;
        node.setPointerCapture?.(e.pointerId);
        closePop();
        ui.shovel = ui.ram = false; ui.slot = i; cursor = null;
        ghost.replaceChildren(slot.foe ? enemyFig(slot.id, {}) : plantFig(slot.id, {}));
        app.audio.ui('tap');
      }
      dragTo(e);
    });
    const end = (e, drop) => {
      if (!d || d.id !== e.pointerId) return;
      const was = d.on; d = null;
      ghost.hidden = true;
      if (!was) return;
      const cell = drop ? dragTo(e) : null;
      ghost.hidden = true;
      if (cell && !busy()) plantAt(index(), cell);
      clearHold();
      ui.hover = null;
    };
    node.addEventListener('pointerup', (e) => end(e, true));
    node.addEventListener('pointercancel', (e) => end(e, false));
    // Ngón tay tự bám vào hình bên trong nút; lúc nút giành lấy thì hình báo mất, đó không phải là buông tay.
    node.addEventListener('lostpointercapture', (e) => { if (e.target === node) end(e, false); });
    node.addEventListener('click', () => { if (skip) { skip = false; return; } chooseSeed(index()); });
  }
  /** Ngón tay che mất ô nên khi kéo bằng tay, ô nhắm nằm cao hơn đầu ngón một chút. */
  function dragTo(e) {
    const c = canvas.getBoundingClientRect(), o = el.getBoundingClientRect(), up = e.pointerType === 'mouse' ? 0 : 34;
    const x = e.clientX, y = e.clientY - up, cell = cellAt(x - c.left, y - c.top);
    ui.hover = cell;
    ghost.hidden = !!cell;
    ghost.style.transform = `translate(${x - o.left}px, ${y - o.top}px)`;
    return cell;
  }

  /* ---- Bàn phím ---- */
  function moveCursor(dr, dc) {
    if (!cursor) cursor = ui.hover || { row: state.rows[Math.floor(state.rows.length / 2)], col: 2 };
    else cursor = { row: clamp(cursor.row + dr, state.rows[0], state.rows.at(-1)), col: clamp(cursor.col + dc, 0, 8) };
    ui.hover = cursor;
    const p = plantOn(cursor);
    if (pop.uid == null) ui.focus = p?.uid ?? null;
    gather();
    canvas.setAttribute('aria-label', `Hàng ${cursor.row + 1}, cột ${cursor.col + 1}${p ? `, ${PLANT[p.id].name} cấp ${p.level}` : ', ô trống'}`);
  }
  /** Con trỏ bàn phím đứng ở ô nào thì nhặt nắng ô đó. */
  function gather() {
    let got = false;
    for (const u of [...state.suns]) if (u.row === cursor.row && Math.floor(u.x) === cursor.col) got = emit(E.pickSun(state, u.uid)).ok || got;
    if (got) setTimeout(hud.bump, 420);
  }
  const plantOn = (c) => c && state.plants.find((p) => p.row === c.row && p.col === c.col);
  function key(e) {
    if (menu || dealt) return false;
    const k = e.key.toLowerCase(), inPop = pop.el.contains(document.activeElement), onBtn = document.activeElement?.tagName === 'BUTTON';
    if (k === 'escape') { if (pop.uid != null) closePop(); else if (aiming()) clearHold(); else setPause(true); return true; }
    if (k === ' ' && !onBtn) { setPause(true); return true; }
    if (busy()) return false;
    if (/^[1-9]$/.test(k)) { chooseSeed(Number(k) - 1); if (ui.slot != null && cursor) ui.hover = cursor; return true; }
    if (k === 's') { toggleShovel(); return true; }
    if (k === 'r') { toggleRam(); return true; }
    if (k === 'f') { cycleSpeed(); return true; }
    if (k === 'n') { callWave(); return true; }
    if (k === 'u') {
      const uid = pop.uid ?? ui.focus ?? plantOn(cursor)?.uid;
      const info = uid != null && E.upgradeInfo(state, uid);
      if (!info) { app.toast('Chọn một cây trước đã', 1300); return true; }
      if (e.repeat) return true;
      if (info.next.length === 1) doUpgrade(uid); else if (pop.uid == null) openPop(uid, true);
      return true;
    }
    if (inPop) return false;
    const dir = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }[k];
    if (dir) { canvas.focus({ preventScroll: true }); moveCursor(...dir); return true; } // ra sân rồi thì Enter là trồng, không bấm lại nút vừa đứng
    if (k === 'enter' && cursor && !onBtn) {
      gather();
      if (ui.slot != null) plantAt(ui.slot, cursor);
      else if (ui.ram) ramRow(cursor.row);
      else { const p = plantOn(cursor); if (p) { if (ui.shovel) doSell(p.uid); else openPop(p.uid, true); } }
      return true;
    }
    return false;
  }

  /* ---- Thông báo lớn ---- */
  let bannerT = 0;
  function shout(text, cls = '', fig = null) {
    banner.replaceChildren(h('div', { class: `shout ${cls}` }, fig, h('span', { class: 'd' }, text)));
    clearTimeout(bannerT);
    bannerT = setTimeout(() => banner.replaceChildren(), 2100);
  }
  /** Lần đầu ghép ra: khoe tên chiêu, ghi Sổ tay, thưởng xu. */
  function found(cid) {
    if (app.save.combos.includes(cid)) return;
    app.update(findCombo(app.save, cid));
    const c = COMBO[cid];
    shout(c.name, 'mix', h('span', { class: 'mix-figs' }, c.pair.map((x) => plantFig(x, {}))));
    app.toast(`Chiêu ghép mới, thêm ${COMBO_COINS} xu. ${c.desc}`, 3600);
  }
  function hear(events) {
    for (const ev of events) {
      if (ev.t === 'combo' && !state.raid) found(ev.id);
      if (ev.t === 'weather' && ev.on) { const w = WEATHER[ev.kind]; shout(`${w.name}!`, 'flag', svg(ICON[w.id])); tutor.sky(w); }
      if (state.raid && ['breach', 'win', 'lose'].includes(ev.t)) { if (ev.t === 'breach') { if (ev.lives) shout(`Phá một hàng, còn ${ev.lives}!`, 'flag', svg(ICON.flag)); } else shout(ev.t === 'win' ? 'Phá tan vườn!' : 'Hết quái để thả!', ev.t); continue; }
      if (ev.t === 'loot') setTimeout(hud.bump, 200);
      if (ev.t === 'waveStart') {
        if (ev.boss) shout(`${ENEMY[ev.boss].name} tới!`, 'boss', enemyFig(ev.boss, {}));
        else if (ev.flag) shout('Đợt lớn ập tới!', 'flag', svg(ICON.flag));
      } else if (ev.t === 'breach') { killer = state.enemies.length ? killer : 'sau'; hud.els.find((x) => x.classList.contains('b-wave'))?.animate?.([{ transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 260 }); if (state.status === 'play') app.toast(`Quái lọt vào nhà! Cửa còn chịu được ${state.lives} lần`, 2200); } else if (ev.t === 'win') shout('Sạch bóng quái!', 'win'); else if (ev.t === 'lose') shout('Quái vào nhà rồi!', 'lose');
    }
  }

  /* ---- Tạm dừng ---- */
  const snapshot = () => (over || state.status !== 'play' ? null : { mode, id, loadout: params.loadout || saved?.loadout || [], state });
  const save = () => { const b = snapshot(); if (b) app.keepBattle(b); lastSave = performance.now(); };
  function setPause(v) {
    if (over || !ready || v === paused && !!menu === v) return;
    paused = v;
    if (!v) { menu?.close(); menu = null; last = performance.now(); acc = 0; canvas.focus({ preventScroll: true }); app.audio.ui('tap'); return; }
    closePop(); clearHold(); press = null; ghost.hidden = true;
    save();
    app.audio.ui('tap');
    const owned = Object.entries(state.cards.owned);
    const quit = h('div', { class: 'row quit' });
    const endless = mode === 'endless';
    const quitRow = () => quit.replaceChildren(button('Lưu rồi thoát', leave, { cls: 'hoe' }), button(endless ? 'Kết thúc, nhận thưởng' : 'Bỏ trận', sure));
    const sure = () => { app.guardTap(700); quit.replaceChildren(h('p', { class: 'grow' }, endless ? 'Dừng ở đây và tính thưởng theo số đợt đã qua?' : mode === 'run' ? 'Bỏ trận là hết chuyến đi. Muốn nghỉ thì chọn Lưu rồi thoát.' : 'Bỏ trận này? Xu nhặt được vẫn giữ.'), button(endless ? 'Kết thúc' : 'Bỏ', () => { menu.close(); menu = null; finish(true); }, { cls: 'son' }), button('Thôi', () => { quitRow(); quit.querySelector('button').focus(); }, { cls: 'hoe' })); quit.querySelectorAll('button')[1].focus(); };
    quitRow();
    menu = modal(el, h('div', { class: 'sheet stack pause' },
      h('div', { class: 'row' }, h('div', { class: 'grow' }, h('h2', {}, 'Tạm dừng'), h('p', {}, `${isCamp(mode) ? `Màn ${id}${def.hard ? ' Dữ' : ''}. ` : ''}${def.name}, ${state.raid ? `phá ${state.raid.done.length}/${state.rows.length} hàng` : state.wave.index ? `đợt ${state.wave.index}${state.wave.total ? `/${state.wave.total}` : ''}` : 'chưa vào đợt'}`)), button('Chơi tiếp', () => setPause(false), { cls: 'son big', icon: ICON.play })),
      owned.length ? h('ul', { class: 'owned', 'aria-label': 'Thẻ đang có' }, owned.map(([c, n]) => h('li', { class: `r-${CARD[c].rarity}`, title: CARD[c].desc }, h('span', { class: 'own-pic' }, cardPic(CARD[c])), h('span', {}, h('b', {}, CARD[c].name, n > 1 ? ` x${n}` : ''), h('small', {}, CARD[c].desc))))) : null,
      soundControls(app), quit), { label: 'Tạm dừng', onEsc: () => setPause(false), focus: '.big' });
    menu.el.addEventListener('keydown', (e) => { if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') { e.preventDefault(); setPause(false); } });
  }
  function leave() { save(); app.go('home'); }

  /* ---- Kết thúc ---- */
  function finish(gaveUp) {
    if (over) return;
    over = true;
    closePop(); clearHold(); tutor.clearTip();
    const result = E.result(state), tally = {};
    for (const p of state.plants) tally[p.id] = (tally[p.id] || 0) + p.level * (PLANT[p.id].attack === 'sun' ? 0.5 : 1);
    const hero = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0];
    const near = state.enemies.reduce((a, e) => (!a || e.x < a.x ? e : a), null);
    // Ghi thưởng ngay, phòng khi người chơi đóng trang trong lúc xem đoạn kết.
    const { save: next, gained } = applyResult(app.save, { mode, id, result, def });
    app.keepBattle(null);
    app.update(next);
    const go = () => { if (dead) return; app.go(gained.trip && !gained.trip.over ? 'trip' : 'result', { mode, id, def, garden: state.garden, result, gained, ticket: ticketOf(state, mode, id, result), upgrades: state.stats.upgrades, before: { hero, killer: near?.id || killer } }); app.guardTap(900); }; // đang chạm dở trên sân thì không lỡ tay bấm Màn tiếp
    if (gaveUp) go(); else setTimeout(go, app.calm ? 900 : 2300);
  }

  /** Trận mở lại bị hỏng: bỏ nó đi và về nhà, đừng để người chơi kẹt trước màn đứng hình. */
  function bail(err) {
    console.error(err);
    if (dead) return;
    if (saved) app.keepBattle(null);
    app.go('home');
    app.toast(saved ? 'Trận đang dở bị hỏng nên đã bỏ, tiến trình vẫn còn nguyên' : 'Chưa mở được trận. Tải lại trang rồi thử lần nữa.', 3200);
  }

  /* ---- Vòng lặp ---- */
  let bad = 0, ratio = window.devicePixelRatio;
  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    try { tick(now); bad = 0; } catch (err) { if (++bad === 1) console.error(err); if (bad > 90) bail(err); }
  }
  function tick(now) {
    const real = clamp((now - last) / 1000, 0, 0.1); last = now;
    if (!ready) return;
    if (window.devicePixelRatio !== ratio) { ratio = window.devicePixelRatio; fit(); } // kéo cửa sổ sang màn hình nét hơn thì cỡ CSS vẫn y nguyên
    const run = !busy(), rate = ui.speed * (pop.uid != null ? SLOW : 1);
    const events = pend; pend = [];
    if (run) {
      acc += real * rate;
      const cap = MAX_STEPS * ui.speed;
      let n = 0;
      while (acc >= DT && n < cap) {
        const got = E.step(state, DT);
        if (got.length) events.push(...got);
        acc -= DT; n++;
        if (state.cards.offer || state.status !== 'play') { acc = 0; break; }
      }
      if (n >= cap) acc = Math.min(acc, DT); // máy chậm thì trận chậm theo, không chạy bù
    }
    ui.known = app.save.combos; ui.calm = app.calm; ui.noCall = tutor.noCall;
    board.draw(state, events, paused ? 0 : real * (run ? Math.max(1, rate) : 1), ui);
    if (events.length) { app.audio.play(events, { quiet: ui.speed >= 3 }); hear(events); }
    hud.update(state, ui);
    boss.update(state);
    if (run) { tutor.update(real); pop.sync(state, board.layout, stage, el); music(); if (now - lastSave > 5000) save(); }
    if (state.cards.offer && !dealt && !paused && !over) openDeal();
    if (state.status !== 'play' && !over) finish(false);
  }
  function openDeal() {
    closePop(); clearHold(); press = null; ghost.hidden = true;
    app.audio.ui('card');
    save();
    dealt = dealCards(app, el, state, {
      pick(cid) {
        const r = emit(E.pickCard(state, cid));
        if (!r.ok) return;
        app.audio.ui('card');
        const d = dealt;
        setTimeout(() => { d.close(); dealt = null; last = performance.now(); acc = 0; if (document.hidden) setPause(true); }, app.calm ? 0 : 260);
      },
      reroll() { const r = emit(E.rerollCards(state)); if (!r.ok) { deny(); return false; } app.audio.ui('card'); dealt.refresh(); return true; },
    });
  }
  let track = '';
  function music() { const t = state.wave.bossAlive ? 'trum' : state.garden; if (t !== track) { track = t; app.audio.music(t); } }

  function fit() {
    const w = stage.clientWidth, hh = stage.clientHeight;
    if (!w || !hh || !ready) return;
    board.resize(w, hh, Math.min(2, window.devicePixelRatio || 1));
    const a = stage.getBoundingClientRect(), b = hud.sun.getBoundingClientRect();
    board.setSunTarget?.(b.left + b.height * 0.5 - a.left, b.top + b.height / 2 - a.top);
    board.draw(state, [], 0, ui); // đổi cỡ là canvas trắng trơn, vẽ lại ngay kẻo nháy một nhịp
    pop.replace(state, board.layout, stage, el);
  }
  const watch = new ResizeObserver(fit);

  async function boot() {
    watch.observe(stage);
    hud.update(state, ui);
    board.resize(Math.max(1, stage.clientWidth), Math.max(1, stage.clientHeight), Math.min(2, window.devicePixelRatio || 1));
    const summons = BOSSES.filter((b) => enemiesOf(def).includes(b.id)).map((b) => b.skill.summon);
    const plants = [...new Set([...state.slots.filter((s) => !s.foe).map((s) => s.id), ...Object.keys(def.rules?.belt?.pool || {}), ...state.plants.map((p) => p.id)])];
    try { await board.prepare({ garden: state.garden, def, plants, enemies: [...new Set([...enemiesOf(def), ...summons])] }); } catch (err) { console.error(err); }
    if (dead) return;
    ready = true; last = performance.now();
    fit();
    board.draw(state, [], 0, ui);
    veil.remove();
    if (document.hidden && !paused) paused = true;
    if (paused && !menu) { paused = false; setPause(true); } else { music(); canvas.focus({ preventScroll: true }); if (state.time === 0) shout(isCamp(mode) ? `Màn ${id}${def.hard ? ' Dữ' : ''}. ${def.name}` : def.name, 'open'); }
  }

  return {
    el,
    key,
    snapshot,
    start() { last = performance.now(); raf = requestAnimationFrame(frame); boot().catch(bail); },
    resize: fit,
    hide() { if (over || dead) return; if (ready && !paused && !dealt) setPause(true); else save(); },
    destroy() { dead = true; cancelAnimationFrame(raf); clearTimeout(bannerT); watch.disconnect(); },
  };
}
