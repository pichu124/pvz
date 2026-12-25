// Nhân vật trong giao diện HTML. Khác spriteSVG ở chỗ áp cả dáng đứng (motion), cử động được,
// và in được bản "nét trước, màu sau": khóa thì chỉ thấy nét mực, mở rồi mới lên màu.
import { PLANT_ART, ENEMY_ART, ITEM_ART, PET_ART } from '../art/index.js';
import { dress, wearSprite } from '../art/wear.js';
import { layerOn } from '../render/sprites.js';
import { INK, C } from '../art/ink.js';

export { PLANT_ART, ENEMY_ART, ITEM_ART, PET_ART };

let uid = 0, calm = false;
export const setCalm = (v) => { calm = v; };
const full = (s) => ({ state: 'idle', k: 0, level: 1, branch: null, flags: {}, seed: 0, ...s });
const r2 = (v) => Math.round(v * 100) / 100;

function matrix(sprite, layer, pose) {
  const p = pose[layer.id];
  if (!p) return '';
  const [cx, cy] = layer.pivot || sprite.anchor, { r = 0, dx = 0, dy = 0, sx = 1, sy = 1 } = p;
  return `translate(${r2(cx + dx)} ${r2(cy + dy)}) rotate(${r2(r * 57.296)}) scale(${r2(sx)} ${r2(sy)}) translate(${-cx} ${-cy}) `;
}
function chain(sprite, byId, layer, pose) {
  return (layer.parent && byId[layer.parent] ? chain(sprite, byId, byId[layer.parent], pose) : '') + matrix(sprite, layer, pose);
}
const paper = (body) => body.replace(/(fill|stroke)="(#[0-9a-fA-F]{3,8})"/g, (m, a, c) => (c.toLowerCase() === INK ? m : `${a}="${C.giay}"`));

/**
 * o: { live, line, cls, t, label, crop: [x, y, w, h] }
 * live: tự cử động; line: chỉ in nét, chưa lên màu.
 */
export function figure(sprite, s = {}, o = {}) {
  const box = document.createElement('span');
  box.className = `fig ${o.cls || ''}`;
  if (o.label) { box.setAttribute('role', 'img'); box.setAttribute('aria-label', o.label); }
  if (!sprite) return box;
  const st = full(s), pre = `f${++uid}-`, t = o.t ?? 0.4;
  const pose = (sprite.motion && sprite.motion(t, st)) || {};
  const byId = Object.fromEntries(sprite.layers.map((l) => [l.id, l]));
  const on = sprite.layers.filter((l) => layerOn(l.when, st));
  let body = on.map((l) => `<g data-l="${l.id}" transform="${chain(sprite, byId, l, pose)}" opacity="${r2(pose[l.id]?.o ?? 1)}">${l.svg}</g>`).join('')
    .replace(/id="([^"]+)"/g, (_, id) => `id="${pre}${id}"`).replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${pre}${id})`);
  if (o.line) body = paper(body);
  const v = o.crop || [0, 0, sprite.w, sprite.h];
  box.innerHTML = `<svg viewBox="${v.join(' ')}" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;
  if (o.live && sprite.motion) {
    const gs = [...box.querySelectorAll('[data-l]')].map((g) => [g, byId[g.dataset.l]]);
    live.add({ box, sprite, st: { ...st, seed: Math.random() }, byId, gs, t0: Math.random() * 5, act: o.act });
    tick();
  }
  return box;
}

const live = new Set();
let raf = 0, lastT = 0;
function tick() { if (!raf) raf = requestAnimationFrame(run); }
function run(now) {
  raf = 0;
  for (const f of live) if (!f.box.isConnected && f.seen) live.delete(f); else if (f.box.isConnected) f.seen = true;
  if (!live.size) return;
  tick();
  if (calm || document.hidden || now - lastT < 30) return;
  lastT = now;
  for (const f of live) {
    if (!f.box.isConnected) continue;
    const t = f.t0 + now / 1000;
    let st = f.st;
    // Thỉnh thoảng đánh một nhịp cho sống động.
    if (f.act) { const k = (t % f.act.every) / f.act.dur; if (k < 1) st = { ...st, state: f.act.state, k }; }
    const pose = f.sprite.motion(t, st) || {};
    for (const [g, l] of f.gs) { g.setAttribute('transform', chain(f.sprite, f.byId, l, pose)); g.setAttribute('opacity', r2(pose[l.id]?.o ?? 1)); }
  }
}

export const plantFig = (id, s, o) => figure(dress(PLANT_ART[id], o?.wear), s, o);
export const wearFig = (id, o) => figure(wearSprite(id), {}, o);
export const enemyFig = (id, s, o) => figure(ENEMY_ART[id], { state: 'walk', flags: { shield: true }, ...s }, o);
export const petFig = (id, s, o) => figure(PET_ART[id], s, o);
export const itemFig = (id, o) => figure(ITEM_ART[id], {}, { t: 0, ...o }); // t = 0: đồng xu đang quay mặt chính

/* In từng bản màu lên bản nét, theo thứ tự thợ in: vàng, đỏ, xanh lá, xanh chàm, còn lại. */
function plate(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  if (hi - lo < 40) return 4;
  let hue = hi === r ? ((g - b) / (hi - lo)) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4;
  hue = (hue * 60 + 360) % 360;
  return hue < 24 || hue > 330 ? 1 : hue < 64 ? 0 : hue < 160 ? 2 : hue < 250 ? 3 : 4;
}
export async function printPlates(box, { gap = 260, onPlate } = {}) {
  const jobs = [[], [], [], [], []];
  for (const el of box.querySelectorAll('[fill],[stroke]')) for (const a of ['fill', 'stroke']) {
    const c = el.getAttribute(a);
    if (!/^#/.test(c || '') || c.toLowerCase() === INK) continue;
    jobs[plate(c)].push([el, a, c]);
    el.setAttribute(a, C.giay);
  }
  for (const [i, job] of jobs.entries()) {
    if (!job.length) continue;
    await new Promise((r) => setTimeout(r, calm ? 0 : gap));
    if (!box.isConnected) return;
    for (const [el, a, c] of job) el.setAttribute(a, c);
    onPlate?.(i);
    if (!calm) box.animate([{ transform: 'translate(3px,4px) scale(1.05)' }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,1.6,.4,1)' });
  }
}
