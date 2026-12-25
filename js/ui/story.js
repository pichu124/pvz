// Truyện tranh: ba bức treo cạnh nhau, chạm để hiện từng bức.
import { h, button } from './dom.js';
import { plantFig, enemyFig, petFig, itemFig } from './art.js';
import { panelScene } from './panels.js';
import { STORY, STORY_BY_ID, storyOpen } from '../data/story.js';

const FIG = { plant: (id, s, o) => plantFig(id, { level: 1, ...s }, o), enemy: (id, s, o) => enemyFig(id, { state: s?.state || 'walk' }, o), pet: petFig, item: (id, s, o) => itemFig(id, o) };
const scene = (id) => h('div', { class: 'st-bg', html: panelScene(id).replace('xMidYMid', 'xMidYMax') });
const cast = (who, live) => who.map(([kind, id, x, tall, o = {}]) => {
  const f = FIG[kind](id, o.s ? { state: o.s } : {}, { live, cls: `st-who ${o.flip ? 'flip' : ''}` });
  for (const [k, v] of Object.entries({ '--x': `${x}%`, '--h': `${tall}%`, '--up': `${o.up || 0}%` })) f.style.setProperty(k, v);
  return f;
});

export function storyScreen(app, { id, then = null } = {}) {
  const s = STORY_BY_ID[id] || STORY[0], next = then || { name: 'almanac', params: { tab: 'truyen' } };
  if (!app.save.story.includes(s.id)) app.update({ ...app.save, story: [...app.save.story, s.id] });
  const leave = () => app.go(next.name, next.params);
  let shown = 0;
  const frames = s.panels.map((p, i) => h('figure', { class: 'st-pan' }, h('div', { class: 'st-pic', 'aria-hidden': 'true' }, scene(p.scene), cast(p.who, true)), h('figcaption', {}, h('b', { class: 'd' }, String(i + 1)), p.text)));
  const go = button('Tiếp', () => turn(), { cls: 'son big' }), skip = button(then ? 'Bỏ qua' : 'Đóng', () => { app.audio.ui('tap'); leave(); });
  function turn() {
    if (shown >= frames.length) { app.audio.ui('open'); leave(); return; }
    frames[shown].classList.add('on');
    if (shown) app.audio.ui('card');
    shown++;
    if (shown === frames.length) { go.querySelector('.btn-t').textContent = !then ? 'Xong' : s.after ? 'Hết truyện' : 'Vào vườn'; skip.style.visibility = 'hidden'; }
  }
  const strip = h('div', { class: 'st-strip', on: { click: () => { if (shown < frames.length) turn(); } } }, frames);
  turn();
  const el = h('main', { class: 'scr story f-son', 'aria-label': `Truyện: ${s.name}` }, h('header', { class: 'st-top' }, h('h1', {}, s.name), skip), strip, h('footer', { class: 'st-go' }, go));
  return { el, back: leave };
}

/** Trang "Truyện" trong Sổ tay: đọc lại những đoạn đã qua. */
export function storyPage(app) {
  return [h('div', { class: 'st-list' }, STORY.map((s, i) => {
    const ok = storyOpen(app.save, s), p = s.panels.at(-1);
    return h('button', { type: 'button', class: `st-card ${ok ? '' : 'shut'}`, disabled: !ok, 'aria-label': ok ? `Đọc truyện ${s.name}` : 'Truyện chưa mở', on: { click: () => { app.audio.ui('open'); app.go('story', { id: s.id }); } } },
      h('span', { class: 'st-pic', 'aria-hidden': 'true' }, ok ? [scene(p.scene), cast(p.who, false)] : app.icon('lock')),
      h('b', {}, ok ? s.name : 'Chưa mở'), h('small', {}, ok ? (s.after ? 'Đoạn kết' : `Hồi ${i + 1}`) : s.at ? `Tới màn ${s.at}` : `Thắng màn ${s.after}`));
  }))];
}
