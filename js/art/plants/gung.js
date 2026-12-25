import { INK, C, eye, cheek, comb, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const f = (n) => +n.toFixed(1);
const vol = (id, d, fill, dark, inner = '', off = '-8 -7', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };

// Củ gừng nhiều mấu: đầu, hai tay giơ, hai chân.
const BODY = 'M44 58C36 56 34 44 40 36C46 27 62 25 71 32C79 38 79 50 74 56C82 58 88 56 92 50C90 42 94 34 102 34C111 34 115 43 112 52C109 62 100 70 92 74C94 84 92 92 88 98C94 102 95 112 88 117C80 121 70 118 66 111C62 112 56 112 52 111C48 118 38 122 31 117C24 112 26 101 32 97C27 90 26 82 28 74C19 72 9 64 7 54C5 44 10 36 18 36C26 36 30 44 28 51C32 56 38 59 44 58Z';
const rings = (col) => `<path d="M40 44C46 48 52 49 58 49M30 88C32 92 36 95 40 96M84 88C82 92 80 94 77 96M10 60C15 60 20 56 22 52M110 58C105 58 100 55 98 51M34 106C37 108 41 108 45 106M75 107C78 109 82 109 85 107" stroke="${col}" stroke-width="3.4"/>`;
const cut = (x, y, rot, fill) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="8.5" ry="6" fill="${fill}" ${S4}/><ellipse rx="3.8" ry="2.2" stroke="${C.hoeDam}" stroke-width="2.4"/></g>`;
const cuts = (fill) => cut(16, 40, -28, fill) + cut(104, 38, 26, fill);
const shine = `<path d="M44 40C46 36 50 33 55 32M34 78C33 74 34 70 36 67" stroke="${C.diep}" stroke-width="5"/>`;
// Vầng lửa kiểu hào quang tượng: các lưỡi lửa chạy quanh vòng tròn.
function blaze(cx, cy, r, n, len, bend = 0.3) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, P = (q, e) => `${f(cx + Math.cos(q) * (r + e))} ${f(cy + Math.sin(q) * (r + e))}`, u = b - a;
    d += `${i ? '' : `M${P(a, 0)}`}C${P(a - u * 0.08, len * 0.42)} ${P(a + u * (0.28 + bend * 0.4), len * 0.5)} ${P(a + u * (0.5 + bend), len)}C${P(a + u * (0.62 + bend * 0.5), len * 0.55)} ${P(b + u * 0.02, len * 0.4)} ${P(b, 0)}`;
  }
  return d + 'Z';
}
const wave = (x, y, h, col) => `<path d="M${x} ${y}C${x - 6} ${f(y - h * 0.22)} ${x + 6} ${f(y - h * 0.42)} ${x} ${f(y - h * 0.64)}C${x - 4} ${f(y - h * 0.78)} ${x - 2} ${f(y - h * 0.92)} ${x + 1} ${y - h}" stroke="${col}" stroke-width="4.6"/>`;
const blade = (x, y, rot, L, w, fill, vein) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C${f(L * 0.25)} ${-w} ${f(L * 0.7)} ${-w} ${L} 0C${f(L * 0.7)} ${f(w * 0.7)} ${f(L * 0.25)} ${f(w * 0.7)} 0 0Z" fill="${fill}" ${S4}/><path d="M${f(L * 0.15)} 0H${f(L * 0.7)}" stroke="${vein}" stroke-width="3"/></g>`;
const happy = `<path d="M40 74C43 67 51 67 54 74M67 74C70 67 78 67 81 74" stroke="${INK}" stroke-width="5"/>`;

const base = { not: { minLevel: 3 } }, A = { branch: 'a' }, B = { branch: 'b' };
export default {
  id: 'gung', w: 120, h: 130, anchor: [60, 120], muzzle: [60, 60],
  layers: [
    // Hơi ấm tỏa ra
    { id: 'glow', pivot: [60, 70], when: { not: { minLevel: 2 } }, svg: `<circle cx="60" cy="70" r="46" fill="${C.hoeSang}" opacity=".42"/>${comb(60, 70, 57, 0.13, 6.15, 18, 7, { color: C.hoeSang, sw: 5 })}` },
    { id: 'blaze', pivot: [60, 70], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="${blaze(60, 67, 40, 13, 16.5)}" fill="${C.hoe}" ${S4}/><circle cx="60" cy="67" r="38" fill="${C.hoeSang}"/>` },
    { id: 'blazeA', pivot: [60, 70], when: A, svg: `<path d="${blaze(60, 67, 38, 11, 19, 0.3)}" fill="${C.sonSang}" ${S4}/><path d="${blaze(60, 67, 33, 11, 15, 0.3)}" fill="${C.hoe}"/>` },
    { id: 'windRing', pivot: [60, 66], when: B, svg: `<circle cx="60" cy="66" r="47" fill="${C.laSang}" opacity=".32"/>${[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + 0.55, x = 60 + Math.cos(a) * 45, y = 66 + Math.sin(a) * 45; return swirl(f(x), f(y), 10, { sw: 9, turn: a + 1.6 }) + swirl(f(x), f(y), 10, { sw: 4, turn: a + 1.6, color: C.bang }); }).join('')}` },
    { id: 'leaves', pivot: [56, 34], when: { not: A }, svg: `${blade(56, 34, -128, 32, 7, C.la, C.laDam)}${blade(58, 34, -52, 32, 7, C.la, C.laDam)}${blade(57, 35, -92, 32, 7, C.laSang, C.laDam)}` },
    // Gừng Gió: bông hoa đỏ hình nón nhiều vảy
    { id: 'cone', pivot: [57, 34], when: B, svg: `${blade(54, 36, -152, 44, 8, C.la, C.laDam)}${blade(62, 36, -28, 44, 8, C.la, C.laDam)}<path d="M44 34C38 21 46 8 57 5C69 8 77 21 71 34Q57 41 44 34Z" fill="${C.son}" ${S4}/><path d="M42 26C47 32 53 31 57 25C61 31 68 32 73 26M44 16C48 21 54 20 57 14C61 20 67 21 71 16" ${s}/><path d="M50 12C48 14 47 15 47 17" stroke="${C.hongSang}" stroke-width="3.4"/>` },
    { id: 'steam', pivot: [60, 30], when: base, svg: wave(17, 29, 22, C.sonSang) + wave(29, 24, 14, C.sonSang) + wave(103, 27, 22, C.sonSang) + wave(91, 23, 14, C.sonSang) },
    { id: 'hair', pivot: [57, 40], when: A, svg: `<path d="M38 42C30 30 36 20 42 16C42 22 45 24 48 24C46 13 54 8 60 4.5C60 13 68 15 68 24C72 24 74 20 74 16C82 24 82 34 76 42Z" fill="${C.hoe}" ${S4}/><path d="M48 40C46 32 52 28 56 20C60 28 66 30 65 40Z" fill="${C.diep}"/>` },
    { id: 'body', pivot: [60, 118], when: base, svg: vol('g1', BODY, C.datSang, C.dat, rings(C.datDam) + shine) + cuts(C.hoeSang) },
    { id: 'bodyA', pivot: [60, 118], when: A, svg: vol('g2', BODY, C.sonSang, C.son, rings(C.sonDam) + shine) + cuts(C.hoeSang) },
    { id: 'bodyB', pivot: [60, 118], when: B, svg: vol('g3', BODY, C.hoeSang, C.hoe, rings(C.hoeDam) + shine) + cuts(C.diep) },
    { id: 'eyes', parent: 'body', pivot: [60, 74], when: base, svg: happy },
    { id: 'eyesB', parent: 'bodyB', pivot: [60, 74], when: B, svg: happy },
    { id: 'eyesA', parent: 'bodyA', pivot: [60, 73], when: A, svg: `${eye(47, 73, 9.5, { look: [0.45, 0.1], lid: 0.26, tilt: 0.3, lidColor: C.son })}${eye(74, 73, 9.5, { look: [0.45, 0.1], lid: 0.26, tilt: -0.3, lidColor: C.son })}<path d="M35 60L54 66M86 60L67 66" stroke="${INK}" stroke-width="6.5"/>` },
    { id: 'mouth', parent: 'body', pivot: [60, 88], when: { not: A }, svg: `${cheek(37, 85, 6.5)}${cheek(83, 85, 6.5)}<path d="M49 83C54 86 67 86 72 83C73 94 67 100 60.5 100C54 100 48 94 49 83Z" fill="${C.sonDam}" ${s}/><path d="M54 95C57 91 64 91 67 95C65 98.5 63 99 60.5 99C58 99 56 98.5 54 95Z" fill="${C.hong}"/>` },
    { id: 'mouthA', parent: 'bodyA', pivot: [60, 92], when: A, svg: `${cheek(35, 86, 5, C.hongSang)}${cheek(86, 86, 5, C.hongSang)}<path d="M44 86C54 91 68 90 77 85C79 99 70 105 60 105C50 105 43 98 44 86Z" fill="${INK}" ${s}/><path d="M50 100C53 93 57 97 60 92C64 97 67 94 71 98C68 103 64 104 60 104C56 104 53 103 50 100Z" fill="${C.hoe}"/><path d="M48 87.5L51 93L56 89ZM66 89L70 93L74 87Z" fill="${C.diep}"/>` },
    // Khăn rằn (cấp 2)
    { id: 'scarf', parent: 'body', pivot: [58, 57], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="M40 53Q58 62 77 52V60Q58 70 40 61Z" fill="${C.son}" ${S4}/><path d="M74 55C82 54 88 58 91 65L82 69C80 65 77 62 73 61Z" fill="${C.sonDam}" ${S4}/><path d="M48 58V64M58 60V66" stroke="${C.diep}" stroke-width="2.6"/>` },
  ],
  motion(t, s) {
    const p = t * 1.9 + s.seed * 6.28, w = Math.sin(p), k = s.state === 'attack' ? s.k : 0, off = s.state === 'stunned' ? 1 : 0;
    // Lắc lư ủ ấm; khi truyền sức thì thu mình rồi bung ra.
    const burst = tw(k, 0, 0, 0.25, -0.5, 0.45, 1, 0.72, 0.25, 1, 0), beat = Math.pow(Math.max(0, Math.sin(t * 2.4 + s.seed * 5)), 3);
    const body = { r: 0.045 * Math.sin(p * 0.8) + 0.08 * off, sx: 1 + 0.015 * w - 0.05 * burst, sy: 1 - 0.02 * w + 0.09 * burst - 0.05 * off, dy: -1.5 * Math.max(0, burst) };
    const halo = 1 + 0.03 * w + 0.05 * beat + 0.13 * burst, top = { r: 0.05 * Math.sin(p * 0.8 - 0.9) + 0.18 * off, dx: 60 * body.r, dy: 1 * w - 5 * burst };
    return {
      body, bodyA: body, bodyB: body, leaves: { ...top, sy: 1 + 0.1 * burst }, cone: { ...top, sx: 1 + 0.04 * burst }, hair: { ...top, sy: 1 + 0.08 * Math.sin(t * 11) + 0.05 * Math.sin(t * 17) + 0.22 * Math.max(0, burst), sx: 1 + 0.03 * Math.sin(t * 8) },
      eyes: { dy: 0.7 * w, sy: off ? 0.5 : 1 + 0.15 * burst }, eyesB: { dy: 0.7 * w }, eyesA: { dy: 0.7 * w, sy: off ? 0.35 : 1 }, mouth: { sy: (off ? 0.4 : 0.9) + 0.06 * w + 0.25 * burst }, mouthA: { sy: 0.92 + 0.08 * Math.sin(t * 9) + 0.2 * burst },
      glow: { sx: halo, sy: halo, r: t * 0.25, o: off ? 0.3 : 0.8 + 0.2 * w }, blaze: { sx: halo * 0.985, sy: halo * 0.985, r: -t * 0.3, o: off ? 0.5 : 1 }, blazeA: { sx: halo + 0.02 * Math.sin(t * 9), sy: halo + 0.03 * Math.sin(t * 11), r: t * 0.55, o: off ? 0.5 : 1 }, windRing: { sx: halo, sy: halo, r: t * 0.8, o: off ? 0.4 : 1 },
      steam: { dy: -3 * w - 6 * Math.max(0, burst), sx: 1 + 0.03 * Math.sin(t * 3), sy: 1 + 0.1 * Math.sin(t * 2.6), o: off ? 0 : 0.8 + 0.2 * Math.sin(t * 2.2) }, scarf: { r: 0.02 * Math.sin(p - 0.5) },
    };
  },
};
