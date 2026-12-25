import { INK, C, eye, cheek, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const f = (n) => +n.toFixed(1);
// Khối có bóng: tô tông đậm rồi chồng chính hình đó lệch lên trái, phần thừa ra là bóng.
const vol = (id, d, fill, dark, inner = '', off = '-9 -6', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };
const blink = (t, seed) => { const b = (t / 4.1 + seed * 3.1) % 1; return b > 0.955 ? 1 - 0.9 * Math.sin((b - 0.955) / 0.045 * Math.PI) : 1; };

// Lá bạc hà mép răng cưa: cuống ở gốc tọa độ, ngọn hướng lên, bend uốn ngọn sang bên.
function mint(L, W, n, bend, tooth, pow = 0.72) {
  const cx = (q) => bend * q * q, w = (q) => W * Math.sin(Math.PI * Math.pow(q, pow)), side = (dir) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const j = dir > 0 ? i : n - 1 - i, a = j / n, b = (j + 1) / n, m = (a + b) / 2, last = j === n - 1;
      const peak = `${f(cx(b) + dir * (last ? 0 : w(b) + tooth))} ${f(-L * (b + (last ? 0 : 0.03)))}`, ctl = `${f(cx(m) + dir * (w(m) + tooth * 1.5))} ${f(-L * m)}`;
      const notch = (q) => `${f(cx(q) + dir * Math.max(0, w(q) - tooth * 0.2))} ${f(-L * q)}`;
      d += dir > 0 ? `Q${ctl} ${peak}${last ? '' : `L${notch(b)}`}` : `${last ? '' : `L${peak}`}Q${ctl} ${notch(a)}`;
    }
    return d;
  };
  return `M0 0${side(1)}${side(-1)}Z`;
}
const veins = (L, W, bend, col, sw = 3) => { let d = `M0 ${-L * 0.06}Q${bend * 0.1} ${-L * 0.5} ${f(bend * 0.8)} ${f(-L * 0.88)}`; for (const q of [0.25, 0.45, 0.63]) { const x = bend * q * q, y = -L * q, r = W * 0.62 * Math.sin(Math.PI * Math.pow(q, 0.72)); d += `M${f(x)} ${f(y)}L${f(x + r)} ${f(y - L * 0.11)}M${f(x)} ${f(y)}L${f(x - r)} ${f(y - L * 0.11)}`; } return `<path d="${d}" stroke="${col}" stroke-width="${sw}"/>`; };
const leaf = (id, x, y, rot, L, W, bend, fill, dark, vein, n = 5, tooth = 4) => `<g transform="translate(${x} ${y}) rotate(${rot})">${vol(id, mint(L, W, n, bend, tooth), fill, dark, veins(L, W, bend, vein), rot < 0 ? '-3 -6' : '-6 3')}</g>`;

const HEAD = mint(100, 43, 7, -20, 4.5, 0.62);
const head = (id, fill, dark, vein, extra = '') => `<g transform="translate(61 108)">${vol(id, HEAD, fill, dark, `<path d="M-10 -92Q-6 -76 0 -62M-6 -78L-20 -80M-4 -72L10 -80" stroke="${vein}" stroke-width="3.5"/><path d="M-32 -46C-34 -58 -30 -70 -22 -78" stroke="${C.diep}" stroke-width="5"/>${extra}`)}</g>`;
// Lá Gió Bấc: ngọn bị gió thổi quặt hẳn ra sau.
const HEADB = mint(98, 42, 7, -47, 4.5, 0.6);
const headB = `<g transform="translate(62 108)">${vol('hb', HEADB, C.chamSang, C.cham, `<path d="M-40 -90Q-20 -76 -6 -54M-26 -78L-40 -76M-15 -67L-2 -76" stroke="${C.chamDam}" stroke-width="3.5"/><path d="M-36 -44C-39 -54 -40 -62 -38 -70" stroke="${C.diep}" stroke-width="5"/>`)}</g>`;
const gust = (d, w) => `<path d="${d}" stroke="${INK}" stroke-width="${w + 7}"/><path d="${d}" stroke="${C.diep}" stroke-width="${w}"/>`;
const eyes = (lid) => eye(47, 66, 10.5, { look: [0.6, 0.15], lid: 0.42, tilt: 0.1, lidColor: lid }) + eye(76, 66, 10.5, { look: [0.6, 0.15], lid: 0.42, tilt: -0.1, lidColor: lid });
const cloud = (id, x, y, k, turn = 0) => `<g transform="translate(${x} ${y}) scale(${k} ${Math.abs(k)})">${vol(id, 'M-26 10C-38 8 -36 -8 -25 -8C-26 -22 -6 -27 0 -15C8 -24 26 -18 23 -5C34 -4 33 10 23 11Z', C.diep, C.bang, swirl(-10, -2, 9, { sw: 3.2, turn }), '-4 -5', S4)}</g>`;
const shard = (pts, face) => `<path d="M${pts}Z" fill="${C.diep}" ${S}/><path d="M${face}Z" fill="${C.chamSang}"/>`;

export default {
  id: 'bacha', w: 120, h: 130, anchor: [60, 120], muzzle: [90, 86],
  layers: [
    // Bạc Hà Băng: vương miện băng sau lưng
    { id: 'ice', pivot: [60, 100], when: { branch: 'a' }, svg: shard('24 96L4 62L10 40L28 60', '24 96L18 66L10 40L28 60') + shard('22 70L14 24L26 6L44 40', '22 70L30 36L26 6L44 40') + shard('44 40L56 4L72 12L74 42', '60 46L64 20L56 4L72 12L74 42') + shard('70 44L90 12L104 22L96 68', '84 60L94 34L90 12L104 22L96 68') + shard('92 92L98 56L114 48L116 70', '98 86L106 66L114 48L116 70') },
    // Gió Bấc: bờm mây
    { id: 'windA', pivot: [60, 44], when: { branch: 'b' }, svg: gust('M48 44C60 14 92 2 108 16C118 26 110 42 99 38C91 34 96 24 103 28', 5.5) },
    { id: 'windB', pivot: [80, 84], when: { branch: 'b' }, svg: gust('M78 84C96 90 111 82 111 69C110 58 98 58 99 67', 5) },
    { id: 'legs', pivot: [60, 118], when: { not: { branch: 'b' } }, svg: leaf('ll', 58, 112, -78, 54, 15, 8, C.la, C.laDam, C.laDam) + leaf('lr', 62, 112, 78, 54, 15, -8, C.la, C.laDam, C.laDam) },
    { id: 'head', pivot: [60, 110], when: { not: { minLevel: 3 } }, svg: head('hd', C.bang, C.bangDam, C.bangDam) },
    { id: 'headA', pivot: [60, 110], when: { branch: 'a' }, svg: head('ha', C.bang, C.chamSang, C.cham, `<path d="M-26 -110L-62 -44C-44 -46 -40 -52 -38 -58C-36 -46 -32 -46 -30 -62C-26 -56 -24 -56 -22 -66C-18 -48 -12 -50 -10 -68C-6 -60 -2 -62 0 -70C4 -52 10 -54 12 -66C16 -58 22 -58 26 -60C32 -46 38 -46 44 -48L20 -110Z" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>`) },
    { id: 'headB', pivot: [60, 110], when: { branch: 'b' }, svg: headB },
    { id: 'eyes', parent: 'head', pivot: [61, 66], when: { not: { minLevel: 3 } }, svg: eyes(C.bangDam) },
    { id: 'eyesA', parent: 'headA', pivot: [61, 66], when: { branch: 'a' }, svg: eyes(C.chamSang) + `<path d="M34 56L58 58M88 55L66 58" stroke="${C.diep}" stroke-width="6"/>` },
    { id: 'eyesB', parent: 'headB', pivot: [61, 66], when: { branch: 'b' }, svg: eyes(C.cham) },
    { id: 'cheeks', parent: 'head', pivot: [70, 82], svg: cheek(38, 82, 6) + cheek(88, 80, 5) },
    { id: 'mouth', parent: 'head', pivot: [71, 85], svg: `<ellipse cx="71" cy="85" rx="7" ry="6.5" fill="${INK}"/><path d="M67 88C69 91 74 91 76 87C73 85 69 85 67 88Z" fill="${C.sonSang}"/>` },
    // Khăn quàng đỏ (cấp 2)
    { id: 'tail', parent: 'head', pivot: [38, 100], when: { minLevel: 2, not: { branch: 'b' } }, svg: `<path d="M42 96C30 92 20 96 5 92C9 98 8 104 4 110C18 112 32 112 44 106Z" fill="${C.sonDam}" ${S4}/><path d="M12 95L10 109M20 96L19 110" stroke="${C.hoe}" stroke-width="3"/>` },
    { id: 'scarf', parent: 'head', pivot: [60, 100], when: { minLevel: 2 }, svg: `<path d="M27 92C40 101 78 102 95 90C101 95 101 103 96 107C78 117 42 117 28 107C22 103 22 96 27 92Z" fill="${C.son}" ${S}/><path d="M34 109C50 115 78 115 94 105C97 102 98 98 97 94C90 104 60 110 34 109Z" fill="${C.sonDam}"/><path d="M40 101L38 108M54 104L53 111M70 104L71 111M84 100L87 107" stroke="${C.hoe}" stroke-width="3"/>` },
    { id: 'cloudL', pivot: [28, 108], when: { branch: 'b' }, svg: cloud('cl', 29, 110, 0.72) },
    { id: 'cloudR', pivot: [92, 108], when: { branch: 'b' }, svg: cloud('cr', 92, 111, -0.68) },
  ],
  motion(t, s) {
    const p = t * 1.7 + s.seed * 6.28, w = Math.sin(p), k = s.state === 'attack' ? s.k : 0, off = s.state === 'stunned' ? 1 : 0;
    // Hít sâu ngả ra sau, rồi thổi phù về trước.
    const lean = tw(k, 0, 0, 0.3, -0.17, 0.44, 0.15, 0.66, -0.04, 1, 0), puff = tw(k, 0, 0, 0.3, 1, 0.42, -0.5, 0.7, 0, 1, 0), blow = tw(k, 0, 0, 0.28, -0.55, 0.42, 0.95, 0.72, 0.3, 1, 0);
    const head = { r: 0.03 * w + lean + 0.13 * off, sx: 1 + 0.015 * w + 0.07 * puff, sy: 1 - 0.02 * w + 0.03 * puff - 0.05 * off }, eyes = { sy: off ? 0.35 : blink(t, s.seed) * (1 - 0.35 * Math.max(0, blow)) };
    const drift = Math.sin(t * 1.3 + s.seed * 5);
    return {
      head, headA: head, headB: head, eyes, eyesA: eyes, eyesB: eyes,
      cheeks: { sx: 1 + 0.35 * Math.max(0, puff), sy: 1 + 0.35 * Math.max(0, puff) },
      mouth: { sx: 0.8 + 0.7 * blow, sy: 0.8 + 0.75 * blow, dx: 4 * Math.max(0, blow), dy: 0.6 * w },
      legs: { sx: 1 + 0.02 * w - 0.05 * puff, r: 0.012 * w },
      tail: { r: 0.12 * Math.sin(t * 4.2 + s.seed * 7) - lean * 1.6, sy: 1 + 0.08 * Math.sin(t * 6) },
      ice: { sx: 1 + 0.012 * w + 0.07 * blow, sy: 1 + 0.012 * w + 0.07 * blow },
      windA: { r: 0.05 * Math.sin(t * 2.6 + s.seed * 4) + lean * 0.8, sx: 1 + 0.05 * Math.sin(t * 3.1) + 0.1 * blow }, windB: { r: 0.09 * Math.sin(t * 2.2 + s.seed * 4) + lean * 0.9, sx: 1 + 0.05 * Math.sin(t * 2.7 + 1) },
      cloudL: { dx: -3 * drift - 4 * puff, dy: 1.6 * Math.sin(t * 2.1) }, cloudR: { dx: 3 * drift + 5 * Math.max(0, blow), dy: 1.6 * Math.sin(t * 2.1 + 2) },
    };
  },
};
