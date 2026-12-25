// Thử thách: mỗi luật lạ là một tờ tranh.
import { h, svg, button, tabs } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, enemyFig, itemFig } from './art.js';
import { RAID, RAIDS } from '../data/raid.js';
import { stars } from './bits.js';
import { CHALLENGES, raidOpen, challengeOpen, REPLAY_RATE } from '../meta.js';
import { seasonsOn } from '../data/fest.js';
import { pasteBox } from './duel.js';
import { mapCards } from './maker.js';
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
  'trang-1': (o) => [itemFig('den-keo', { ...o, cls: 'dk' }), itemFig('lan', { ...o, cls: 'ln' })],
  'trang-2': (o) => [enemyFig('cuachua', {}, { ...o, cls: 'cw q3' }), itemFig('den-keo', { ...o, cls: 'dk s' })],
  'he-1': (o) => [itemFig('dieu', { ...o, cls: 'dy' }), enemyFig('caocao', {}, { ...o, cls: 'cd' })],
  'he-2': (o) => [enemyFig('vuasau', {}, { ...o, cls: 'cw q3' }), itemFig('sun', { ...o, cls: 'sn' })],
  'tet-3': (o) => [enemyFig('quachua', {}, { ...o, cls: 'cw q3' }), itemFig('day-phao', { ...o, cls: 'tp1' }), itemFig('day-phao', { ...o, cls: 'tp2' })],
  'bon-trum': (o) => [enemyFig('cuachua', {}, { ...o, cls: 'b1' }), enemyFig('heotinh', {}, { ...o, cls: 'b2' })],
};

export function challengesScreen(app, { tab = 'thu' } = {}) {
  const back = () => app.go('home');
  const card = (c) => {
    const ok = challengeOpen(app.save, c.id), done = !!app.save.challenges[c.id];
    return h('article', { class: `chal k-${c.id} ${ok ? '' : 'shut'}` },
      h('div', { class: 'cover', 'aria-hidden': 'true' }, COVER[c.id]?.({ line: !ok })), done ? h('span', { class: 'seal won', role: 'img', 'aria-label': 'Đã thắng' }, 'Đạt') : null,
      h('div', { class: 'chal-t' }, h('h2', {}, c.name), h('p', {}, c.desc),
        h('div', { class: 'chal-go' }, h('span', { class: 'tag' }, itemFig('coin'), int(done ? c.reward - Math.round(c.reward * (1 - REPLAY_RATE)) : c.reward)),
          ok ? button(done ? 'Chơi lại' : 'Vào chơi', () => { app.audio.ui('open'); app.go('loadout', { mode: 'challenge', id: c.id }); }, { cls: done ? 'hoe' : 'son' }) : h('p', { class: 'locked' }, svg(ICON.lock), `Qua màn ${c.after}`))));
  };
  const COUNT = { 2: 'Hai', 3: 'Ba' };
  const fest = seasonsOn(today()).flatMap(({ id, item, levels, line, now }) => [h('header', { class: `tet-band s-${id}` }, itemFig(item), h('div', {}, h('h2', {}, now.name), h('p', {}, `${line(now)} ${COUNT[levels.length]} màn này chỉ mở tới hết ngày ${now.until}.`))), ...levels.map(card)]);
  const list = [...fest, ...CHALLENGES.map(card)];
  const raid = (r) => {
    const ok = raidOpen(app.save, r.id), got = app.save.raids[r.id] || 0;
    return h('article', { class: `chal raid ${ok ? '' : 'shut'}` },
      h('div', { class: 'cover', 'aria-hidden': 'true' }, r.raid.foes.slice(-3).map((f, i, a) => enemyFig(f, {}, { line: !ok, cls: `rf n${a.length} i${i}` }))), h('span', { class: 'raid-n' }, String(r.n)),
      h('div', { class: 'chal-t' }, h('h2', {}, r.name), h('p', {}, r.desc),
        h('div', { class: 'chal-go' }, got ? stars(got) : h('span', { class: 'tag' }, itemFig('coin'), int(r.reward)),
          ok ? button(got ? 'Phá lại' : 'Vào phá', () => { app.audio.ui('open'); app.go('battle', { mode: 'raid', id: r.id }); }, { cls: got ? 'hoe' : 'son' }) : h('p', { class: 'locked' }, svg(ICON.lock), r.n === 1 ? `Qua màn ${RAID.after}` : `Phá vườn ${r.n - 1}`))));
  };
  const box = h('div', { class: 'chal-list scroll' }), bar = h('div', { class: 'nur-tabs' });
  const show = (t) => {
    app.params = { tab: (tab = t) };
    bar.replaceChildren(tabs([['thu', 'Thử thách'], ['quai', 'Làm quái'], ['che', 'Tự chế']], tab, (x) => { app.audio.ui('tap'); show(x); }, 'Thử thách'));
    box.replaceChildren(...(tab === 'quai' ? RAIDS.map(raid) : tab === 'che' ? [...mapCards(app, () => el), pasteBox(app)] : [...list, pasteBox(app)])); box.scrollTop = 0;
  };
  show(tab);
  const el = h('main', { class: 'scr chals f-cham', 'aria-label': 'Thử thách' }, app.beam('Thử thách', back), h('div', { class: 'chal-wrap' }, bar, box));
  return { el, back };
}
