import { INK, C, eye, cheek } from '../ink.js';
const blink = (t, seed) => { const b = (t / 3.7 + seed * 3.1) % 1; return b > 0.955 ? 1 - 0.9 * Math.sin((b - 0.955) / 0.045 * Math.PI) : 1; };
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
// Khối có bóng: tô tông đậm rồi chồng chính hình đó lệch lên trái, phần thừa ra là bóng.
const vol = (id, d, fill, dark, inner = '', off = '-9 -6', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
// Khung chính theo k: tw(k, k0, v0, k1, v1, ...) nối mềm từng đoạn.
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };

const BODY = 'M25 102C12 88 14 58 40 46C58 40 78 44 88 62C97 84 92 112 60 112C44 112 32 110 25 102Z';
const HORN_LINE = 'M17.6 72C17 44 36 10 64 8C80 7 88 17 92 23C95 27 100 26 103 22C105 33 97 42 87 41C79 40 78 45 81 51C85 58 88 62 90 67';
const HORN = HORN_LINE + 'C70 80 38 84 17.6 72Z';
const flame = (d, core, st = 4) => `<path d="${d}" fill="${C.hoe}" stroke="${INK}" stroke-width="${st}"/><path d="${core}" fill="${C.diep}"/>`;
const horn = (id, fill, dark, extra = '') => `<clipPath id="${id}"><path d="${HORN}"/></clipPath><g clip-path="url(#${id})"><path d="${HORN}" fill="${fill}"/><path d="M108 18C100 34 88 32 74 18C78 32 68 44 72 56C76 66 80 68 81 76L112 74Z" fill="${dark}"/><path d="M28 54C31 40 41 26 55 18" stroke="${C.diep}" stroke-width="5"/>${extra}</g><path d="${HORN_LINE}" ${S}/>`;
const cap = (fill, dark) => vol('cap', 'M18 92C16 109 34 121 60 121C86 121 99 109 97 91C90 95 86 99 83 105C79 100 74 97 69 96C67 101 63 105 59 108C55 103 51 99 46 97C43 101 39 105 36 107C32 101 26 95 18 92Z', fill, dark, '', '-7 -5');
const foot = (fill, dark, vein) => `<path d="M46 116C32 103 14 103 4 113C14 123 34 124 46 118Z" fill="${fill}" ${S}/><path d="M74 116C88 102 106 102 116 112C106 123 88 124 74 118Z" fill="${dark}" ${S}/><path d="M14 113H36M84 113H106" stroke="${vein}" stroke-width="3"/>`;
const brow = (c = INK) => `<path d="M33 55L54 64M83 55L66 64" stroke="${c}" stroke-width="7"/>`;

// Trái ớt hiểm nhỏ, gốc ở (x, y), ngọn chĩa lên.
const chili = (n, x, y, h, w, rot, fill, dark, face = '') => `<g transform="translate(${x} ${y}) rotate(${rot})">${vol('ch' + n, `M${-w / 2} -6C${-w * 0.66} ${-h * 0.46} ${-w * 0.42} ${-h * 0.74} ${w * 0.34} ${-h}C${w * 0.26} ${-h * 0.8} ${w * 0.7} ${-h * 0.5} ${w / 2} -6C${w * 0.4} 5 ${-w * 0.4} 5 ${-w / 2} -6Z`, fill, dark, `<path d="M${-w * 0.28} ${-h * 0.52}C${-w * 0.24} ${-h * 0.64} ${-w * 0.12} ${-h * 0.72} ${w * 0.02} ${-h * 0.8}" stroke="${C.diep}" stroke-width="3.5"/>`, '-6 -3', `stroke="${INK}" stroke-width="4.5"`)}${face}<path d="M${-w / 2 - 2} -12C${-w * 0.5} 8 ${w * 0.5} 8 ${w / 2 + 2} -12C${w * 0.34} -9 ${w * 0.26} -6 ${w * 0.22} -2C${w * 0.1} -8 ${-w * 0.1} -8 ${-w * 0.2} -2C${-w * 0.27} -7 ${-w * 0.35} -10 ${-w / 2 - 2} -12Z" fill="${C.la}" stroke="${INK}" stroke-width="4"/></g>`;
const mean = (y, r, gap, lid) => eye(-gap, y, r, { look: [0.6, 0.1], lid: 0.36, tilt: 0.42, lidColor: lid, sw: 3 }) + eye(gap, y, r, { look: [0.6, 0.1], lid: 0.36, tilt: -0.42, lidColor: lid, sw: 3 });
const grin = (y, w) => `<path d="M${-w} ${y}C${-w * 0.4} ${y + 7} ${w * 0.6} ${y + 6} ${w} ${y - 3}" ${s}/>`;
const SM = 'translate(60 116) scale(.85) translate(-60 -116)'; // ớt cháy thu nhỏ để chừa chỗ cho bờm lửa

export default {
  id: 'ot', w: 120, h: 130, anchor: [60, 120], muzzle: [114, 42],
  layers: [
    { id: 'mane', pivot: [58, 112], when: { branch: 'b' }, svg: `<path d="M24 114C6 106 0 82 10 60C13 66 17 69 21 69C15 50 20 34 30 24C31 31 35 35 39 35C38 20 46 8 60 3C59 13 65 20 72 22C76 19 78 15 78 10C90 20 94 34 92 48C97 47 100 44 102 39C116 60 120 84 110 102C106 109 100 113 94 115Z" fill="${C.sonSang}" ${S}/>` },
    { id: 'mane2', pivot: [58, 112], when: { branch: 'b' }, svg: `<path d="M26 112C10 102 8 86 14 74C18 80 24 80 27 76C24 62 26 50 32 42C35 47 41 46 43 42C43 32 48 22 56 17C58 27 66 32 78 30C84 42 84 52 86 60C94 62 100 58 102 54C110 72 112 88 104 100C100 108 96 111 92 112Z" fill="${C.hoe}"/>` },
    { id: 'foot', pivot: [60, 118], when: { not: { branch: 'b' } }, svg: foot(C.laSang, C.la, C.laDam) },
    { id: 'footB', pivot: [60, 118], when: { branch: 'b' }, svg: foot(C.thanSang, C.than, C.thanDam) },
    // Khăn võ sĩ (cấp 2)
    { id: 'tails', parent: 'body', pivot: [26, 50], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="M27 48C18 48 11 53 8 63C14 62 17 64 19 69C23 62 27 57 30 54Z" fill="${C.hoeDam}" stroke="${INK}" stroke-width="4"/><path d="M28 47C19 38 12 37 3 41C8 45 8 49 7 54C15 53 22 53 30 53Z" fill="${C.hoe}" stroke="${INK}" stroke-width="4"/>` },
    { id: 'body', pivot: [60, 116], when: { not: { minLevel: 3 } }, svg: vol('bd', BODY, C.son, C.sonDam) + cap(C.la, C.laDam) },
    { id: 'horn', parent: 'body', pivot: [54, 70], when: { not: { minLevel: 3 } }, svg: horn('hn', C.son, C.sonDam) },
    { id: 'band', parent: 'body', pivot: [54, 48], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="M27 44C42 36 64 34 78 41C77 45 78 48 80 52C66 45 40 46 22 56C22 52 24 48 27 44Z" fill="${C.hoe}" stroke="${INK}" stroke-width="4"/><circle cx="58" cy="43" r="4.6" fill="${C.son}" ${s}/>` },
    { id: 'eyes', parent: 'body', pivot: [58, 74], when: { not: { minLevel: 3 } }, svg: eye(44, 73, 10, { look: [0.55, 0.05] }) + eye(73, 73, 10, { look: [0.55, 0.05] }) },
    { id: 'face', parent: 'body', pivot: [60, 80], when: { not: { minLevel: 3 } }, svg: `${brow()}${cheek(30, 85, 5, C.sonSang)}${cheek(87, 85, 4.5, C.sonSang)}<path d="M47 88C54 91 69 90 76 84C76 95 69 99 62 99C54 99 48 95 47 88Z" fill="${C.diep}" ${s}/><path d="M48 92C56 95 69 94 75 89M57 89L58 98M67 88L67 98" stroke="${INK}" stroke-width="2.4"/>` },
    { id: 'flame', parent: 'horn', pivot: [102, 24], when: { not: { minLevel: 3 } }, svg: flame('M95 24C88 14 98 11 99 3C108 7 118 18 111 26C107 31 98 30 95 24Z', 'M99 24C96 18 102 16 103 11C108 16 110 21 107 25C105 27 101 27 99 24Z') },

    // Ớt Hiểm: chùm trái nhỏ chỉ thiên
    { id: 'h4', pivot: [80, 108], when: { branch: 'a' }, svg: chili(4, 72, 102, 92, 24, 13, C.hoe, C.hoeDam) },
    { id: 'h5', pivot: [42, 108], when: { branch: 'a' }, svg: chili(5, 47, 102, 92, 24, -19, C.la, C.laDam) },
    { id: 'h2', pivot: [36, 110], when: { branch: 'a' }, svg: chili(2, 33, 109, 74, 32, -17, C.sonSang, C.son, mean(-33, 6.4, 7, C.son) + grin(-20, 6)) },
    { id: 'h3', pivot: [84, 110], when: { branch: 'a' }, svg: chili(3, 88, 109, 74, 32, 14, C.sonSang, C.son, mean(-32.6, 6.4, 7, C.son) + grin(-20, 6)) },
    { id: 'h1', pivot: [60, 114], when: { branch: 'a' }, svg: chili(1, 60, 113, 108, 40, 0, C.son, C.sonDam, `<path d="M-20 -60C-10 -66 10 -66 22 -61L23 -52C10 -58 -10 -58 -21 -51Z" fill="${C.hoe}" stroke="${INK}" stroke-width="3.5"/>` + mean(-41, 8.4, 9.2, C.sonDam) + `${cheek(-14, -30, 3.6, C.hongDam)}${cheek(15.5, -31, 3, C.hongDam)}<path d="M-9 -27C-2 -23 6 -23 12 -30C13 -20 7 -16 1 -16C-5 -16 -9 -20 -9 -27Z" fill="${C.diep}" ${s}/><path d="M-2 -24V-17M5 -25V-17" stroke="${INK}" stroke-width="2.2"/>`) },

    // Ớt Cháy Rừng: thân nứt lửa, bờm cháy
    { id: 'bodyB', pivot: [60, 116], when: { branch: 'b' }, svg: `<g transform="${SM}">${vol('bb', BODY, C.sonDam, '#74170d', `<path d="M12 80L25 86L21 98M98 84L88 92L94 102" stroke="${C.hoe}" stroke-width="4.5"/>`)}${cap(C.than, C.thanDam)}</g>` },
    { id: 'hornB', parent: 'bodyB', pivot: [55, 77], when: { branch: 'b' }, svg: `<g transform="${SM}">${horn('hb', C.sonDam, '#74170d', `<path d="M66 6L68 20L59 27L62 37M20 60L32 54L33 45M80 12L80 24L88 30" stroke="${C.hoe}" stroke-width="4.5"/>`)}</g>` },
    { id: 'eyesB', parent: 'bodyB', pivot: [60, 79], when: { branch: 'b' }, svg: `<g transform="${SM}">${eye(44, 72, 11, { look: [0.55, 0.05], white: C.hoeSang })}${eye(74, 72, 11, { look: [0.55, 0.05], white: C.hoeSang })}</g>` },
    { id: 'faceB', parent: 'bodyB', pivot: [60, 86], when: { branch: 'b' }, svg: `<g transform="${SM}">${brow()}${cheek(29, 85, 5, C.sonSang)}${cheek(89, 84, 4.5, C.sonSang)}<path d="M41 87C54 92 72 91 82 83C85 101 74 110 62 110C49 110 41 102 41 87Z" fill="${INK}" ${s}/><path d="M50 102C54 94 58 99 61 92C66 97 70 95 74 100C72 106 67 108 62 108C56 108 52 106 50 102Z" fill="${C.hoe}"/><path d="M45 89L50 97L55 91ZM68 90L74 96L77 87Z" fill="${C.diep}" stroke="${INK}" stroke-width="2"/></g>` },
    { id: 'flameB', parent: 'hornB', pivot: [96, 39], when: { branch: 'b' }, svg: flame('M86 38C77 24 91 21 90 8C97 11 99 16 100 21C103 19 105 16 105 11C116 22 118 35 108 42C101 48 91 46 86 38Z', 'M92 37C90 30 96 27 97 21C102 26 106 32 103 38C100 42 95 41 92 37Z') },
  ],
  motion(t, s) {
    const p = t * 2.4 + s.seed * 6.28, w = Math.sin(p), lag = Math.sin(p - 0.9), k = s.state === 'attack' ? s.k : 0, off = s.state === 'stunned' ? 1 : 0;
    const lean = tw(k, 0, 0, 0.26, -0.15, 0.42, 0.17, 0.62, -0.05, 0.8, 0.02, 1, 0), sq = tw(k, 0, 0, 0.26, -0.12, 0.42, 0.1, 0.64, -0.05, 1, 0);
    const curl = tw(k, 0, 0, 0.28, -0.2, 0.42, 0.2, 0.64, -0.08, 0.82, 0.04, 1, 0), fire = tw(k, 0, 0, 0.26, -0.45, 0.42, 0.95, 0.7, 0.2, 1, 0);
    const lick = 0.1 * Math.sin(t * 13 + s.seed * 9) + 0.06 * Math.sin(t * 23), body = { r: 0.025 * lag + lean + 0.12 * off, sx: 1 - 0.018 * w - sq * 0.8, sy: 1 + 0.025 * w + sq - 0.06 * off };
    const horn = { r: 0.05 * lag + curl + 0.18 * off, sx: 1 + curl * 0.35, sy: 1 + curl * 0.3 }, fl = { sx: (1 + fire * 0.6 - lick) * (off ? 0.45 : 1), sy: (1 + fire * 0.8 + lick) * (off ? 0.45 : 1), r: 0.16 * Math.sin(t * 9) + tw(k, 0, 0, 0.28, -0.5, 0.42, 1.1, 0.75, 0.3, 1, 0) };
    // Chùm ớt hiểm búng nối nhau, mỗi trái trễ hơn trái trước một chút.
    const pop = (i) => { const q = Math.max(0, Math.min(1, (k - i * 0.07) / 0.72)); return { r: 0.03 * Math.sin(p - i) + tw(q, 0, 0, 0.3, -0.16, 0.5, 0.2, 0.75, -0.05, 1, 0) + (i % 2 ? 0.1 : -0.1) * off, sy: 1 - 0.12 * off + 0.025 * Math.sin(p - i * 0.7) + tw(q, 0, 0, 0.3, -0.16, 0.5, 0.1, 1, 0), sx: 1 - tw(q, 0, 0, 0.3, -0.12, 0.5, 0.06, 1, 0) }; };
    return {
      body, bodyB: body, horn, hornB: horn, flame: fl, flameB: fl,
      eyes: { dx: 3 * lean / 0.15, sy: off ? 0.35 : blink(t, s.seed) }, eyesB: { dx: 3 * lean / 0.15, sy: off ? 0.35 : blink(t, s.seed) },
      face: { dx: 3 * lean / 0.15, dy: -1.2 * w }, faceB: { dx: 3 * lean / 0.15, dy: -1.2 * w, sy: 1 + 0.12 * Math.max(0, fire) },
      band: { r: 0.02 * lag }, tails: { r: 0.14 * Math.sin(t * 5 + s.seed * 6) - lean * 2.4, dx: -4 * lean / 0.15, sx: 1 + 0.08 * Math.sin(t * 7) },
      foot: { sx: 1 - sq * 0.3 }, footB: { sx: 1 - sq * 0.3 },
      mane: { sy: 1 + 0.045 * Math.sin(t * 9 + s.seed * 5) + fire * 0.08, sx: 1 + 0.02 * Math.sin(t * 7) + fire * 0.05, r: 0.03 * Math.sin(t * 5) + lean * 0.4 },
      mane2: { sy: 1 + 0.06 * Math.sin(t * 11 + 2) + fire * 0.1, r: 0.04 * Math.sin(t * 6 + 1) + lean * 0.5 },
      h1: pop(0), h2: pop(1), h3: pop(2), h4: pop(3), h5: pop(4),
    };
  },
};
