// Nét chung của ba con vật nuôi. Khung 130 × 120, chân đất (62, 112), nhìn sang phải.
import { INK, C, swirl } from '../ink.js';
export const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
export const vol = (id, d, base, dark, inner = '', dx = -6, dy = -7) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
export const paw = (x, col) => `<path d="M${x - 6} 88V104C${x - 7} 108 ${x - 6} 112 ${x - 2} 112H${x + 10}C${x + 15} 112 ${x + 14} 104 ${x + 7} 103V88Z" fill="${col}" stroke="${INK}" stroke-width="4"/>`;
export { INK, C, swirl };
/** Chạy bốn chân; đứng yên thì chỉ thở và vẫy đuôi. */
export function trot(t, q, { wag = 0.25, speed = 15 } = {}) {
  const ph = q.seed * 6.28;
  if (q.state === 'walk') {
    const p = t * speed + ph, g = Math.sin(p), hop = Math.max(0, Math.sin(p + 0.6)), F = (o) => ({ r: 0.7 * Math.sin(p + o), dy: -5 * Math.max(0, Math.cos(p + o)) - 3 * hop });
    return { body: { dy: -6 * hop, r: 0.06 * Math.cos(p), sx: 1 + 0.05 * g }, head: { dy: -5 * hop + 2 * g, r: 0.05 * g }, tail: { r: 0.25 * Math.sin(p), dy: -5 * hop }, ear: { r: -0.3 + 0.25 * Math.sin(p - 1) }, f1: F(0), f2: F(0.7), f3: F(2.9), f4: F(3.6) };
  }
  if (q.state === 'attack') {
    const b = Math.sin(Math.min(1, q.k) * Math.PI);
    return { body: { dx: 5 * b, r: -0.12 * b }, head: { dx: 13 * b, dy: -3 * b, r: 0.12 * b }, jaw: { r: 0.35 * b }, tail: { r: -0.4 * b }, ear: { r: -0.4 * b }, arm: { r: -1.1 * b, dx: 8 * b }, f1: { dx: 4 * b }, f2: { dx: 4 * b } };
  }
  const w = Math.sin(t * 2.2 + ph);
  return { body: { sy: 1 + 0.018 * w }, head: { dy: 1.2 * w, r: 0.03 * Math.sin(t * 1.1 + ph) }, tail: { r: wag * Math.sin(t * 7 + ph) }, ear: { r: 0.06 * w } };
}
