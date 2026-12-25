// Cài đặt: âm lượng, giảm chuyển động, mã lưu, chơi lại từ đầu.
import { h, svg, button } from './dom.js';
import { ICON } from './icons.js';
import { exportCode, importCode } from '../save.js';
import { newSave, starTotal } from '../meta.js';
import { int } from './format.js';
import { inApp, info, when, news, setAuto, check, useNew, installApp } from '../shell.js';

/** Ba nút chỉnh dùng chung cho màn cài đặt và bảng tạm dừng. */
export function soundControls(app) {
  const set = (k, v) => app.update({ ...app.save, settings: { ...app.save.settings, [k]: v } });
  const slider = (k, text) => {
    const v = Math.round(app.save.settings[k] * 10), out = h('output', {}, v ? String(v) : 'tắt');
    const input = h('input', { type: 'range', min: '0', max: '10', step: '1', value: String(v), 'aria-label': text, style: { '--v': `${v * 10}%` }, on: { input: (e) => { const n = Number(e.target.value); e.target.style.setProperty('--v', `${n * 10}%`); out.textContent = n ? String(n) : 'tắt'; set(k, n / 10); }, change: () => app.audio.ui('tap') } });
    return h('label', { class: 'set-row' }, h('span', {}, text), input, out);
  };
  const calm = h('button', { type: 'button', role: 'switch', class: 'switch', 'aria-checked': String(app.calm), 'aria-label': 'Giảm chuyển động', disabled: app.calmBySystem, on: { click: (e) => { const v = !app.save.settings.calm; set('calm', v); e.currentTarget.setAttribute('aria-checked', String(v)); app.audio.ui('tap'); } } }, h('i'));
  return h('div', { class: 'stack' }, slider('music', 'Nhạc'), slider('sfx', 'Tiếng động'), h('div', { class: 'set-row' }, h('span', {}, 'Giảm chuyển động', app.calmBySystem ? h('small', {}, 'Máy đang bật sẵn') : null), h('span', { class: 'grow' }), calm));
}

/** Mục tự cập nhật, chỉ có trong app Android. */
function appSection(app) {
  const { ban, app: shell, auto } = info(), note = h('p', { class: 'note', role: 'status' }), acts = h('div', { class: 'row' });
  const flip = h('button', { type: 'button', role: 'switch', class: 'switch', 'aria-checked': String(auto), 'aria-label': 'Tự cập nhật', on: { click: () => { const v = flip.getAttribute('aria-checked') !== 'true'; setAuto(v); flip.setAttribute('aria-checked', String(v)); app.audio.ui('tap'); } } }, h('i'));
  const paint = () => {
    note.textContent = news.note;
    acts.replaceChildren(news.web ? button('Dùng bản mới', useNew, { cls: 'son' }) : news.app ? button('Cài app mới', () => { installApp(); paint(); }, { cls: 'son', disabled: news.busy }) : button('Xem có bản mới không', () => { check(); paint(); }, { cls: 'hoe', disabled: news.busy }));
  };
  paint();
  return { paint, el: h('section', { class: 'paper stack' }, h('h2', {}, 'Cập nhật'), h('p', {}, `Đang dùng bản ngày ${when(ban)}, vỏ app ${shell}.`), h('div', { class: 'set-row' }, h('span', {}, 'Tự cập nhật', h('small', {}, 'Có mạng là tự tải bản mới')), h('span', { class: 'grow' }), flip), acts, note) };
}

export function settingsScreen(app) {
  const shell = inApp ? appSection(app) : null;
  const back = () => app.go('home');
  const code = h('textarea', { class: 'code', rows: '3', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Mã lưu', placeholder: 'Dán mã lưu vào đây rồi bấm Nhập mã' });
  const note = h('p', { class: 'note', role: 'status' });

  const exp = button('Lấy mã', async () => {
    code.value = exportCode(app.save);
    code.focus(); code.select();
    app.audio.ui('tap');
    // Khung sandbox có thể chặn clipboard: khi đó mã vẫn nằm trong ô, đã bôi đen sẵn.
    try { await navigator.clipboard.writeText(code.value); note.textContent = 'Đã chép mã. Cất ở đâu đó để dùng trên máy khác.'; } catch { note.textContent = 'Mã đã bôi đen trong ô, giữ hoặc bấm Ctrl+C để chép.'; }
  }, { cls: 'hoe' });
  const imp = button('Nhập mã', () => {
    const s = importCode(code.value);
    if (!s) { app.audio.ui('deny'); note.textContent = code.value.trim() ? 'Mã không đúng. Chép lại đủ từ đầu tới cuối, bắt đầu bằng GV1.' : 'Dán mã vào ô trước đã.'; return; }
    app.guardTap(700);
    note.replaceChildren(`Mã này có ${starTotal(s)} sao, ${int(s.coins)} xu và sẽ thay tiến trình hiện tại. `, button('Thay luôn', () => { app.keepBattle(null); app.update(s); app.audio.ui('buy'); app.go('home'); app.toast('Đã nạp tiến trình'); }, { cls: 'son' }));
  });

  const zone = h('div', { class: 'stack' });
  const calmZone = () => zone.replaceChildren(h('p', {}, 'Xóa hết sao, xu và cây đã nâng trên máy này.'), button('Chơi lại từ đầu', ask));
  function ask() {
    app.audio.ui('tap');
    app.guardTap(700);
    zone.replaceChildren(h('p', {}, h('b', {}, 'Xóa thật không? Không lấy lại được, trừ khi đã cất mã lưu.')), h('div', { class: 'row' }, button('Giữ lại', calmZone, { cls: 'hoe' }), button('Xóa hết', () => { app.keepBattle(null); app.update({ ...newSave(), settings: app.save.settings }); app.go('home'); app.toast('Vườn đã về như mới'); }, { cls: 'son' })));
    zone.querySelector('button').focus();
  }
  calmZone();

  const el = h('main', { class: 'scr settings f-tim', 'aria-label': 'Cài đặt' }, app.beam('Cài đặt', back), h('div', { class: 'set-body scroll' },
    h('section', { class: 'paper stack' }, h('h2', {}, 'Âm thanh và chuyển động'), soundControls(app)),
    shell?.el,
    h('section', { class: 'paper stack' }, h('h2', {}, 'Mã lưu'), h('p', {}, app.persistent ? 'Tiến trình tự lưu trên máy này. Lấy mã để chép sang máy khác.' : 'Trình duyệt đang chặn lưu trên máy. Lấy mã trước khi đóng trang để không mất tiến trình.'), code, h('div', { class: 'row' }, exp, imp), note),
    h('section', { class: 'paper stack' }, h('h2', {}, 'Bắt đầu lại'), zone),
    !inApp && h('section', { class: 'paper stack keys' }, h('h2', {}, 'Phím tắt trong trận'), h('dl', {}, [['1 đến 9', 'chọn hạt'], ['Mũi tên', 'đi trên sân, nhặt nắng'], ['Enter', 'trồng, mở bảng nâng cây'], ['U', 'nâng cây đang chọn'], ['S', 'xẻng'], ['R', 'cho trâu húc một hàng'], ['N', 'gọi đợt sớm'], ['F', 'đổi tốc độ'], ['Dấu cách', 'tạm dừng'], ['Esc', 'đóng']].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])))));
  return { el, back, news: () => shell?.paint() };
}
