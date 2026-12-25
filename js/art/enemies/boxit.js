import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const vol = (id, d, base, dark, inner = '', dx = -7, dy = -8) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
// k của 'eat' chạy hết đúng lúc cắn trúng, nên canh cú bổ rơi vào k = 1; không có k thì tự đếm theo t.
const beat = (t, s) => (s.k > 0 ? (s.k + 0.4) % 1 : (t * 1.1 + s.seed) % 1);
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}` });
const leg = (d, col) => `<path d="${d}" stroke="${INK}" stroke-width="10"/><path d="${d}" stroke="${col}" stroke-width="4"/>`;
const BACK = 'M44 92C42 72 50 56 60 46C66 38 62 28 68 22C78 28 88 32 98 38C122 48 136 66 135 86C133 102 116 109 94 109C70 110 46 108 44 92Z';

export default {
  id: 'boxit', w: 140, h: 130, anchor: [70, 120], muzzle: [6, 86],
  layers: [
    { id: 'stink1', pivot: [112, 36], svg: `<path d="M108 36C102 28 114 24 107 14" stroke="${INK}" stroke-width="9"/><path d="M108 36C102 28 114 24 107 14" stroke="${C.hoeSang}" stroke-width="4"/>` },
    { id: 'stink2', pivot: [126, 48], svg: `<path d="M125 48C119 40 131 35 125 26" stroke="${INK}" stroke-width="9"/><path d="M125 48C119 40 131 35 125 26" stroke="${C.hoeSang}" stroke-width="4"/>` },
    { id: 'legsB', pivot: [86, 98], svg: leg('M66 98L60 108L52 119', C.datDam) + leg('M94 100L98 110L94 119', C.datDam) + leg('M118 98L130 107L132 119', C.datDam) },
    { id: 'back', pivot: [90, 108], svg: vol('b1', BACK, C.bangDam, C.cham, `<path d="M80 29C88 33 92 35 98 38C122 48 136 66 135 86C133 102 116 109 94 109C70 110 46 108 44 92" stroke="${C.hoe}" stroke-width="24" stroke-dasharray="13 11" stroke-linecap="butt"/><path d="M58 70C64 60 72 53 82 49" stroke="${C.bang}" stroke-width="6"/>`) + `<path d="M56 56C78 62 98 76 104 106M104 106C96 100 76 98 50 101" ${s}/>` + swirl(108, 74, 11, { sw: 3.5 }) },
    { id: 'legsA', pivot: [86, 100], svg: leg('M74 104L72 112L66 120', C.dat) + leg('M106 104L114 111L112 120', C.dat) },
    { id: 'feel', parent: 'head', pivot: [38, 60], svg: `<path d="M30 62C24 48 22 40 10 34M46 60C46 44 46 34 38 22" stroke="${INK}" stroke-width="8"/><path d="M30 62C24 48 22 40 10 34M46 60C46 44 46 34 38 22" stroke="${C.hoe}" stroke-width="3.5" stroke-dasharray="7 7"/>` },
    { id: 'pipe', parent: 'head', pivot: [26, 88], svg: `<path d="M34 80C24 78 20 80 14 80L6 73C2 80 2 92 7 99L15 93C22 93 28 95 34 98Z" fill="${C.hoe}" ${S}/><path d="M32 95C26 92 21 90 15 90L8 95C7 93 6 91 6 89C16 87 26 88 34 91Z" fill="${C.hoeDam}"/><path d="M7 75C10 81 10 91 7 97" ${s}/>` },
    { id: 'head', pivot: [56, 100], svg: vol('b2', 'M18 86C16 68 28 58 42 58C58 58 68 70 67 86C66 102 54 110 40 110C27 110 20 101 18 86Z', C.bang, C.bangDam, `<path d="M26 72C30 66 35 64 40 63" stroke="${C.diep}" stroke-width="5"/>`) },
    { id: 'pipeTop', parent: 'pipe', pivot: [26, 88], svg: `<circle cx="27" cy="89" r="8" fill="${C.hoe}" stroke="${INK}" stroke-width="4"/>` },
    dizzy('dizL', 32, 73, 9.5, 'head'), dizzy('dizR', 53, 73, 10.5, 'head'),
    { id: 'eyes', parent: 'head', pivot: [42, 73], svg: eye(32, 73, 9.5, { look: [-0.7, 0.3], lid: 0.46, tilt: 0.06, lidColor: C.bangDam }) + eye(53, 73, 10.5, { look: [-0.7, 0.3], lid: 0.46, tilt: -0.06, lidColor: C.bangDam }) },
    { id: 'puff', parent: 'head', pivot: [50, 95], svg: `<path d="M44 90C52 86 62 90 62 97C61 105 50 108 43 105C37 102 38 94 44 90Z" fill="${C.bang}"/><path d="M40 93C34 101 41 107 50 106C58 105 63 101 62 94" ${s}/>` },
    { id: 'plaster', parent: 'back', pivot: [84, 44], when: { flag: 'hurt' }, svg: `<g transform="rotate(28 88 42)"><rect x="77" y="37" width="22" height="10" rx="4.5" fill="${C.giay}" ${s}/><path d="M86 41v2M90 41v2" stroke="${C.dat}" stroke-width="2"/></g>` },
  ],
  poses: [{ state: 'spit', k: 0.28, flags: {} }],
  motion(t, s) {
    const ph = s.seed * 6.28, fume = (o) => { const q = (t * 0.55 + o + s.seed) % 1; return { dy: 9 - 22 * q, dx: 3 * Math.sin(t * 4 + o * 9), sy: 0.6 + 0.5 * q, o: Math.min(1, q * 5) * Math.min(1, (1 - q) * 2.4) }; };
    const base = { stink1: fume(0), stink2: fume(0.5) };
    if (s.state === 'stunned') {
      const w = Math.sin(t * 3.6 + ph);
      return { ...base, head: { r: 0.1 * w, dy: 6, dx: 2 }, pipe: { r: -0.35, sx: 0.9 }, feel: { r: 0.25 * w, sy: 0.75 }, back: { dy: 5, r: 0.03 * w }, legsA: { sx: 1.14, sy: 0.85 }, legsB: { sx: 1.12, sy: 0.88 }, puff: { sx: 0.8, sy: 0.7 }, eyes: { o: 0 }, dizL: { r: t * 6 }, dizR: { r: -t * 6 } };
    }
    const off = { ...base, dizL: { o: 0 }, dizR: { o: 0 } };
    if (s.state === 'spit') {
      // Hít căng (má phồng, mông chổng), khạc mạnh ở k = 0,4 rồi giật lùi.
      const k = Math.min(1, Math.max(0, s.k || 0));
      const suck = tw(k, [[0, 0], [0.3, 1], [0.36, 1], [0.42, -0.5], [0.6, 0.12], [1, 0]]), blow = tw(k, [[0, 0], [0.34, 0], [0.42, 1.1], [0.52, 0.75], [0.7, -0.15], [1, 0]]), shake = suck > 0.85 ? 1.2 * Math.sin(t * 60) : 0;
      return {
        ...off, head: { dx: 7 * suck - 7 * blow + shake, dy: -3 * suck + 2 * blow, r: 0.22 * suck - 0.16 * blow, sx: 1 + 0.07 * suck, sy: 1 + 0.07 * suck - 0.06 * blow },
        pipe: { sx: 1 - 0.2 * suck + 0.32 * blow, sy: 1 - 0.18 * suck + 0.4 * blow }, puff: { sx: 1 + 0.55 * Math.max(0, suck) - 0.3 * blow, sy: 1 + 0.55 * Math.max(0, suck) - 0.3 * blow },
        feel: { r: 0.4 * suck - 0.5 * blow }, back: { r: 0.09 * suck - 0.05 * blow, dx: 2 * suck + 4 * blow, sy: 1 + 0.05 * suck }, legsA: { dx: -1.5 * blow }, legsB: {}, eyes: { sy: 1 + 0.12 * suck },
      };
    }
    if (s.state === 'eat') {
      // Cắm vòi hút sột soạt.
      const p = beat(t, s), b = tw(p, [[0, 0], [0.28, -0.7], [0.4, 1.1], [0.5, 0.95], [0.86, 1], [1, 0]]), g = p > 0.42 && p < 0.88 ? Math.sin((p - 0.42) * 40) : 0;
      return { ...off, head: { dx: -6 * b, dy: 3 * b, r: -0.18 * b }, pipe: { sx: 1 + 0.08 * g, sy: 1 - 0.1 * g }, puff: { sx: 0.95 + 0.22 * g, sy: 0.95 + 0.22 * g }, feel: { r: 0.2 * b }, back: { r: -0.03 * b, sy: 1 + 0.025 * g }, legsA: {}, legsB: {} };
    }
    // Đi khệnh khạng, lưng nặng lắc sang hai bên, râu ve vẩy chậm.
    const p = t * 7.5 + ph, a = Math.sin(p), c = Math.cos(p);
    return {
      ...off, legsA: { dx: 5 * a, dy: -4 * Math.max(0, c) }, legsB: { dx: -5 * a, dy: -4 * Math.max(0, -c) },
      back: { r: 0.045 * Math.sin(p - 0.6), dy: -2.5 * Math.abs(a) }, head: { dx: -2 * a, dy: -2 * Math.abs(Math.sin(p - 0.5)), r: 0.04 * Math.sin(p + 0.4) },
      feel: { r: 0.16 * Math.sin(p * 0.5) + 0.05 * a }, pipe: { r: 0.06 * Math.sin(p - 0.8) }, puff: { sx: 0.92, sy: 0.92 },
    };
  },
};
