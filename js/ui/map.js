// Bản đồ chiến dịch: bộ tranh tứ bình treo trên xà, mỗi bức một khu vườn, đường đi uốn từ chân tranh lên trùm.
import { h, svg, button, tabs } from './dom.js';
import { ICON } from './icons.js';
import { enemyFig } from './art.js';
import { stars, foes, gardenRule } from './bits.js';
import { panelScene } from './panels.js';
import { GARDENS } from '../data/levels.js';
import { HARD } from '../data/hard.js';
import { levelOpen, nextLevel, enemiesOf, campOf, defAt, hardOpen } from '../meta.js';
import { ENEMY } from '../data/enemies.js';

const TALL = [[27, 89], [69, 77], [30, 62], [67, 48], [44, 29]], WIDE = [[10, 74], [28, 40], [47, 72], [65, 38], [85, 48]];

function curve(p) {
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], v = Math.abs(by - ay) > 12 && Math.abs(bx - ax) > 24;
    d += v ? `C${ax} ${(ay + by) / 2} ${bx} ${(ay + by) / 2} ${bx} ${by}` : `C${(ax + bx) / 2} ${ay} ${(ax + bx) / 2} ${by} ${bx} ${by}`;
  }
  return d;
}

export function mapScreen(app, params) {
  const hard = params.mode === 'hard' && hardOpen(app.save), mode = hard ? 'hard' : 'campaign', { list: LEVELS, stars: got3 } = campOf(app.save, mode);
  const cur = nextLevel(app.save, mode);
  let pick = params.id && defAt(mode, params.id) ? params.id : cur?.id || LEVELS.at(-1).id;
  const beam = app.beam('Chiến dịch', () => app.go('home'));
  const swap = tabs([['campaign', 'Vườn thường'], ['hard', 'Vườn Dữ']], mode, (m) => {
    if (m === mode) return;
    if (m === 'hard' && !hardOpen(app.save)) { app.audio.ui('deny'); app.toast(`Thắng màn ${HARD.after} để mở Vườn Dữ`); return; }
    app.audio.ui('open'); app.go('map', { mode: m });
  }, 'Độ khó');
  const info = h('section', { class: 'info paper', 'aria-live': 'polite' });
  const strip = h('div', { class: 'four scroll' });
  const nodes = {};

  GARDENS.filter((g) => LEVELS.some((l) => l.garden === g.id)).forEach((g, gi) => {
    const list = LEVELS.filter((l) => l.garden === g.id), open = levelOpen(app.save, list[0].id, mode);
    const got = list.reduce((a, l) => a + (got3[l.id] || 0), 0);
    const last = list.filter((l) => levelOpen(app.save, l.id, mode)).length;
    const path = (pts, cls) => {
      const seg = (n) => (n > 1 ? curve(pts.slice(0, n)) : '');
      return svg(`<svg class="road ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${curve(pts)}" class="r0"/><path d="${curve(pts)}" class="r1"/><path d="${seg(last)}" class="r2"/></svg>`);
    };
    const panel = h('section', { class: `pan g-${g.id} ${open ? '' : 'shut'}`, 'aria-label': `${g.name}, ${got} trên 15 sao` },
      h('div', { class: 'scene', html: panelScene(g.id, !open) }),
      h('div', { class: 'way' }, path(TALL, 'tall'), path(WIDE, 'wide'),
        list.map((l, i) => {
          const ok = levelOpen(app.save, l.id, mode), n = got3[l.id] || 0;
          const b = h('button', {
            type: 'button', class: `node ${l.boss ? 'boss' : ''} ${ok ? (n ? 'done' : 'now') : 'shut'}`,
            style: { '--tx': `${TALL[i][0]}%`, '--ty': `${TALL[i][1]}%`, '--wx': `${WIDE[i][0]}%`, '--wy': `${WIDE[i][1]}%` },
            'aria-label': `Màn ${l.id}, ${l.name}${ok ? (n ? `, ${n} sao` : ', chưa chơi') : ', chưa mở'}`,
            on: { click: () => { app.audio.ui('tap'); show(l.id); } },
          }, h('span', { class: 'puck' }, l.boss ? enemyFig(l.boss, {}, { line: !ok, live: ok }) : ok ? h('b', {}, l.id) : svg(ICON.lock)), n ? stars(n) : null);
          nodes[l.id] = b;
          return b;
        })),
      h('h2', { class: 'pan-name' }, g.name, h('small', {}, open ? `${got}/15 sao` : `Qua màn ${LEVELS[gi * 5 - 1].id} để mở`)));
    strip.append(h('div', { class: 'hang' }, panel));
  });

  function show(id, scroll) {
    pick = id;
    const l = defAt(mode, id), ok = levelOpen(app.save, id, mode), n = got3[id] || 0;
    for (const [k, b] of Object.entries(nodes)) b.setAttribute('aria-pressed', String(k === id));
    info.replaceChildren(
      h('div', { class: 'info-a' }, h('h2', {}, `${id}${hard ? ' Dữ' : ''}. ${l.name}`), n ? stars(n) : null, h('p', {}, `${l.waves} đợt${l.boss ? `, trùm ${ENEMY[l.boss].name}` : ''}. ${n ? `Thắng lại được 40% thưởng.` : `Thưởng ${l.reward} xu.`}`)),
      h('div', { class: 'info-b' }, foes(app, enemiesOf(l)), gardenRule(l)),
      ok ? button('Chọn cây', () => { app.audio.ui('open'); app.go('loadout', { mode, id }); }, { cls: 'son big' })
        : h('p', { class: 'locked' }, svg(ICON.lock), `Thắng màn ${LEVELS[LEVELS.indexOf(l) - 1].id} để mở`));
    if (scroll) requestAnimationFrame(() => {
      const box = nodes[id].closest('.hang');
      strip.scrollLeft = box.offsetLeft - (strip.clientWidth - box.offsetWidth) / 2;
    });
  }
  show(pick, true);

  return { el: h('main', { class: `scr map ${hard ? 'f-son fierce' : 'f-hoe'}`, 'aria-label': 'Bản đồ chiến dịch' }, beam, h('div', { class: 'map-swap' }, swap), h('div', { class: 'map-body' }, strip, info)), back: () => app.go('home') };
}
