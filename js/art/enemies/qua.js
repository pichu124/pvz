import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const vol = (id, d, base, dark, inner = '', dx = -6, dy = -7) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}` });
const WA = 'M80.8 72C74.5 52 79.2 26 93.5 6C99.8 10 101.4 18 100.6 25C106.1 15 114 10 121.9 11C121.9 20 118.7 27 114.8 32C121.9 28 129.8 28 135.3 32C131.4 42 124.3 48 117.2 51C122.7 51 127.4 54 130.6 58C120.3 70 107.7 80 96.6 82C88.7 82 84 80 80.8 72Z';
const WB = 'M54 66C46 50 48 28 62 8C70 12 72 20 71 27C78 18 86 14 96 15C96 24 92 30 88 35C94 33 102 34 108 38C100 52 88 64 76 70C66 74 58 74 54 66Z';

export default {
  id: 'qua', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'wingB', pivot: [62, 66], svg: vol('q1', WB, C.chamDam, C.thanDam) },
    { id: 'tail', pivot: [104, 82], svg: vol('q2', 'M98 70L124 66C132 66 133 74 126 77C136 78 137 87 128 89C134 93 130 101 122 99L96 92Z', C.than, C.thanDam) + `<path d="M108 78L124 77M106 85L124 89" ${s}/>` },
    { id: 'feet', pivot: [76, 100], svg: `<path d="M68 98L66 112M66 112L57 113M66 112L62 119M66 112L71 118M86 98L86 111M86 111L77 113M86 111L83 118M86 111L92 116" stroke="${INK}" stroke-width="9"/><path d="M68 98L66 112M66 112L57 113M66 112L62 119M66 112L71 118M86 98L86 111M86 111L77 113M86 111L83 118M86 111L92 116" stroke="${C.hoe}" stroke-width="3.5"/>` },
    { id: 'body', pivot: [76, 84], svg: vol('q3', 'M34 78C38 60 66 56 84 62C98 66 110 72 114 80C112 94 94 106 74 106C52 106 34 96 34 78Z', C.than, C.thanDam, `<path d="M50 100C62 98 74 92 80 82" stroke="${C.thanSang}" stroke-width="4"/>`) + `<path d="M58 92C60 96 66 96 68 92C70 96 76 96 78 92M66 84C68 88 74 88 76 84" stroke="${C.thanSang}" stroke-width="3.5"/>` },
    { id: 'jaw', parent: 'head', pivot: [34, 68], svg: `<path d="M38 66C28 68 18 74 13 82C24 86 38 82 44 74Z" fill="${C.hoeDam}" stroke="${INK}" stroke-width="4.5"/><path d="M38 68C32 69 26 72 22 76C30 76 36 74 40 71Z" fill="${C.sonDam}"/>` },
    { id: 'tuft', parent: 'head', pivot: [58, 30], svg: `<path d="M48 32C44 24 44 16 50 9C53 14 54 18 55 21C58 14 63 10 70 9C69 15 67 20 66 24C71 21 76 21 80 23C76 30 70 36 64 40Z" fill="${C.than}" ${S}/>` },
    { id: 'head', pivot: [64, 74], svg: vol('q4', 'M26 54C26 38 38 28 53 28C70 28 82 40 82 56C82 74 70 84 54 84C38 84 26 72 26 54Z', C.than, C.thanDam, `<path d="M36 42C40 36 46 34 52 34" stroke="${C.thanSang}" stroke-width="5"/>`) },
    dizzy('dizL', 38, 52, 11, 'head'), dizzy('dizR', 62, 51, 12, 'head'),
    { id: 'eyes', parent: 'head', pivot: [50, 52], svg: eye(38, 52, 11, { look: [-0.7, 0.1], lid: 0.3, tilt: 0.3, lidColor: C.thanSang }) + eye(62, 51, 12, { look: [-0.7, 0.1], lid: 0.42, tilt: -0.16, lidColor: C.thanSang }) },
    { id: 'beak', parent: 'head', pivot: [42, 64], svg: `<path d="M52 62C44 56 30 56 20 62C10 66 5 74 6 82C14 76 24 74 34 75C44 76 52 72 52 62Z" fill="${C.hoe}" ${S}/><path d="M22 66C28 62 36 61 42 63" stroke="${C.hoeSang}" stroke-width="4"/><path d="M30 67L34 68" ${s}/>` },
    { id: 'plaster', parent: 'head', pivot: [70, 36], when: { flag: 'hurt' }, svg: `<g transform="rotate(44 70 37)"><rect x="59.5" y="32" width="21" height="10" rx="4.5" fill="${C.giay}" ${s}/><path d="M68 36v2M72 36v2" stroke="${C.dat}" stroke-width="2"/></g>` },
    { id: 'wingA', pivot: [92, 76], svg: vol('q5', WA, C.than, C.thanDam, `<path d="M78.6 78C88.1 78 111.8 66 124.4 48L110.2 44C102.3 56 89.6 62 78.6 60Z" fill="${C.cham}"/><path d="M84.9 50C84.9 36 89.6 24 96 15" stroke="${C.thanSang}" stroke-width="5"/>`) + `<path d="M103.1 25L99.1 40M117.3 32L107.8 46M119.7 51L110.2 58" ${s}/>` },
  ],
  poses: [{ state: 'fly', t: 0.12, flags: {} }],
  motion(t, s) {
    const ph = s.seed * 6.28;
    if (s.state === 'stunned') {
      const f = Math.sin(t * 13 + ph), w = Math.sin(t * 3.5 + ph);
      return { body: { r: -0.12, dy: 5 }, tail: { r: 0.4, dy: 6 }, head: { r: -0.16 + 0.1 * w, dy: 7 }, jaw: { r: -0.5 }, tuft: { r: -0.5 }, feet: { r: 0.25 * w, dy: 2 }, wingA: { sy: -0.5 + 0.1 * f, r: 0.12, dy: 4 }, wingB: { sy: -0.5 - 0.1 * f, r: 0.12, dy: 4 }, eyes: { o: 0 }, dizL: { r: t * 6 }, dizR: { r: -t * 6 } };
    }
    // Vỗ cánh thật: đập xuống nhanh, kéo lên chậm và gập bớt; thân nẩy lên ngay sau cú đập.
    // Không để cánh dẹt về 0 kẻo chỉ còn một vệt chỉ.
    const thick = (v) => (v < 0 ? Math.min(v, -0.17) : Math.max(v, 0.17));
    const p = (t * 2.7 + s.seed) % 1, wing = tw(p, [[0, 1], [0.08, 1.06], [0.36, -0.82], [0.46, -0.7], [0.7, 0.22], [1, 1]]), fold = tw(p, [[0, 0], [0.4, 0], [0.62, 1], [0.9, 0], [1, 0]]);
    const lift = tw(p, [[0, 0.2], [0.14, 0.9], [0.46, -1], [0.7, -0.2], [1, 0.2]]), late = tw((p + 0.9) % 1, [[0, 1], [0.08, 1.06], [0.36, -0.82], [0.46, -0.7], [0.7, 0.22], [1, 1]]);
    const y = 5 * lift, o = {
      dizL: { o: 0 }, dizR: { o: 0 },
      wingA: { sy: thick(wing), sx: 1 - 0.18 * fold, r: 0.16 * fold - 0.05, dy: y }, wingB: { sy: thick(late), sx: 1 - 0.18 * fold, r: 0.12 * fold, dy: y },
      body: { dy: y, r: 0.035 * lift }, tail: { dy: y, r: 0.16 * lift, sy: 1 + 0.08 * lift }, feet: { dy: y * 0.8, r: 0.12 * Math.sin(p * 6.28 - 1.4) },
      head: { dy: y * 0.45, r: -0.03 * lift }, jaw: { r: 0.08 }, tuft: { r: 0.14 * lift },
    };
    if (s.state === 'eat') {
      const q = (t * 1.5 + s.seed) % 1, b = tw(q, [[0, 0], [0.34, -0.8], [0.48, 1.15], [0.6, 0.8], [1, 0]]), m = tw(q, [[0, 0], [0.34, 1], [0.48, 0], [0.62, 0.5], [0.74, 0], [1, 0]]);
      o.head = { dx: -7 * b, dy: y * 0.45 + 7 * b, r: -0.3 * b }; o.jaw = { r: 0.1 - 0.6 * m }; o.body = { dy: y, r: -0.08 * b }; o.tuft = { r: 0.35 * b };
    } else {
      // Thỉnh thoảng há mỏ quạc một tiếng.
      const c = (t * 0.45 + s.seed) % 1; o.jaw = { r: 0.08 - 0.5 * tw(c, [[0, 0], [0.78, 0], [0.82, 1], [0.86, 0.2], [0.9, 1], [0.96, 0], [1, 0]]) };
    }
    return o;
  },
};
