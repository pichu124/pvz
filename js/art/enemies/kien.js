import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
// Khối có bóng: phần tối là chính hình đó, phần sáng là bản sao lệch lên trái, cắt theo viền nên bóng luôn khít.
const vol = (id, d, base, dark, inner = '', dx = -5, dy = -6) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
// Nội suy mềm qua các mốc [p, giá trị].
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
// k của 'eat' chạy hết đúng lúc cắn trúng, nên canh cú bổ rơi vào k = 1; không có k thì tự đếm theo t.
const beat = (t, s) => (s.k > 0 ? (s.k + 0.46) % 1 : (t * 1.9 + s.seed) % 1);
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.4 })}` });
const leg = (d, col) => `<path d="${d}" stroke="${INK}" stroke-width="8"/><path d="${d}" stroke="${col}" stroke-width="3"/>`;

export default {
  id: 'kien', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'legsB', pivot: [74, 100], svg: leg('M66 98L58 108L52 118', C.sonDam) + leg('M76 98L78 110L76 118', C.sonDam) + leg('M84 96L98 106L104 118', C.sonDam) },
    { id: 'flame', pivot: [108, 82], svg: `<path d="M94 80C92 68 100 64 99 50C107 55 109 61 110 66C114 62 115 55 113 47C126 56 131 76 118 92Z" fill="${C.hoe}" stroke="${INK}" stroke-width="4.5"/><path d="M103 80C102 73 106 70 107 64C111 68 112 72 114 73C116 71 117 68 117 65C122 74 120 82 114 88Z" fill="${C.sonSang}"/>` },
    { id: 'butt', pivot: [82, 98], svg: vol('kb', 'M78 92C78 76 91 69 104 72C119 76 122 94 112 104C102 112 78 109 78 92Z', C.son, C.sonDam, `<path d="M86 80C89 77 93 76 96 76" stroke="${C.sonSang}" stroke-width="4.5"/>`) + swirl(99, 91, 9.5, { sw: 3 }) },
    { id: 'waist', pivot: [74, 100], svg: vol('kw', 'M62 94C62 86 68 82 75 82C83 82 88 87 88 94C88 102 82 106 75 106C67 106 62 102 62 94Z', C.son, C.sonDam, '', -3, -4) },
    { id: 'legsA', pivot: [74, 100], svg: leg('M70 102L62 110L64 119', C.son) + leg('M80 102L90 108L92 119', C.son) },
    { id: 'feel', parent: 'head', pivot: [48, 66], svg: `<path d="M40 64C40 54 36 50 25 50M56 64C57 52 62 47 73 47" stroke="${INK}" stroke-width="5"/><circle cx="24" cy="50" r="4.5" fill="${C.hoe}" stroke="${INK}" stroke-width="3.5"/><circle cx="74" cy="47" r="4.5" fill="${C.hoe}" stroke="${INK}" stroke-width="3.5"/>` },
    { id: 'head', pivot: [58, 96], svg: vol('kh', 'M25 82C25 67 35 60 48 60C61 60 71 67 71 82C71 98 60 106 47 106C35 106 25 97 25 82Z', C.son, C.sonDam, `<path d="M33 72C36 67 40 65 45 65" stroke="${C.sonSang}" stroke-width="5"/>`) },
    { id: 'biteL', parent: 'head', pivot: [38, 100], svg: `<path d="M40 97C28 97 21 107 28 118C32 119 33 115 32 112C36 113 42 108 44 102Z" fill="${C.hoe}" stroke="${INK}" stroke-width="4"/>` },
    { id: 'biteR', parent: 'head', pivot: [54, 100], svg: `<path d="M52 97C64 97 69 107 61 118C57 119 56 115 58 112C53 113 48 108 47 102Z" fill="${C.hoeDam}" stroke="${INK}" stroke-width="4"/>` },
    { id: 'grin', parent: 'head', pivot: [46, 95], svg: `<path d="M33 93C40 98 52 98 60 92" ${s}/>` },
    dizzy('dizL', 37, 81, 9, 'head'), dizzy('dizR', 57, 81, 9, 'head'),
    { id: 'eyes', parent: 'head', pivot: [47, 81], svg: eye(37, 81, 9, { look: [-0.7, 0.2], lid: 0.3, tilt: 0.42, lidColor: C.sonDam }) + eye(57, 81, 9, { look: [-0.7, 0.2], lid: 0.3, tilt: -0.42, lidColor: C.sonDam }) },
    { id: 'plaster', parent: 'head', pivot: [60, 66], when: { flag: 'hurt' }, svg: `<g transform="rotate(38 60 68)"><rect x="50" y="63.5" width="20" height="9" rx="4" fill="${C.giay}" ${s}/><path d="M58 67v2M62 67v2" stroke="${C.dat}" stroke-width="2"/></g>` },
  ],
  poses: [{ state: 'eat', t: 0.3, flags: {} }],
  motion(t, s) {
    const ph = s.seed * 6.28, fl = { r: 0.12 * Math.sin(t * 17 + ph) + 0.06 * Math.sin(t * 29), sy: 1 + 0.14 * Math.sin(t * 23 + ph), sx: 1 - 0.08 * Math.sin(t * 23 + ph) };
    if (s.state === 'stunned') {
      const w = Math.sin(t * 5 + ph);
      return { flame: { sy: 0.42 + 0.05 * w, sx: 0.8, o: 1 }, head: { r: 0.12 * w, dy: 3 }, feel: { r: -0.18 * w, sy: 0.75 }, biteL: { r: -0.35 }, biteR: { r: 0.35 }, legsA: { sx: 1.18, sy: 0.92, dy: 1 }, legsB: { sx: 1.18, sy: 0.92, dy: 1 }, butt: { dy: 3 }, waist: { dy: 3 }, eyes: { o: 0 }, dizL: { r: t * 7 }, dizR: { r: -t * 7 }, grin: { sy: -1 } };
    }
    const off = { dizL: { o: 0 }, dizR: { o: 0 }, flame: fl };
    if (s.state === 'eat') {
      const p = beat(t, s), b = tw(p, [[0, 0], [0.32, -0.6], [0.46, 1], [0.62, 0.75], [0.74, 1], [1, 0]]), open = tw(p, [[0, 0.15], [0.34, 1], [0.46, -0.35], [0.6, 0.5], [0.72, -0.3], [1, 0.15]]);
      return { ...off, head: { dx: -9 * b, dy: 2 * b, r: -0.13 * b }, feel: { r: 0.25 * b }, biteL: { r: 0.5 * open }, biteR: { r: -0.5 * open }, waist: { dx: -4 * b }, butt: { dx: -2 * b, dy: 3 * b, r: 0.16 * b }, legsA: { dx: -1.5 * b }, legsB: {}, flame: { ...fl, dx: -2 * b, dy: 3 * b } };
    }
    // Bước lon ton kiểu diễu binh: nửa nhịp chân A nhấc, nửa nhịp chân B nhấc, đầu gật ngược pha.
    const p = t * 15 + ph, a = Math.sin(p), up = Math.abs(Math.cos(p));
    return {
      ...off,
      legsA: { dx: 5 * a, dy: -4 * Math.max(0, Math.cos(p)) }, legsB: { dx: -5 * a, dy: -4 * Math.max(0, -Math.cos(p)) },
      waist: { dy: -1.5 * up }, butt: { dy: -4 * up, r: 0.07 * a }, flame: { ...fl, dy: -4 * up },
      head: { dy: -2.5 * (1 - up), r: 0.06 * a }, feel: { r: 0.12 * Math.sin(p - 1.1) }, biteL: { r: 0.12 * a }, biteR: { r: -0.12 * a },
    };
  },
};
