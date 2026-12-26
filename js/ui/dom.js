// Dựng DOM gọn: h('button', { class, on: { click }, html }, ...con)
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [t, f] of Object.entries(v)) el.addEventListener(t, f);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === 'data') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((c) => c != null && c !== false));
  return el;
}

/** Chuỗi SVG tin cậy (do mã của game sinh ra) thành phần tử. */
export function svg(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}

/**
 * Nút tốn tiền hoặc không lùi lại được: chạm đúp chỉ tính một lần.
 * Khóa theo nhóm (mọi nút cùng `group` khóa chung) vì sau khi mua giao diện vẽ lại, nút mới nằm đúng chỗ ngón tay.
 */
const locks = new Map();
export function once(fn, group = 'mua', ms = 450) {
  return (e) => {
    const now = performance.now();
    if (now < (locks.get(group) || 0)) { e.preventDefault(); return; }
    if (fn(e) !== false) locks.set(group, now + ms);
  };
}
export const lock = (group = 'mua', ms = 600) => locks.set(group, performance.now() + ms);

export function button(label, onClick, { cls = '', icon = null, aria = null, guard = null, disabled = false, title = null } = {}) {
  return h('button', { type: 'button', class: `btn ${cls}`, 'aria-label': aria, title, disabled, on: { click: guard ? once(onClick, guard) : onClick } }, icon && svg(icon), label && h('span', { class: 'btn-t' }, label));
}

/** Vẽ lại một vùng mà không làm rơi tiêu điểm bàn phím: trả về đúng mục cũ (theo data-id), không còn thì về `spare`. */
export function keepFocus(box, paint, spare = 'button:not([disabled])') {
  const had = box.contains(document.activeElement), id = had && document.activeElement.closest('[data-id]')?.dataset.id;
  paint();
  if (!had || box.contains(document.activeElement)) return;
  const at = id && box.querySelector(`[data-id="${id}"]`);
  (at && (at.matches('button') ? at : at.querySelector(spare)) || box.querySelector(spare))?.focus({ preventScroll: true });
}

const FOCUS = 'button:not([disabled]), [href], input, textarea, select, [tabindex]:not([tabindex="-1"])';

/** Lớp phủ giữ tiêu điểm bên trong. Trả { el, close }. */
export function modal(host, content, { cls = '', label = '', onEsc = null, focus = null } = {}) {
  const back = document.activeElement;
  const el = h('div', { class: `modal ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' }, content);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && onEsc) { e.preventDefault(); e.stopPropagation(); onEsc(); }
    if (e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); return; } // giữ phím từ trước khi hộp mở ra
    if (e.key !== 'Tab') return;
    const list = [...el.querySelectorAll(FOCUS)].filter((x) => x.offsetParent !== null);
    if (!list.length) return;
    const i = list.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); list.at(-1).focus(); } else if (!e.shiftKey && i === list.length - 1) { e.preventDefault(); list[0].focus(); }
  });
  host.append(el);
  (focus ? el.querySelector(focus) : el)?.focus({ preventScroll: true });
  return {
    el,
    close() { el.remove(); if (back && back.isConnected) back.focus({ preventScroll: true }); },
  };
}

/** Ô thẻ (tab) theo mẫu ARIA, có phím mũi tên. */
export function tabs(items, current, onPick, label) {
  const bar = h('div', { class: 'tabs', role: 'tablist', 'aria-label': label });
  items.forEach(([id, text]) => bar.append(h('button', { type: 'button', role: 'tab', class: 'tab', 'aria-selected': String(id === current), tabindex: id === current ? '0' : '-1', data: { id }, on: { click: () => onPick(id) } }, text)));
  bar.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const i = items.findIndex(([id]) => id === e.target.dataset.id);
    const next = items[(i + d + items.length) % items.length][0];
    onPick(next);
    requestAnimationFrame(() => document.querySelector(`.tab[data-id="${next}"]`)?.focus());
  });
  return bar;
}

/* ---- Điện thoại cầm dọc: #app được xoay ngang bằng CSS (js/main.js), nên tọa độ chạm và khung phải đổi về hệ của game. ---- */
let turned = 0; // bề ngang màn hình lúc đang xoay, 0 là không xoay
export const setTurn = (w) => { turned = w; };
/** Điểm chạm trong hệ tọa độ của game. */
export const pointOf = (e) => (turned ? { x: e.clientY, y: turned - e.clientX } : { x: e.clientX, y: e.clientY });
/** Khung của một phần tử trong hệ tọa độ của game. */
export function rectOf(el) {
  const r = el.getBoundingClientRect();
  return turned ? { left: r.top, right: r.bottom, top: turned - r.right, bottom: turned - r.left, width: r.height, height: r.width } : r;
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
