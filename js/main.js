// Khởi động và điều hướng giữa các màn hình.
import './polyfill.js';
import { h, svg, button, clamp, setTurn } from './ui/dom.js';
import { ICON } from './ui/icons.js';
import { itemFig, setCalm } from './ui/art.js';
import { setWorn } from './art/wear.js';
import { int } from './ui/format.js';
import { newSave, normalizeSave, applyResult, award } from './meta.js';
import { badgeToast } from './ui/badges.js';
import { load, store, loadBattle, storeBattle, checkBattle, canStore, changed } from './save.js';
import { result as battleResult } from './engine/battle.js';
import { createAudio } from './audio.js';
import { connect, awake } from './shell.js';
import { homeScreen } from './ui/home.js';
import { mapScreen } from './ui/map.js';
import { loadoutScreen } from './ui/loadout.js';
import { battleScreen } from './ui/battle.js';
import { resultScreen } from './ui/result.js';
import { nurseryScreen } from './ui/nursery.js';
import { challengesScreen } from './ui/challenges.js';
import { dailyScreen } from './ui/daily.js';
import { makerScreen, mapScreen as mapViewScreen } from './ui/maker.js';
import { duelScreen, openLink } from './ui/duel.js';
import { tripScreen } from './ui/trip.js';
import { almanacScreen } from './ui/almanac.js';
import { storyScreen } from './ui/story.js';
import { storyBefore, storyAfter } from './data/story.js';
import { settingsScreen } from './ui/settings.js';

const SCREENS = { story: storyScreen, home: homeScreen, map: mapScreen, loadout: loadoutScreen, battle: battleScreen, result: resultScreen, nursery: nurseryScreen, challenges: challengesScreen, daily: dailyScreen, trip: tripScreen, duel: duelScreen, maker: makerScreen, mapview: mapViewScreen, almanac: almanacScreen, settings: settingsScreen };
const root = document.getElementById('app');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const SILENT = { unlock() {}, play() {}, ui() {}, music() {}, setLevels() {}, suspend() {}, resume() {} };

function safeAudio() {
  // Máy không có WebAudio hoặc khung bị chặn tiếng thì chơi không tiếng, không được làm hỏng trận.
  let a;
  try { a = createAudio(); } catch { return SILENT; }
  return Object.fromEntries(Object.keys(SILENT).map((k) => [k, (...x) => { try { return a[k](...x); } catch { return undefined; } }]));
}

export const app = {
  root,
  save: newSave(),
  audio: safeAudio(),
  mode: 'wide',
  w: 0,
  h: 0,
  screen: null,
  name: '',
  params: {},
  battle: null, // trận dở { mode, id, loadout, state }
  persistent: true,

  get calm() { return this.save.settings.calm || reduce.matches; },
  get calmBySystem() { return reduce.matches; },

  update(next) {
    // Đang trong trận thì để dành tới lúc tính kết quả, khỏi chen vào giữa trận.
    const { save, got } = this.name === 'battle' ? { save: next, got: [] } : award(next);
    next = save;
    if (got.length) badgeToast(this, got);
    this.save = next;
    this.persistent = store(next);
    this.applySettings();
  },
  applySettings() {
    const s = this.save.settings;
    this.audio.setLevels({ music: s.music, sfx: s.sfx });
    root.classList.toggle('calm', this.calm);
    setCalm(this.calm);
    setWorn(this.save.wear.on);
  },
  keepBattle(b) { this.battle = b; if (!storeBattle(b) && b) this.persistent = false; },
  /** Bỏ trận dở để vào trận mới: xu đã nhặt và kỷ lục vẫn được tính. */
  settle() {
    const b = this.battle;
    if (!b) return;
    if (b.mode === 'run') { this.keepBattle(null); return; } // chuyến đi buôn vẫn còn đó, trận ở bến này đánh lại sau
    const { save, gained } = applyResult(this.save, { mode: b.mode, id: b.id, result: battleResult(b.state), def: b.state.def });
    this.keepBattle(null);
    this.update(save);
    if (gained.badges.length) badgeToast(this, gained.badges); else if (gained.coins) this.toast(`Trận dở đã khép lại, nhận ${int(gained.coins)} xu`, 2600);
  },
  /** Nút vừa đổi chỗ dưới ngón tay: bỏ qua lần chạm thứ hai của một cú chạm đúp. */
  guardTap(ms = 420) { this.shield = performance.now() + ms; },

  go(name, params = {}) {
    const tale = storyBefore(this.save, name, params) || (this.name === 'result' && (name === 'map' || name === 'home') ? storyAfter(this.save) : null);
    if (tale) { this.go('story', { id: tale, then: { name, params } }); return; }
    this.guardTap();
    this.screen?.destroy?.();
    root.querySelector('.scr')?.remove();
    this.name = name;
    awake(name === 'battle');
    this.params = params;
    const scr = SCREENS[name](this, params);
    this.screen = scr;
    root.append(scr.el);
    scr.start?.();
    scr.resize?.();
    if (name !== 'battle') this.audio.music('nha');
    scr.el.setAttribute('tabindex', '-1');
    scr.el.focus({ preventScroll: true });
  },

  toast(text, ms = 1700) {
    host.replaceChildren(h('div', { class: 'toast' }, text));
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => host.replaceChildren(), ms);
  },
};
const host = h('div', { class: 'toast-host', role: 'status', 'aria-live': 'polite' });

/** Thanh xà gỗ trên cùng: quay lại, tên màn hình, túi xu. */
app.beam = (title, onBack, ...extra) => {
  const purse = h('span', { class: 'tag purse', 'aria-label': 'Số xu' }, itemFig('coin'), h('b', { class: 'purse-n' }, int(app.save.coins)));
  const el = h('header', { class: 'beam' }, button(null, () => { app.audio.ui('tap'); onBack(); }, { cls: 'sq', icon: ICON.back, aria: 'Quay lại' }), h('h1', {}, title), ...extra, purse);
  el.setCoins = (n) => { purse.lastChild.textContent = int(n); };
  return el;
};
app.icon = (k) => svg(ICON[k]);

const touch = matchMedia('(pointer: coarse)');
/** Game luôn chơi ngang trên điện thoại: cầm dọc thì xoay cả khung 90 độ, khỏi phụ thuộc nút khóa xoay của máy. */
function turnPhone() {
  // Đang gõ chữ thì bàn phím làm màn hình ngắn lại: giữ nguyên, gõ xong tính lại.
  if (root.classList.contains('turned') && innerWidth === parseFloat(root.style.height) && document.activeElement?.matches('input[type=text], textarea')) return;
  const w = innerWidth, hh = innerHeight, on = touch.matches && hh > w && Math.min(screen.width || w, w) < 600;
  root.classList.toggle('turned', on);
  Object.assign(root.style, on ? { width: `${hh}px`, height: `${w}px`, transform: `translateX(${w}px) rotate(90deg)` } : { width: '', height: '', transform: '' });
  setTurn(on ? w : 0);
}

function measure() {
  turnPhone();
  const w = root.clientWidth || innerWidth, hh = root.clientHeight || innerHeight;
  const mode = hh > w * 0.95 ? 'tall' : hh < 540 ? 'rail' : 'wide';
  Object.assign(app, { w, h: hh, mode });
  root.dataset.mode = mode;
  root.dataset.size = w < 380 ? 'xs' : w < 620 ? 's' : w < 1100 ? 'm' : 'l';
  root.toggleAttribute('data-slim', w < 740); // điện thoại nhỏ nằm ngang
  root.style.setProperty('--vh', `${hh / 100}px`);
  root.style.setProperty('--scale', clamp(Math.min(w, hh) / 720, 0.6, 1.2));
  app.screen?.resize?.();
}

function start(saved) {
  const s = saved && typeof saved === 'object' ? saved : null;
  app.save = (s && normalizeSave(s.save)) || load() || newSave();
  app.battle = (s && checkBattle(s.battle)) || loadBattle();
  app.persistent = canStore();
  app.applySettings();
  root.append(host); // dòng "đang mở" (.boot) nằm lại bên dưới tới khi mở xong hẳn, để index.html biết là chưa mở được
  measure();
  new ResizeObserver(measure).observe(root);
  addEventListener('resize', measure); addEventListener('focusout', () => setTimeout(measure, 300));
  // Vào lại từ ảnh chụp nóng khi đang đánh thì mở thẳng trận đó, đang tạm dừng.
  if (s?.screen === 'battle' && app.battle) app.go('battle', { resume: app.battle });
  else if (s && ['map', 'nursery', 'almanac', 'challenges', 'daily', 'trip', 'settings'].includes(s.screen)) app.go(s.screen);
  else app.go('home');
  hashLink();
  connect(app);
  if (award(app.save).got.length) app.update(app.save); // huy hiệu mới thêm mà tiến trình cũ đã đủ
  root.querySelector('.boot')?.remove();
}

/** Mở bằng link bạn bè gửi (#thach=..., #man=...): đọc xong thì xóa khỏi thanh địa chỉ, tải lại trang không bị hỏi lần nữa. */
function hashLink() {
  const text = location.hash;
  if (!/^#[a-z]+=/.test(text)) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* khung không cho đổi địa chỉ */ }
  if (!openLink(app, text)) app.toast('Link này đã cũ hoặc bị thiếu, xin bạn gửi lại nhé', 3200);
}
addEventListener('hashchange', hashLink);

const wake = () => app.audio.unlock();
addEventListener('pointerdown', wake, { capture: true });
addEventListener('keydown', wake, { capture: true });
// Lần chạm thứ hai của một cú đúp chậm (detail > 1) được chắn lâu hơn một chạm mới.
root.addEventListener('click', (e) => { if (e.detail > 0 && performance.now() < (app.shield || 0) + (e.detail > 1 ? 300 : 0)) { e.preventDefault(); e.stopPropagation(); } }, true);
// Mở hai tab: tab này nhận tiến trình tab kia vừa ghi, không thì lần lưu sau sẽ đè mất.
addEventListener('storage', (e) => {
  const what = changed(e);
  if (what === 'save') {
    const fresh = load();
    if (!fresh) return;
    app.save = fresh;
    app.applySettings();
  } else if (what !== 'battle') return;
  if (app.name !== 'battle') app.battle = loadBattle();
  // Trận bên kia lưu vài giây một lần, chỉ nút Chơi tiếp ở trang chủ cần biết.
  if (app.name === 'home' || (what === 'save' && ['map', 'nursery', 'challenges', 'daily', 'trip'].includes(app.name))) app.go(app.name, app.params);
});
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (app.screen?.key?.(e)) e.preventDefault();
  else if (e.key === 'Escape' && !e.defaultPrevented && app.screen?.back) app.screen.back();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { app.screen?.hide?.(); app.audio.suspend(); } else app.audio.resume();
});
addEventListener('pagehide', () => app.screen?.hide?.());
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('textarea, input')) e.preventDefault(); });
document.addEventListener('dblclick', (e) => e.preventDefault());
reduce.addEventListener?.('change', () => app.applySettings());

const hot = window.claude?.hot;
if (hot) {
  try { hot.snapshot(() => ({ v: 1, screen: app.name, save: app.save, battle: app.screen?.snapshot?.() || app.battle })); } catch { /* không có thì thôi */ }
}
if (hot?.ready) {
  let begun = false;
  const go = (s) => { if (!begun) { begun = true; start(s); } };
  try { hot.ready(go); } catch { go(); }
  setTimeout(go, 1500); // khung chứa không gọi lại thì vẫn mở game
} else start();
