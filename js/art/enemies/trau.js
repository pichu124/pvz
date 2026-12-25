import { INK, C, eye, cheek, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
/** Khối có bóng: tô màu đậm rồi đè màu nền lệch về phía sáng, cắt gọn trong viền. */
const vol = (id, d, base, dark, dx, dy, inner = '', sw = 5) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${-dx} ${-dy})"/>${inner}</g><path d="${d}" stroke="${INK}" stroke-width="${sw}"/>`;
const leg = (id, x, fill, dark) => vol(id, `M${x - 11} 92C${x - 13} 104 ${x - 12} 116 ${x - 12} 124C${x - 11} 129 ${x + 11} 129 ${x + 12} 124C${x + 12} 116 ${x + 13} 104 ${x + 11} 92Z`, fill, dark, 6, 0, `<path d="M${x - 16} 120H${x + 16}V134H${x - 16}Z" fill="${C.datSang}" ${s}/>`);
const HORNS = 'M126 48C108 46 98 32 102 12C108 26 118 34 132 36L154 35C166 32 175 24 179 9C186 30 176 46 158 49Z';

const smooth = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };

export default {
  id: 'trau', w: 190, h: 140, anchor: [95, 130],
  layers: [
    { id: 'tail', parent: 'body', pivot: [28, 66], svg: `<path d="M30 64C16 66 10 80 13 94" stroke="${INK}" stroke-width="10"/><path d="M30 64C16 66 10 80 13 94" stroke="${C.than}" stroke-width="4"/><path d="M13 90C5 98 6 108 12 114C20 108 21 98 13 90Z" fill="${C.thanDam}" stroke="${INK}" stroke-width="4"/>` },
    { id: 'legF1', pivot: [122, 100], svg: leg('a', 124, C.than, C.thanDam) },
    { id: 'legB1', pivot: [58, 100], svg: leg('b', 60, C.than, C.thanDam) },
    { id: 'legF2', pivot: [104, 100], svg: leg('c', 104, C.thanSang, C.than) },
    { id: 'legB2', pivot: [38, 100], svg: leg('d', 39, C.thanSang, C.than) },
    { id: 'body', pivot: [84, 112], svg: vol('bo', 'M22 82C18 58 42 48 76 52C104 48 132 52 140 74C144 94 134 106 110 107L56 107C34 107 24 100 22 82Z', C.thanSang, C.than, 10, 10, `<path d="M32 74C36 64 44 60 54 59" stroke="${C.giay}" stroke-width="5"/>${swirl(47, 84, 12, { sw: 3.5 })}`) + `<path d="M66 53C64 72 66 84 70 91L98 91C102 80 102 66 98 52Z" fill="${C.son}" ${S}/><path d="M69 84H99" stroke="${INK}" stroke-width="10"/><path d="M71 84.5H97" stroke="${C.hoe}" stroke-width="5"/>` },
    // Chú bé chăn trâu thổi sáo, đội lá sen.
    { id: 'boy', parent: 'body', pivot: [70, 58], svg: `<path d="M54 62C52 48 57 40 68 40C80 40 85 48 83 62Z" fill="${C.son}" ${S}/><path d="M72 60C80 60 86 63 87 70L88 78" stroke="${INK}" stroke-width="13"/><path d="M72 60C80 60 86 63 87 70L88 77" stroke="${C.hoeSang}" stroke-width="6"/><path d="M58 60H78" stroke="${INK}" stroke-width="13"/><path d="M58 60H78" stroke="${C.chamSang}" stroke-width="6"/>` },
    { id: 'kid', parent: 'boy', pivot: [68, 42], svg: `<circle cx="69" cy="29" r="15" fill="${C.hoeSang}" ${S}/><path d="M58 40C66 45 78 43 83 33C84 38 78 44 70 44C64 44 60 42 58 40Z" fill="${C.hoe}"/><path d="M66 28Q69 24 72 28M77 27Q79 24 82 27" ${s}/>${cheek(68, 35, 3.4)}<path d="M53 30L50 38" stroke="${INK}" stroke-width="6"/>` },
    { id: 'hat', parent: 'kid', pivot: [68, 20], svg: vol('ha', 'M44 26C42 10 56 4 69 5C84 4 96 12 94 25C88 20 84 25 80 21C75 25 70 25 66 21C60 26 56 22 52 26C49 23 46 24 44 26Z', C.la, C.laDam, 5, 3, `<path d="M69 7L56 20M69 7L70 19M69 7L83 18" stroke="${C.laSang}" stroke-width="3"/>`) + `<path d="M69 6L70 4" ${S}/>` },
    { id: 'flute', parent: 'kid', pivot: [70, 46], svg: `<path d="M78 37L105 47" stroke="${INK}" stroke-width="10"/><path d="M78 37L105 47" stroke="${C.hoe}" stroke-width="4"/><path d="M66 48C72 54 82 52 87 43" stroke="${INK}" stroke-width="11"/><path d="M66 48C72 54 82 52 87 43" stroke="${C.hoeSang}" stroke-width="5"/>` },
    { id: 'note', pivot: [38, 36], svg: `<path d="M41 42V24L51 28" stroke="${INK}" stroke-width="4"/><ellipse cx="37" cy="42" rx="5.5" ry="4.2" fill="${INK}"/>` },
    { id: 'horns', parent: 'head', pivot: [142, 46], svg: vol('ho', HORNS, C.giay, C.datSang, 3, 5, `<path d="M108 34L114 27M116 42L121 33M164 42L161 33M173 34L166 28" ${s}/>`) },
    { id: 'earB', parent: 'head', pivot: [174, 62], svg: vol('eb', 'M168 56C176 50 183 52 185 58C183 68 176 72 168 70Z', C.than, C.thanDam, 3, 3) },
    { id: 'head', pivot: [124, 78], svg: vol('hd', 'M116 64C116 46 130 41 145 41C163 41 174 48 176 62C185 76 186 98 172 107C156 114 134 111 126 98C118 88 116 76 116 64Z', C.thanSang, C.than, 7, 8, `<path d="M123 62C125 54 130 50 136 48" stroke="${C.giay}" stroke-width="4.5"/>`) + `<path d="M138 42C140 52 154 52 157 42" fill="${C.than}" ${s}/>` },
    { id: 'ear', parent: 'head', pivot: [120, 62], svg: vol('en', 'M122 54C112 48 100 52 96 62C102 74 114 76 122 72Z', C.thanSang, C.than, 4, 5, `<path d="M118 60C112 58 106 60 103 63C108 68 114 68 118 67Z" fill="${C.hong}"/>`) },
    { id: 'jaw', parent: 'head', pivot: [154, 98], svg: `<path d="M136 98C140 112 170 114 178 98Z" fill="${C.giay}" ${S}/>` },
    { id: 'grass', parent: 'jaw', pivot: [174, 102], svg: `<path d="M164 101C173 104 179 102 182 95M170 103C177 108 182 107 184 104" stroke="${INK}" stroke-width="7"/><path d="M164 101C173 104 179 102 182 95M170 103C177 108 182 107 184 104" stroke="${C.la}" stroke-width="3"/>` },
    { id: 'muzzle', parent: 'head', pivot: [156, 92], svg: vol('mu', 'M134 92C134 82 145 78 157 78C172 78 183 83 183 93C183 102 171 105 158 105C145 105 134 102 134 92Z', C.giay, C.datSang, 3, 3) + `<ellipse cx="150" cy="89" rx="3.2" ry="4.4" fill="${INK}"/><ellipse cx="168" cy="89" rx="3.2" ry="4.4" fill="${INK}"/>` },
    { id: 'shut', parent: 'head', pivot: [150, 66], svg: [[138, 67, 8.5], [162, 66, 8.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.than}" ${s}/><path d="M${x - r + 2} ${y + 1}Q${x} ${y + 7} ${x + r - 2} ${y + 1}" ${s}/>`).join('') },
    { id: 'glare', parent: 'head', pivot: [150, 66], svg: eye(138, 67, 8.5, { look: [0.5, 0], lid: 0.3, tilt: 0.45, lidColor: C.than }) + eye(162, 66, 8.5, { look: [0.5, 0], lid: 0.3, tilt: -0.45, lidColor: C.than }) },
    { id: 'eyes', parent: 'head', pivot: [150, 66], svg: eye(138, 67, 8.5, { look: [0.5, 0.1], lid: 0.2, tilt: -0.12, lidColor: C.than }) + eye(162, 66, 8.5, { look: [0.5, 0.1], lid: 0.2, tilt: 0.12, lidColor: C.than }) },
    { id: 'bell', parent: 'head', pivot: [128, 98], svg: `<path d="M120 92C124 102 130 106 138 108" stroke="${INK}" stroke-width="9"/><path d="M120 92C124 102 130 106 138 108" stroke="${C.son}" stroke-width="4"/><path d="M121 106C121 99 133 99 133 106L136 116H118Z" fill="${C.hoe}" stroke="${INK}" stroke-width="4"/><circle cx="127" cy="119" r="3" fill="${INK}"/>` },
  ],
  motion(t, st) {
    const seed = st.seed * 6.28;
    if (st.state === 'charge' || st.state === 'run') {
      // Phi: thân bật lên khi co chân, đầu cúi chĩa sừng, chú bé bị xóc bám theo trễ nửa nhịp.
      const g = t * 15 + seed, a = Math.sin(g), up = Math.max(0, Math.sin(g - 0.5)), late = Math.sin(g - 1.3);
      const fl = (q) => ({ dx: 13 * Math.sin(q), dy: -8 * Math.max(0, Math.cos(q)) - 4 * up, r: -0.5 * Math.sin(q) });
      const br = 0.07 * Math.sin(g + 0.9), hop = 7 * Math.max(0, late);
      return {
        body: { dy: -9 * up, r: br, sx: 1.04 + 0.03 * a, sy: 0.97 - 0.03 * a }, legF1: fl(g), legF2: fl(g + 0.5), legB1: fl(g + 3), legB2: fl(g + 3.5),
        head: { dx: 6 + 2 * a, dy: 10 - 8 * up, r: 0.3 + 0.06 * Math.sin(g + 0.5) }, ear: { r: 0.45 + 0.2 * late }, earB: { r: 0.3 + 0.2 * late }, bell: { r: 0.5 * late },
        tail: { r: 0.95 + 0.25 * late }, boy: { dy: -hop, r: -0.16 + 0.07 * late }, kid: { r: 0.06 * late }, hat: { dy: -5 - 5 * Math.max(0, Math.sin(g - 2)), r: -0.3 - 0.12 * late }, flute: { dx: 10, dy: -1, r: -0.42 + 0.08 * a },
        eyes: { o: 0 }, note: { o: 0 }, grass: { o: 0 }, jaw: { dy: 2, sy: 1.15 },
      };
    }
    const w = Math.sin(t * 1.7 + seed), chewing = smooth(-0.3, 0.1, Math.sin(t * 0.7 + seed)), c = t * 7.5 + seed;
    // Vẫy tai hai cái liền rồi nghỉ, thỉnh thoảng quất đuôi.
    const fe = (t * 0.27 + st.seed) % 1, flick = fe < 0.13 ? Math.sin((fe / 0.13) * 12.57) * (1 - fe / 0.13) : 0, te = (t * 0.19 + st.seed * 0.6) % 1, whip = te < 0.2 ? Math.sin((te / 0.2) * 9.42) * (1 - te / 0.2) : 0;
    const nt = (t * 0.45 + st.seed) % 1, sway = Math.sin(t * 2.1 + seed), blink = (t * 0.24 + st.seed) % 1 > 0.96;
    return {
      body: { sy: 1 + 0.018 * w, sx: 1 - 0.008 * w }, head: { dy: 1.5 * Math.sin(t * 1.7 + seed - 0.8), r: 0.03 * Math.sin(t * 0.85 + seed) },
      jaw: { dx: 3 * Math.sin(c) * chewing, dy: (1.5 + 1.5 * Math.cos(c)) * chewing }, muzzle: { dx: 0.9 * Math.sin(c) * chewing, sy: 1 + 0.02 * Math.cos(c) * chewing }, grass: { r: 0.16 * Math.sin(c - 0.8) * chewing },
      ear: { r: 0.08 * w - 0.6 * flick }, earB: { r: -0.05 * w + 0.35 * flick }, tail: { r: 0.12 * Math.sin(t * 1.3 + seed) + 0.7 * whip }, bell: { r: 0.05 * w + 0.12 * flick },
      boy: { r: 0.035 * sway }, kid: { r: 0.06 * Math.sin(t * 2.1 + seed - 0.6), dy: -0.8 * sway }, hat: { r: 0.04 * Math.sin(t * 2.1 + seed - 1.2) }, flute: { r: 0.05 * Math.sin(t * 4.2 + seed) },
      note: { dx: 4 * Math.sin(nt * 9) - 12 * nt + 6, dy: -22 * nt, o: Math.sin(nt * Math.PI), sx: 0.7 + 0.4 * nt, sy: 0.7 + 0.4 * nt }, eyes: { o: blink ? 0 : 1 }, glare: { o: blink ? 0 : 1 },
    };
  },
};
