import { INK, C, eye, swirl, comb } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const vol = (id, d, base, dark, inner = '', dx = -4, dy = -8, st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
const beat = (t, s) => (s.k > 0 ? (s.k + 0.44) % 1 : (t * 1.6 + s.seed) % 1);
const DARK = '#3f4a35', MID = '#6d7a4c', LIGHT = '#a7ad72';

// Cá lóc trồi nửa thân lên mặt nước, chống hai vây mà lết.
const BODY = 'M40 62C58 44 92 48 112 66C122 76 126 90 120 104C98 114 62 116 40 108C26 100 26 76 40 62Z';
export default {
  id: 'caloc', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'tail', parent: 'body', pivot: [112, 88], svg: vol('cl1', 'M108 76C118 72 124 60 136 56C132 70 130 78 132 88C132 98 136 106 134 114C122 112 114 104 106 100Z', MID, DARK, `<path d="M116 82L131 66M117 90H131M116 96L130 107" stroke="${INK}" stroke-width="3"/>`) },
    { id: 'fin', parent: 'body', pivot: [84, 58], svg: vol('cl2', 'M54 56C58 38 70 28 78 26C78 34 84 34 92 32C92 40 98 42 106 42C104 52 110 58 116 68C96 60 74 54 54 56Z', C.sonSang, C.sonDam, `<path d="M66 54L74 34M80 54L88 38M94 58L102 46" stroke="${C.sonDam}" stroke-width="4"/>`) },
    { id: 'body', pivot: [78, 112], svg: vol('cl3', BODY, MID, DARK, `<path d="M30 100C54 96 92 100 124 94V122H28Z" fill="${C.giay}"/><path d="M62 52L70 68L62 82M80 52L88 70L80 86M98 58L104 74L98 88" stroke="${DARK}" stroke-width="7"/>${comb(62, 100, 24, -2.9, -0.4, 0, 6)}`) },
    { id: 'jaw', parent: 'head', pivot: [50, 88], svg: `<path d="M12 84C14 100 30 108 46 106C58 104 62 96 60 84Z" fill="${C.sonDam}" ${S}/><path d="M22 86L26 95L31 87M36 88L40 97L45 88" fill="${C.diep}" ${s}/>` },
    { id: 'head', parent: 'body', pivot: [58, 86], svg: vol('cl4', 'M6 80C6 62 26 48 46 48C64 48 72 62 70 80C68 92 54 90 40 89C24 90 8 92 6 80Z', MID, DARK, `<path d="M16 68C22 60 30 56 38 55" stroke="${LIGHT}" stroke-width="5"/><path d="M58 56C52 66 52 78 60 88" stroke="${DARK}" stroke-width="5"/>`) + `<path d="M10 84C24 90 42 90 56 84" ${S4}/><path d="M13 70v.1M20 68v.1" stroke="${INK}" stroke-width="4"/>` },
    { id: 'eyes', parent: 'head', pivot: [42, 64], svg: eye(28, 65, 9, { look: [-0.7, 0.2], lid: 0.3, tilt: 0.35, lidColor: DARK, white: C.hoeSang }) + eye(50, 62, 10.5, { look: [-0.7, 0.2], lid: 0.3, tilt: -0.35, lidColor: DARK, white: C.hoeSang }) },
    { id: 'daze', parent: 'head', pivot: [42, 64], svg: [[28, 65, 9], [50, 62, 10.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.6 })}`).join('') },
    { id: 'plaster', parent: 'head', pivot: [58, 76], when: { flag: 'hurt' }, svg: `<g transform="rotate(30 60 76)"><rect x="49" y="71" width="22" height="10" rx="4" fill="${C.giay}" ${s}/><path d="M58 75v2M62 75v2" stroke="${C.dat}" stroke-width="2"/></g>` },
    { id: 'wingB', pivot: [96, 100], svg: `<path d="M90 98C102 100 112 110 112 120C100 122 88 116 84 108Z" fill="${C.sonDam}" ${S4}/>` },
    { id: 'wing', pivot: [70, 94], svg: vol('cl5', 'M60 90C76 88 90 102 92 119C76 122 56 116 52 104Z', C.sonSang, C.sonDam, `<path d="M66 98L80 114M60 102L70 116" stroke="${C.sonDam}" stroke-width="4"/>`, -3, -5, S4) },
  ],
  motion(t, s) {
    const ph = s.seed * 6.28;
    if (s.state === 'stunned') { const w = Math.sin(t * 3.6 + ph); return { eyes: { o: 0 }, daze: { r: 0.06 * w }, body: { r: 0.05 * w, sy: 0.95 }, head: { r: 0.05 * w }, jaw: { r: -0.12, dy: 3 }, tail: { r: 0.15 * w, sy: 0.9 }, fin: { sy: 0.7 } }; }
    const off = { daze: { o: 0 } };
    if (s.state === 'eat') {
      const p = beat(t, s), b = tw(p, [[0, 0], [0.3, -0.8], [0.44, 1.1], [0.65, 0.8], [1, 0]]), m = tw(p, [[0, 0.2], [0.3, 1], [0.44, -0.1], [0.7, 0.4], [1, 0.2]]);
      return { ...off, body: { dx: -5 * b, r: -0.05 * b }, head: { r: 0.12 * Math.max(0, m) - 0.05 * b, dx: -3 * b }, jaw: { r: -0.3 * m, dy: 2 * m }, tail: { r: -0.25 * b }, fin: { sy: 1 + 0.12 * b }, wing: { r: 0.1 * b }, wingB: {} };
    }
    const p = t * 5.4 + ph, w = Math.sin(p), w2 = Math.sin(p - 1.1);
    return { ...off, body: { dy: -3 * Math.abs(w), r: 0.045 * w, dx: 2 * w2 }, head: { r: -0.05 * w }, jaw: { r: -0.05 - 0.05 * Math.sin(t * 3 + ph) }, tail: { r: 0.26 * w2 }, fin: { r: 0.05 * w2, sy: 1 + 0.06 * w }, wing: { r: 0.28 * w, dy: -2 * Math.max(0, w) }, wingB: { r: -0.28 * w, dy: -2 * Math.max(0, -w) } };
  },
};
