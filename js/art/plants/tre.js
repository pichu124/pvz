import { INK, C, eye, cheek } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const f = (n) => +n.toFixed(1);
const vol = (id, d, fill, dark, inner = '', off = '-10 0', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };
const blink = (t, seed) => { const b = (t / 4.6 + seed * 3.1) % 1; return b > 0.96 ? 1 - 0.9 * Math.sin((b - 0.96) / 0.04 * Math.PI) : 1; };

// Ống tre vạt chéo: tâm x, bề rộng w, ngọn y0, gốc y1, các mắt tre. Miệng ống là hình bầu dục nghiêng, thấy ruột rỗng.
function culm(id, x, w, y0, y1, nodes, fill, dark, extra = '') {
  const h = w / 2, l = x - h, r = x + h, cut = w * 0.62, my = y0 + cut * 0.62, a = Math.atan2(-cut, w), rx = Math.hypot(h, cut / 2), ry = w * 0.2;
  let R = '', L = '';
  for (const n of nodes) { R += `L${f(r - 1)} ${n - 6}Q${f(r + 4)} ${n} ${f(r)} ${n + 5}`; L = `L${f(l)} ${n + 5}Q${f(l - 4)} ${n} ${f(l + 1)} ${n - 6}` + L; }
  const d = `M${f(l + 0.5)} ${f(my + cut / 2)}L${f(r - 0.5)} ${f(my - cut / 2)}${R}L${f(r + 1)} ${y1 - 3}Q${x} ${y1 + 4} ${f(l - 1)} ${y1 - 3}${L}Z`;
  const rings = nodes.map((n) => `<path d="M${f(l - 2)} ${n - 2}Q${x} ${n + 5} ${f(r + 2)} ${n - 2}" ${S4}/><path d="M${f(l + 2)} ${n + 4}Q${x} ${n + 10} ${f(r - 3)} ${n + 4}" stroke="${C.diep}" stroke-width="2.6"/>`).join('');
  return vol(id, d, fill, dark, `${extra}<path d="M${f(l + w * 0.2)} ${nodes[0] + 16}V${nodes[1] ? nodes[1] - 14 : y1 - 20}" stroke="${C.diep}" stroke-width="${f(Math.min(5, w * 0.12))}"/>`, `${f(-w * 0.24)} 0`)
    + `<g transform="translate(${x} ${f(my)}) rotate(${f(a * 57.3)})"><ellipse rx="${f(rx)}" ry="${f(ry)}" fill="${C.giay}" ${S}/><ellipse cx="${f(rx * 0.06)}" cy="${f(ry * 0.12)}" rx="${f(rx * 0.62)}" ry="${f(ry * 0.5)}" fill="${C.datDam}"/></g>${rings}`;
}
const blade = (x, y, rot, L, w, fill, vein = C.laDam) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C${f(L * 0.2)} ${-w} ${f(L * 0.6)} ${-w} ${L} 0C${f(L * 0.6)} ${f(w * 0.7)} ${f(L * 0.2)} ${f(w * 0.7)} 0 0Z" fill="${fill}" ${S4}/><path d="M${f(L * 0.16)} 0H${f(L * 0.66)}" stroke="${vein}" stroke-width="2.6"/></g>`;
// Lao tre nằm ngang, đầu vạt chéo hướng phải.
const lance = (id, y, w, x0, fill, dark, tip) => {
  const h = w / 2, n1 = x0 + 22, n2 = x0 + 54;
  return vol(id, `M${x0} ${y - h}H${84}L117 ${y + h}H${x0}Q${x0 - 4} ${y} ${x0} ${y - h}Z`, fill, dark, `<path d="M80 ${y - h - 3}L121 ${y + h + 1}H98Q88 ${y + h * 0.4} 80 ${y - h - 3}Z" fill="${tip}"/><path d="M92 ${f(y - h * 0.1)}L108 ${f(y + h * 0.76)}" stroke="${C.datDam}" stroke-width="2.6"/>`, `0 ${f(-w * 0.42)}`, S4)
    + `<path d="M${n1} ${y - h - 1}Q${n1 + 3} ${y} ${n1} ${y + h + 1}M${n2} ${y - h - 1}Q${n2 + 3} ${y} ${n2} ${y + h + 1}" ${S4}/>`;
};
const fist = (x, y, fill) => `<path d="M${x - 9} ${y - 9}C${x - 2} ${y - 13} ${x + 9} ${y - 11} ${x + 10} ${y - 2}C${x + 11} ${y + 8} ${x + 2} ${y + 12} ${x - 6} ${y + 10}C${x - 12} ${y + 8} ${x - 13} ${y - 5} ${x - 9} ${y - 9}Z" fill="${fill}" ${S4}/><path d="M${x - 1} ${y - 4}L${x + 7} ${y - 3}M${x - 1} ${y + 3}L${x + 7} ${y + 3}" ${s}/>`;
const stern = (x, y, g, r) => eye(x - g, y, r, { look: [0.6, 0.05], lid: 0.2, tilt: 0.12, lidColor: C.laDam }) + eye(x + g, y, r, { look: [0.6, 0.05], lid: 0.2, tilt: -0.12, lidColor: C.laDam });

const base = { not: { minLevel: 3 } }, A = { branch: 'a' }, B = { branch: 'b' };
export default {
  id: 'tre', w: 120, h: 130, anchor: [60, 120], muzzle: [104, 92],
  layers: [
    { id: 'leafL', pivot: [40, 40], when: { not: B }, svg: blade(42, 40, 196, 38, 9, C.la) + blade(42, 40, 226, 36, 9, C.laSang) + blade(42, 40, 160, 32, 8, C.la) },
    { id: 'leafR', pivot: [80, 38], when: { not: B }, svg: blade(78, 40, -18, 38, 9, C.la) + blade(78, 40, -52, 32, 8, C.laSang) },
    // Rặng Tre: mấy ống tre vàng sọc xanh mọc chen nhau
    { id: 'g4', pivot: [100, 118], when: B, svg: culm('c4', 101, 19, 28, 119, [60, 90], C.laSang, C.la) },
    { id: 'g3', pivot: [20, 118], when: B, svg: culm('c3', 19, 20, 38, 119, [68, 98], C.laSang, C.la) },
    { id: 'gl', pivot: [60, 40], when: B, svg: blade(46, 40, 200, 42, 9, C.la) + blade(46, 38, 232, 34, 8, C.laSang) + blade(74, 36, -20, 42, 9, C.la) + blade(76, 32, -54, 28, 8, C.laSang) },
    { id: 'shoot', pivot: [98, 120], when: { minLevel: 2, not: B }, svg: '<g transform="translate(80 27) scale(.78)">' + vol('sh', 'M8 119C8 100 16 88 22 78C30 88 38 102 37 119Q22 123 8 119Z', C.hoeSang, C.datSang, `<path d="M8 108C16 104 22 98 24 90M37 110C30 104 26 98 24 90M10 118C18 116 24 112 26 104" ${s}/>`, '-6 0', S) + '</g>' },
    { id: 'body', pivot: [60, 119], when: base, svg: culm('c1', 60, 46, 5, 119, [42, 94], C.laSang, C.la) },
    { id: 'bodyA', pivot: [60, 119], when: A, svg: culm('c2', 60, 62, 3, 119, [40, 98], C.la, C.laDam) },
    { id: 'bodyB', pivot: [60, 119], when: B, svg: culm('c5', 60, 40, 4, 119, [40, 94], C.hoe, C.hoeDam, `<path d="M66 10V120M74 10V120" stroke="${C.la}" stroke-width="4"/>`) },
    { id: 'eyes', parent: 'body', pivot: [61, 64], when: base, svg: stern(61, 64, 11, 9) },
    { id: 'eyesA', parent: 'bodyA', pivot: [62, 62], when: A, svg: stern(62, 63, 13.5, 10.5) },
    { id: 'eyesB', parent: 'bodyB', pivot: [61, 64], when: B, svg: stern(61, 64, 10.5, 8.8) },
    { id: 'brow', parent: 'body', pivot: [61, 52], when: base, svg: `<path d="M41 53L57 55M81 53L66 55" stroke="${INK}" stroke-width="6.5"/>` },
    { id: 'browA', parent: 'bodyA', pivot: [62, 50], when: A, svg: `<path d="M36 48L60 56M88 48L65 56" stroke="${INK}" stroke-width="8"/><path d="M80 70L90 80M88 70L82 79" ${s}/>` },
    { id: 'browB', parent: 'bodyB', pivot: [61, 52], when: B, svg: `<path d="M42 52L57 55M80 52L66 55" stroke="${INK}" stroke-width="6"/>` },
    { id: 'jaw', parent: 'body', pivot: [62, 80], when: { not: A }, svg: `${cheek(45, 77, 4.5)}${cheek(78, 77, 4)}<path d="M55 80C59 82 66 82 70 79" ${S4}/>` },
    // Tre Đực: ria lá tre, đai mây
    { id: 'jawA', parent: 'bodyA', pivot: [62, 78], when: A, svg: `${blade(63, 78, 14, 27, 7, C.hoeSang, C.hoeDam)}${blade(61, 78, 166, 27, 7, C.hoeSang, C.hoeDam)}` },
    { id: 'belt', parent: 'bodyA', pivot: [60, 38], when: A, svg: `<path d="M28 33Q60 42 92 33V44Q60 54 28 44Z" fill="${C.hoe}" ${S4}/><path d="M36 36L42 46M48 39L54 49M62 39L68 49M76 37L82 46" ${s}/>` },
    // Khăn đỏ (cấp 2)
    { id: 'sash', parent: 'body', pivot: [60, 42], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="M38 40C30 42 22 50 20 60C27 58 30 60 32 66C38 60 42 54 43 48Z" fill="${C.sonDam}" ${S4}/><path d="M36 36Q60 44 84 36V46Q60 54 36 46Z" fill="${C.son}" ${S4}/><circle cx="41" cy="43" r="5" fill="${C.sonSang}" ${s}/>` },
    { id: 'sashB', parent: 'bodyB', pivot: [60, 40], when: B, svg: `<path d="M38 34Q60 42 82 34V44Q60 52 38 44Z" fill="${C.son}" ${S4}/>` },
    // Lao: kéo về sau rồi phóng
    { id: 'lance2', pivot: [60, 108], when: B, svg: lance('l3', 110, 11, 8, C.hoeSang, C.hoe, C.diep) },
    { id: 'lance', pivot: [60, 92], when: { not: A }, svg: lance('l1', 92, 14, 9, C.hoeSang, C.hoe, C.diep) },
    { id: 'lanceA', pivot: [60, 99], when: A, svg: `<path d="M72 100C74 108 70 114 64 118C72 119 82 116 84 100Z" fill="${C.son}" ${S4}/>` + lance('l2', 99, 19, 5, C.datSang, C.dat, C.chamSang) },
    { id: 'hand', pivot: [60, 92], when: base, svg: fist(48, 92, C.la) },
    { id: 'handB', pivot: [60, 92], when: B, svg: fist(50, 92, C.hoe) },
    { id: 'handA', pivot: [60, 99], when: A, svg: `<g transform="translate(48 99) scale(1.2) translate(-48 -99)">${fist(48, 99, C.laSang)}</g>` },
  ],
  motion(t, s) {
    const p = t * 1.5 + s.seed * 6.28, w = Math.sin(p), k = s.state === 'attack' ? s.k : 0, off = s.state === 'stunned' ? 1 : 0;
    // Cong người như cánh cung rồi bật; lao bay khỏi tay ở k = 0,4.
    const bow = tw(k, 0, 0, 0.3, -0.13, 0.44, 0.13, 0.62, -0.06, 0.8, 0.025, 1, 0), pull = tw(k, 0, 0, 0.3, -17, 0.4, 20, 0.44, 34, 0.7, -16, 0.71, -16, 1, 0), gone = k ? tw(k, 0, 1, 0.4, 1, 0.45, 0, 0.72, 0, 0.9, 1, 1, 1) : 1;
    const hand = tw(k, 0, 0, 0.3, -15, 0.42, 20, 0.65, 4, 1, 0), body = { r: 0.022 * w + bow + 0.08 * off, sy: 1 + 0.012 * Math.sin(p * 2) - 0.02 * off }, eyes = { sy: off ? 0.35 : blink(t, s.seed) };
    const rustle = (a, q) => ({ r: a * Math.sin(p * 1.4 - q) + bow * 1.1 + 0.25 * off * (q > 1 ? 1 : -1), dx: (bow + 0.022 * w) * 80 }), brow = { dy: tw(k, 0, 0, 0.3, 2.5, 0.6, 1, 1, 0) };
    // Rặng tre: hai ống bên trễ nhịp, lao dưới phóng sau lao trên một chút.
    const k2 = Math.max(0, Math.min(1, k * 1.05 - 0.05)), side = (q) => ({ r: 0.03 * Math.sin(p - q) + tw(k2, 0, 0, 0.3, -0.09, 0.5, 0.1, 0.7, -0.05, 1, 0) + 0.06 * off });
    const held = { dx: pull, o: gone, dy: 0.6 * w };
    return {
      body, bodyA: body, bodyB: body, eyes, eyesA: eyes, eyesB: eyes, brow, browA: brow, browB: brow, jaw: { sx: 1 - 0.2 * Math.abs(bow) / 0.13 }, jawA: { r: 0.05 * Math.sin(p * 2), sy: 1 + 0.12 * Math.sin(p * 2) },
      leafL: rustle(0.07, 0.6), leafR: rustle(0.07, 1.6), gl: rustle(0.06, 1), g3: side(1), g4: side(1.9),
      lance: held, lanceA: held, lance2: { dx: -pull * 0.12 * (k > 0.3 ? 1 : 0), dy: -0.5 * w }, hand: { dx: hand, dy: 0.6 * w }, handA: { dx: hand, dy: 0.6 * w }, handB: { dx: hand, dy: 0.6 * w },
      shoot: { sy: 1 + 0.02 * Math.sin(p + 1) }, sash: { r: 0.015 * Math.sin(t * 3) },
    };
  },
};
