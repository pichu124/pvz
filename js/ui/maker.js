// Tự chế màn: xưởng vẽ sân, danh sách màn của mình, và tờ giới thiệu khi mở link màn bạn gửi.
import { h, svg, button, keepFocus } from './dom.js';
import { ICON } from './icons.js';
import { enemyFig, itemFig, plantFig } from './art.js';
import { foes as foeRow } from './bits.js';
import { openShare } from './duel.js';
import { makeLayout } from '../render/layout.js';
import { paintGround } from '../render/scenery.js';
import { MAKER } from '../data/maker.js';
import { ENEMIES, BOSSES, ENEMY } from '../data/enemies.js';
import { GARDENS, GARDEN } from '../data/levels.js';
import { WEATHER } from '../data/weather.js';
import { enemiesOf, makerOpen, mapMine, mapWon } from '../meta.js';
import { ROWS, COLS, newMap, readMap, mapId, mapDef, mapLink, paint } from '../custom.js';
import { cleanName } from '../link.js';

const levelName = (m) => MAKER.levels[m.hard].name;
const facts = (m) => `${GARDEN[m.garden].name}, ${m.waves} đợt, mức ${levelName(m).toLowerCase()}.`;
/** Rời trận hay màn chọn cây của màn tự chế thì về đâu. */
export const leaveMap = (app, id) => (mapMine(app.save, id) ? app.go('challenges', { tab: 'che' }) : app.go('mapview', { id }));

/** Sân vẽ bằng đúng cảnh trong trận. Gọi draw(map) mỗi khi đổi. */
function field(cls = '') {
  const cv = h('canvas', { 'aria-hidden': 'true' }), over = h('div', { class: 'mk-over' }), el = h('div', { class: `mk-field ${cls}` }, cv, over);
  let map = null, w = 0;
  const draw = (m = map) => {
    map = m; w = el.clientWidth;
    if (!w || !m) return null;
    const hh = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), L = makeLayout(w, hh, dpr), g = cv.getContext('2d');
    cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintGround(g, L, m.garden, mapDef(m));
    for (const [k, v] of Object.entries({ left: L.x0, top: L.y0, width: L.cellW * COLS, height: L.cellH * ROWS })) over.style[k] = `${v}px`;
    return L;
  };
  const ro = new ResizeObserver(() => { if (map && el.clientWidth !== w) draw(); }); ro.observe(el);
  return { el, over, draw, stop: () => ro.disconnect() };
}
const boats = (m) => m.rivers.flatMap((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((c) => { const f = itemFig('ghe', { cls: 'mk-boat' }); f.style.gridArea = `${r + 1} / ${c + 1}`; return f; }));

export const shareMap = (app, host, m) => openShare(app, host, { title: 'Gửi màn cho bạn', note: 'Bạn bè bấm link là chơi được ngay màn này, bằng cây của họ.', link: (name) => mapLink({ ...m, by: name }), text: () => `Tớ chế màn "${m.name}" trong Giữ Vườn, mức ${levelName(m).toLowerCase()}. Qua nổi không?` });

/* ---- Thẻ trong danh sách ---- */
export function mapCards(app, el) {
  const { mine } = app.save.maps, open = makerOpen(app.save);
  const add = () => {
    const m = newMap((Math.random() * 4e9) >>> 0, app.save.name), id = mapId({ ...m, name: `Vườn số ${mine.length + 1}` });
    app.audio.ui('open'); app.update({ ...app.save, maps: { ...app.save.maps, mine: [...mine, id] } }); app.go('maker', { i: mine.length });
  };
  const first = h('article', { class: `chal mk-new ${open ? '' : 'shut'}` }, h('div', { class: 'cover', 'aria-hidden': 'true' }, plantFig('sen', {}, { line: !open, cls: 'c3a' }), itemFig('ghe', { line: !open, cls: 'mk-g' }), enemyFig('sau', {}, { line: !open, cls: 'c3c' })),
    h('div', { class: 'chal-t' }, h('h2', {}, 'Chế màn mới'), h('p', {}, 'Đặt sông, đặt gốc cây, chọn quái. Tự qua được thì gửi cho bạn bè chơi.'),
      h('div', { class: 'chal-go' }, h('span', { class: 'tag' }, `${mine.length}/${MAKER.keep}`), open ? button('Bắt đầu', add, { cls: 'son', disabled: mine.length >= MAKER.keep }) : h('p', { class: 'locked' }, svg(ICON.lock), `Qua màn ${MAKER.after}`))));
  return [first, ...mine.map((id, i) => {
    const m = readMap(id), done = mapWon(app.save, id), big = m.boss || m.foes.at(-1);
    return h('article', { class: 'chal mk-card' }, h('div', { class: `cover g-${m.garden}`, 'aria-hidden': 'true' }, enemyFig(big, {}, { cls: 'cw' })), done ? h('span', { class: 'seal won', role: 'img', 'aria-label': 'Đã qua' }, 'Qua') : null,
      h('div', { class: 'chal-t' }, h('h2', {}, m.name), h('p', {}, facts(m), done ? '' : ' Tự qua một lần mới gửi được.'),
        h('div', { class: 'chal-go' }, button('Sửa', () => { app.audio.ui('tap'); app.go('maker', { i }); }), done ? button('Gửi bạn', () => { app.audio.ui('tap'); shareMap(app, el(), m); }, { cls: 'son' }) : button('Chơi thử', () => { app.audio.ui('open'); app.go('loadout', { mode: 'custom', id }); }, { cls: 'son' }))));
  })];
}

/* ---- Tờ giới thiệu màn bạn gửi ---- */
export function mapScreen(app, { id }) {
  const m = readMap(id), def = mapDef(m), back = () => app.go('home'), done = mapWon(app.save, id), mine = mapMine(app.save, id), f = field();
  const el = h('main', { class: 'scr daily duel f-cham', 'aria-label': 'Màn bạn gửi' }, app.beam(mine ? 'Màn của bạn' : 'Màn bạn gửi', back),
    h('div', { class: 'day-body scroll' },
      h('article', { class: 'day-post mk-post' }, f.el, h('div', { class: 'day-t' }, h('p', { class: 'role' }, `${m.by || 'Một người bạn'} chế`), h('h2', {}, m.name), h('p', {}, facts(m)))),
      h('section', { class: 'paper day-side' }, h('h3', {}, 'Quái trong màn'), foeRow(app, enemiesOf(def)),
        m.sky ? h('p', {}, h('b', {}, `${WEATHER[m.sky].name}: `), WEATHER[m.sky].desc) : null,
        h('p', { class: 'fair' }, 'Người chế đã tự qua được màn này. Bạn mang cây của bạn vào.'),
        h('p', { class: 'line' }, done ? 'Bạn đã qua màn này rồi.' : `Qua được thì nhận ${MAKER.prize} xu.`)),
      h('footer', { class: 'day-go' }, button('Để sau', () => { app.audio.ui('tap'); back(); }), button(done ? 'Chơi lại' : 'Chơi', () => { app.audio.ui('open'); app.go('loadout', { mode: 'custom', id }); }, { cls: 'son big' }))));
  const show = () => { const L = f.draw(m); if (L) f.over.replaceChildren(...boats(m)); };
  return { el, back, start: show, resize: show, destroy: f.stop };
}

/* ---- Xưởng ---- */
const BRUSH = [['da', 'Gốc'], ['nuoc', 'Nước'], ['song', 'Sông'], ['dat', 'Xóa']];
export function makerScreen(app, { i }) {
  let m = readMap(app.save.maps.mine[i]), brush = 'da';
  const back = () => { leave(); app.go('challenges', { tab: 'che' }); }, f = field('edit');
  const say = h('p', { class: 'mk-say', role: 'status' }), side = h('div', { class: 'mk-side scroll' }), tools = h('div', { class: 'mk-tools', role: 'group', 'aria-label': 'Bút vẽ sân' }), foot = h('footer', { class: 'day-go mk-go' });
  const store = () => { const mine = app.save.maps.mine.slice(), id = mapId(m); if (mine[i] === id) return; if (mine.some((x, k) => k !== i && x === id)) return; mine[i] = id; app.update({ ...app.save, maps: { ...app.save.maps, mine } }); };
  const leave = () => { if (gone) return; gone = true; store(); f.stop(); };
  let gone = false;
  const set = (next, redraw = true) => { m = next; store(); say.textContent = ''; if (redraw) board(); panel(); };
  const deny = (t) => { app.audio.ui('deny'); say.textContent = t; };

  const cells = Array.from({ length: ROWS * COLS }, (_, k) => {
    const row = Math.floor(k / COLS), col = k % COLS;
    return h('button', { type: 'button', class: 'mk-cell', style: { 'grid-area': `${row + 1} / ${col + 1}` }, on: { click: () => { const r = paint(m, brush, row, col); if (r.reason) return deny(r.reason); app.audio.ui('tap'); set(r.map); }, keydown: (e) => {
      const d = { ArrowUp: -COLS, ArrowDown: COLS, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && cells[k + d]) { e.preventDefault(); cells[k + d].focus(); } } } });
  });
  const what = (k) => (m.rivers.includes(Math.floor(k / COLS)) ? 'sông' : m.rock.includes(k) ? 'gốc cây' : m.water.includes(k) ? 'nước' : 'đất');
  function board() {
    if (!f.draw(m)) return;
    f.over.querySelectorAll('.mk-boat').forEach((x) => x.remove()); f.over.prepend(...boats(m));
    cells.forEach((c, k) => c.setAttribute('aria-label', `Hàng ${Math.floor(k / COLS) + 1} cột ${(k % COLS) + 1}, ${what(k)}`));
  }
  f.over.append(...cells);

  const chip = (id, on, label, pick, ...kids) => h('button', { type: 'button', class: 'mk-chip', data: { id }, 'aria-pressed': String(on), 'aria-label': label, title: label, on: { click: pick } }, ...kids);
  const tap = (fn) => () => { app.audio.ui('tap'); fn(); };
  const group = (title, note, ...kids) => h('section', { class: 'mk-group' }, h('h3', {}, title, note ? h('small', {}, note) : null), h('div', { class: 'mk-row' }, ...kids));
  const step = (id, label, val, lo, hi, go) => h('div', { class: 'mk-step' }, h('button', { type: 'button', class: 'btn', data: { id: `${id}-` }, disabled: val <= lo, 'aria-label': `Bớt ${label}`, on: { click: tap(() => go(val - 1)) } }, h('span', { class: 'btn-t' }, '−')), h('b', {}, `${val} đợt`), h('button', { type: 'button', class: 'btn', data: { id: `${id}+` }, disabled: val >= hi, 'aria-label': `Thêm ${label}`, on: { click: tap(() => go(val + 1)) } }, h('span', { class: 'btn-t' }, '+')));
  const met = (id) => app.save.seen.enemies.includes(id) || id === 'sau' || id === 'kien';

  const name = h('input', { type: 'text', class: 'field-in', maxlength: MAKER.nameMax, 'aria-label': 'Tên màn', autocomplete: 'off', value: m.name, on: { input: () => { const n = cleanName(name.value, MAKER.nameMax); if (n) { m = { ...m, name: n }; } }, change: () => { store(); name.value = m.name; } } });
  function panel() {
    keepFocus(tools, () => tools.replaceChildren(...BRUSH.map(([k, t]) => chip(k, brush === k, t, tap(() => { brush = k; say.textContent = k === 'song' ? 'Chạm một hàng để biến cả hàng thành sông.' : ''; panel(); }), h('i', { class: `sw ${k}`, 'aria-hidden': 'true' }), h('span', {}, t)))));
    const top = side.scrollTop;
    keepFocus(side, () => side.replaceChildren(name,
      group('Vườn', '', ...GARDENS.map((g) => chip(`g-${g.id}`, m.garden === g.id, g.name, tap(() => set({ ...m, garden: g.id })), h('span', {}, g.name)))),
      group('Quái', `${m.foes.length}/${MAKER.maxFoes} loại`, ...ENEMIES.map((e) => {
        const on = m.foes.includes(e.id), ok = met(e.id);
        return chip(`q-${e.id}`, on, ok ? e.name : 'Quái chưa gặp', () => {
          if (!ok) return deny('Gặp nó trong chiến dịch rồi mới dùng được.');
          if (on && m.foes.length < 2) return deny('Phải có ít nhất một loại quái.');
          if (!on && m.foes.length >= MAKER.maxFoes) return deny(`Tối đa ${MAKER.maxFoes} loại quái.`);
          app.audio.ui('tap'); set({ ...m, foes: ENEMIES.map((x) => x.id).filter((x) => (x === e.id ? !on : m.foes.includes(x))) }, false); say.textContent = on ? '' : `${e.name}: ${e.desc}`;
        }, enemyFig(e.id, {}, { line: !ok }));
      })),
      group('Trùm đợt cuối', m.boss ? ENEMY[m.boss].name : 'không có', chip('b-', !m.boss, 'Không có trùm', tap(() => set({ ...m, boss: '' }, false)), svg(ICON.close)), ...BOSSES.map((b) => chip(`b-${b.id}`, m.boss === b.id, met(b.id) ? b.name : 'Trùm chưa gặp', () => { if (!met(b.id)) return deny('Gặp trùm này trong chiến dịch rồi mới dùng được.'); app.audio.ui('tap'); set({ ...m, boss: b.id }, false); }, enemyFig(b.id, {}, { line: !met(b.id) })))),
      group('Độ khó', '', ...MAKER.levels.map((l, k) => chip(`k-${k}`, m.hard === k, l.name, tap(() => set({ ...m, hard: k }, false)), h('span', {}, l.name)))),
      group('Số đợt', '', step('w', 'đợt', m.waves, ...MAKER.waves, (v) => set({ ...m, waves: v }, false))),
      group('Trời', '', chip('t-', !m.sky, 'Trời quang', tap(() => set({ ...m, sky: '' }, false)), h('span', {}, 'Quang')), ...Object.values(WEATHER).map((w) => chip(`t-${w.id}`, m.sky === w.id, w.name, tap(() => set({ ...m, sky: w.id }, false)), svg(ICON[w.id]), h('span', {}, w.name))))));
    side.scrollTop = top;
    const id = mapId(m), done = mapWon(app.save, id);
    foot.replaceChildren(...[button(sure ? 'Xóa thật?' : 'Xóa', () => { if (!sure) { app.audio.ui('tap'); sure = true; return panel(); } app.audio.ui('tap'); gone = true; f.stop(); app.update({ ...app.save, maps: { ...app.save.maps, mine: app.save.maps.mine.filter((_, k) => k !== i) } }); app.go('challenges', { tab: 'che' }); }, { cls: sure ? 'son' : '' }),
      done ? button('Gửi bạn', () => { app.audio.ui('tap'); store(); shareMap(app, el, m); }, { cls: 'hoe', icon: ICON.horn }) : null,
      button(done ? 'Chơi lại' : 'Chơi thử', () => { leave(); app.audio.ui('open'); app.go('loadout', { mode: 'custom', id: mapId(m) }); }, { cls: 'son big' })].filter(Boolean));
    sure = false;
  }
  let sure = false;
  const el = h('main', { class: 'scr maker f-cham', 'aria-label': 'Chế màn' }, app.beam('Chế màn', back), h('div', { class: 'mk-body' }, h('div', { class: 'mk-left' }, f.el, tools, say), side, foot));
  panel();
  return { el, back, start: board, resize: board, destroy: leave };
}
