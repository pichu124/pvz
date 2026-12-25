import { INK, C, eye, swirl, comb } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
const vol = (id, d, base, dark, inner = '', dx = -7, dy = -8) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/>${inner}</g><path d="${d}" ${S}/>`;
const tw = (p, ks) => { let i = 1; while (i < ks.length - 1 && p > ks[i][0]) i++; const [a, x] = ks[i - 1], [b, y] = ks[i], u = Math.min(1, Math.max(0, (p - a) / (b - a))); return x + (y - x) * u * u * (3 - 2 * u); };
// k của 'eat' chạy hết đúng lúc cắn trúng, nên canh cú bổ rơi vào k = 1; không có k thì tự đếm theo t.
const beat = (t, s) => (s.k > 0 ? (s.k + 0.44) % 1 : (t * 1.15 + s.seed) % 1);
const dizzy = (id, x, y, r, parent) => ({ id, parent, pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>${swirl(x, y, r * 0.72, { sw: 2.4 })}` });
// Xoáy âm dương hai màu như trên hông lợn Đông Hồ.
const yy = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}"/><path d="M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}A${r / 2} ${r / 2} 0 0 1 ${x} ${y}A${r / 2} ${r / 2} 0 0 0 ${x} ${y - r}Z" fill="${C.than}"/><circle cx="${x}" cy="${y - r / 2}" r="${r * 0.15}" fill="${C.than}"/><circle cx="${x}" cy="${y + r / 2}" r="${r * 0.15}" fill="${C.diep}"/><circle cx="${x}" cy="${y}" r="${r}" stroke="${INK}" stroke-width="4"/>`;
// Chân để hở phía trên cho liền vào bụng, không bị đường viền cắt ngang.
const leg = (x, col, hoof) => `<path d="M${x - 9} 103L${x - 8} 113H${x + 8}L${x + 10} 103Q${x} 95 ${x - 9} 103Z" fill="${col}"/><path d="M${x - 9} 103L${x - 8} 113M${x + 8} 113L${x + 10} 102" ${S}/><path d="M${x - 8} 111H${x + 8}L${x + 9} 121H${x - 10}Z" fill="${hoof}" stroke="${INK}" stroke-width="4"/><path d="M${x} 115V120" stroke="${C.thanSang}" stroke-width="2.5"/>`;

export default {
  id: 'heo', w: 140, h: 130, anchor: [70, 120],
  layers: [
    { id: 'dust', pivot: [126, 116], when: { flag: 'charging' }, svg: `<path d="M100 119C94 112 102 104 109 108C110 98 124 97 126 105C134 102 139 112 133 119Z" fill="${C.giay}" stroke="${INK}" stroke-width="4"/><path d="M110 114C112 110 117 110 119 113" ${s}/>` },
    { id: 'curl', pivot: [124, 66], svg: `<path d="M120 68C128 66 134 60 130 55C126 51 121 57 126 61C130 64 134 58 134 51" stroke="${INK}" stroke-width="8"/><path d="M120 68C128 66 134 60 130 55C126 51 121 57 126 61C130 64 134 58 134 51" stroke="${C.hong}" stroke-width="3"/>` },
    { id: 'legF2', pivot: [44, 96], svg: leg(43, C.hongDam, C.thanDam) },
    { id: 'legB2', pivot: [90, 96], svg: leg(90, C.hongDam, C.thanDam) },
    { id: 'mane', parent: 'body', pivot: [84, 50], svg: `<path d="M38 52L42 24L54 36L60 13L71 30L82 11L89 29L102 16L104 35L119 29L117 44L125 47L116 62Z" fill="${C.than}" ${S}/>` },
    { id: 'body', pivot: [84, 108], svg: vol('h1', 'M42 72C44 48 62 36 86 36C112 36 129 52 129 76C129 98 114 108 88 109C60 110 40 98 42 72Z', C.hong, C.hongDam, `<path d="M70 45C78 42 88 41 96 43" stroke="${C.hongSang}" stroke-width="6"/>`) + yy(103, 75, 17) + comb(84, 74, 36, 1.2, 2.0, 5, 7, { sw: 3 }) },
    { id: 'legF', pivot: [64, 98], svg: leg(64, C.hong, C.than) },
    { id: 'legB', pivot: [112, 98], svg: leg(112, C.hong, C.than) },
    { id: 'earB', parent: 'head', pivot: [34, 46], svg: `<path d="M40 48C30 44 22 34 22 24C34 24 46 30 50 40Z" fill="${C.hongDam}" ${S}/>` },
    { id: 'head', pivot: [62, 84], svg: vol('h2', 'M16 78C14 58 28 42 48 42C68 42 80 56 79 76C78 96 62 107 44 106C28 105 17 96 16 78Z', C.hong, C.hongDam, `<path d="M26 60C31 53 37 50 43 49" stroke="${C.hongSang}" stroke-width="6"/>`) },
    { id: 'earA', parent: 'head', pivot: [62, 46], svg: `<path d="M50 46C56 32 68 24 80 24C82 38 78 52 68 60C60 58 53 53 50 46Z" fill="${C.hong}" ${S}/><path d="M60 46C64 39 69 35 75 33C75 41 72 47 67 52Z" fill="${C.hongDam}"/>` },
    { id: 'jaw', parent: 'head', pivot: [44, 90], svg: `<path d="M22 92C30 88 46 88 56 86C58 98 48 106 38 106C28 106 22 100 22 92Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="4"/>` },
    { id: 'snout', parent: 'head', pivot: [26, 82], svg: `<path d="M26 70C38 68 48 74 54 84C46 92 34 94 24 94Z" fill="${C.hong}" stroke="${INK}" stroke-width="4"/><ellipse cx="19" cy="82" rx="13" ry="14" fill="${C.hongSang}" ${S}/><path d="M10 90C14 94 22 95 27 91C30 86 30 80 28 76C28 86 20 92 10 90Z" fill="${C.hongDam}"/><path d="M15 79V85M23 79V85" stroke="${INK}" stroke-width="5"/>` },
    { id: 'tusk', parent: 'head', pivot: [44, 94], svg: `<path d="M38 97C52 98 58 86 54 70C48 72 46 82 38 86C34 88 34 96 38 97Z" fill="${C.diep}" stroke="${INK}" stroke-width="4.5"/>` },
    dizzy('dizL', 32, 61, 8, 'head'), dizzy('dizR', 52, 61, 9, 'head'),
    { id: 'eyes', parent: 'head', pivot: [42, 61], svg: eye(32, 61, 8, { look: [-0.7, 0.2], lid: 0.2, tilt: 0.3, lidColor: C.hongDam }) + eye(52, 61, 9, { look: [-0.7, 0.2], lid: 0.2, tilt: -0.3, lidColor: C.hongDam }) },
    { id: 'brow', parent: 'head', pivot: [42, 52], svg: `<path d="M23 48L39 57M62 47L45 57" stroke="${INK}" stroke-width="8"/>` },
    { id: 'steam', parent: 'head', pivot: [12, 84], when: { flag: 'charging' }, svg: `<path d="M12 96C4 94 2 100 4 105C0 110 6 117 12 113C18 117 24 111 20 105C22 99 18 95 12 96Z" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>` },
    { id: 'plaster', parent: 'body', pivot: [76, 54], when: { flag: 'hurt' }, svg: `<g transform="rotate(-24 92 50)"><rect x="80" y="45" width="24" height="11" rx="5" fill="${C.giay}" ${s}/><path d="M90 49.5v2M94 49.5v2" stroke="${C.dat}" stroke-width="2.2"/></g>` },
  ],
  poses: [{ state: 'charge', k: 1, flags: { charging: true } }],
  motion(t, s) {
    const ph = s.seed * 6.28, q = (t * 3.2 + s.seed) % 1;
    if (s.state === 'stunned') {
      const w = Math.sin(t * 3.2 + ph);
      return { head: { r: 0.09 * w, dy: 8, dx: -2 }, body: { sy: 0.96, sx: 1.03, dy: 2 }, legF: { r: 0.35 }, legF2: { r: 0.45 }, legB: { r: -0.3 }, legB2: { r: -0.4 }, earA: { r: 0.6 }, earB: { r: -0.5 }, jaw: { sy: 1 }, brow: { dy: -5, r: 0.12 * w }, mane: { sy: 0.85 }, curl: { r: 0.5 }, dust: { o: 0 }, steam: { o: 0 }, eyes: { o: 0 }, dizL: { r: t * 6 }, dizR: { r: -t * 6 } };
    }
    const off = { dizL: { o: 0 }, dizR: { o: 0 }, dust: { dx: 8 * q, dy: -8 * q, sx: 0.55 + 0.65 * q, sy: 0.55 + 0.65 * q, o: 1 - q * q }, steam: { dx: -9 * q, dy: 5 * q, sx: 0.4 + 0.7 * q, sy: 0.4 + 0.7 * q, o: 1 - q * q } };
    if (s.state === 'charge') {
      // k 0 -> 1 là lúc đứng lấy đà: ngả ra sau, cào đất. Hết đà (k = 1) thì phi: chụm bốn chân rồi duỗi hết cỡ.
      const k = s.k >= 0 ? Math.min(1, s.k) : 1, wind = tw(k, [[0, 0], [0.35, 1], [0.8, 1.15], [1, 0]]), go = tw(k, [[0, 0], [0.8, 0], [1, 1]]);
      const p = t * 17 + ph, g = Math.sin(p) * go, hop = Math.max(0, Math.sin(p + 0.5)) * go, L = (o) => ({ r: 0.85 * Math.sin(p + o) * go, dy: -5 * hop - 3 * Math.max(0, Math.cos(p + o)) * go });
      return {
        ...off, body: { dy: -7 * hop, dx: 9 * wind, sx: 1 + 0.06 * g - 0.05 * wind, sy: 1 - 0.05 * g + 0.04 * wind, r: 0.06 * Math.cos(p) * go + 0.1 * wind },
        head: { dx: -7 * go - 4 * g + 12 * wind, dy: 6 * go - 6 * hop - 4 * wind, r: -0.24 * go + 0.05 * Math.cos(p) * go + 0.2 * wind }, jaw: { sy: 0.35 }, brow: { dy: 3 * Math.max(go, wind) },
        earA: { r: (0.6 + 0.14 * Math.sin(p - 1)) * go - 0.2 * wind }, earB: { r: (0.55 + 0.14 * Math.sin(p - 1.3)) * go - 0.2 * wind }, mane: { r: 0.05 * g, sx: 1.03 }, curl: { r: (-0.3 + 0.3 * Math.sin(p - 1)) * go + 0.4 * wind, dy: -7 * hop },
        legF: { ...L(0), dx: 7 * wind, r: L(0).r - 0.8 * wind * Math.abs(Math.sin(k * 14)) }, legF2: { ...L(0.6), dx: 12 * wind }, legB: { ...L(2.7), dx: 4 * wind }, legB2: { ...L(3.3), dx: 5 * wind },
      };
    }
    if (s.state === 'eat') {
      // Hất ngà: hạ mõm xuống, giật ngược lên, nhai nhóp nhép.
      const p = beat(t, s), b = tw(p, [[0, 0], [0.3, -0.9], [0.44, 1.2], [0.56, 0.8], [0.68, 1], [1, 0]]), m = p < 0.44 ? tw(p, [[0, 0.2], [0.3, 1.1], [0.44, 0.1]]) : 0.2 + 0.45 * Math.abs(Math.sin((p - 0.44) * 16));
      return { ...off, head: { dx: -6 * b, dy: -2 * b, r: 0.15 * b }, jaw: { sy: m }, snout: { r: -0.05 * b, dx: -1.5 * Math.sin(t * 15) * (p > 0.44 ? 1 : 0) }, earA: { r: 0.25 * b }, earB: { r: 0.2 * b }, body: { dx: -2 * b, r: 0.03 * b }, brow: { dy: 1.5 * b }, curl: { r: 0.3 * Math.sin(t * 7) } };
    }
    // Đi nặng nề: thân lắc, mỗi bước dậm một cái, bụng rung theo.
    const p = t * 6.2 + ph, a = Math.sin(p), up = Math.abs(Math.cos(p)), L = (o) => ({ r: 0.34 * Math.sin(p + o), dy: -4 * Math.max(0, Math.cos(p + o)) });
    return {
      ...off, body: { dy: -3 * up, sy: 1 + 0.02 * up, sx: 1 - 0.015 * up, r: 0.022 * a }, mane: { sx: 1 + 0.02 * a, r: 0.03 * Math.sin(p - 0.7) }, head: { dy: -2 * Math.abs(Math.cos(p - 0.5)) + 1, dx: -2 * a, r: 0.05 * Math.sin(p + 0.5) },
      jaw: { sy: 0.4 + 0.1 * Math.sin(t * 5) }, earA: { r: 0.12 * Math.sin(p * 2 - 1) }, earB: { r: 0.1 * Math.sin(p * 2 - 1.4) }, curl: { r: 0.25 * Math.sin(p * 2) }, legF: L(0), legF2: L(3.14), legB: L(3.4), legB2: L(0.26),
    };
  },
};
