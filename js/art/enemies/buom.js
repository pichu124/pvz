import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const vol = (id, d, base, dark, inner = '', dx = -6, dy = -7) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}` });
const spot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.cham}" ${s}/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="${C.hoe}" ${s}/>`;
const U = 'M70 64C78 38 104 8 130 11C139 26 136 52 122 64C106 76 84 74 70 66Z', D = 'M70 66C92 64 118 72 122 86C124 98 114 104 108 104C110 112 100 116 92 110C78 100 70 84 70 66Z';
const U2 = 'M62 64C55.1 38 36.2 10 15.6 12C9.5 26 12.1 50 22.4 62C34.5 74 50 74 62 66Z', D2 = 'M62 66C46.5 64 25.9 72 22.4 86C20.7 98 27.6 104 34.5 104C32.8 112 41.4 115 48.2 109C58.6 100 62.9 84 62 66Z';
const rim = (d) => `<path d="${d}" stroke="${C.chamSang}" stroke-width="15"/>`;
// Râu lược: đặc điểm nhận ra bướm đêm, khác râu trơn của bướm ngày.
const feeler = `<path d="M57 40C56 28 50 18 38 12" ${S}/><path d="M55 31L46 34M52 24L42 27M47 18L37 21M56 29L61 21M52 22L56 14M46 16L49 8" stroke="${INK}" stroke-width="3.5"/>`;
const dust = (l) => l.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${INK}" stroke-width="2.5"/>`).join('');

export default {
  id: 'buom', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'dust1', pivot: [70, 100], svg: dust([[26, 112, 4, C.hoeSang], [60, 120, 3.5, C.hoeSang], [98, 118, 4, C.hoeSang]]) },
    { id: 'dust2', pivot: [70, 100], svg: dust([[42, 118, 3.5, C.hoe], [80, 121, 4, C.hoeSang], [116, 111, 3.5, C.hoe]]) },
    { id: 'lowB', pivot: [64, 66], svg: vol('m1', D2, C.giay, C.giay, rim(D2)) },
    { id: 'upB', pivot: [64, 64], svg: vol('m2', U2, C.diep, C.giay, rim(U2)) + spot(33, 38, 10) },
    { id: 'lowA', pivot: [68, 66], svg: vol('m3', D, C.giay, C.giay, rim(D)) },
    { id: 'upA', pivot: [68, 64], svg: vol('m4', U, C.diep, C.giay, rim(U)) + spot(110, 38, 12) },
    { id: 'tail', pivot: [66, 74], svg: vol('m5', 'M50 76C50 70 82 70 82 78C84 92 80 104 86 114C74 118 58 110 53 96C50 88 50 82 50 76Z', C.chamSang, C.cham) + `<path d="M53 91C60 95 72 95 81 91M57 102C63 105 72 105 81 101" ${s}/>` },
    { id: 'ruff', pivot: [66, 74], svg: `<path d="M44 74C38 80 44 88 51 85C52 93 62 94 66 88C70 94 80 92 81 85C89 87 94 79 88 73Z" fill="${C.diep}" stroke="${INK}" stroke-width="4.5"/>` },
    { id: 'feelL', parent: 'head', pivot: [57, 38], svg: feeler },
    { id: 'feelR', parent: 'head', pivot: [75, 38], svg: `<g transform="translate(132 0) scale(-1 1)">${feeler}</g>` },
    { id: 'head', pivot: [66, 76], svg: vol('m6', 'M41 57C41 42 51 34 65 34C80 34 91 43 91 58C91 73 80 81 65 81C51 81 41 72 41 57Z', C.chamSang, C.cham, `<path d="M49 48C53 43 57 41 62 40" stroke="${C.hongSang}" stroke-width="5"/>`) + `<path d="M48 73C49 69 53 69 55 71C57 69 61 69 63 73C60 78 51 78 48 73Z" fill="${C.son}" stroke="${INK}" stroke-width="3"/>` },
    dizzy('dizL', 50, 57, 10.5, 'head'), dizzy('dizR', 73, 57, 11.5, 'head'),
    { id: 'eyes', parent: 'head', pivot: [64, 57], svg: eye(50, 57, 10.5, { look: [-0.7, 0.35], lid: 0.5, tilt: 0.02, lidColor: C.hongDam }) + eye(73, 57, 11.5, { look: [-0.7, 0.35], lid: 0.5, tilt: -0.02, lidColor: C.hongDam }) + `<path d="M40 54L33 50M43 49L37 43M85 53L93 48M82 48L88 42" ${s}/>` },
    { id: 'puff', pivot: [82, 82], svg: `<path d="M80 84C72 88 60 92 48 94" stroke="${INK}" stroke-width="8"/><path d="M80 84C72 88 60 92 48 94" stroke="${C.chamSang}" stroke-width="3.5"/><path d="M42 84C48 80 55 85 53 91C58 96 53 104 47 102C43 108 34 106 33 100C26 98 27 89 32 88C32 82 38 80 42 84Z" fill="${C.hongSang}" stroke="${INK}" stroke-width="4"/><path d="M34 100C38 104 46 102 50 96" stroke="${C.hong}" stroke-width="4"/>` },
    { id: 'plaster', parent: 'upA', pivot: [116, 60], when: { flag: 'hurt' }, svg: `<g transform="rotate(-30 112 60)"><rect x="101" y="55" width="22" height="10" rx="4.5" fill="${C.hong}" ${s}/><path d="M110 59v2M114 59v2" stroke="${C.sonDam}" stroke-width="2"/></g>` },
  ],
  poses: [{ state: 'fly', t: 0.14, flags: {} }],
  motion(t, s) {
    const ph = s.seed * 6.28;
    if (s.state === 'stunned') {
      const f = Math.sin(t * 16 + ph), w = Math.sin(t * 3 + ph);
      return { upA: { sx: 0.6 + 0.08 * f, r: 0.75 }, upB: { sx: 0.6 - 0.08 * f, r: -0.75 }, lowA: { sx: 0.7 + 0.06 * f, r: 0.35 }, lowB: { sx: 0.7 - 0.06 * f, r: -0.35 }, head: { r: 0.14 * w, dy: 4 }, feelL: { r: -0.5 }, feelR: { r: 0.5 }, tail: { r: 0.12 * w }, puff: { r: -0.5, dy: 4 }, eyes: { o: 0 }, dizL: { r: t * 6 }, dizR: { r: -t * 6 }, dust1: { o: 0 }, dust2: { o: 0 } };
    }
    // Cánh khép mở quanh thân: khép nhanh, mở chậm; cánh dưới trễ hơn cánh trên.
    const p = (t * 2.1 + s.seed) % 1, K = [[0, 1.04], [0.12, 0.98], [0.34, 0.36], [0.42, 0.42], [0.84, 1.1], [1, 1.04]];
    const up = tw(p, K), low = tw((p + 0.9) % 1, K), bob = tw(p, [[0, 0.5], [0.16, 1], [0.5, -1], [0.8, 0], [1, 0.5]]), sway = Math.sin(t * 1.5 + ph);
    const y = 5.5 * bob, r = 0.05 * sway, fall = (o) => { const q = (t * 0.75 + o + s.seed) % 1; return { dy: -26 + 34 * q, dx: 5 * Math.sin(t * 3 + o * 7), o: Math.min(1, q * 6) * Math.min(1, (1 - q) * 3) }; };
    // Tay lắc bông phấn: rung ba cái rồi nghỉ.
    const q = (t * 0.7 + s.seed) % 1, tap = q < 0.45 ? Math.sin((q / 0.45) * Math.PI * 6) * Math.sin((q / 0.45) * Math.PI) : 0;
    const o = {
      dizL: { o: 0 }, dizR: { o: 0 }, dust1: fall(0), dust2: fall(0.5),
      upA: { sx: up, dy: y, r: 0.1 * (1 - up) }, upB: { sx: up, dy: y, r: -0.1 * (1 - up) }, lowA: { sx: low, dy: y, r: -0.08 * (1 - low) }, lowB: { sx: low, dy: y, r: 0.08 * (1 - low) },
      tail: { dy: y, r: -0.09 * bob + r }, ruff: { dy: y * 0.9, r }, head: { dy: y * 0.75, r: r - 0.02 * bob }, feelL: { r: 0.14 * bob }, feelR: { r: -0.14 * bob }, puff: { dy: y, r: 0.28 * tap },
    };
    if (s.state === 'eat') {
      const u = (t * 1.3 + s.seed) % 1, b = tw(u, [[0, 0], [0.32, -0.8], [0.46, 1.1], [0.62, 0.85], [1, 0]]);
      o.head = { dx: -8 * b, dy: y * 0.75 + 3 * b, r: -0.16 * b }; o.puff = { dy: y, r: 0.35 * b, dx: -3 * b };
    }
    return o;
  },
};
