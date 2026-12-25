// Trang chủ: tranh bìa vẽ trên canvas, tên game, các lối vào.
import { h, svg, button } from './dom.js';
import { ICON } from './icons.js';
import { logoSVG } from './logo.js';
import { PLANT_ART, ENEMY_ART, ITEM_ART, itemFig } from './art.js';
import { dress } from '../art/wear.js';
import { Puppets } from '../render/board.js';
import { paintTitle, titleScale, TITLE_SPRITES } from '../render/scenery.js';
import { nextLevel, tripOpen, endlessOpen, dailyOpen, dailyState, challengeOpen, CHALLENGES } from '../meta.js';
import { LEVEL, CHALLENGE, ENDLESS } from '../data/levels.js';
import { dailyDef, dayText } from '../data/daily.js';
import { RUN } from '../data/run.js';
import { decorOf } from '../data/badges.js';
import { tetSeason } from '../data/tet.js';
import { seasonsOn } from '../data/fest.js';
import { today } from './daily.js';
import { news, useNew, installApp } from '../shell.js';

const bank = new Puppets();
export const battleName = (b) => (b.mode === 'campaign' ? `Màn ${b.id}` : b.mode === 'hard' ? `Màn ${b.id} Dữ` : b.mode === 'custom' ? b.state.def.name : b.mode === 'endless' ? 'Vô tận' : b.mode === 'daily' ? `Phiên chợ ${dayText(b.id)}` : b.mode === 'run' ? 'Đi buôn' : b.mode === 'duel' ? `Lời thách của ${b.state.def.duel.name || 'bạn'}` : CHALLENGE[b.id]?.name || 'Thử thách');

export function homeScreen(app) {
  const canvas = h('canvas', { class: 'poster', 'aria-hidden': 'true' });
  const own = [...new Set([...decorOf(app.save.badges), ...(tetSeason(today()) ? ['canh-mai'] : [])])]; // mùa Tết thì nhà nào cũng có mai
  const saved = app.battle, next = nextLevel(app.save), wild = !next && nextLevel(app.save, 'hard'), fresh = !Object.keys(app.save.levels).length;
  const tap = (name, params) => () => { app.audio.ui('open'); app.go(name, params); };

  const main = saved
    ? { t: 'Chơi tiếp', sub: `${battleName(saved)}, ${saved.state.wave.index ? `đợt ${saved.state.wave.index}` : 'chưa vào đợt'}`, go: tap('battle', { resume: saved }) }
    : fresh ? { t: 'Bắt đầu', sub: LEVEL['1-1'].name, go: tap('battle', { mode: 'campaign', id: '1-1', loadout: ['sen', 'ot'] }) }
      : next ? { t: 'Chơi tiếp', sub: `Màn ${next.id}: ${next.name}`, go: tap('loadout', { mode: 'campaign', id: next.id }) }
        : wild ? { t: 'Chơi tiếp', sub: `Vườn Dữ, màn ${wild.id}`, go: tap('loadout', { mode: 'hard', id: wild.id }) }
        : { t: 'Chơi tiếp', sub: 'Vô tận', go: tap('loadout', { mode: 'endless', id: ENDLESS.id }) };

  const link = (text, icon, go, note) => h('button', { type: 'button', class: 'btn plank', on: { click: go } }, svg(ICON[icon]), h('span', { class: 'btn-t' }, text), note && h('small', {}, note));
  const eo = endlessOpen(app.save), co = CHALLENGES.some((c) => challengeOpen(app.save, c.id));
  const best = app.save.endless.best;
  const day = dailyOpen(app.save) ? dailyState(app.save, today()) : null;
  const market = day && h('button', { type: 'button', class: `btn hoe market ${day.went ? 'been' : ''}`, on: { click: tap('daily') } }, svg(ICON.lantern), h('span', { class: 'market-t' }, h('span', { class: 'btn-t' }, 'Phiên chợ'), h('small', {}, day.went ? `${dailyDef(today()).name}, đã đi` : dailyDef(today()).name)), h('span', { class: 'cost' }, day.streak ? [svg(ICON.star), `${day.streak} ngày`] : [itemFig('coin'), `+${day.next}`]));
  const menu = h('nav', { class: `menu ${market ? 'with-day' : ''}`, 'aria-label': 'Menu chính' },
    h('button', { type: 'button', class: 'btn son big go', on: { click: main.go } }, h('span', { class: 'btn-t' }, main.t), h('small', {}, main.sub)),
    market,
    link('Chiến dịch', 'map', tap('map')),
    link('Đi buôn', tripOpen(app.save) ? 'cart' : 'lock', () => { if (tripOpen(app.save)) tap('trip')(); else { app.audio.ui('deny'); app.toast(`Qua màn ${RUN.after} để mở Đi buôn`); } }, app.save.run ? `bến ${app.save.run.stops + 1}` : null),
    link('Vô tận', eo ? 'loop' : 'lock', () => { if (eo) tap('loadout', { mode: 'endless', id: ENDLESS.id })(); else { app.audio.ui('deny'); app.toast(`Qua màn ${ENDLESS.unlockAfter} để mở Vô tận`); } }, eo && best ? `${best} đợt` : null),
    link('Thử thách', co ? 'bolt' : 'lock', tap('challenges'), seasonsOn(today())[0]?.tag || null),
    link('Vườn ươm', 'pot', tap('nursery')),
    link('Sổ tay', 'book', tap('almanac')));
  const gear = button(null, tap('settings'), { cls: 'sq home-gear', icon: ICON.gear, aria: 'Cài đặt', title: 'Cài đặt' });

  // Trong app Android: có bản mới thì hiện một nút nhỏ trên cùng.
  const flag = h('div', { class: 'home-news', role: 'status' });
  const showNews = () => flag.replaceChildren(...(news.web ? [button('Có bản mới, chạm để dùng', useNew, { cls: 'hoe', icon: ICON.up })] : news.app && !news.busy ? [button('Có app mới, chạm để cài', () => { installApp(); showNews(); app.toast(news.note, 4000); }, { cls: 'hoe', icon: ICON.up })] : []));
  showNews();

  const el = h('main', { class: 'scr home', 'aria-label': 'Trang chủ' }, canvas, h('h1', { class: 'home-logo' }, svg(logoSVG())), menu, flag, gear);

  let raf = 0, ready = false, dead = false, last = 0, W = 0, H = 0;
  async function prepare() {
    if (!W) return;
    const all = { ...PLANT_ART, ...ENEMY_ART, ...ITEM_ART };
    try { await bank.load(TITLE_SPRITES.map((id) => dress(all[id])).filter(Boolean), Math.min(4, titleScale(W, H) * Math.min(2, devicePixelRatio || 1))); } catch (e) { console.error(e); }
    ready = true;
    if (!dead) paint(performance.now());
  }
  function paint(now) {
    if (dead || !ready || !W) return;
    const dpr = Math.min(2, devicePixelRatio || 1), g = canvas.getContext('2d');
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintTitle(g, W, H, app.calm ? 0.4 : now / 1000, bank, app.calm, own);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (app.calm || document.hidden || now - last < 32) return;
    last = now;
    paint(now);
  }
  return {
    el,
    news(kind) { showNews(); if (kind !== 'ban' && kind !== 'app') app.toast(news.note, 3500); },
    start() { raf = requestAnimationFrame(loop); },
    resize() { W = canvas.clientWidth; H = canvas.clientHeight; paint(performance.now()); prepare(); },
    destroy() { dead = true; cancelAnimationFrame(raf); },
  };
}
