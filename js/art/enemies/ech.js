import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const vol = (id, d, base, dark, inner = '', dx = -5, dy = -6, st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
const beat = (t, s) => (s.k > 0 ? (s.k + 0.44) % 1 : (t * 1.6 + s.seed) % 1);
const paw = (x, y) => `<path d="M${x} ${y}C${x - 8} ${y - 6} ${x - 20} ${y - 2} ${x - 20} ${y + 3}C${x - 12} ${y + 1} ${x - 14} ${y + 8} ${x - 8} ${y + 7}C${x - 2} ${y + 9} ${x + 8} ${y + 8} ${x + 8} ${y + 3}Z" fill="${C.laSang}" ${S4}/>`;

const BODY = 'M26 78C28 60 46 54 66 56C92 58 118 76 122 98C124 112 112 118 92 118H52C34 118 24 100 26 78Z';
const THIGH = 'M84 114C76 96 84 80 102 80C120 80 130 94 126 108C123 118 112 120 98 120C90 120 86 118 84 114Z';
export default {
  id: 'ech', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'legB', parent: 'thigh', pivot: [108, 116], svg: `<path d="M118 112C108 121 88 119 78 116C70 114 66 120 74 122H112C122 122 126 116 118 112Z" fill="${C.la}" ${S4}/>` },
    { id: 'body', pivot: [76, 116], svg: vol('ec1', BODY, C.la, C.laDam, `<path d="M20 98C34 92 58 100 70 122H24Z" fill="${C.hoeSang}"/><path d="M80 66C92 68 102 74 108 82" stroke="${C.laSang}" stroke-width="5"/><path d="M92 76h.1M104 90h.1M84 86h.1" stroke="${C.laDam}" stroke-width="9"/>`) },
    { id: 'thigh', parent: 'body', pivot: [106, 112], svg: vol('ec2', THIGH, C.la, C.laDam, `<path d="M94 98h.1M108 92h.1M112 106h.1" stroke="${C.laDam}" stroke-width="8"/>`) },
    { id: 'armB', pivot: [66, 98], svg: `<path d="M64 98L70 116" stroke="${INK}" stroke-width="13"/><path d="M64 98L70 116" stroke="${C.laDam}" stroke-width="5"/>${paw(76, 114)}` },
    { id: 'sac', parent: 'head', pivot: [46, 84], svg: `<path d="M20 78C18 100 34 108 50 106C68 104 76 92 72 78Z" fill="${C.hoeSang}" ${S}/><path d="M28 90C32 97 40 100 48 99" stroke="${C.diep}" stroke-width="4"/>` },
    { id: 'head', parent: 'body', pivot: [62, 88], svg: vol('ec3', 'M10 72C10 52 28 42 48 42C70 42 84 54 84 70C84 84 66 88 46 88C24 88 10 84 10 72Z', C.la, C.laDam, `<path d="M18 62C22 54 30 49 38 48" stroke="${C.laSang}" stroke-width="5"/>`) + `<path d="M14 74C30 82 60 82 78 70" ${S4}/><path d="M17 62h.1M25 60h.1" stroke="${INK}" stroke-width="4"/>` },
    { id: 'tongue', parent: 'head', pivot: [16, 76], svg: `<path d="M22 76C10 74 0 80 -8 78" stroke="${INK}" stroke-width="13"/><path d="M22 76C10 74 0 80 -8 78" stroke="${C.hongDam}" stroke-width="6"/>` },
    { id: 'bulge', parent: 'head', pivot: [46, 46], svg: `<circle cx="30" cy="38" r="17" fill="${C.la}" ${S}/><circle cx="62" cy="36" r="18" fill="${C.la}" ${S}/>` },
    { id: 'eyes', parent: 'head', pivot: [46, 38], svg: eye(29, 37, 11, { look: [-0.6, 0.2], lid: 0.28, tilt: 0.25, lidColor: C.laDam, white: C.hoeSang }) + eye(61, 35, 12, { look: [-0.6, 0.2], lid: 0.28, tilt: -0.25, lidColor: C.laDam, white: C.hoeSang }) },
    { id: 'daze', parent: 'head', pivot: [46, 37], svg: [[29, 37, 11], [61, 35, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}`).join('') },
    { id: 'plaster', parent: 'head', pivot: [70, 58], when: { flag: 'hurt' }, svg: `<g transform="rotate(-24 72 58)"><rect x="61" y="53" width="22" height="10" rx="4" fill="${C.giay}" ${s}/><path d="M70 57v2M74 57v2" stroke="${C.dat}" stroke-width="2"/></g>` },
    { id: 'armA', pivot: [44, 98], svg: `<path d="M46 98L40 116" stroke="${INK}" stroke-width="14"/><path d="M46 98L40 116" stroke="${C.la}" stroke-width="6"/>${paw(44, 115)}` },
  ],
  poses: [{ state: 'jump', k: 0.42, flags: {} }],
  motion(t, s) {
    const ph = s.seed * 6.28, hide = { tongue: { o: 0 }, daze: { o: 0 } };
    if (s.state === 'stunned') { const w = Math.sin(t * 3.6 + ph); return { tongue: { o: 0.99, sx: 0.7, r: -0.5 }, daze: { r: 0.06 * w }, eyes: { o: 0 }, body: { sy: 0.94, r: 0.03 * w }, head: { r: 0.06 * w, dy: 3 }, sac: { sy: 0.8 }, thigh: {}, legB: {} }; }
    if (s.state === 'jump') {
      // Nhún, đạp chân duỗi dài ra sau, rồi thu người đáp xuống.
      const k = Math.min(1, Math.max(0, s.k || 0)), crouch = tw(k, [[0, 0], [0.15, 1], [0.25, -0.3], [0.85, -0.1], [0.92, 0.9], [1, 0]]), kick = tw(k, [[0, 0], [0.15, 0], [0.32, 1], [0.6, 0.8], [0.88, 0], [1, 0]]);
      const y = -52 * Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.16) / 0.7))) + 6 * Math.max(0, crouch), tilt = tw(k, [[0, 0], [0.15, -0.05], [0.32, 0.25], [0.65, 0], [0.86, -0.16], [1, 0]]);
      return { ...hide, body: { dy: y, r: tilt, sx: 1 + 0.08 * kick, sy: 1 - 0.1 * Math.max(0, crouch) }, head: { r: -0.3 * tilt }, thigh: { r: -0.5 * kick, dx: 6 * kick }, legB: { r: -0.9 * kick, dx: 10 * kick, dy: 4 * kick }, armA: { dy: y, r: 1 * kick, dx: -6 * kick }, armB: { dy: y, r: 0.8 * kick, dx: -4 * kick }, sac: { sy: 0.8 } };
    }
    if (s.state === 'eat') {
      const p = beat(t, s), b = tw(p, [[0, 0], [0.3, -0.7], [0.44, 1.1], [0.7, 0.9], [1, 0]]), lick = tw(p, [[0, 0], [0.32, 0], [0.44, 1], [0.6, 0.9], [0.8, 0], [1, 0]]);
      return { daze: { o: 0 }, tongue: { o: lick > 0.05 ? 1 : 0, sx: Math.max(0.05, lick) }, body: { r: -0.05 * b, sx: 1 + 0.02 * b }, head: { dx: -6 * b, r: -0.07 * b }, sac: { sy: 1 - 0.15 * b }, thigh: { r: -0.05 * b }, legB: {}, armA: {}, armB: {} };
    }
    // Lạch bạch từng nhịp nhảy cóc nhỏ, bọng cổ phập phồng.
    const p = (t * 1.5 + s.seed) % 1, h = tw(p, [[0, 0], [0.18, 1], [0.32, -0.5], [0.62, -0.3], [0.74, 0.8], [1, 0]]), y = -15 * Math.sin(Math.PI * Math.min(1, Math.max(0, (p - 0.2) / 0.5))), air = -y / 15;
    return { ...hide, body: { dy: y + 3 * Math.max(0, h), r: 0.06 * air, sy: 1 - 0.05 * h }, head: { r: -0.03 * h }, sac: { sx: 1 + 0.06 * Math.sin(t * 4 + ph), sy: 1 + 0.14 * Math.sin(t * 4 + ph) }, thigh: { r: -0.16 * air }, legB: { r: -0.25 * air, dy: 2 * air }, armA: { dy: y, r: 0.35 * air }, armB: { dy: y, r: 0.25 * air } };
  },
};
