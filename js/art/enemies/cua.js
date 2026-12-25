import { INK, C, eye, swirl, comb } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const vol = (id, d, base, dark, inner = '', dx = -7, dy = -8) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
// k của 'eat' chạy hết đúng lúc cắn trúng, nên canh cú bổ rơi vào k = 1; không có k thì tự đếm theo t.
const beat = (t, s) => (s.k > 0 ? (s.k + 0.48) % 1 : (t * 1.2 + s.seed) % 1);
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}` });
const leg = (d, col) => `<path d="${d}" stroke="${INK}" stroke-width="12"/><path d="${d}" stroke="${col}" stroke-width="5.5"/>`;
const stalk = (d) => `<path d="${d}" stroke="${INK}" stroke-width="12"/><path d="${d}" stroke="${C.timSang}" stroke-width="5"/>`;

export default {
  id: 'cua', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'legsB', pivot: [86, 100], svg: leg('M58 92L44 102L40 118', C.timDam) + leg('M92 100L96 110L92 119', C.timDam) + leg('M118 90L132 100L133 117', C.timDam) },
    { id: 'legsA', pivot: [86, 100], svg: leg('M72 100L60 107L57 120', C.tim) + leg('M106 99L117 107L116 120', C.tim) },
    { id: 'stalkL', parent: 'body', pivot: [78, 58], svg: stalk('M78 60L76 40') },
    { id: 'stalkR', parent: 'body', pivot: [102, 58], svg: stalk('M102 60L105 40') },
    { id: 'body', pivot: [86, 108], svg: vol('u1', 'M38 78C40 60 60 53 86 53C112 53 131 62 132 78C132 96 112 106 86 106C58 106 40 96 38 78Z', C.timSang, C.tim, `<path d="M56 66C62 62 70 60 78 60" stroke="${C.hongSang}" stroke-width="5"/>`) + swirl(116, 80, 8, { sw: 3 }) + comb(86, 35, 72, 1.05, 2.05, 7, 7, { sw: 3 }) },
    { id: 'mouth', parent: 'body', pivot: [82, 84], svg: `<path d="M62 77C74 73 90 73 102 77C100 92 91 97 82 97C72 97 64 91 62 77Z" fill="${C.sonDam}" ${s}/><path d="M68 76L73 84L79 75ZM87 75L92 84L97 76Z" fill="${C.diep}" stroke="${INK}" stroke-width="2.5"/>` },
    dizzy('dizL', 76, 35, 12, 'stalkL'), dizzy('dizR', 106, 35, 12, 'stalkR'),
    { id: 'eyeL', parent: 'stalkL', pivot: [76, 35], when: { flag: 'shield' }, svg: eye(76, 35, 12, { look: [-0.7, 0.2], lid: 0.34, tilt: 0.34, lidColor: C.tim }) },
    { id: 'eyeR', parent: 'stalkR', pivot: [106, 35], when: { flag: 'shield' }, svg: eye(106, 35, 12, { look: [-0.7, 0.2], lid: 0.34, tilt: -0.34, lidColor: C.tim }) },
    { id: 'sadL', parent: 'stalkL', pivot: [76, 35], when: { not: { flag: 'shield' } }, svg: eye(76, 35, 12, { look: [-0.5, 0.75], lid: 0.26, tilt: -0.4, lidColor: C.tim }) },
    { id: 'sadR', parent: 'stalkR', pivot: [106, 35], when: { not: { flag: 'shield' } }, svg: eye(106, 35, 12, { look: [-0.7, 0.7], lid: 0.26, tilt: 0.4, lidColor: C.tim }) + `<path d="M116 44C112 50 112 54 116 55C120 54 120 50 116 44Z" fill="${C.bang}" stroke="${INK}" stroke-width="2.5"/>` },
    { id: 'plaster', parent: 'body', pivot: [90, 60], when: { flag: 'hurt' }, svg: `<g transform="rotate(-14 90 62)"><rect x="79" y="57" width="22" height="10" rx="4.5" fill="${C.giay}" ${s}/><path d="M88 61v2M92 61v2" stroke="${C.dat}" stroke-width="2"/></g>` },
    { id: 'small', pivot: [122, 92], svg: `<path d="M120 94L128 84" stroke="${INK}" stroke-width="13"/><path d="M120 94L128 84" stroke="${C.sonSang}" stroke-width="6"/>` + vol('u2', 'M116 82C110 70 114 58 124 54C123 60 124 64 127 67C129 63 131 60 134 59C138 70 134 82 126 86C122 87 118 86 116 82Z', C.sonSang, C.son, '', -3, -4) },
    { id: 'arm', pivot: [54, 98], when: { flag: 'shield' }, svg: `<path d="M56 98C46 104 38 102 34 94" stroke="${INK}" stroke-width="19"/><path d="M56 98C46 104 38 102 34 94" stroke="${C.sonSang}" stroke-width="10"/>` },
    { id: 'pinch', parent: 'claw', pivot: [40, 66], when: { flag: 'shield' }, svg: vol('u4', 'M30 70C32 50 38 32 50 20C60 30 64 50 58 66C52 78 36 82 30 70Z', C.sonSang, C.sonDam, '', -4, -5) },
    { id: 'claw', pivot: [36, 98], when: { flag: 'shield' }, svg: vol('u3', 'M12 88C2 70 2 34 22 12C34 14 40 24 38 36L32 40L38 46L32 52L39 58C50 60 60 66 60 78C58 94 46 104 32 102C22 101 16 96 12 88Z', C.sonSang, C.sonSang, `<path d="M22 12C34 14 40 24 38 36L34 38C34 26 30 18 22 12ZM39 58C50 60 60 66 60 78C58 94 46 104 32 102C24 101 18 98 14 92C34 100 52 90 51 76C50 68 44 62 34 58Z" fill="${C.son}"/><path d="M12 62C11 46 15 32 22 23" stroke="${C.hongSang}" stroke-width="6"/>`) + swirl(33, 80, 12, { sw: 3.5 }) },
    { id: 'stump', pivot: [54, 98], when: { not: { flag: 'shield' } }, svg: `<path d="M58 97C48 103 40 100 34 94" stroke="${INK}" stroke-width="19"/><path d="M58 97C48 103 40 100 34 94" stroke="${C.sonSang}" stroke-width="10"/><path d="M42 84L30 78L30 86L20 84L25 92L16 98L26 100L26 108L36 104Z" fill="${C.sonSang}" stroke="${INK}" stroke-width="4"/><path d="M36 88L28 98" ${s}/><path d="M46 90L42 108L54 109L57 92Z" fill="${C.giay}" stroke="${INK}" stroke-width="3.5"/><path d="M48 98L54 99" stroke="${C.datSang}" stroke-width="2.5"/>` },
  ],
  poses: [{ state: 'eat', t: 0.3, flags: {} }],
  motion(t, s) {
    const ph = s.seed * 6.28, sh = !!(s.flags && s.flags.shield);
    if (s.state === 'stunned') {
      const w = Math.sin(t * 3.6 + ph);
      return { body: { r: 0.05 * w, dy: 6 }, stalkL: { r: -0.45 + 0.14 * w }, stalkR: { r: 0.45 + 0.14 * w }, mouth: { sy: 0.7 }, legsA: { sx: 1.16, sy: 0.85 }, legsB: { sx: 1.1, sy: 0.88 }, claw: { r: -0.22 + 0.04 * w, dy: 6 }, pinch: { r: 0.5 }, arm: { dy: 5 }, stump: { dy: 6, r: 0.1 * w }, small: { r: 0.4, dy: 5 }, eyeL: { o: 0 }, eyeR: { o: 0 }, sadL: { o: 0 }, sadR: { o: 0 }, dizL: { r: t * 6 }, dizR: { r: -t * 6 } };
    }
    const off = { dizL: { o: 0 }, dizR: { o: 0 } };
    if (s.state === 'eat') {
      // Càng lớn vung ra sau, bổ xuống và kẹp; không còn càng thì lao cả thân vào cắn.
      const p = beat(t, s), b = tw(p, [[0, 0], [0.34, -0.9], [0.48, 1.15], [0.58, 0.85], [0.7, 1], [1, 0]]), nip = tw(p, [[0, 0], [0.34, 1], [0.48, -0.15], [0.6, 0.5], [0.7, -0.15], [1, 0]]);
      return { ...off, body: { dx: -(sh ? 4 : 8) * b, r: -0.05 * b }, mouth: { sy: 0.25 + 0.75 * (sh ? 0.5 + 0.5 * Math.sin(t * 14) : Math.max(0, nip)) }, stalkL: { r: 0.18 * b }, stalkR: { r: 0.14 * b }, claw: { r: -0.36 * b, dx: -5 * b, dy: 3 * b }, pinch: { r: 0.5 * nip }, arm: { dx: -4 * b, dy: 1.5 * b }, stump: { dx: -8 * b, r: 0.3 * b }, small: { r: -0.35 * b, dx: -4 * b }, legsA: { dx: -2 * b }, legsB: {} };
    }
    // Đi ngang kiểu cua: lạch bạch nghiêng qua nghiêng lại, càng lớn nặng nên theo sau một nhịp.
    const p = t * 7 + ph, a = Math.sin(p), c = Math.cos(p), up = Math.abs(a);
    return {
      ...off, legsA: { dx: 5 * a, dy: -5 * Math.max(0, c) }, legsB: { dx: -5 * a, dy: -5 * Math.max(0, -c) },
      body: { dy: -3 * up, r: 0.045 * a }, stalkL: { r: 0.13 * Math.sin(p - 0.9) }, stalkR: { r: 0.13 * Math.sin(p - 1.3) }, mouth: { sy: sh ? 0.55 + 0.15 * Math.sin(t * 5) : -0.5 - 0.1 * Math.sin(t * 9) },
      claw: { r: 0.05 * Math.sin(p - 0.8), dy: -3 * Math.abs(Math.sin(p - 0.5)) }, pinch: { r: 0.14 + 0.16 * Math.max(0, Math.sin(t * 3.4 + ph)) }, arm: { dy: -2 * up },
      stump: { dy: -3 * up, r: 0.16 * Math.sin(p * 1.5) }, small: { r: 0.16 * Math.sin(p - 0.4) + (sh ? 0 : 0.2), dy: -3 * up },
    };
  },
};
