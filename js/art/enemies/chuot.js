import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const vol = (id, d, base, dark, inner = '', dx = -6, dy = -7) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
// k của 'eat' chạy hết đúng lúc cắn trúng, nên canh cú bổ rơi vào k = 1; không có k thì tự đếm theo t.
const beat = (t, s) => (s.k > 0 ? (s.k + 0.36) % 1 : (t * 1.55 + s.seed) % 1);
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}` });
const paw = (x, col) => `<path d="M${x - 3} 98L${x - 5} 112C${x - 14} 111 ${x - 16} 120 ${x - 8} 121H${x + 4}C${x + 8} 121 ${x + 8} 116 ${x + 7} 98Z" fill="${col}" stroke="${INK}" stroke-width="4"/>`;
const ear = (id, x, y, r, dark) => vol(id, `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`, dark ? C.dat : C.datSang, dark ? C.datDam : C.dat) + `<circle cx="${x - 1}" cy="${y + 1}" r="${r * 0.58}" fill="${dark ? C.hongDam : C.hong}" ${s}/>${dark ? '' : swirl(x - 1, y + 1, r * 0.34, { color: C.hongDam, sw: 2.8 })}`;

export default {
  id: 'chuot', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'tail', pivot: [116, 100], svg: `<path d="M112 102C134 106 136 84 126 74C117 64 120 52 131 49" stroke="${INK}" stroke-width="10"/><path d="M112 102C134 106 136 84 126 74C117 64 120 52 131 49" stroke="${C.hong}" stroke-width="4.5"/>` },
    { id: 'footB2', pivot: [104, 98], svg: paw(104, C.dat) },
    { id: 'footF2', pivot: [56, 98], svg: paw(56, C.dat) },
    { id: 'body', pivot: [88, 108], svg: vol('cb', 'M54 88C58 66 80 58 98 64C118 70 128 88 122 102C116 114 98 115 82 114C64 114 52 106 54 88Z', C.datSang, C.dat, `<path d="M80 72C86 69 92 69 97 70" stroke="${C.giay}" stroke-width="5"/>`) },
    { id: 'footB', pivot: [112, 98], svg: paw(110, C.datSang) },
    { id: 'footF', pivot: [68, 98], svg: paw(68, C.datSang) },
    { id: 'scarf', pivot: [82, 84], svg: `<path d="M80 86C92 94 104 88 116 96C112 100 111 103 113 109C102 104 92 108 78 98Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="4"/><path d="M78 74C94 72 104 58 126 62C121 68 121 73 125 80C110 78 98 90 80 92Z" fill="${C.son}" stroke="${INK}" stroke-width="4"/><path d="M88 80C98 78 106 70 115 69" stroke="${C.sonSang}" stroke-width="4"/>` },
    { id: 'earB', parent: 'head', pivot: [38, 58], svg: ear('c1', 34, 40, 17, true) },
    { id: 'jaw', parent: 'head', pivot: [50, 94], svg: `<path d="M22 92C24 108 36 113 50 108C58 104 60 98 58 92Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="4"/><path d="M34 106C38 102 46 102 50 106C46 109 38 110 34 106Z" fill="${C.hong}"/>` },
    { id: 'teeth', parent: 'head', pivot: [30, 96], svg: `<path d="M23 95H39V106C39 109 32 109 31 106C30 109 23 109 23 106Z" fill="${C.diep}" ${s}/><path d="M31 96V105" stroke="${INK}" stroke-width="2.5"/>` },
    { id: 'head', pivot: [66, 92], svg: vol('ch', 'M8 87C10 79 21 76 27 66C33 54 45 48 58 49C76 51 86 64 84 79C82 94 68 101 48 101C28 101 9 98 8 87Z', C.datSang, C.dat, `<path d="M34 63C39 57 46 54 53 54" stroke="${C.giay}" stroke-width="5"/><path d="M8 90C22 94 40 94 48 90C46 104 20 104 8 100Z" fill="${C.giay}"/>`) + `<path d="M24 92C32 95 40 95 47 91" ${s}/><path d="M58 88L70 86M58 92L69 95" ${s}/><circle cx="12" cy="84" r="7" fill="${C.hongDam}" stroke="${INK}" stroke-width="4"/><circle cx="10" cy="82" r="2" fill="${C.diep}"/>` },
    dizzy('dizL', 36, 73, 10.5, 'head'), dizzy('dizR', 60, 71, 10.5, 'head'),
    { id: 'eyes', parent: 'head', pivot: [48, 72], svg: eye(36, 73, 10.5, { look: [-0.75, 0.15], lid: 0.2, tilt: 0.3, lidColor: C.dat }) + eye(60, 71, 10.5, { look: [-0.75, 0.15], lid: 0.38, tilt: -0.22, lidColor: C.dat }) },
    { id: 'earA', parent: 'head', pivot: [70, 56], svg: ear('c2', 74, 38, 18, false) },
    { id: 'plaster', parent: 'earA', pivot: [84, 30], when: { flag: 'hurt' }, svg: `<g transform="rotate(50 84 28)"><rect x="73" y="23" width="22" height="10" rx="4.5" fill="${C.giay}" ${s}/><path d="M82 27v2M86 27v2" stroke="${C.dat}" stroke-width="2"/></g>` },
  ],
  poses: [{ state: 'walk', t: 0.38, flags: { hurt: true } }],
  motion(t, s) {
    const ph = s.seed * 6.28;
    if (s.state === 'stunned') {
      const w = Math.sin(t * 4 + ph);
      return { head: { r: 0.1 * w, dy: 5 }, earA: { r: 0.45 + 0.08 * w }, earB: { r: -0.45 + 0.08 * w }, tail: { r: 0.35, sy: 0.7 }, jaw: { sy: 0.9 }, body: { sy: 0.95, sx: 1.03 }, scarf: { r: 0.4 }, footF: { dx: -6 }, footB: { dx: 5 }, eyes: { o: 0 }, dizL: { r: t * 7 }, dizR: { r: -t * 7 } };
    }
    const off = { dizL: { o: 0 }, dizR: { o: 0 } };
    if (s.state === 'eat') {
      // Gặm liên tục: hai nhịp răng nhỏ rồi một cú giật mạnh.
      const p = beat(t, s), b = tw(p, [[0, 0], [0.22, -0.7], [0.36, 1], [0.7, 0.85], [0.8, 1.15], [1, 0]]), n = Math.abs(Math.sin(p * 22)) * (p > 0.34 && p < 0.8 ? 1 : 0);
      return { ...off, head: { dx: -8 * b, dy: 2 * b - 2 * n, r: -0.1 * b }, jaw: { sy: 0.15 + (p < 0.36 ? tw(p, [[0, 0], [0.24, 0.95], [0.36, 0]]) : 0.75 * n) }, teeth: { dy: -1.5 * n }, earA: { r: 0.22 * b - 0.05 * n }, earB: { r: 0.18 * b }, body: { dx: -3 * b, sx: 1 + 0.03 * b }, tail: { r: 0.2 * Math.sin(t * 8 + ph) }, scarf: { r: 0.12 * b }, footB: {}, footF: { dx: -2 * b } };
    }
    // Phi nước đại: chụm rồi duỗi, tai và đuôi chậm nửa nhịp.
    const p = t * 12.5 + ph, g = Math.sin(p), hop = Math.max(0, Math.sin(p + 0.7));
    const F = (o) => ({ r: 0.75 * Math.sin(p + o), dy: -5 * Math.max(0, Math.cos(p + o)) - 3 * hop });
    return {
      ...off,
      body: { sx: 1 + 0.055 * g, sy: 1 - 0.05 * g, dy: -5 * hop, r: 0.045 * Math.cos(p) },
      head: { dx: -4 * g, dy: -4 * hop + 1.5 * g, r: 0.06 * Math.sin(p - 0.7) },
      earA: { r: 0.2 + 0.2 * Math.sin(p - 1.5), sy: 1 + 0.06 * g }, earB: { r: 0.16 + 0.18 * Math.sin(p - 1.8) },
      jaw: { sy: 0.2 }, teeth: { dy: 0.8 * g },
      tail: { r: 0.24 * Math.sin(p - 1.2), dy: -4 * hop, dx: 2 * g }, scarf: { r: 0.16 * Math.sin(p * 1.5 - 1), dy: -4 * hop, sx: 1.08 + 0.1 * Math.sin(p - 1) },
      footF: F(0), footF2: F(0.7), footB: F(2.9), footB2: F(3.6),
    };
  },
};
