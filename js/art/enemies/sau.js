import { INK, C, eye, swirl, comb } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const seg = (x, y, r, fill, dark) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${S}/><path d="M${x - r * 0.5} ${y + r * 0.8}A${r - 2.5} ${r - 2.5} 0 0 0 ${x + r * 0.8} ${y - r * 0.45}C${x + r * 0.65} ${y + r * 0.35} ${x + r * 0.2} ${y + r * 0.7} ${x - r * 0.5} ${y + r * 0.8}Z" fill="${dark}"/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
// k của 'eat' chạy hết đúng lúc cắn trúng, nên canh cú bổ rơi vào k = 1; không có k thì tự đếm theo t.
const beat = (t, s) => (s.k > 0 ? (s.k + 0.44) % 1 : (t * 1.4 + s.seed) % 1);
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}` });
const foot = (x) => `<path d="M${x - 6} 112C${x - 8} 122 ${x + 7} 123 ${x + 6} 112Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="4"/>`;

export default {
  id: 'sau', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'feetB', pivot: [90, 108], svg: foot(82) + foot(118) },
    { id: 'feetA', pivot: [80, 108], svg: foot(64) + foot(100) },
    { id: 'tail', pivot: [112, 104], svg: seg(116, 95, 17, C.laDam, '#24592a') + `<path d="M126 82C132 74 134 70 133 64" stroke="${INK}" stroke-width="6"/>` },
    { id: 'mid', pivot: [90, 106], svg: seg(92, 88, 23, C.la, C.laDam) + swirl(91, 87, 12, { sw: 3 }) + comb(92, 88, 27, -2.2, -0.9, 4, -7, { sw: 3.5 }) },
    { id: 'head', pivot: [62, 104], svg: `<path d="M38 40C34 28 28 24 20 22M62 36C62 24 66 18 74 14" ${S}/><circle cx="19" cy="21" r="6" fill="${C.son}" stroke="${INK}" stroke-width="4"/><circle cx="76" cy="13" r="6" fill="${C.son}" stroke="${INK}" stroke-width="4"/><path d="M14 74C12 50 28 34 50 34C74 34 88 50 87 74C86 98 72 110 49 110C28 110 16 98 14 74Z" fill="${C.laSang}" ${S}/><path d="M44 107C70 107 83 96 84 74C84 62 80 52 72 45C76 72 66 94 34 103Z" fill="${C.la}"/><path d="M24 58C28 48 36 42 44 41" stroke="${C.diep}" stroke-width="5"/>` },
    dizzy('dizL', 34, 64, 12, 'head'), dizzy('dizR', 60, 64, 12, 'head'),
    { id: 'eyes', parent: 'head', pivot: [47, 64], svg: eye(34, 64, 12, { look: [-0.6, 0.2], lid: 0.32, tilt: 0.28, lidColor: C.la }) + eye(60, 64, 12, { look: [-0.6, 0.2], lid: 0.32, tilt: -0.28, lidColor: C.la }) },
    { id: 'jaw', parent: 'head', pivot: [46, 86], svg: `<path d="M24 84C30 80 62 80 70 84C68 100 58 104 47 104C36 104 26 100 24 84Z" fill="${C.sonDam}" ${s}/><path d="M32 83L36 92L41 83ZM52 83L57 92L62 83Z" fill="${C.diep}" ${s}/>` },
    { id: 'plaster', parent: 'head', pivot: [68, 46], when: { flag: 'hurt' }, svg: `<g transform="rotate(38 69 46)"><rect x="58" y="41" width="22" height="10" rx="4.5" fill="${C.giay}" ${s}/><path d="M67 45v2M71 45v2" stroke="${C.dat}" stroke-width="2"/></g>` },
  ],
  motion(t, s) {
    const sp = s.state === 'walk' ? 7 : 3, p = t * sp + s.seed * 6.28;
    if (s.state === 'stunned') {
      const q = Math.sin(t * 3.6 + s.seed * 6.28);
      return { head: { r: 0.1 * q, dy: 3 }, mid: { sy: 0.94, dy: 2 }, tail: { sy: 0.92, r: 0.08 * q }, feetA: { dx: -3 }, feetB: { dx: 3 }, jaw: { sy: 0.7 }, eyes: { o: 0 }, dizL: { r: t * 6.5 }, dizR: { r: -t * 6.5 } };
    }
    // Ngoạm: ngửa ra lấy đà, chồm tới, nhai hai cái.
    const c = beat(t, s), eat = s.state === 'eat';
    const chew = eat ? tw(c, [[0, 0], [0.3, -0.7], [0.44, 1.15], [0.58, 0.8], [0.7, 1], [1, 0]]) : 0;
    const gape = eat ? tw(c, [[0, 0.7], [0.3, 1.15], [0.44, 0.3], [0.56, 0.75], [0.66, 0.35], [0.78, 0.8], [0.88, 0.4], [1, 0.7]]) : 1;
    return {
      dizL: { o: 0 }, dizR: { o: 0 },
      feetA: { dx: 4 * Math.sin(p), dy: -3 * Math.max(0, Math.cos(p)) },
      feetB: { dx: -4 * Math.sin(p), dy: -3 * Math.max(0, -Math.cos(p)) },
      tail: { dx: -3 * Math.sin(p), sy: 1 + 0.06 * Math.sin(p - 1.6) },
      mid: { dy: -5 * (0.5 + 0.5 * Math.sin(p - 0.8)) },
      head: { dx: 3 * Math.sin(p) - 7 * chew, r: 0.05 * Math.sin(p + 0.6) - 0.08 * chew, sy: 1 + 0.025 * Math.sin(p) },
      jaw: { sy: gape },
    };
  },
};
