import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const vol = (id, d, base, dark, inner = '', dx = -5, dy = -6) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
// k của 'eat' chạy hết đúng lúc cắn trúng, nên canh cú bổ rơi vào k = 1; không có k thì tự đếm theo t.
const beat = (t, s) => (s.k > 0 ? (s.k + 0.44) % 1 : (t * 1.6 + s.seed) % 1);
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}` });
const limb = (d, col, w = 9) => `<path d="${d}" stroke="${INK}" stroke-width="${w}"/><path d="${d}" stroke="${col}" stroke-width="${w - 5}"/>`;
const THIGH = 'M70 104C66 90 82 68 100 44C106 36 118 40 116 52C110 72 102 92 90 106C82 114 73 113 70 104Z';
const WING = 'M54 72C70 62 112 74 135 96C128 104 100 104 72 98C56 94 46 82 54 72Z';

export default {
  id: 'caocao', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'thighB', pivot: [88, 98], svg: vol('g1', 'M82 100C80 88 94 70 108 48C114 40 126 44 124 54C120 72 112 90 102 102C94 110 84 108 82 100Z', C.hoe, C.hoeDam) },
    { id: 'shinB', parent: 'thighB', pivot: [117, 52], svg: limb('M117 52L128 116L116 119', C.hoeDam) },
    { id: 'armB', pivot: [66, 96], svg: limb('M64 96L72 108L66 119', C.hoeDam) },
    { id: 'belly', pivot: [60, 90], svg: vol('g2', 'M50 86C66 74 112 84 132 102C136 110 130 114 122 112C98 114 68 112 54 104C48 98 46 92 50 86Z', C.hoeSang, C.hoe) + `<path d="M84 100L82 111M98 101L97 113M112 102L112 113" ${s}/>` },
    { id: 'fan1', pivot: [60, 84], svg: vol('g3', WING, C.sonSang, C.son) },
    { id: 'fan2', pivot: [60, 84], svg: vol('g4', WING, C.son, C.sonDam) },
    { id: 'coat', pivot: [60, 84], svg: vol('g5', WING, C.la, C.laDam, `<path d="M70 76C82 75 94 78 104 82" stroke="${C.laSang}" stroke-width="5"/>`) + `<path d="M64 90C84 96 106 98 124 97" ${s}/>` },
    { id: 'armA', pivot: [54, 96], svg: limb('M52 96L42 106L36 119', C.hoeSang) },
    { id: 'feel', parent: 'head', pivot: [46, 26], svg: limb('M42 26C36 14 26 8 14 10', C.la, 8) + limb('M52 24C54 12 62 6 74 6', C.la, 8) },
    { id: 'jaw', parent: 'head', pivot: [34, 84], svg: `<path d="M18 82C22 100 32 106 42 104C50 100 52 92 52 84Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="4"/>` },
    { id: 'head', pivot: [52, 96], svg: vol('g6', 'M15 80C14 62 24 40 38 24C46 16 56 20 58 32C62 50 66 66 62 82C58 94 48 92 36 91C24 91 16 90 15 80Z', C.hoeSang, C.hoe, `<path d="M36 36C39 31 42 28 45 26" stroke="${C.diep}" stroke-width="5"/>`, -7, -6) + `<path d="M22 81C30 86 42 86 50 79" ${s}/><path d="M27 74v.1M34 75v.1" stroke="${INK}" stroke-width="4"/>` },
    dizzy('dizL', 28, 55, 11, 'head'), dizzy('dizR', 51, 52, 11, 'head'),
    { id: 'eyes', parent: 'head', pivot: [40, 54], svg: eye(28, 55, 11, { look: [-0.7, 0.25], lid: 0.36, tilt: 0.05, lidColor: C.la }) + eye(51, 52, 11, { look: [-0.7, 0.25], lid: 0.22, tilt: -0.3, lidColor: C.la }) },
    { id: 'plaster', parent: 'head', pivot: [50, 34], when: { flag: 'hurt' }, svg: `<g transform="rotate(64 53 34)"><rect x="43" y="29.5" width="20" height="9" rx="4" fill="${C.giay}" ${s}/><path d="M51 33v2M55 33v2" stroke="${C.dat}" stroke-width="2"/></g>` },
    { id: 'thighA', pivot: [80, 104], svg: vol('g7', THIGH, C.hoeSang, C.hoe) + `<path d="M86 78L96 84M80 88L91 94M93 67L103 73" ${s}/>` },
    { id: 'shinA', parent: 'thighA', pivot: [108, 48], svg: limb('M108 48L120 114L104 119', C.hoeSang, 10) + `<path d="M112 74L119 72M114 86L121 84M116 98L123 96" ${s}/>` },
  ],
  poses: [{ state: 'jump', k: 0.42, flags: {} }],
  motion(t, s) {
    const ph = s.seed * 6.28;
    if (s.state === 'stunned') {
      const w = Math.sin(t * 3.8 + ph);
      return { head: { r: -0.14 + 0.1 * w, dy: 5 }, feel: { r: 0.3 * w, sy: 0.7 }, jaw: { sy: 0.8 }, thighA: { r: 0.22, dy: -3 }, shinA: { r: -0.52 }, thighB: { r: 0.26, dy: -3 }, shinB: { r: -0.55 }, belly: { dy: 3 }, coat: { dy: 3, r: -0.05 }, fan1: { dy: 3 }, fan2: { dy: 3, r: -0.13 }, armA: { r: 0.2 }, armB: { r: -0.2 }, eyes: { o: 0 }, dizL: { r: t * 6.5 }, dizR: { r: -t * 6.5 } };
    }
    const off = { dizL: { o: 0 }, dizR: { o: 0 } };
    if (s.state === 'jump') {
      // Nhún sâu (0-0,2), bật duỗi thẳng chân, xòe cánh giữa đường, co chân đón đất, nhún nảy khi chạm.
      const k = Math.min(1, Math.max(0, s.k || 0));
      const crouch = tw(k, [[0, 0], [0.16, 1], [0.24, -0.4], [0.84, -0.2], [0.92, 0.85], [1, 0]]);
      const kick = tw(k, [[0, 0], [0.16, -0.25], [0.28, 1], [0.55, 0.75], [0.86, 0.1], [1, 0]]);
      const open = tw(k, [[0, 0], [0.18, 0], [0.34, 1.1], [0.72, 0.95], [0.9, 0.1], [1, 0]]);
      const tilt = tw(k, [[0, 0], [0.16, -0.08], [0.3, 0.3], [0.6, 0.05], [0.84, -0.2], [1, 0]]);
      const lift = -46 * Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.17) / 0.69)));
      const buzz = open * 0.14 * Math.sin(t * 70), y = lift + 9 * Math.max(0, crouch), c2 = Math.cos(tilt), s2 = Math.sin(tilt);
      // Các lớp không chung cha nên tự xoay quanh tâm thân (68, 92).
      const at = (px, py, o = {}) => ({ dx: (px - 68) * (c2 - 1) - (py - 92) * s2 + (o.dx || 0), dy: (px - 68) * s2 + (py - 92) * (c2 - 1) + y + (o.dy || 0), r: tilt + (o.r || 0), sx: o.sx ?? 1, sy: o.sy ?? 1 });
      return {
        ...off, head: at(52, 96, { r: -0.6 * tilt + 0.1 * crouch, dx: -3 * kick }), feel: { r: 0.55 * open + 0.2 * crouch }, jaw: { sy: 0.25 + 0.6 * open },
        belly: at(60, 90), coat: at(60, 84, { r: -0.62 * open + buzz * 0.5 }), fan2: at(60, 84, { r: -1.02 * open + buzz }), fan1: at(60, 84, { r: -1.42 * open - buzz }),
        armA: at(54, 96, { r: 0.9 * open - 0.2 * crouch }), armB: at(66, 96, { r: 0.8 * open }),
        thighA: at(80, 104, { r: 1.3 * kick - 0.12 * crouch, dy: -4 * crouch }), shinA: { r: -1.95 * kick + 0.18 * crouch },
        thighB: at(88, 98, { r: 1.12 * kick - 0.12 * crouch, dy: -4 * crouch }), shinB: { r: -1.75 * kick + 0.18 * crouch },
      };
    }
    if (s.state === 'eat') {
      const p = beat(t, s), b = tw(p, [[0, 0], [0.3, -0.75], [0.44, 1.1], [0.62, 0.85], [0.76, 1.05], [1, 0]]), m = p < 0.44 ? tw(p, [[0, 0.1], [0.3, 1], [0.44, 0.1]]) : 0.1 + 0.55 * Math.abs(Math.sin((p - 0.44) * 17));
      return { ...off, head: { dx: -5 * b, dy: 3 * b, r: -0.16 * b }, jaw: { sy: m, dx: 2 * Math.sin(t * 20) * (p > 0.44 ? 1 : 0) }, feel: { r: 0.3 * b }, armA: { r: -0.2 * b, dx: -2 * b }, armB: {}, coat: { r: -0.04 * b }, thighA: { r: -0.04 * b }, shinA: { r: 0.04 * b } };
    }
    // Đi lò cò: tích lực, tưng một cái nhỏ, rơi xuống nhún.
    const p = (t * 1.9 + s.seed) % 1;
    const sq = tw(p, [[0, 0], [0.22, 1], [0.38, -0.7], [0.6, -0.3], [0.76, 0.9], [0.88, -0.2], [1, 0]]), hop = p > 0.26 && p < 0.72 ? Math.sin(((p - 0.26) / 0.46) * Math.PI) : 0, y = -9 * hop + 3.5 * Math.max(0, sq);
    return {
      ...off, belly: { dy: y, r: 0.04 * sq }, coat: { dy: y, r: -0.1 * hop }, fan2: { dy: y, r: -0.16 * hop }, fan1: { dy: y, r: -0.05 * hop },
      head: { dy: y + 1.5 * sq, dx: -2 * hop, r: 0.05 * sq }, feel: { r: 0.22 * hop - 0.12 * sq }, jaw: { sy: 0.12 },
      thighA: { r: 0.2 * hop - 0.1 * sq, dy: y }, shinA: { r: -0.24 * hop + 0.12 * sq }, thighB: { r: 0.17 * hop - 0.1 * sq, dy: y }, shinB: { r: -0.2 * hop + 0.12 * sq },
      armA: { dy: -9 * hop, r: 0.3 * hop }, armB: { dy: -9 * hop, r: 0.3 * hop },
    };
  },
};
