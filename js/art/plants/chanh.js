import { INK, C, eye, cheek } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const f = (n) => +n.toFixed(1);
const vol = (id, d, fill, dark, inner = '', off = '-9 -7', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };
const blink = (t, seed) => { const b = (t / 3.4 + seed * 3.1) % 1; return b > 0.95 ? 1 - 0.9 * Math.sin((b - 0.95) / 0.05 * Math.PI) : 1; };

// Trái chanh nằm nghiêng, núm bên phải là vòi xịt.
const BODY = 'M9 76C7 48 30 30 57 31C78 32 90 42 97 55C100 61 107 59 111 64C117 71 116 82 109 87C104 90 100 88 97 93C90 106 76 114 55 114C29 114 11 101 9 76Z';
const pores = (col) => `<path d="${[[26, 60], [21, 74], [32, 92], [46, 100], [62, 104], [44, 46], [62, 41], [80, 98]].map(([x, y]) => `M${x} ${y}h.1`).join('')}" stroke="${col}" stroke-width="4.5"/>`;
const shine = `<path d="M20 66C23 52 33 43 45 40" stroke="${C.diep}" stroke-width="5.5"/>`;
// Mặt nhăn vì chua: một mắt nhắm tịt, một mắt mở to.
const wink = `<path d="M43 58L57 66L44 74" stroke="${INK}" stroke-width="5"/><path d="M40 51C46 46 53 47 58 51" ${S4}/>`;
// Miệng chu ra chính là vòi: môi dày, vài nếp nhăn vì chua.
const spout = (lip, inner) => `<ellipse cx="109.5" cy="75.5" rx="7" ry="11.5" fill="${lip}" ${S4}/><ellipse cx="111" cy="75.5" rx="3.6" ry="6.5" fill="${INK}"/><ellipse cx="112" cy="77.5" rx="1.6" ry="3" fill="${inner}"/>`;
const pucker = `<path d="M97 63C94 65 93 68 93 71M97 90C94 88 93 85 93 82" ${s}/>`;
const slice = (x, y, r, rim, flesh, vein) => { let d = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; d += `M${x} ${y}L${f(x + Math.cos(a) * r * 0.76)} ${f(y + Math.sin(a) * r * 0.76)}`; } return `<circle cx="${x}" cy="${y}" r="${r}" fill="${rim}" ${S}/><circle cx="${x}" cy="${y}" r="${f(r * 0.76)}" fill="${flesh}"/><path d="${d}" stroke="${vein}" stroke-width="3.4"/><path d="M${f(x - r * 0.56)} ${f(y - r * 0.2)}A${f(r * 0.6)} ${f(r * 0.6)} 0 0 1 ${f(x - r * 0.1)} ${f(y - r * 0.6)}" stroke="${C.diep}" stroke-width="3.5"/>`; };
const leaf = (x, y, rot, L, w, fill, vein) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C${f(L * 0.18)} ${-w} ${f(L * 0.7)} ${-w} ${L} 0C${f(L * 0.7)} ${f(w * 0.8)} ${f(L * 0.18)} ${f(w * 0.8)} 0 0Z" fill="${fill}" ${S}/><path d="M${f(L * 0.18)} 0H${f(L * 0.72)}" stroke="${vein}" stroke-width="3"/></g>`;
const seeds = [[30, 31, 20], [42, 24, -20], [54, 31, 30], [66, 23, -10], [78, 31, 25], [88, 27, -30], [22, 25, 60]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="4.4" transform="rotate(${r} ${x} ${y})" fill="${INK}"/>`).join('');
const hose = (d, x, y, rot) => `<path d="${d}" stroke="${INK}" stroke-width="13"/><path d="${d}" stroke="${C.la}" stroke-width="5"/><g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-6 -5L9 -10C13 -5 13 5 9 10L-6 5Z" fill="${C.hoeSang}" ${S4}/><ellipse cx="9.5" rx="2.6" ry="6" fill="${INK}"/></g>`;

const base = { not: { minLevel: 3 } }, A = { branch: 'a' }, B = { branch: 'b' };
export default {
  id: 'chanh', w: 120, h: 130, anchor: [60, 120], muzzle: [116, 82],
  layers: [
    { id: 'hat', parent: 'body', pivot: [40, 44], when: { minLevel: 2, not: { minLevel: 3 } }, svg: slice(34, 31, 25, C.la, C.hoeSang, C.diep) },
    { id: 'foot', pivot: [58, 118], when: { not: A }, svg: leaf(58, 113, 172, 46, 10, C.laSang, C.laDam) + leaf(60, 113, 8, 46, 10, C.la, C.laDam) },
    // Chanh Dây: hai dây leo làm vòi phụ bắn lên hàng trên và hàng dưới
    { id: 'vineU', pivot: [40, 60], when: B, svg: hose('M34 74C6 58 4 18 30 12C52 7 74 12 92 14', 98, 15, -8) },
    { id: 'vineD', pivot: [50, 112], when: B, svg: hose('M40 108C60 120 80 116 94 112', 102, 109, 8) },
    { id: 'sprig', parent: 'body', pivot: [56, 34], when: base, svg: `<path d="M57 34L60 20" stroke="${INK}" stroke-width="10"/><path d="M57 33L60 21" stroke="${C.dat}" stroke-width="4"/>${leaf(60, 23, -14, 46, 11, C.la, C.laDam)}` },
    { id: 'body', pivot: [56, 114], when: base, svg: vol('c1', BODY, C.laSang, C.la, pores(C.la) + shine) },
    { id: 'spout', parent: 'body', pivot: [110, 76], when: base, svg: spout(C.hongDam, C.hoeSang) },
    { id: 'face', parent: 'body', pivot: [66, 72], when: base, svg: `${wink}${cheek(44, 86, 6)}${cheek(82, 88, 5.5)}${pucker}` },
    { id: 'eyeR', parent: 'body', pivot: [79, 64], when: base, svg: eye(79, 64, 11.5, { look: [0.6, 0.15], lid: 0.16, tilt: -0.3, lidColor: C.la }) },

    // Chanh Muối: trái chanh ngả vàng ngâm trong hũ thủy tinh, nắp vải đỏ
    { id: 'jarBack', pivot: [54, 118], when: A, svg: `<path d="M12 50C12 40 20 36 28 34V24H80V34C90 36 97 40 97 50V106C97 114 92 119 84 119H25C17 119 12 114 12 106Z" fill="${C.bang}"/>${hose('M88 80C95 80 97 76 100 76', 105.5, 75, -4)}` },
    { id: 'salted', pivot: [54, 108], when: A, svg: vol('c2', 'M20 80C18 60 34 47 55 47C76 47 91 60 90 80C89 99 75 109 55 109C34 109 21 99 20 80Z', C.hoe, C.hoeDam, `<path d="M29 62C34 60 36 56 35 52M27 92C33 92 37 96 38 102M72 104C72 98 76 95 82 95M66 50C66 55 70 57 74 56" stroke="${C.hoeDam}" stroke-width="4"/>`, '-7 -5', S4) },
    { id: 'saltFace', parent: 'salted', pivot: [58, 78], when: A, svg: `<path d="M35 70L49 77L36 84" stroke="${INK}" stroke-width="5"/>${cheek(36, 94, 5)}${cheek(80, 93, 4.5)}<path d="M52 95C56 90 60 98 64 93C67 90 70 95 73 92" ${S4}/>` },
    { id: 'saltEye', parent: 'salted', pivot: [70, 75], when: A, svg: eye(70, 75, 10.5, { look: [0.6, 0.1], lid: 0.22, tilt: -0.3, lidColor: C.hoeDam }) },
    { id: 'brine', pivot: [54, 58], when: A, svg: `<clipPath id="jr"><path d="M12 50C12 40 20 36 28 34H80C90 36 97 40 97 50V106C97 114 92 119 84 119H25C17 119 12 114 12 106Z"/></clipPath><g clip-path="url(#jr)"><path d="M0 60C14 54 24 65 40 59C56 53 66 65 82 59C92 55 100 58 112 58V124H0Z" fill="${C.bangDam}" opacity=".22"/><path d="M0 60C14 54 24 65 40 59C56 53 66 65 82 59C92 55 100 58 112 58" stroke="${C.diep}" stroke-width="3.5"/></g>` },
    { id: 'jar', pivot: [54, 118], when: A, svg: `<path d="M18 104L25 99L31 105L25 112ZM36 111L42 107L47 112L42 117ZM60 112L66 106L72 112L66 117ZM79 106L85 101L91 107L85 113Z" fill="${C.diep}" ${s}/><path d="M21 56V84M21 92V95" stroke="${C.diep}" stroke-width="5"/><path d="M12 50C12 40 20 36 28 34H80C90 36 97 40 97 50V106C97 114 92 119 84 119H25C17 119 12 114 12 106Z" ${S}/>` },
    { id: 'lid', pivot: [54, 34], when: A, svg: `<path d="M20 34C18 38 16 42 13 45C20 47 24 45 28 42C34 47 40 47 46 43C52 48 58 48 63 43C69 47 76 47 81 42C85 45 90 47 96 45C92 42 90 38 88 34Z" fill="${C.sonDam}" ${S4}/>${vol('lid', 'M22 33C18 18 30 7 54 7C78 7 90 18 86 33Q54 39 22 33Z', C.son, C.sonDam, `<path d="M36 19h.1M50 14h.1M64 19h.1M50 26h.1M76 24h.1M30 28h.1" stroke="${C.hoeSang}" stroke-width="6"/>`, '-8 -4')}<path d="M21 33Q54 40 87 33" stroke="${INK}" stroke-width="9"/><path d="M22 33Q54 40 86 33" stroke="${C.hoe}" stroke-width="3.6"/>` },

    // Chanh Dây: vỏ tím bổ đôi, ruột vàng đầy hạt
    { id: 'pulp', parent: 'shell', pivot: [56, 48], when: B, svg: `<path d="M13 50C10 30 18 20 28 22C32 10 46 10 52 18C60 8 74 10 78 20C90 14 104 26 100 50Z" fill="${C.hoe}" ${S}/><path d="M20 40C18 30 24 26 30 28C34 18 44 18 50 25" stroke="${C.hoeSang}" stroke-width="5"/>${seeds}` },
    { id: 'shell', pivot: [56, 114], when: B, svg: vol('c3', 'M9 70C10 62 9 52 11 44Q22 36 32 44Q43 51 54 43Q66 36 76 44Q86 51 97 45C99 52 100 58 104 60C113 60 117 68 115 78C113 88 104 88 98 93C91 106 76 114 55 114C29 114 9 100 9 70Z', C.tim, C.timDam, `<path d="M22 100h.1M34 105h.1M86 98h.1M72 106h.1M19 86h.1M50 107h.1" stroke="${C.timSang}" stroke-width="5"/><path d="M19 74C19 66 20 60 22 55" stroke="${C.timSang}" stroke-width="5.5"/>`) + `<path d="M12 44Q22 36 32 44Q43 51 54 43Q66 36 76 44Q86 51 97 45" stroke="${C.diep}" stroke-width="3.4" transform="translate(0 4.2)"/>` },
    { id: 'spoutB', parent: 'shell', pivot: [110, 74], when: B, svg: spout(C.hongDam, C.hoe) },
    { id: 'faceB', parent: 'shell', pivot: [66, 74], when: B, svg: `<path d="M40 62L54 70L41 78" stroke="${INK}" stroke-width="5"/>${cheek(41, 90, 6)}${cheek(80, 92, 5.5)}${pucker}` },
    { id: 'eyeB', parent: 'shell', pivot: [77, 69], when: B, svg: eye(77, 69, 11.5, { look: [0.6, 0.15], lid: 0.16, tilt: -0.3, lidColor: C.timSang }) },
  ],
  motion(t, s) {
    const p = t * 2.1 + s.seed * 6.28, w = Math.sin(p), k = s.state === 'attack' ? s.k : 0, off = s.state === 'stunned' ? 1 : 0;
    // Bóp mình: phồng lên một nhịp, rồi tóp lại cho tia chua phọt ra vòi.
    const sq = tw(k, 0, 0, 0.22, -0.1, 0.42, 0.15, 0.66, -0.05, 0.84, 0.02, 1, 0), lean = tw(k, 0, 0, 0.22, -0.09, 0.42, 0.09, 0.7, -0.02, 1, 0), jet = tw(k, 0, 0, 0.22, -0.4, 0.4, 0.8, 0.7, 0.35, 1, 0), shut = tw(k, 0, 0, 0.3, 0.35, 0.45, 0.8, 0.75, 0.4, 1, 0);
    const body = { sx: 1 + 0.018 * w + sq * 0.6, sy: 1 - 0.022 * w - sq + -0.05 * off, r: 0.02 * Math.sin(p * 0.5) + lean + 0.1 * off }, lagR = 0.05 * Math.sin(p * 0.5 - 0.8) - lean * 1.5, open = off ? 0.3 : blink(t, s.seed) * (1 - shut * 0.7);
    const sp = { sx: 1 + jet * 0.5, sy: 1 + jet * 0.45, dx: 3 * Math.max(0, jet) }, sal = { r: 0.06 * Math.sin(p * 0.6) + lean * 1.6, dx: 1.6 * Math.sin(p * 0.6), dy: -2 * Math.sin(p) - 3 * sq * 6 * 0.3, sx: 1 + sq * 0.4, sy: 1 - sq * 0.5 };
    const jar = { r: lean * 0.7 + 0.06 * off, sx: 1 + 0.25 * sq, sy: 1 - 0.25 * sq };
    return {
      body, shell: body, spout: sp, spoutB: sp, face: { dx: 2 * lean / 0.09, dy: 0.8 * w }, faceB: { dx: 2 * lean / 0.09, dy: 0.8 * w }, eyeR: { sy: open }, eyeB: { sy: open },
      hat: { r: lagR, dy: -14 * Math.max(0, sq) }, sprig: { r: lagR * 1.8, sy: 1 + sq }, foot: { sx: 1 + 0.1 * sq },
      pulp: { sx: 1 + 0.015 * w - sq * 0.2, sy: 1 - 0.03 * w + sq * 1.5, r: -lean * 0.4 },
      vineU: { r: 0.03 * Math.sin(p * 0.7) + lean * 0.7, sx: 1 + jet * 0.05 }, vineD: { r: 0.02 * Math.sin(p * 0.7 + 1), sx: 1 + jet * 0.07 },
      jarBack: jar, jar, salted: sal, saltEye: { sy: open }, saltFace: { dy: 0.6 * w }, brine: { dy: 1.4 * Math.sin(p * 1.2) - 10 * sq, r: -lean * 0.8 + 0.02 * Math.sin(p) }, lid: { r: lean * 0.7 + 0.015 * w + 0.05 * off, dx: 26 * lean, dy: -22 * Math.max(0, sq) },
    };
  },
};
