import { INK, C, eye, cheek, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const f = (n) => +n.toFixed(1);
const vol = (id, d, fill, dark, inner = '', off = '-9 -7', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };
const blink = (t, seed) => { const b = (t / 5.3 + seed * 3.1) % 1; return b > 0.96 ? 1 - 0.9 * Math.sin((b - 0.96) / 0.04 * Math.PI) : 1; };

// Vỏ gai: elip dẹt đáy, mỗi bước mọc một gai. cx, cy, rx, ry, số gai, độ dài gai.
function husk(cx, cy, rx, ry, n, len, turn = 0) {
  // nửa dưới phình ra (mũ 0.62) cho đáy rộng, ngồi chắc
  const at = (a, e) => { const x = Math.cos(a), y = Math.sin(a), q = y > 0 ? Math.sign(x) * Math.pow(Math.abs(x), 0.62) : x; return [cx + q * (rx + e), Math.min(cy + y * (ry + e), 118)]; };
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2, b = turn + ((i + 1) / n) * Math.PI * 2, m = (a + b) / 2, flat = Math.sin(m) > 0.75;
    const [x0, y0] = at(a, 0), [x1, y1] = at(m, flat ? 1 : len), [x2, y2] = at(b, 0), [c0x, c0y] = at(a * 0.7 + b * 0.3, len * 0.18), [c1x, c1y] = at(a * 0.3 + b * 0.7, len * 0.18);
    d += `${i ? '' : `M${f(x0)} ${f(y0)}`}Q${f(c0x)} ${f(c0y)} ${f(x1)} ${f(y1)}Q${f(c1x)} ${f(c1y)} ${f(x2)} ${f(y2)}`;
  }
  return d + 'Z';
}
const BODY = husk(60, 72, 43, 48, 12, 11, Math.PI / 12), SLIM = husk(60, 74, 39, 45, 12, 9, Math.PI / 12), BIG = husk(60, 73, 39, 43, 12, 17.5, 0); // SLIM: thân thu lại từ cấp 2 để lộ vành gai lớn
// Gai nhỏ trên mặt vỏ: mặt sáng bên trái, mặt tối bên phải.
const thorn = (x, y, k, lit, dark) => `<path d="M${x - 8 * k} ${y + 6 * k}L${x} ${y - 9 * k}L${x + 1.5 * k} ${y + 7 * k}Z" fill="${lit}"/><path d="M${x} ${y - 9 * k}L${x + 9 * k} ${y + 6 * k}L${x + 1.5 * k} ${y + 7 * k}Z" fill="${dark}"/><path d="M${x - 8 * k} ${y + 6 * k}L${x} ${y - 9 * k}L${x + 9 * k} ${y + 6 * k}" ${s}/>`;
const SPOTS = [[42, 36, 0.95], [64, 32, 1], [85, 40, 0.9], [24, 56, 0.85], [98, 60, 0.85], [22, 80, 0.85], [100, 82, 0.8], [53, 45, 0.6], [75, 46, 0.6]];
const thorns = (lit, dark, spots = SPOTS) => spots.map(([x, y, k]) => thorn(x, y, k, lit, dark)).join('');
// Hai tay khoanh trước bụng kiểu bảo vệ gác cổng.
const ARM = (fill, dark) => `<path d="M102 84L90 103L50 98" stroke="${INK}" stroke-width="16"/><path d="M102 84L90 103L50 98" stroke="${dark}" stroke-width="7"/><path d="M18 84L31 104L68 97" stroke="${INK}" stroke-width="16"/><path d="M18 84L31 104L68 97" stroke="${fill}" stroke-width="7"/><path d="M66 90C74 84 84 88 85 95C86 103 76 107 68 104Z" fill="${fill}" ${S4}/><path d="M76 94L84 94M76 100L83 100" ${s}/><path d="M44 91C40 93 40 97 43 99" ${S4}/>`;
const face = (white, lid) => ({
  eyes: eye(44, 66, 10, { look: [0.45, 0.25], lid: 0.38, tilt: 0.24, lidColor: lid, white }) + eye(77, 66, 10, { look: [0.45, 0.25], lid: 0.38, tilt: -0.24, lidColor: lid, white }),
});
const brow = `<path d="M29 53C40 52 52 57 60 63C69 57 81 52 92 53L91 60C80 60 70 65 60 71C51 65 41 60 30 60Z" fill="${INK}" stroke="${INK}" stroke-width="3"/>`;
const puffOf = (x, y, r, turn) => swirl(x, y, r, { sw: 10, turn }) + swirl(x, y, r, { sw: 4.5, turn, color: C.laSang });
const fumes = `<path d="M34 40C40 30 26 26 30 15M94 38C86 30 100 26 96 16" stroke="${INK}" stroke-width="10"/>${puffOf(20, 15, 11, 0.1)}${puffOf(106, 17, 10, 2.9)}<path d="M34 40C40 30 26 26 30 15M94 38C86 30 100 26 96 16" stroke="${C.laSang}" stroke-width="4.5"/>`;
const mouth = `<path d="M46 88C52 80 68 79 76 87" ${S}/><path d="M43 90L46 87M79 89L76 86" ${S4}/>`;

export default {
  id: 'saurieng', w: 120, h: 130, anchor: [60, 120], muzzle: [104, 70],
  layers: [
    { id: 'spikes', pivot: [60, 74], when: { minLevel: 2, not: { minLevel: 3 } }, svg: vol('bg', BIG, C.hoeSang, C.hoe, '', '-4 -3', S4) },
    { id: 'spikesA', pivot: [60, 74], when: { branch: 'a' }, svg: vol('bga', BIG, C.diep, C.chamSang, '', '-4 -3', S4) },
    { id: 'spikesB', pivot: [60, 74], when: { branch: 'b' }, svg: vol('bgb', BIG, C.laSang, C.la, '', '-4 -3', S4) },
    { id: 'stem', pivot: [60, 26], svg: `<path d="M52 28L50 10C56 7 64 7 70 9L68 28Z" fill="${C.dat}" ${S}/><path d="M66 13C76 2 94 2 104 11C96 22 78 24 66 16Z" fill="${C.la}" ${S}/><path d="M74 14L94 11" ${s}/>` },
    { id: 'body', pivot: [60, 118], when: { not: { minLevel: 2 } }, svg: vol('b1', BODY, C.hoeDam, C.dat, thorns(C.hoeSang, C.dat)) },
    { id: 'body2', pivot: [60, 118], when: { minLevel: 2, not: { minLevel: 3 } }, svg: vol('b4', SLIM, C.hoeDam, C.dat, thorns(C.hoeSang, C.dat)) },
    // Vỏ Thép: tấm sắt tán đinh
    { id: 'bodyA', pivot: [60, 118], when: { branch: 'a' }, svg: vol('b2', SLIM, C.thanSang, C.than, `<path d="M8 50C30 40 90 40 112 50L112 20H8Z" fill="${C.than}"/><path d="M8 50C30 40 90 40 112 50M60 20V43M22 48L20 118M99 48L101 118" ${S4}/><path d="M24 34C32 26 42 23 52 22" stroke="${C.diep}" stroke-width="5"/>`) + [[30, 38], [46, 34], [74, 34], [90, 38], [15, 62], [15, 82], [106, 62], [106, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${C.chamSang}" ${s}/>`).join('') },
    // Gai Độc: vỏ tím nhỏ nhựa
    { id: 'bodyB', pivot: [60, 118], when: { branch: 'b' }, svg: vol('b3', SLIM, C.tim, C.timDam, thorns(C.laSang, C.la)) },
    // Sứt mẻ: lộ múi vàng, dán băng
    { id: 'cracks', parent: 'body', pivot: [60, 118], when: { flag: 'hurt' }, svg: `<path d="M92 24L76 32L83 40L70 49L90 48L92 58L103 50L98 42L104 34Z" fill="${C.hoeSang}" ${S4}/><path d="M85 34L92 32L97 39L93 47L89 43Z" fill="${C.diep}"/><path d="M76 32L66 28L62 20M92 58L98 66L95 74M10 66L20 70L16 78L26 82" ${S4}/>` },
    { id: 'eyes', parent: 'body', pivot: [60, 66], when: { not: { minLevel: 3 } }, svg: face(C.diep, C.hoeDam).eyes },
    { id: 'eyesA', parent: 'body', pivot: [60, 66], when: { branch: 'a' }, svg: face(C.diep, C.thanSang).eyes },
    { id: 'eyesB', parent: 'body', pivot: [60, 66], when: { branch: 'b' }, svg: face(C.hoeSang, C.tim).eyes },
    { id: 'brow', parent: 'body', pivot: [60, 62], svg: brow },
    { id: 'mouth', parent: 'body', pivot: [61, 85], svg: `${mouth}${cheek(31, 78, 5)}${cheek(91, 78, 5)}` },
    { id: 'arms', parent: 'body', pivot: [60, 98], when: { not: { minLevel: 3 } }, svg: ARM(C.la, C.laDam) },
    { id: 'armsA', parent: 'body', pivot: [60, 98], when: { branch: 'a' }, svg: ARM(C.chamSang, C.cham) },
    { id: 'armsB', parent: 'body', pivot: [60, 98], when: { branch: 'b' }, svg: ARM(C.laSang, C.la) },
    { id: 'band', parent: 'body', pivot: [60, 40], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<path d="M20 47C40 35 82 35 101 47L104 56C82 44 40 44 16 56Z" fill="${C.son}" ${S4}/><path d="M20 47C12 40 6 40 3 44C8 48 8 52 5 58C12 58 16 57 20 54Z" fill="${C.sonDam}" ${S4}/>` },
    { id: 'plaster', parent: 'body', pivot: [38, 40], when: { flag: 'hurt' }, svg: `<g transform="rotate(-28 40 38)"><path d="M35 23H45V54H35Z" fill="${C.giay}" ${S4}/><path d="M22 33H58V44H22Z" fill="${C.diep}" ${S4}/><path d="M30 33V44M50 33V44" ${s}/><path d="M37 36.5V36.6M43 36.5V36.6M37 41V41.1M43 41V41.1" ${s}/></g>` },
    { id: 'fume', pivot: [60, 24], when: { branch: 'b' }, svg: fumes },
  ],
  motion(t, s) {
    // Tường thì phải lì: chỉ thở nặng, thỉnh thoảng nhướn mày; bị cắn mới xù gai.
    const p = t * 1.3 + s.seed * 6.28, w = Math.sin(p), k = s.state === 'attack' ? s.k : 0, off = s.state === 'stunned' ? 1 : 0, hurt = s.flags && s.flags.hurt ? 1 : 0;
    const bristle = tw(k, 0, 0, 0.18, -0.35, 0.4, 1, 0.7, 0.35, 1, 0), shake = k ? Math.sin(k * 40) * (1 - k) * 0.025 : 0;
    const twitch = Math.max(0, Math.sin(t * 0.9 + s.seed * 9) - 0.9) * 10;
    const body = { sx: 1 + 0.012 * w + 0.045 * bristle, sy: 1 - 0.014 * w + 0.03 * bristle - 0.05 * off, r: shake + 0.05 * off + 0.012 * hurt * Math.sin(t * 6) }, ring = { sx: 1 + 0.012 * w + 0.13 * bristle, sy: 1 - 0.012 * w + 0.13 * bristle, r: shake * 2 };
    const eyes = { sy: off ? 0.4 : blink(t, s.seed) };
    return {
      body, body2: body, bodyA: body, bodyB: body, spikes: ring, spikesA: ring, spikesB: ring, eyes, eyesA: eyes, eyesB: eyes,
      stem: { r: 0.04 * Math.sin(p - 0.8) - shake * 3, dy: -2 * bristle },
      brow: { dy: -2.5 * twitch + 3 * bristle + 1.2 * w * 0.3, r: 0.06 * twitch },
      mouth: { sy: 1 + 0.25 * bristle, dy: 0.6 * w }, arms: { dy: 0.9 * w - 1.5 * bristle }, armsA: { dy: 0.9 * w - 1.5 * bristle }, armsB: { dy: 0.9 * w - 1.5 * bristle },
      band: { dy: -0.5 * w }, fume: { dy: -3 * Math.sin(t * 2), sx: 1 + 0.12 * Math.sin(t * 2.7), o: 0.75 + 0.25 * Math.sin(t * 2.2) },
    };
  },
};
