import { INK, C, eye, swirl, comb } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const seg = (x, y, r, fill, dark) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${S}/><path d="M${x - r * 0.5} ${y + r * 0.8}A${r - 2.5} ${r - 2.5} 0 0 0 ${x + r * 0.8} ${y - r * 0.45}C${x + r * 0.65} ${y + r * 0.35} ${x + r * 0.2} ${y + r * 0.7} ${x - r * 0.5} ${y + r * 0.8}Z" fill="${dark}"/>`;
const foot = (x) => `<path d="M${x - 6} 112C${x - 8} 122 ${x + 7} 123 ${x + 6} 112Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="4"/>`;

export default {
  id: 'sau', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'feetB', pivot: [90, 108], svg: foot(82) + foot(118) },
    { id: 'feetA', pivot: [80, 108], svg: foot(64) + foot(100) },
    { id: 'tail', pivot: [112, 104], svg: seg(116, 95, 17, C.laDam, '#24592a') + `<path d="M126 82C132 74 134 70 133 64" stroke="${INK}" stroke-width="6"/>` },
    { id: 'mid', pivot: [90, 106], svg: seg(92, 88, 23, C.la, C.laDam) + swirl(91, 87, 12, { sw: 3 }) + comb(92, 88, 27, -2.2, -0.9, 4, -7, { sw: 3.5 }) },
    { id: 'head', pivot: [62, 104], svg: `<path d="M38 40C34 28 28 24 20 22M62 36C62 24 66 18 74 14" ${S}/><circle cx="19" cy="21" r="6" fill="${C.son}" stroke="${INK}" stroke-width="4"/><circle cx="76" cy="13" r="6" fill="${C.son}" stroke="${INK}" stroke-width="4"/><path d="M14 74C12 50 28 34 50 34C74 34 88 50 87 74C86 98 72 110 49 110C28 110 16 98 14 74Z" fill="${C.laSang}" ${S}/><path d="M44 107C70 107 83 96 84 74C84 62 80 52 72 45C76 72 66 94 34 103Z" fill="${C.la}"/><path d="M24 58C28 48 36 42 44 41" stroke="${C.diep}" stroke-width="5"/>${eye(34, 64, 12, { look: [-0.6, 0.2], lid: 0.32, tilt: 0.28, lidColor: C.la })}${eye(60, 64, 12, { look: [-0.6, 0.2], lid: 0.32, tilt: -0.28, lidColor: C.la })}` },
    { id: 'jaw', parent: 'head', pivot: [46, 86], svg: `<path d="M24 84C30 80 62 80 70 84C68 100 58 104 47 104C36 104 26 100 24 84Z" fill="${C.sonDam}" ${s}/><path d="M32 83L36 92L41 83ZM52 83L57 92L62 83Z" fill="${C.diep}" ${s}/>` },
  ],
  motion(t, s) {
    const sp = s.state === 'walk' ? 7 : 3, p = t * sp + s.seed * 6.28;
    const chew = s.state === 'eat' ? Math.abs(Math.sin(t * 9 + s.seed)) : 0;
    const w = s.state === 'stunned' ? 0 : 1;
    return {
      feetA: { dx: 4 * Math.sin(p) * w, dy: -3 * Math.max(0, Math.cos(p)) * w },
      feetB: { dx: -4 * Math.sin(p) * w, dy: -3 * Math.max(0, -Math.cos(p)) * w },
      tail: { dx: -3 * Math.sin(p) * w, sy: 1 + 0.06 * Math.sin(p - 1.6) * w },
      mid: { dy: -5 * (0.5 + 0.5 * Math.sin(p - 0.8)) * w },
      head: { dx: 3 * Math.sin(p) * w - 7 * chew, r: 0.05 * Math.sin(p + 0.6) * w - 0.08 * chew, sy: 1 + 0.025 * Math.sin(p) * w },
      jaw: { sy: 1 - 0.45 * chew },
    };
  },
};
