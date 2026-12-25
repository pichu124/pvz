import { INK, C, eye, cheek } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const vol = (id, d, fill, dark, inner = '', off = '-9 -7', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };
const blink = (t, seed) => { const b = (t / 3.6 + seed * 3.1) % 1; return b > 0.955 ? 1 - 0.9 * Math.sin((b - 0.955) / 0.045 * Math.PI) : 1; };

// Mình trái khóm: bầu tròn, mắt khóm là lưới quả trám có chấm ở giữa.
const BODY = 'M57 38C80 38 95 54 96 78C97 102 82 118 57 118C32 118 17 102 18 78C19 54 34 38 57 38Z';
const net = (col, dot) => {
  let a = '', b = '', d = '';
  for (let i = -4; i < 9; i++) { a += `M${i * 18 - 10} 34L${i * 18 + 60} 124`; b += `M${i * 18 + 60} 34L${i * 18 - 10} 124`; }
  for (let r = 0; r < 5; r++) for (let q = 0; q < 6; q++) d += `M${7 + q * 18 + (r % 2) * 9} ${45.5 + r * 17.5}h.1`;
  return `<path d="${a}${b}" stroke="${col}" stroke-width="2.6"/><path d="${d}" stroke="${dot}" stroke-width="5"/>`;
};
const blade = (rot, L, w, fill, vein) => `<g transform="rotate(${rot} 57 42)"><path d="M${57 - w} 44C${57 - w * 1.3} ${42 - L * 0.55} 54 ${42 - L * 0.8} 57 ${42 - L}C60 ${42 - L * 0.8} ${57 + w * 1.3} ${42 - L * 0.55} ${57 + w} 44Z" fill="${fill}" ${S4}/><path d="M57 ${40 - L * 0.12}V${42 - L * 0.62}" stroke="${vein}" stroke-width="3"/></g>`;
const foot = (x, y, rot, L) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C${L * 0.2} -13 ${L * 0.7} -11 ${L} 0C${L * 0.7} 7 ${L * 0.2} 8 0 0Z" fill="${C.la}" ${S}/><path d="M${L * 0.18} -1H${L * 0.7}" stroke="${C.laDam}" stroke-width="3"/></g>`;

const A = { branch: 'a' }, B = { branch: 'b' };
export default {
  id: 'khom', w: 120, h: 130, anchor: [60, 120], muzzle: [100, 74],
  layers: [
    { id: 'leafB', parent: 'body', pivot: [57, 42], svg: blade(-52, 34, 7, C.laDam, C.la) + blade(52, 34, 7, C.laDam, C.la) + blade(-27, 41, 8, C.la, C.laDam) + blade(27, 41, 8, C.la, C.laDam) },
    { id: 'leafF', parent: 'body', pivot: [57, 42], svg: blade(-13, 36, 8, C.laSang, C.la) + blade(14, 35, 8, C.laSang, C.la) + blade(0, 41, 8.5, C.la, C.laDam) },
    { id: 'foot', pivot: [57, 118], svg: foot(57, 115, 176, 46) + foot(58, 115, 5, 46) },
    // Trái khóm con cầm sẵn trên tay, ném ra rồi lại đón về
    { id: 'baby', pivot: [98, 84], svg: `<path d="M100 62L93 51L101 54L104 45L108 54L115 51L109 62Z" fill="${C.la}" ${s}/>${vol('kb', 'M103 60C113 60 117 68 117 76C117 86 111 92 103 92C95 92 89 86 89 76C89 68 93 60 103 60Z', C.hoeSang, C.hoeDam, `<path d="M88 66L112 94M94 58L118 86M118 66L94 94M112 58L88 86" stroke="${C.hoeDam}" stroke-width="2.4"/>`, '-4 -3', S4)}` },
    { id: 'body', pivot: [57, 116], svg: vol('kh', BODY, C.hoe, C.hoeDam, net(C.hoeDam, C.hoeSang) + `<path d="M27 74C28 62 35 53 45 49" stroke="${C.diep}" stroke-width="5.5"/>`) },
    { id: 'scarf', parent: 'body', pivot: [57, 104], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="M22 97C40 108 74 108 92 97L89 107C74 117 40 117 25 107Z" fill="${C.son}" ${S4}/><path d="M36 105L30 122L44 119L46 108Z" fill="${C.sonDam}" ${S4}/>` },
    // Khóm Xoáy: băng đô võ sĩ, hai đuôi khăn bay
    { id: 'tails', parent: 'body', pivot: [22, 58], when: A, svg: `<path d="M25 57C14 52 8 56 2 50C4 62 12 66 24 64ZM24 61C14 64 10 72 3 72C10 80 20 74 27 66Z" fill="${C.sonDam}" ${S4}/>` },
    { id: 'band', parent: 'body', pivot: [57, 58], when: A, svg: `<path d="M22 60C34 49 80 49 92 60L95 70C80 60 34 60 19 70Z" fill="${C.son}" ${S4}/><circle cx="60" cy="57" r="7.5" fill="${C.hoeSang}" ${s}/>` },
    { id: 'face', parent: 'body', pivot: [62, 82], svg: `<path d="M34 72C34 64 43 62 60 62C78 62 89 65 89 74C90 92 79 101 62 101C44 101 33 92 34 72Z" fill="${C.hoeSang}"/>${cheek(43, 89, 6)}${cheek(82, 89, 5.5)}<path d="M55 89C59 96 68 96 72 89Z" fill="${C.sonDam}" ${S4}/>` },
    { id: 'eyes', parent: 'body', pivot: [62, 77], svg: eye(50, 77, 9.5, { look: [0.6, 0], lid: 0.12, tilt: 0.25, lidColor: C.hoeDam }) + eye(75, 77, 9.5, { look: [0.6, 0], lid: 0.12, tilt: -0.25, lidColor: C.hoeDam }) },
    // Khóm Chúa: mũ miện vàng nạm ngọc
    { id: 'miter', parent: 'body', pivot: [57, 52], when: B, svg: `<path d="M27 56L22 28L40 40L57 20L74 40L92 28L87 56C70 48 44 48 27 56Z" fill="${C.hoeSang}" ${S}/><path d="M29 55C46 47 68 47 85 55" stroke="${C.son}" stroke-width="5"/><circle cx="57" cy="38" r="5.5" fill="${C.son}" ${s}/><circle cx="23" cy="28" r="4" fill="${C.cham}" ${s}/><circle cx="91" cy="28" r="4" fill="${C.cham}" ${s}/>` },
  ],
  motion(t, st) {
    const p = t * 2 + st.seed * 6.28, w = Math.sin(p), k = st.state === 'attack' ? st.k : 0, off = st.state === 'stunned' ? 1 : 0;
    // Ngả ra sau lấy đà, vung người ném trái khóm con, rồi nảy về.
    const lean = tw(k, 0, 0, 0.26, -0.17, 0.42, 0.16, 0.7, -0.04, 1, 0), sq = tw(k, 0, 0, 0.26, -0.06, 0.42, 0.08, 0.7, -0.03, 1, 0), gone = k > 0.38 && k < 0.95 ? 0 : 1;
    const body = { r: 0.02 * Math.sin(p * 0.5) + lean + 0.1 * off, sx: 1 + 0.015 * w - sq * 0.5, sy: 1 - 0.02 * w + sq - 0.05 * off }, lag = 0.05 * Math.sin(p * 0.5 - 0.9) - lean * 0.9;
    return {
      body, leafB: { r: lag, sy: 1 + sq }, leafF: { r: lag * 1.5, sy: 1 + sq * 1.4 }, eyes: { sy: off ? 0.3 : blink(t, st.seed) }, face: { dx: lean * 14 },
      baby: { o: gone, dx: tw(k, 0, 0, 0.26, -16, 0.38, 6, 1, 0), dy: 1.5 * Math.sin(p * 0.5) + tw(k, 0, 0, 0.26, -12, 0.38, -4, 1, 0), r: lean * 2, sx: gone && k > 0.95 ? 0.7 : 1, sy: gone && k > 0.95 ? 0.7 : 1 },
      tails: { r: 0.16 * Math.sin(t * 5 + st.seed * 9) - lean * 2 }, miter: { r: lag * 0.5, dy: -8 * Math.max(0, sq) * 4 }, scarf: {}, band: {}, foot: { sx: 1 + 0.06 * sq },
    };
  },
};
