import { INK, C, eye, cheek, comb } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;

const petal = (r, fill, dark) => `<g transform="rotate(${r} 60 82)"><path d="M60 84C40 70 40 38 60 18C80 38 80 70 60 84Z" fill="${fill}" ${S}/><path d="M60 80C74 66 75 44 62 26C68 44 68 64 60 80Z" fill="${dark}"/><path d="M60 72V48M54 70C51 62 51 56 53 50M66 70C69 62 69 56 67 50" ${s}/></g>`;

export default {
  id: 'sen', w: 120, h: 130, anchor: [60, 120], muzzle: [60, 40],
  layers: [
    { id: 'leaf', pivot: [60, 118], svg: `<path d="M8 110C12 94 34 92 58 98C84 90 110 94 113 109C108 123 84 124 60 122C34 125 12 123 8 110Z" fill="${C.la}" ${S}/><path d="M34 121C80 124 108 122 111 110C96 117 66 119 34 121Z" fill="${C.laDam}"/><path d="M18 106C26 100 36 98 46 100" stroke="${C.laSang}" stroke-width="5"/><path d="M60 102L26 114M62 102L96 113M61 102L48 119M61 102L76 119" ${s}/>` },
    { id: 'back', pivot: [60, 84], svg: petal(-58, C.hong, C.hongDam) + petal(58, C.hong, C.hongDam) + petal(-30, C.hongSang, C.hong) + petal(30, C.hongSang, C.hong) },
    { id: 'gold', pivot: [60, 84], when: { branch: 'a' }, svg: petal(-58, C.hoe, C.hoeDam) + petal(58, C.hoe, C.hoeDam) + petal(-30, C.hoeSang, C.hoe) + petal(30, C.hoeSang, C.hoe) },
    { id: 'halo', pivot: [60, 62], when: { branch: 'b' }, svg: `<circle cx="60" cy="60" r="49" stroke="${C.la}" stroke-width="7"/><circle cx="60" cy="60" r="53" ${s}/><circle cx="60" cy="60" r="45" ${s}/>${comb(60, 60, 56.5, 0, 5.9, 16, 7, { color: C.laDam, sw: 5 })}` },
    { id: 'face', pivot: [60, 96], svg: `<path d="M32 74C32 56 46 49 60 49C74 49 88 56 88 74C88 92 76 101 60 101C44 101 32 92 32 74Z" fill="${C.hoe}" ${S}/><path d="M60 98C76 98 85 89 85 74C85 66 82 60 77 56C80 74 74 88 52 96Z" fill="${C.hoeDam}"/><path d="M40 66C43 59 49 56 55 55" stroke="${C.hoeSang}" stroke-width="5"/>${eye(50, 74, 8.5, { look: [0.5, 0] })}${eye(72, 74, 8.5, { look: [0.5, 0] })}${cheek(40, 85, 5)}${cheek(81, 85, 5)}<path d="M54 87C57 93 66 93 69 87Z" fill="${C.sonDam}" ${s}/>` },
    { id: 'front', pivot: [60, 104], svg: `<path d="M28 88C20 92 20 106 32 112C44 116 54 112 58 104C50 102 36 98 28 88Z" fill="${C.hongSang}" ${S}/><path d="M92 88C100 92 100 106 88 112C76 116 66 112 60 104C70 102 84 98 92 88Z" fill="${C.hong}" ${S}/>` },
    { id: 'frontGold', pivot: [60, 104], when: { branch: 'a' }, svg: `<path d="M28 88C20 92 20 106 32 112C44 116 54 112 58 104C50 102 36 98 28 88Z" fill="${C.hoeSang}" ${S}/><path d="M92 88C100 92 100 106 88 112C76 116 66 112 60 104C70 102 84 98 92 88Z" fill="${C.hoe}" ${S}/>` },
    { id: 'bud', pivot: [100, 116], when: { minLevel: 2 }, svg: `<path d="M100 116C104 104 104 96 101 88" stroke="${INK}" stroke-width="10"/><path d="M100 116C104 104 104 96 101 88" stroke="${C.la}" stroke-width="5"/><path d="M101 90C90 84 90 70 101 60C112 70 112 84 101 90Z" fill="${C.hong}" stroke="${INK}" stroke-width="4"/><path d="M102 86C108 80 108 72 103 66Z" fill="${C.hongDam}"/>` },
    { id: 'spark', pivot: [60, 26], svg: `<circle cx="60" cy="24" r="10" fill="${C.hoeSang}" stroke="${INK}" stroke-width="4"/>${comb(60, 24, 21, 0, 5.5, 8, 5, { color: C.hoeDam, sw: 4 })}` },
  ],
  motion(t, s) {
    const w = Math.sin(t * 1.8 + s.seed * 6.28), a = s.state === 'attack' ? Math.sin(Math.min(1, s.k) * Math.PI) : 0;
    const open = 1 + 0.02 * w + 0.12 * a, petals = { sx: open, sy: open };
    return {
      back: petals, gold: petals,
      halo: { r: t * 0.4, sx: 1 + 0.03 * w, sy: 1 + 0.03 * w },
      face: { sx: 1 + 0.02 * w - 0.05 * a, sy: 1 - 0.02 * w + 0.09 * a },
      bud: { r: 0.07 * Math.sin(t * 1.4 + 1) },
      spark: { dy: -14 * a, o: a, sx: 0.5 + a * 0.6, sy: 0.5 + a * 0.6, r: t },
    };
  },
};
