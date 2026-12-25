// Thử thách: mỗi luật lạ là một tờ tranh.
import { h, svg, button } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, enemyFig, itemFig } from './art.js';
import { CHALLENGES, challengeOpen, REPLAY_RATE } from '../meta.js';
import { TET_LEVELS, tetSeason, tetLine } from '../data/tet.js';
import { pasteBox } from './duel.js';
import { today } from './daily.js';
import { int } from './format.js';

const COVER = {
  'nang-han': (o) => [itemFig('sun', { ...o, cls: 'c0' })],
  'ba-cay': (o) => [plantFig('ot', {}, { ...o, cls: 'c3a' }), plantFig('saurieng', {}, { ...o, cls: 'c3b' }), plantFig('sen', {}, { ...o, cls: 'c3c' })],
  'phien-cho': (o) => [itemFig('seedbag', { ...o, cls: 'c0' })],
  'loan-the': (o) => [plantFig('tre', { level: 2 }, { ...o, cls: 'card1' }), plantFig('chanh', { level: 2 }, { ...o, cls: 'card2' })],
  'mua-bao': () => ['mua', 'sam', 'gio'].map((k, i) => h('span', { class: `troi t${i}` }, svg(ICON[k]))),
  'khong-trau': (o) => [enemyFig('trau', {}, { ...o, line: true, cls: 'cw' })],
  'tet-1': (o) => [itemFig('day-phao', { ...o, cls: 'tp1' }), itemFig('lixi', { ...o, cls: 'c0' }), itemFig('day-phao', { ...o, cls: 'tp2' })],
  'tet-2': (o) => [enemyFig('chuot', {}, { ...o, cls: 'b1' }), enemyFig('chuot', {}, { ...o, cls: 'b2' }), itemFig('lixi', { ...o, cls: 'tl' })],
  'tet-3': (o) => [enemyFig('quachua', {}, { ...o, cls: 'cw q3' }), itemFig('day-phao', { ...o, cls: 'tp1' }), itemFig('day-phao', { ...o, cls: 'tp2' })],
  'bon-trum': (o) => [enemyFig('cuachua', {}, { ...o, cls: 'b1' }), enemyFig('heotinh', {}, { ...o, cls: 'b2' })],
};

export function challengesScreen(app) {
  const back = () => app.go('home');
  const season = tetSeason(today());
  const card = (c) => {
    const ok = challengeOpen(app.save, c.id), done = !!app.save.challenges[c.id];
    return h('article', { class: `chal k-${c.id} ${ok ? '' : 'shut'}` },
      h('div', { class: 'cover', 'aria-hidden': 'true' }, COVER[c.id]?.({ line: !ok })), done ? h('span', { class: 'seal won', role: 'img', 'aria-label': 'Đã thắng' }, 'Đạt') : null,
      h('div', { class: 'chal-t' }, h('h2', {}, c.name), h('p', {}, c.desc),
        h('div', { class: 'chal-go' }, h('span', { class: 'tag' }, itemFig('coin'), int(done ? c.reward - Math.round(c.reward * (1 - REPLAY_RATE)) : c.reward)),
          ok ? button(done ? 'Chơi lại' : 'Vào chơi', () => { app.audio.ui('open'); app.go('loadout', { mode: 'challenge', id: c.id }); }, { cls: done ? 'hoe' : 'son' }) : h('p', { class: 'locked' }, svg(ICON.lock), `Qua màn ${c.after}`))));
  };
  const tet = season && [h('header', { class: 'tet-band' }, itemFig('lixi'), h('div', {}, h('h2', {}, season.name), h('p', {}, `${tetLine(season)} Ba màn này chỉ mở tới hết ngày ${season.until}.`))), ...TET_LEVELS.map(card)];
  const list = [...(tet || []), ...CHALLENGES.map(card)];
  return { el: h('main', { class: 'scr chals f-cham', 'aria-label': 'Thử thách' }, app.beam('Thử thách', back), h('div', { class: 'chal-list scroll' }, list, pasteBox(app))), back };
}
