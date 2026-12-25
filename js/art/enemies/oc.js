import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const vol = (id, d, base, dark, inner = '', dx = -7, dy = -8) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
const stalk = (d) => `<path d="${d}" stroke="${INK}" stroke-width="13"/><path d="${d}" stroke="${C.giay}" stroke-width="6"/>`;
// k của 'eat' chạy hết đúng lúc cắn trúng, nên canh cú bổ rơi vào k = 1; không có k thì tự đếm theo t.
const beat = (t, s) => (s.k > 0 ? (s.k + 0.48) % 1 : (t * 1.25 + s.seed) % 1);
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.74, { sw: 2.8 })}` });
// Xoắn vỏ to cần bước nhỏ hơn swirl() chung để không lộ góc.
const coil = (x, y, r, turn, color, sw) => { let d = 'M'; for (let i = 0; i <= 66; i++) { const a = turn + i * 0.165, q = r * (1 - i / 72); d += `${i ? 'L' : ''}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; } return `<path d="${d}" stroke="${color}" stroke-width="${sw}"/>`; };
const SHELL = 'M48 88C38 60 54 20 92 18C124 18 138 44 134 70C130 96 108 107 84 107C66 107 54 102 48 88Z';
const DOTS = [[70, 100], [86, 97], [102, 101], [78, 110], [94, 110], [114, 92], [112, 110], [64, 109]];

export default {
  id: 'oc', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'foot', pivot: [70, 120], svg: vol('of', 'M12 112C14 100 30 98 44 98C78 96 112 98 135 113C137 119 133 121 127 121H18C12 121 11 117 12 112Z', C.giay, C.datSang, '', -4, -7) + `<path d="M52 116H60M72 116H80M92 116H100" ${s}/>` },
    { id: 'shell', pivot: [84, 106], when: { flag: 'shield' }, svg: vol('os', SHELL, C.hoe, C.hoeDam, `${coil(94, 66, 43, 2.35, C.hoeDam, 13)}<path d="M62 48C68 36 78 29 90 27" stroke="${C.hoeSang}" stroke-width="7"/>`, -9, -10) + coil(92, 63, 40, 2.35, INK, 4) },
    { id: 'bare', pivot: [86, 112], when: { not: { flag: 'shield' } }, svg: vol('ob', 'M50 106C46 80 62 60 84 60C108 60 126 80 125 106C118 116 60 118 50 106Z', C.giay, C.datSang, `<path d="M64 78C68 72 73 69 79 68" stroke="${C.diep}" stroke-width="6"/>`) + vol('oq', 'M52 86C72 94 104 94 123 84C129 96 129 108 125 116C104 122 70 122 50 116C46 108 47 96 52 86Z', C.son, C.sonDam, DOTS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${C.diep}"/>`).join('') + `<path d="M48 90C72 99 104 99 128 88" stroke="${C.diep}" stroke-width="4"/>`) },
    { id: 'shard', parent: 'bare', pivot: [92, 62], when: { not: { flag: 'shield' } }, svg: vol('oh', 'M62 66C58 44 72 26 94 26C114 27 125 44 120 64L111 56L104 68L95 56L86 69L78 58L70 71Z', C.hoe, C.hoe, `<path d="M104 24C118 32 124 48 122 70L108 58C115 48 113 34 104 24Z" fill="${C.hoeDam}"/><path d="M72 48C75 40 81 35 88 33" stroke="${C.hoeSang}" stroke-width="6"/>`) + swirl(95, 45, 11, { sw: 3.5, turn: 2.6 }) },
    { id: 'neck', pivot: [44, 110], svg: vol('on', 'M12 82C10 66 22 56 36 57C51 58 57 70 55 84C54 94 58 100 68 106C58 114 30 116 20 108C13 101 13 92 12 82Z', C.giay, C.datSang, `<path d="M20 74C22 68 26 64 32 63" stroke="${C.diep}" stroke-width="5"/>`) },
    { id: 'mouth', parent: 'neck', pivot: [30, 90], svg: `<path d="M16 86C22 82 38 82 45 86C46 98 38 104 30 104C22 104 15 98 16 86Z" fill="${C.sonDam}" ${s}/><path d="M22 84V90H28V84Z" fill="${C.diep}" stroke="${INK}" stroke-width="2.5"/>` },
    { id: 'stalkL', parent: 'neck', pivot: [24, 64], svg: stalk('M25 66C22 56 19 50 18 40') },
    { id: 'stalkR', parent: 'neck', pivot: [42, 64], svg: stalk('M41 66C46 56 48 48 48 38') },
    dizzy('dizL', 18, 33, 12, 'stalkL'), dizzy('dizR', 49, 30, 12, 'stalkR'),
    { id: 'smugL', parent: 'stalkL', pivot: [18, 33], when: { flag: 'shield' }, svg: eye(18, 33, 12, { look: [-0.7, 0.35], lid: 0.48, tilt: 0.12, lidColor: C.datSang }) },
    { id: 'smugR', parent: 'stalkR', pivot: [49, 30], when: { flag: 'shield' }, svg: eye(49, 30, 12, { look: [-0.7, 0.35], lid: 0.42, tilt: -0.12, lidColor: C.datSang }) },
    { id: 'shockL', parent: 'stalkL', pivot: [18, 33], when: { not: { flag: 'shield' } }, svg: eye(18, 33, 12, { look: [-0.3, -0.1] }) },
    { id: 'shockR', parent: 'stalkR', pivot: [49, 30], when: { not: { flag: 'shield' } }, svg: eye(49, 30, 12, { look: [-0.3, -0.1] }) },
  ],
  poses: [{ state: 'eat', t: 0.3, flags: {} }],
  motion(t, s) {
    const ph = s.seed * 6.28, sh = !!(s.flags && s.flags.shield);
    if (s.state === 'stunned') {
      const w = Math.sin(t * 3.4 + ph);
      return { neck: { r: 0.08 * w, dy: 3 }, stalkL: { r: -0.5 + 0.16 * w, sy: 0.9 }, stalkR: { r: 0.45 + 0.16 * w, sy: 0.9 }, shell: { r: 0.05 * w }, bare: { r: 0.04 * w }, mouth: { sy: 0.8 }, smugL: { o: 0 }, smugR: { o: 0 }, shockL: { o: 0 }, shockR: { o: 0 }, dizL: { r: t * 6 }, dizR: { r: -t * 6 } };
    }
    const off = { dizL: { o: 0 }, dizR: { o: 0 } }, sway = Math.sin(t * 2.3 + ph);
    if (s.state === 'eat') {
      const p = beat(t, s), b = tw(p, [[0, 0], [0.34, -0.7], [0.48, 1.1], [0.6, 0.9], [0.78, 1], [1, 0]]), o = tw(p, [[0, 0.1], [0.34, 1.1], [0.48, 0.12], [0.58, 0.6], [0.68, 0.12], [0.76, 0.5], [0.86, 0.12], [1, 0.1]]);
      return { ...off, neck: { dx: -7 * b, r: -0.13 * b, sy: 1 - 0.05 * b }, mouth: { sy: o }, stalkL: { r: 0.3 * b }, stalkR: { r: 0.24 * b }, shell: { dx: -2 * b, r: -0.04 * b }, bare: { dx: -2 * b, sy: 1 + 0.04 * b } };
    }
    // Bò kiểu rướn: cổ vươn ra trước, khựng lại, rồi lưng giật theo và lắc thêm một nhịp.
    const p = (t * (sh ? 0.85 : 1.25) + s.seed) % 1;
    const reach = tw(p, [[0, 0], [0.42, 1], [0.6, 0.9], [0.8, -0.18], [1, 0]]), drag = tw(p, [[0, 0], [0.4, 0.6], [0.56, 1], [0.72, -0.7], [0.86, 0.25], [1, 0]]);
    return {
      ...off,
      foot: { sx: 1 + 0.045 * reach, dx: -2 * reach },
      neck: { dx: -6 * reach, r: -0.07 * reach + 0.02 * sway, sy: 1 - 0.05 * reach },
      mouth: { sy: sh ? 0.24 : 0.5 + 0.12 * Math.sin(t * 9) },
      stalkL: { r: 0.16 * drag + 0.08 * sway }, stalkR: { r: 0.12 * drag - 0.09 * sway },
      shockL: { sx: 1 + 0.05 * Math.sin(t * 11), sy: 1 + 0.05 * Math.sin(t * 11) }, shockR: { sx: 1 - 0.05 * Math.sin(t * 11), sy: 1 - 0.05 * Math.sin(t * 11) },
      shell: { r: 0.075 * drag, dx: 2.5 * drag }, bare: { r: 0.07 * drag, dx: 2 * drag, sx: 1 + 0.03 * drag }, shard: { r: -0.1 * drag },
    };
  },
};
