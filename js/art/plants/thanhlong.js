import { INK, C, eye, cheek } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const vol = (id, d, fill, dark, inner = '', off = '-9 -7', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };
const blink = (t, seed) => { const b = (t / 3.9 + seed * 3.1) % 1; return b > 0.955 ? 1 - 0.9 * Math.sin((b - 0.955) / 0.045 * Math.PI) : 1; };

const PINK = '#e2476a', DEEP = '#ae2850', PALE = '#ff9db0';
const BODY = 'M52 26C78 24 98 44 99 72C100 100 82 118 55 118C28 118 12 100 12 74C12 46 28 28 52 26Z';
/** Tai vỏ: vảy cong ngọn xanh như vảy rồng. */
const flap = (x, y, rot, k = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="M-10 5C-12 -8 -5 -20 6 -28C10 -16 12 -4 9 6C3 9 -5 9 -10 5Z" fill="${C.laSang}" ${S4}/><path d="M-9 5C-10 -2 -8 -9 -4 -14C1 -9 6 -4 9 0C10 2 9 5 9 6C3 9 -5 9 -9 5Z" fill="${PALE}"/><path d="M-10 5C-12 -8 -5 -20 6 -28C10 -16 12 -4 9 6" ${S4}/></g>`;
const vine = (x, rot, L) => `<g transform="translate(${x} 116) rotate(${rot})"><path d="M0 6C${L * 0.3} 8 ${L * 0.8} 8 ${L} -3C${L * 0.8} -9 ${L * 0.7} -5 ${L * 0.6} -11C${L * 0.45} -6 ${L * 0.35} -12 ${L * 0.25} -12C${L * 0.2} -8 0 -8 0 6Z" fill="${C.la}" ${S}/><path d="M${L * 0.2} -1H${L * 0.75}" stroke="${C.laSang}" stroke-width="3"/></g>`;

const A = { branch: 'a' }, B = { branch: 'b' };
const horn = (x, y, m) => `<g transform="translate(${x} ${y}) scale(${m} 1)"><path d="M-7 6C-8 -10 -2 -22 12 -30C8 -20 14 -18 20 -20C16 -10 12 -2 8 6Z" fill="${C.hoe}" ${S4}/><path d="M-1 0C0 -8 3 -14 7 -18" stroke="${C.hoeSang}" stroke-width="3.5"/></g>`;
export default {
  id: 'thanhlong', w: 120, h: 130, anchor: [60, 120], muzzle: [110, 78],
  layers: [
    { id: 'foot', pivot: [56, 118], svg: vine(50, 180, 44).replace('rotate(180)', 'scale(-1 1)') + vine(62, 0, 44) },
    { id: 'back', parent: 'body', pivot: [54, 60], svg: flap(22, 56, -52, 0.8) + flap(20, 88, -80, 0.7) + flap(36, 37, -26, 0.95) + flap(56, 33, 0, 0.95) + flap(78, 40, 30, 0.9) },
    { id: 'horns', parent: 'body', pivot: [58, 40], when: A, svg: horn(36, 38, -1) + horn(76, 37, 1) },
    { id: 'body', pivot: [55, 116], svg: vol('tl', BODY, PINK, DEEP, `<path d="M24 74C24 58 31 47 43 41" stroke="${PALE}" stroke-width="5.5"/><path d="M30 104C40 112 58 114 72 110" stroke="${DEEP}" stroke-width="4"/>`) },
    { id: 'scales', parent: 'body', pivot: [40, 60], svg: flap(28, 62, -34, 0.72) + flap(26, 96, -48, 0.72) + flap(52, 111, -8, 0.62) + flap(62, 46, 6, 0.72) },
    // Ruột Đỏ: vỏ bụng nứt ra, lộ ruột đỏ đầy hạt
    { id: 'pulp', parent: 'body', pivot: [44, 96], when: B, svg: `<path d="M20 88L30 82L38 88L48 81L58 88L68 84L76 92C74 108 62 116 48 116C32 116 21 104 20 88Z" fill="${C.diep}" ${S4}/><path d="M25 92L31 88L39 94L48 87L57 94L67 90L71 95C68 106 58 112 48 112C36 112 27 104 25 92Z" fill="${C.sonDam}"/><path d="M34 98h.1M42 103h.1M51 99h.1M60 103h.1M47 108h.1M64 97h.1M38 107h.1" stroke="${INK}" stroke-width="4.5"/>` },
    { id: 'neck', parent: 'body', pivot: [55, 104], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="M16 95C32 108 78 109 95 95" stroke="${INK}" stroke-width="10"/><path d="M16 95C32 108 78 109 95 95" stroke="${C.hoe}" stroke-width="4"/><circle cx="56" cy="107" r="8" fill="${C.hoeSang}" ${S4}/>` },
    // Hàm rồng: mõm nhô ra bên phải, phun lửa thì há
    { id: 'jaw', parent: 'body', pivot: [74, 80], svg: `<path d="M66 82C78 90 96 92 111 83C112 94 100 102 86 101C74 100 66 94 66 82Z" fill="${DEEP}" ${S4}/><path d="M80 87L84 81L89 88Z" fill="${C.diep}" ${s}/>` },
    { id: 'snout', parent: 'body', pivot: [74, 78], svg: `<path d="M64 70C74 60 88 62 98 62C108 61 117 67 116 76C115 85 104 87 94 86C82 86 68 86 64 70Z" fill="${PINK}" ${S4}/><path d="M72 71C78 66 86 66 92 67" stroke="${PALE}" stroke-width="4"/><ellipse cx="107" cy="70" rx="3" ry="2.4" fill="${INK}"/><path d="M98 84L102 91L106 83Z" fill="${C.diep}" ${s}/>${cheek(68, 84, 5, PALE)}` },
    { id: 'beard', parent: 'body', pivot: [100, 72], when: A, svg: `<path d="M99 72C104 60 114 60 116 50M94 74C88 62 96 54 92 46" stroke="${INK}" stroke-width="7"/><path d="M99 72C104 60 114 60 116 50M94 74C88 62 96 54 92 46" stroke="${C.hoeSang}" stroke-width="3"/>` },
    { id: 'eyes', parent: 'body', pivot: [60, 58], svg: eye(47, 61, 10, { look: [0.6, 0.1], lid: 0.2, tilt: 0.3, lidColor: DEEP }) + eye(72, 57, 10.5, { look: [0.6, 0.1], lid: 0.2, tilt: -0.3, lidColor: DEEP }) },
  ],
  motion(t, st) {
    const p = t * 2.2 + st.seed * 6.28, w = Math.sin(p), k = st.state === 'attack' ? st.k : 0, off = st.state === 'stunned' ? 1 : 0;
    // Hít một hơi phồng má rồi há hàm phà lửa.
    const puff = tw(k, 0, 0, 0.25, 0.08, 0.42, -0.05, 0.75, -0.03, 1, 0), lean = tw(k, 0, 0, 0.25, -0.1, 0.42, 0.09, 0.8, 0.05, 1, 0), open = tw(k, 0, 0, 0.3, 0, 0.42, 1, 0.8, 0.9, 1, 0);
    const body = { r: 0.02 * Math.sin(p * 0.5) + lean + 0.1 * off, sx: 1 + 0.018 * w + puff, sy: 1 - 0.022 * w + puff * 0.6 - 0.05 * off }, lag = 0.04 * Math.sin(p * 0.5 - 0.8) - lean * 0.6;
    return {
      body, back: { r: lag, sx: 1 + 0.03 * w + puff, sy: 1 + 0.03 * w + puff }, scales: { r: lag * 0.6 }, horns: { r: lag * 0.4 }, pulp: { sy: 1 + 0.02 * w }, neck: {},
      jaw: { r: 0.34 * open + 0.06 * off, dy: 3 * open }, snout: { r: -0.16 * open, dy: 0.8 * w }, beard: { r: 0.08 * Math.sin(p * 0.9) - 0.25 * open }, eyes: { sy: off ? 0.3 : blink(t, st.seed) }, foot: { sx: 1 - puff * 0.5 },
    };
  },
};
