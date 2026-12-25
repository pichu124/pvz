import { INK, C, eye, cheek } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const f = (n) => +n.toFixed(1);
const vol = (id, d, fill, dark, inner = '', off = '-8 -7', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };
const blink = (t, seed) => { const b = (t / 4.4 + seed * 3.1) % 1; return b > 0.96 ? 1 - 0.9 * Math.sin((b - 0.96) / 0.04 * Math.PI) : 1; };

// Tàu dừa: sống lá cong, răng lá rủ xuống. dir = 1 sang phải, -1 sang trái.
function palm(x, y, dir, L, rise, drop, len, fill, dark, n = 4) {
  const at = (q) => [2 * q * (1 - q) * L * 0.5 + q * q * L, -2 * q * (1 - q) * rise + q * q * drop], P = ([a, b]) => `${f(x + dir * a)} ${f(y + b)}`;
  let teeth = '';
  for (let i = n - 1; i >= 0; i--) { const a = at((i + 0.05) / n), m = at((i + 0.62) / n), h = len * (0.55 + 0.6 * Math.sin(Math.PI * (i + 0.7) / (n + 0.6))); teeth += `L${P([m[0] + 4, m[1] + h])}L${P([a[0], a[1] + (i ? len * 0.42 : 4)])}`; }
  const e = at(1), rib = `Q${P([L * 0.5, -rise])} ${P(e)}`;
  return `<path d="M${P([0, 0])}${rib}${teeth}Z" fill="${fill}" ${S4}/><path d="M${P([4, -1])}${rib}" stroke="${dark}" stroke-width="3" transform="translate(0 4)"/>`;
}
const TRUNK = 'M47 82C47 94 45 106 36 114C32 120 38 122 46 122H76C84 122 88 119 83 114C75 106 74 94 74 82Z';
const trunk = (id, fill, dark) => vol(id, TRUNK, fill, dark, `<path d="M44 95Q60 102 78 95M42 105Q60 112 80 105M36 114Q60 121 84 114" ${s}/>`, '-9 0');
const HEAD = 'M31 63C31 46 43 37 60 37C77 37 90 47 90 64C90 80 78 92 60 92C43 92 31 80 31 63Z';
const fiber = (col) => `<path d="M38 52L43 47M35 62L38 57M50 43L56 42M70 43L64 42M82 52L78 47M86 62L83 57M36 76L40 80M84 76L81 80" stroke="${col}" stroke-width="3.2"/>`;
const beard = (fill) => `<path d="M38 80C42 84 48 84 53 82C58 85 65 85 70 82C74 84 80 84 84 79C84 87 82 91 80 96L75 91L71 101L65 94L60 104L54 95L48 100L46 91L41 95C38 90 37 86 38 80Z" fill="${fill}" ${S4}/>`;
// Trái dừa làm đạn, tâm (x, y).
const nut = (id, x, y, r, fill, dark, extra) => vol(id, `M${x - r} ${y}C${x - r} ${f(y - r * 0.75)} ${f(x - r * 0.55)} ${y - r} ${x} ${y - r}C${f(x + r * 0.55)} ${y - r} ${x + r} ${f(y - r * 0.75)} ${x + r} ${y}C${x + r} ${f(y + r * 0.7)} ${f(x + r * 0.5)} ${y + r} ${x} ${y + r}C${f(x - r * 0.5)} ${y + r} ${x - r} ${f(y + r * 0.7)} ${x - r} ${y}Z`, fill, dark, extra, '-5 -4', S4);
const holes = (x, y, col) => `<path d="M${x - 3} ${y - 2}h.1M${x + 4} ${y - 2}h.1M${x} ${y + 4}h.1" stroke="${col}" stroke-width="4.6"/>`;
// Cần bẩy: tàu lá non cuộn thành muỗng, đỡ trái dừa phía sau đầu.
const sling = (fill, cup) => `<path d="M60 46C46 44 34 40 26 32" stroke="${INK}" stroke-width="15"/><path d="M60 46C46 44 34 40 26 32" stroke="${fill}" stroke-width="6"/><path d="M5 25C5 39 16 46 28 42C37 38 40 29 37 21C30 30 16 32 5 25Z" fill="${cup}" ${S4}/>`;

const base = { not: { minLevel: 3 } }, A = { branch: 'a' }, B = { branch: 'b' };
export default {
  id: 'dua', w: 120, h: 130, anchor: [60, 120], muzzle: [88, 10],
  layers: [
    { id: 'trunk', pivot: [60, 121], when: { not: B }, svg: trunk('t1', C.datSang, C.dat) },
    { id: 'trunkB', pivot: [60, 121], when: B, svg: trunk('t2', C.thanSang, C.than) },
    { id: 'head', pivot: [60, 88], svg: '' }, // lớp cha cho cả phần ngọn
    { id: 'frondL', parent: 'head', pivot: [58, 44], when: { not: B }, svg: palm(58, 46, -1, 54, 10, 30, 21, C.la, C.laDam) },
    { id: 'frondR', parent: 'head', pivot: [62, 44], when: { not: B }, svg: palm(58, 44, 1, 34, 44, -20, 17, C.la, C.laDam) + palm(62, 48, 1, 54, 6, 28, 20, C.la, C.laDam) + palm(62, 43, 1, 53, 26, 2, 19, C.laSang, C.la) },
    { id: 'frondLB', parent: 'head', pivot: [58, 44], when: B, svg: palm(58, 46, -1, 54, 10, 30, 21, C.hoe, C.hoeDam) },
    { id: 'frondRB', parent: 'head', pivot: [62, 44], when: B, svg: palm(62, 48, 1, 54, 6, 28, 20, C.hoe, C.hoeDam) + palm(62, 43, 1, 53, 26, 2, 19, C.hoeSang, C.hoe) },
    // Cần bẩy và đạn
    { id: 'arm', parent: 'head', pivot: [62, 48], when: { not: B }, svg: sling(C.laSang, C.la) },
    { id: 'armB', parent: 'head', pivot: [62, 48], when: B, svg: sling(C.hoeSang, C.hoe) },
    { id: 'ammo', parent: 'arm', pivot: [21, 20], when: base, svg: nut('n1', 21, 18, 14, C.dat, C.datDam, holes(21, 18, INK) + `<path d="M12 14C13 11 15 9 18 8" stroke="${C.datSang}" stroke-width="3.5"/>`) },
    { id: 'ammoA', parent: 'arm', pivot: [21, 20], when: A, svg: nut('n2', 21, 18, 14.5, C.dat, C.datDam, `<path d="M4 2H40V20C36 24 34 17 30 20C27 26 23 20 20 21C16 27 13 18 10 20C7 22 6 20 4 18Z" fill="${C.diep}" ${s}/>`) },
    { id: 'ammoB', parent: 'armB', pivot: [21, 20], when: B, svg: nut('n3', 21, 18, 13.5, C.laSang, C.la, `<path d="M12 14C13 11 15 9 18 8" stroke="${C.diep}" stroke-width="3.5"/><path d="M16 2H27L25 8H18Z" fill="${C.hoeSang}" ${s}/>`) },
    // Buồng dừa con và đai đỏ (cấp 2)
    { id: 'bunch', parent: 'head', pivot: [92, 60], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="M84 60C92 62 98 66 100 74" stroke="${INK}" stroke-width="9"/><path d="M84 60C92 62 98 66 100 74" stroke="${C.hoe}" stroke-width="3.5"/>${nut('b1', 90, 84, 9, C.laSang, C.la, '')}${nut('b2', 106, 84, 9, C.laSang, C.la, '')}${nut('b3', 98, 96, 9.5, C.laSang, C.la, '')}` },
    { id: 'belt', pivot: [60, 104], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="M44 100Q60 108 77 100L79 108Q60 117 41 108Z" fill="${C.son}" ${S4}/><path d="M56 109C52 114 52 118 48 122L58 123L61 113L66 122L73 120C70 116 68 112 64 109Z" fill="${C.sonDam}" ${S4}/>` },

    { id: 'nutL', parent: 'head', pivot: [60, 66], when: base, svg: vol('h1', HEAD, C.dat, C.datDam, fiber(C.datSang)) + beard(C.datSang) },
    // Dừa Sáp: gáo vạt nắp, cơm sáp trắng dẻo trào ra
    { id: 'nutA', parent: 'head', pivot: [60, 66], when: A, svg: vol('h2', HEAD, C.dat, C.datDam, fiber(C.datSang)) + vol('wx', 'M29 58C24 44 34 33 42 34C44 25 58 22 63 28C70 22 84 27 82 36C93 37 96 50 91 59C89 66 83 65 82 59C80 54 76 54 75 58C74 65 68 64 67 58C65 52 58 52 57 57C56 62 50 62 48 57C46 53 43 55 42 60C42 70 40 77 35 76C29 75 32 64 29 58Z', C.diep, C.bang, `<path d="M36 46C39 40 44 38 49 37M66 34C70 32 73 32 76 34" stroke="${C.bangDam}" stroke-width="3"/>`, '-5 -4') },
    { id: 'chinA', parent: 'head', pivot: [60, 90], when: A, svg: `<path d="M40 88C46 96 74 96 81 87C83 93 80 98 76 98C74 98 74 95 71 96C69 98 69 105 64 105C60 105 61 98 57 97C54 97 54 101 50 101C45 101 47 96 44 95C41 95 39 92 40 88Z" fill="${C.diep}" ${S4}/>` },
    // Dừa Xiêm: trái non xanh gọt đầu, cắm ống hút
    { id: 'nutB', parent: 'head', pivot: [60, 66], when: B, svg: `<path d="M66 34L74 12L88 6" stroke="${INK}" stroke-width="11"/><path d="M66 34L74 12L88 6" stroke="${C.diep}" stroke-width="5"/><path d="M69 26L71 21M80 9.500L84 8" stroke="${C.son}" stroke-width="5"/>${vol('h3', HEAD, C.laSang, C.la, `<path d="M38 66C37 58 40 53 44 50" stroke="${C.diep}" stroke-width="5"/>`)}<path d="M36 48L46 32H75L85 48C78 44 74 50 68 47C62 44 58 50 52 47C46 44 42 49 36 48Z" fill="${C.giay}" ${S4}/><ellipse cx="60.5" cy="33" rx="14.5" ry="4.5" fill="${C.diep}" ${S4}/>` },
    { id: 'chinB', parent: 'head', pivot: [60, 90], when: B, svg: `<path d="M40 84C50 95 72 95 82 83L88 96C80 92 76 100 70 95C64 91 60 100 53 96C46 92 42 99 34 96Z" fill="${C.son}" ${S4}/>` },
    { id: 'eyeL', parent: 'head', pivot: [48, 66], when: { not: B }, svg: `${eye(48, 66, 9, { look: [0.6, -0.1], lid: 0.46, tilt: 0.1, lidColor: C.datDam })}<path d="M36 56L56 58" stroke="${INK}" stroke-width="7"/>` },
    { id: 'eyeR', parent: 'head', pivot: [73, 65], when: { not: B }, svg: `${eye(73, 65, 10.5, { look: [0.6, -0.15] })}<path d="M64 51C70 47 78 48 84 53" stroke="${INK}" stroke-width="7"/>` },
    { id: 'eyesB', parent: 'head', pivot: [61, 65], when: B, svg: eye(48, 66, 9.5, { look: [0.6, 0], lid: 0.36, tilt: 0, lidColor: C.la }) + eye(74, 66, 9.5, { look: [0.6, 0], lid: 0.36, tilt: 0, lidColor: C.la }) },
    { id: 'mouth', parent: 'head', pivot: [61, 80], when: { not: B }, svg: `${cheek(38, 77, 4.5)}${cheek(85, 77, 4.5)}<path d="M52 80C57 78 66 78 71 81" ${S4}/>` },
    { id: 'mouthB', parent: 'head', pivot: [61, 82], when: B, svg: `${cheek(37, 78, 5)}${cheek(85, 78, 5)}<path d="M53 80C59 85 68 84 73 77" ${S4}/>` },
  ],
  motion(t, s) {
    const p = t * 1.4 + s.seed * 6.28, w = Math.sin(p), k = s.state === 'attack' ? s.k : 0, off = s.state === 'stunned' ? 1 : 0;
    // Máy bắn đá: cả cây ngả ra sau, cần bẩy hạ thấp, rồi quật mạnh qua đầu; trái rời muỗng ở k = 0,4.
    const lean = tw(k, 0, 0, 0.28, -0.17, 0.43, 0.2, 0.62, -0.07, 0.82, 0.03, 1, 0), arm = tw(k, 0, 0, 0.28, -0.75, 0.41, 1.42, 0.52, 1.95, 0.78, -0.15, 1, 0), got = k ? (k < 0.4 ? 1 : tw(k, 0.4, 0, 0.78, 0, 0.94, 1.15, 1, 1)) : 1;
    const tr = { r: 0.022 * w + lean * 0.6 + 0.05 * off, sy: 1 + tw(k, 0, 0, 0.28, -0.05, 0.43, 0.04, 1, 0) }, rot = tr.r;
    const head = { r: rot + 0.02 * Math.sin(p - 0.7) + lean * 0.75 + 0.08 * off, dx: 33 * Math.sin(rot), dy: 33 * (1 - Math.cos(rot)) - 33 * (tr.sy - 1) }, flap = (d) => ({ r: d * (0.06 * Math.sin(p * 1.3 - 0.9) + 0.9 * Math.abs(lean) * (k < 0.35 ? -1 : 1)) - lean * 0.8 + d * 0.16 * off });
    const a = { r: 0.035 * Math.sin(p - 1) + arm - 0.3 * off }, ammo = { sx: 0.3 + 0.7 * got, sy: 0.3 + 0.7 * got, o: got < 0.05 ? 0 : 1, r: -0.05 * w }, b = off ? 0.35 : blink(t, s.seed);
    return {
      trunk: tr, trunkB: tr, belt: { ...tr, dx: 14 * Math.sin(rot) }, head, frondL: flap(-1), frondLB: flap(-1), frondR: flap(1), frondRB: flap(1), arm: a, armB: a, ammo, ammoA: ammo, ammoB: ammo,
      bunch: { r: 0.08 * Math.sin(p * 1.5 - 1.2) - lean * 1.6 }, nutL: { sy: 1 - 0.012 * w }, nutA: { sy: 1 + 0.014 * Math.sin(p - 0.5) }, nutB: { sy: 1 - 0.012 * w }, chinA: { sy: 1 + 0.08 * Math.sin(p - 1) + 0.8 * Math.max(0, lean) }, chinB: { sy: 1 + 0.05 * Math.sin(p * 2) },
      eyeL: { sy: b * (1 - 0.8 * tw(k, 0, 0, 0.28, 0.7, 0.6, 0.3, 1, 0)) }, eyeR: { sy: b, sx: 1 }, eyesB: { sy: b }, mouth: { sx: 1 - 0.25 * (k ? 1 - k : 0) }, mouthB: { sx: 1 + 0.06 * w },
    };
  },
};
