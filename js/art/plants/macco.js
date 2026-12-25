import { INK, C, eye } from '../ink.js';
const s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const f = (n) => +n.toFixed(1), RAD = Math.PI / 180;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };
const blink = (t, seed) => { const b = (t / 3.1 + seed * 3.1) % 1; return b > 0.94 ? 1 - 0.9 * Math.sin((b - 0.94) / 0.06 * Math.PI) : 1; };

// Lá kép lông chim: gân chạy dọc trục x, các cặp lá chét xếp hai bên.
function frond(x, y, rot, L, w, lit, dark, rib = C.hongDam, n = 4) {
  let up = '', lo = '';
  for (let i = 0; i < n; i++) {
    const px = L * (0.18 + (0.57 * i) / (n - 1)), h = w * (0.72 + 0.42 * Math.sin(Math.PI * (0.2 + (0.75 * i) / (n - 1)))), b = (L * 0.76) / n;
    const one = (q) => `M${f(px - b * 0.42)} 0C${f(px - b * 0.7)} ${f(-q * h * 0.7)} ${f(px + b * 0.05)} ${f(-q * h * 1.15)} ${f(px + b * 0.62)} ${f(-q * h)}C${f(px + b * 1.02)} ${f(-q * h * 0.7)} ${f(px + b * 0.7)} ${f(-q * h * 0.2)} ${f(px + b * 0.45)} 0Z`;
    up += one(1); lo += one(-1);
  }
  const tip = `M${f(L * 0.8)} 0C${f(L * 0.82)} ${f(-w * 0.72)} ${f(L * 1.02)} ${f(-w * 0.72)} ${f(L * 1.13)} 0C${f(L * 1.02)} ${f(w * 0.72)} ${f(L * 0.82)} ${f(w * 0.72)} ${f(L * 0.8)} 0Z`;
  const flip = Math.abs(rot) > 90 ? ' scale(1 -1)' : '';
  return `<g transform="translate(${x} ${y}) rotate(${rot})${flip}"><path d="${lo}" fill="${dark}" stroke="${INK}" stroke-width="3"/><path d="${up}${tip}" fill="${lit}" stroke="${INK}" stroke-width="3"/><path d="M0 0H${f(L * 0.9)}" stroke="${INK}" stroke-width="6"/><path d="M0 0H${f(L * 0.9)}" stroke="${rib}" stroke-width="2.4"/></g>`;
}
// Bông trinh nữ: quả cầu tơ.
function puff(id, cx, cy, r, n, len, fill, dark, tip) {
  let d = '', hair = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, m = (a + b) / 2, P = (q, e) => `${f(cx + Math.cos(q) * (r + e))} ${f(cy + Math.sin(q) * (r + e))}`;
    d += `${i ? '' : `M${P(a, 0)}`}Q${P(a * 0.6 + b * 0.4, len)} ${P(m, len)}Q${P(a * 0.4 + b * 0.6, len)} ${P(b, 0)}`;
    hair += `M${P(m, len * 0.4)}L${P(m, -r * 0.18)}`;
  }
  d += 'Z';
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><circle cx="${f(cx - r * 0.24)}" cy="${f(cy - r * 0.24)}" r="${f(r * 1.12)}" fill="${fill}"/><path d="${hair}" stroke="${tip}" stroke-width="2.6"/></g><path d="${d}" ${S4}/>`;
}
const thorn = (x, y, rot, k, col) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${k})" d="M-5 1C-3 -4 0 -8 1 -13C4 -8 5 -4 5 1Z" fill="${col}" stroke="${INK}" stroke-width="${f(3.4 / k)}"/>`;
const eyes = (look, lid, tilt, lidColor) => eye(51, 87, 7.6, { look, lid, tilt, lidColor, sw: 3 }) + eye(69, 87, 7.6, { look, lid, tilt: -tilt, lidColor, sw: 3 });
const blush = (col) => `<ellipse cx="43" cy="97" rx="5" ry="3.8" fill="${col}"/><ellipse cx="77" cy="97" rx="5" ry="3.8" fill="${col}"/>`;

// Mỗi lá: [id, gốc x, y, góc, dài, rộng]; gốc gập được quanh gân nhờ một lớp cha rỗng (xem motion).
const LV = [['bl', 52, 104, -146, 45, 14.5], ['br', 68, 104, -34, 45, 14.5], ['fl', 52, 109, 179, 43, 12], ['fr', 68, 109, 1, 43, 12]];
const leaves = (ids, tag, lit, dark, when, rib) => LV.filter((l) => ids.includes(l[0])).map(([id, x, y, a, L, w]) => ({ id: id + tag, parent: `${id}f`, pivot: [x, y], when, svg: frond(x, y, a, L, w, lit, dark, rib) }));
const base = { not: { minLevel: 3 } }, A = { branch: 'a' }, B = { branch: 'b' };

export default {
  id: 'macco', w: 120, h: 130, anchor: [60, 120], muzzle: [60, 84],
  layers: [
    ...LV.map(([id, x, y]) => ({ id: `${id}f`, pivot: [x, y], svg: '' })),
    ...leaves(['bl', 'br'], '', C.laSang, C.la, { not: B }), ...leaves(['bl', 'br'], 'B', C.la, C.laDam, B, C.son),
    // Gai Máu: cành gai cong vòng
    { id: 'briar', pivot: [60, 112], when: B, svg: `<g transform="translate(60 112) scale(1 .9) translate(-60 -112)"><path d="M56 112C40 112 22 100 20 82C19 74 24 69 30 70M64 112C80 112 98 100 100 82C101 74 96 69 90 70" stroke="${INK}" stroke-width="11"/><path d="M56 112C40 112 22 100 20 82C19 74 24 69 30 70M64 112C80 112 98 100 100 82C101 74 96 69 90 70" stroke="${C.sonDam}" stroke-width="5"/>${thorn(17, 84, -80, 1.05, C.sonSang)}${thorn(26, 100, -130, 1, C.sonSang)}${thorn(25, 70, -20, 1, C.sonSang)}${thorn(103, 84, 80, 1.05, C.sonSang)}${thorn(94, 100, 130, 1, C.sonSang)}${thorn(95, 70, 20, 1, C.sonSang)}</g>` },
    ...leaves(['fl', 'fr'], '', C.laSang, C.la, base), ...leaves(['fl', 'fr'], 'B', C.la, C.laDam, B, C.son),
    // Cấp 2: thêm nụ và gai vàng
    { id: 'buds', pivot: [60, 112], when: { minLevel: 2, not: { branch: 'b' } }, svg: `<path d="M48 110C34 104 26 94 25 84M72 110C86 104 94 94 95 84" stroke="${INK}" stroke-width="9"/><path d="M48 110C34 104 26 94 25 84M72 110C86 104 94 94 95 84" stroke="${C.hongDam}" stroke-width="3.6"/>${thorn(29, 99, -120, 0.85, C.hoeSang)}${thorn(39, 107, -145, 0.85, C.hoeSang)}${thorn(91, 99, 120, 0.85, C.hoeSang)}${thorn(81, 107, 145, 0.85, C.hoeSang)}${puff('p2', 25, 76, 8.5, 10, 4, C.hongSang, C.hong, C.hongDam)}${puff('p3', 95, 76, 8.5, 10, 4, C.hongSang, C.hong, C.hongDam)}` },
    { id: 'ball', pivot: [60, 110], when: base, svg: puff('p1', 60, 90, 19.5, 17, 6, C.hong, C.hongDam, C.hongSang) },
    { id: 'ballA', pivot: [60, 110], when: A, svg: puff('pa', 60, 90, 19.5, 17, 6, C.hongSang, C.hong, C.hongDam) },
    { id: 'ballB', pivot: [60, 110], when: B, svg: puff('pb', 60, 90, 19.5, 13, 8, C.son, C.sonDam, C.sonSang) },
    { id: 'eyes', parent: 'ball', pivot: [60, 88], when: base, svg: eyes([0.5, -0.55], 0.12, -0.3, C.hong) },
    { id: 'eyesA', parent: 'ballA', pivot: [60, 88], when: A, svg: `<path d="M44 86C48 92 55 92 58 86M62 86C65 92 72 92 76 86" ${S4}/><path d="M45 90L41 93M75 90L79 93M51 92L50 96M69 92L70 96" ${s}/>` },
    { id: 'eyesB', parent: 'ballB', pivot: [60, 88], when: B, svg: eyes([0.6, 0.1], 0.42, 0.45, C.sonDam) },
    { id: 'mouth', parent: 'ball', pivot: [60, 101], when: base, svg: `${blush(C.sonSang)}<path d="M55 101C57 99 58 103 60 101C62 99 63 103 65 101" ${s}/>` },
    { id: 'mouthA', parent: 'ballA', pivot: [60, 101], when: A, svg: `${blush(C.sonSang)}<path d="M57 102C58 105 62 105 63 102" ${s}/>` },
    { id: 'mouthB', parent: 'ballB', pivot: [60, 101], when: B, svg: `<path d="M50 99C56 104 66 104 71 97C69 107 54 109 50 99Z" fill="${C.diep}" ${s}/><path d="M56 102V105M63 102V105" ${s}/>` },
    // Khép Lá: hai lá lớn phía trước như đôi tay che mặt
    { id: 'hLf', pivot: [40, 114], when: A, svg: '' }, { id: 'hL', parent: 'hLf', pivot: [40, 114], when: A, svg: frond(43, 114, -140, 40, 14, C.timSang, C.tim, C.hoeSang) },
    { id: 'hRf', pivot: [80, 114], when: A, svg: '' }, { id: 'hR', parent: 'hRf', pivot: [80, 114], when: A, svg: frond(77, 114, -40, 40, 14, C.timSang, C.tim, C.hoeSang) },
  ],
  motion(t, s) {
    const p = t * 1.6 + s.seed * 6.28, w = Math.sin(p), atk = s.state === 'attack', k = atk ? s.k : 0, off = s.state === 'stunned' ? 1 : 0;
    // Giật mình xòe ra một nhịp rồi khép sập lá, hé dần trở lại.
    const fold = tw(k, 0, 0, 0.16, -0.16, 0.42, 0.74, 0.66, 0.7, 1, 0) + 0.45 * off, hop = tw(k, 0, 0, 0.16, 0.12, 0.42, -0.16, 0.6, 0.05, 1, 0), hug = tw(k, 0, 0, 0.16, -0.1, 0.42, 1, 0.68, 0.9, 1, 0);
    const out = {}, tags = ['', 'B'];
    LV.forEach(([id, , , a], i) => {
      const dir = Math.cos(a * RAD) > 0 ? -1 : 1, sway = 0.045 * Math.sin(p - i * 1.1) + dir * (tw(k, 0, 0, 0.16, -0.08, 0.42, 0.3, 0.68, 0.24, 1, 0));
      // Muốn bóp dẹt theo hướng vuông góc với gân: xoay cha tới góc lá, co trục y, rồi xoay con ngược lại.
      const pf = { r: a * RAD + sway, sy: 1 - fold + 0.03 * Math.sin(p * 1.3 + i) }, pc = { r: -a * RAD };
      out[id + 'f'] = pf;
      for (const g of tags) out[id + g] = pc;
    });
    const ball = { sy: 1 + 0.025 * w + hop, sx: 1 - 0.02 * w - hop * 0.8, r: 0.025 * Math.sin(p * 0.7), dy: -1 * w + 6 * Math.max(0, fold) }, sh = (a, dir) => [{ r: a * RAD + dir * (0.03 * w + 0.72 * hug), sy: 1 - fold * 0.5, sx: 1 + 0.12 * Math.max(0, hug) }, { r: -a * RAD }];
    [out.hLf, out.hL] = sh(-140, 1); [out.hRf, out.hR] = sh(-40, -1);
    const look = { sy: off ? 0.3 : blink(t, s.seed) * (1 - 0.75 * Math.max(0, fold)), dx: 1.6 * Math.sin(t * 0.8 + s.seed * 5) };
    return { ...out, ball, ballA: ball, ballB: ball, eyes: look, eyesA: { dy: -0.5 * w }, eyesB: { ...look, sy: off ? 0.3 : blink(t, s.seed) }, mouth: { dx: 0.8 * Math.sin(t * 0.8 + s.seed * 5), sx: 1 + 0.4 * Math.max(0, fold) }, mouthB: { sx: 1 + 0.15 * Math.max(0, fold), sy: 1 + 0.2 * Math.max(0, fold) },
      buds: { r: 0.03 * Math.sin(p - 1), sy: 1 + hop * 0.8 }, briar: { sx: 1 + 0.015 * w - 0.12 * Math.max(0, hug), sy: 1 + 0.02 * w + 0.1 * Math.max(0, hug) } };
  },
};
