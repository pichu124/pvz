// Thử thách: mỗi luật lạ là một tờ tranh.
import { h, svg, button } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, enemyFig, itemFig } from './art.js';
import { CHALLENGES, challengeOpen, REPLAY_RATE } from '../meta.js';
import { int } from './format.js';

const COVER = {
  'nang-han': (o) => [itemFig('sun', { ...o, cls: 'c0' })],
  'ba-cay': (o) => [plantFig('ot', {}, { ...o, cls: 'c3a' }), plantFig('saurieng', {}, { ...o, cls: 'c3b' }), plantFig('sen', {}, { ...o, cls: 'c3c' })],
  'phien-cho': (o) => [itemFig('seedbag', { ...o, cls: 'c0' })],
  'loan-the': (o) => [plantFig('tre', { level: 2 }, { ...o, cls: 'card1' }), plantFig('chanh', { level: 2 }, { ...o, cls: 'card2' })],
  'khong-trau': (o) => [enemyFig('trau', {}, { ...o, line: true, cls: 'cw' })],
  'bon-trum': (o) => [enemyFig('cuachua', {}, { ...o, cls: 'b1' }), enemyFig('heotinh', {}, { ...o, cls: 'b2' })],
};

export function challengesScreen(app) {
  const back = () => app.go('home');
  const list = CHALLENGES.map((c) => {
    const ok = challengeOpen(app.save, c.id), done = !!app.save.challenges[c.id];
    return h('article', { class: `chal k-${c.id} ${ok ? '' : 'shut'}` },
      h('div', { class: 'cover', 'aria-hidden': 'true' }, COVER[c.id]?.({ line: !ok })), done ? h('span', { class: 'seal won', role: 'img', 'aria-label': 'Đã thắng' }, 'Đạt') : null,
      h('div', { class: 'chal-t' }, h('h2', {}, c.name), h('p', {}, c.desc),
        h('div', { class: 'chal-go' }, h('span', { class: 'tag' }, itemFig('coin'), int(done ? c.reward - Math.round(c.reward * (1 - REPLAY_RATE)) : c.reward)),
          ok ? button(done ? 'Chơi lại' : 'Vào chơi', () => { app.audio.ui('open'); app.go('loadout', { mode: 'challenge', id: c.id }); }, { cls: done ? 'hoe' : 'son' }) : h('p', { class: 'locked' }, svg(ICON.lock), `Qua màn ${c.after}`))));
  });
  return { el: h('main', { class: 'scr chals f-cham', 'aria-label': 'Thử thách' }, app.beam('Thử thách', back), h('div', { class: 'chal-list scroll' }, list)), back };
}
