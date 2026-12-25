import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const vol = (id, d, base, dark, inner = '', dx = -4, dy = -7, st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
const beat = (t, s) => (s.k > 0 ? (s.k + 0.44) % 1 : (t * 1.6 + s.seed) % 1);
const SKIN = '#7d3148', DEEP = '#4d1a2e', GLOW = '#b85a6c';

// Con đỉa ngóc đầu: đuôi bám đất, cổ cong lên, miệng tròn là giác hút đầy răng.
const ring = (x, y, r, rot) => `<path d="M${x - r} ${y}Q${x} ${y + 9} ${x + r} ${y}" transform="rotate(${rot} ${x} ${y})" stroke="${DEEP}" stroke-width="4.5"/>`;
export default {
  id: 'dia', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'tail', pivot: [90, 116], svg: vol('di1', 'M66 118C66 100 78 90 96 90C116 90 134 98 136 110C137 117 130 119 122 119H74C70 119 66 119 66 118Z', SKIN, DEEP, `<path d="M96 88C92 98 92 110 96 122M112 90C109 100 109 110 113 122M125 95C122 104 122 112 126 122" stroke="${DEEP}" stroke-width="4.5"/><path d="M84 98C90 95 98 95 106 97" stroke="${GLOW}" stroke-width="5"/>`) },
    { id: 'neck', pivot: [84, 116], svg: vol('di2', 'M62 119C50 100 40 82 42 56C44 38 62 30 78 38C92 46 92 62 90 78C90 96 104 108 106 119Z', SKIN, DEEP, `${ring(68, 62, 28, -6)}${ring(68, 78, 28, -4)}${ring(74, 94, 30, 4)}${ring(82, 109, 32, 6)}<path d="M54 52C54 46 58 43 63 42" stroke="${GLOW}" stroke-width="5.5"/><path d="M54 72C56 84 60 94 66 104" stroke="${GLOW}" stroke-width="4"/>`) },
    // Bụng phồng máu khi vừa hút no
    { id: 'gorge', parent: 'neck', pivot: [78, 92], svg: `<ellipse cx="78" cy="92" rx="15" ry="13" fill="${C.son}" ${s}/><path d="M70 88C72 84 76 82 80 82" stroke="${C.hongSang}" stroke-width="4"/>` },
    { id: 'mouth', parent: 'neck', pivot: [46, 60], svg: `<ellipse cx="36" cy="64" rx="19" ry="22" fill="${GLOW}" ${S}/><ellipse cx="34" cy="64" rx="12" ry="15" fill="#3a0f18" ${s}/><path d="M28 52L33 59L37 51ZM45 57L38 62L45 67ZM39 78L34 70L29 77ZM23 60L29 64L23 69Z" fill="${C.diep}" stroke="${INK}" stroke-width="2.5"/>` },
    { id: 'eyes', parent: 'neck', pivot: [64, 38], svg: eye(54, 35, 10, { look: [-0.6, 0.3], lid: 0.32, tilt: 0.35, lidColor: DEEP }) + eye(77, 37, 11, { look: [-0.6, 0.3], lid: 0.32, tilt: -0.35, lidColor: DEEP }) },
    { id: 'daze', parent: 'neck', pivot: [64, 38], svg: [[54, 35, 10], [77, 37, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}`).join('') },
    { id: 'plaster', parent: 'neck', pivot: [84, 64], when: { flag: 'hurt' }, svg: `<g transform="rotate(60 82 64)"><rect x="71" y="59" width="22" height="10" rx="4" fill="${C.giay}" ${s}/><path d="M80 63v2M84 63v2" stroke="${C.dat}" stroke-width="2"/></g>` },
  ],
  motion(t, s) {
    const ph = s.seed * 6.28;
    if (s.state === 'stunned') { const w = Math.sin(t * 3.4 + ph); return { eyes: { o: 0 }, gorge: { o: 0 }, daze: {}, neck: { r: 0.12 + 0.06 * w, sy: 0.88 }, mouth: { sx: 0.85, r: 0.1 * w }, tail: { sy: 0.92 } }; }
    const off = { daze: { o: 0 } };
    if (s.state === 'eat') {
      const p = beat(t, s), b = tw(p, [[0, 0], [0.3, -0.8], [0.44, 1.1], [0.8, 0.9], [1, 0]]), g = tw(p, [[0, 0], [0.5, 0], [0.7, 1], [0.95, 0.6], [1, 0]]);
      return { ...off, gorge: { o: g > 0.05 ? 1 : 0, sx: 0.4 + 0.7 * g, sy: 0.4 + 0.7 * g, dy: 14 * g - 8 }, neck: { r: -0.13 * b, sx: 1 + 0.04 * g }, mouth: { sx: 1 + 0.12 * b, dx: -5 * b, sy: 1 + 0.08 * Math.sin(t * 24) * (p > 0.44 ? 1 : 0) }, tail: { sx: 1 - 0.04 * b } };
    }
    // Bò kiểu sâu đo: rướn cổ dài ra rồi co đuôi theo.
    const p = t * 3.4 + ph, w = Math.sin(p), v = Math.sin(p - 1.2);
    return { ...off, gorge: { o: 0 }, neck: { r: -0.1 * w, sy: 1 - 0.05 * w, sx: 1 + 0.03 * w }, mouth: { r: 0.08 * v, sx: 1 + 0.05 * v }, tail: { sx: 1 + 0.08 * v, sy: 1 - 0.07 * v }, eyes: { dy: 1.2 * v } };
  },
};
