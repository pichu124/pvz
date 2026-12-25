import { INK, C, eye, cheek, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const f = (n) => +n.toFixed(1);
const vol = (id, d, fill, dark, inner = '', off = '-9 -7', st = S) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${off})"/>${inner}</g><path d="${d}" ${st}/>`;
const tw = (k, ...p) => { for (let i = 2; i < p.length; i += 2) if (k <= p[i]) { const u = (k - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * u * u * (3 - 2 * u); } return p[p.length - 1]; };
const blink = (t, seed) => { const b = (t / 3.9 + seed * 3.1) % 1; return b > 0.955 ? 1 - 0.9 * Math.sin((b - 0.955) / 0.045 * Math.PI) : 1; };

const BODY = 'M10 82C8 58 22 28 52 27C82 27 97 56 96 82C95 106 78 119 53 119C28 119 11 106 10 82Z';
// Gai mít: nốt tù xếp so le, chỉ rải quanh rìa để chừa mặt.
const warts = (list, lit, dark) => list.map(([x, y, k = 1]) => `<path d="M${f(x - 5 * k)} ${f(y + 3 * k)}Q${x} ${f(y - 9 * k)} ${f(x + 5 * k)} ${f(y + 3 * k)}" fill="${lit}" stroke="${dark}" stroke-width="3"/>`).join('');
const RIM = [[36, 38], [50, 35], [64, 37], [26, 48], [78, 47], [18, 61], [87, 61], [16, 76], [91, 76], [18, 92], [89, 92], [28, 106], [79, 107], [57, 45, 0.8], [43, 46, 0.8], [72, 57, 0.7], [30, 60, 0.7]];
// Một múi mít: thon dài, chóp nhọn hơi cong, có khe tách ở giữa.
const SEG = 'M2 -18C4 -13 12 -8 12 2C12 10 6 14 0 14C-6 14 -12 10 -12 2C-12 -8 -3 -10 2 -18Z';
const seg = (x, y, rot, k = 1, st = S4, lit = C.hoeSang, dark = C.hoe) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="${SEG}" fill="${dark}"/><path d="M0 -12C1 -8 7 -5 7 2C7 8 2 10 -3 10C-8 9 -10 6 -9 1C-9 -6 -2 -8 0 -12Z" fill="${lit}"/><path d="${SEG}" ${st}/><path d="M2 -15C1 -9 4 -4 3 3" stroke="${INK}" stroke-width="${f(2.6 / Math.sqrt(k))}"/><path d="M-6 0C-6 -3 -5 -4 -4 -5" stroke="${C.diep}" stroke-width="3"/></g>`;
const belly = (lit, dark) => `<path d="M24 94C24 82 38 77 54 77C70 77 84 82 84 94C84 107 71 114 54 114C37 114 24 107 24 94Z" fill="${C.giay}" ${S4}/>${seg(36, 95, -28, 0.74, s, lit, dark)}${seg(72, 95, 28, 0.74, s, lit, dark)}${seg(46, 97, -10, 0.82, s, lit, dark)}${seg(63, 97, 10, 0.82, s, lit, dark)}`;
const stem = `<path d="M50 29C50 22 47 16 42 12L52 8C58 14 61 20 61 29Z" fill="${C.dat}" ${S4}/>`;
const leaf = (x, y, rot, L, w, fill) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C${f(L * 0.2)} ${-w} ${f(L * 0.75)} ${-w} ${L} 0C${f(L * 0.75)} ${f(w * 0.85)} ${f(L * 0.2)} ${f(w * 0.85)} 0 0Z" fill="${fill}" ${S4}/><path d="M${f(L * 0.18)} 0H${f(L * 0.72)}" stroke="${C.laDam}" stroke-width="3"/></g>`;
const limb = (d, fill) => `<path d="${d}" stroke="${INK}" stroke-width="15"/><path d="${d}" stroke="${fill}" stroke-width="6"/>`;
const palm = (x, y, fill) => `<path d="M${x - 10} ${y - 3}C${x - 9} ${y + 8} ${x + 9} ${y + 8} ${x + 10} ${y - 4}C${x + 6} ${y - 1} ${x - 5} ${y} ${x - 10} ${y - 3}Z" fill="${fill}" ${S4}/>`;

const base = { not: { minLevel: 3 } }, A = { branch: 'a' }, B = { branch: 'b' };
export default {
  id: 'mit', w: 120, h: 130, anchor: [60, 120], muzzle: [114, 34],
  layers: [
    { id: 'puddle', pivot: [58, 120], when: B, svg: vol('pd', 'M4 114C4 106 20 104 36 105H84C102 104 116 108 116 115C116 121 100 123 60 123C22 123 4 121 4 114Z', C.hoe, C.hoeDam, `<path d="M12 112C18 109 24 109 30 109" stroke="${C.hoeSang}" stroke-width="4"/>`, '0 -5', S4) },
    { id: 'legs', pivot: [54, 118], when: base, svg: `<path d="M22 112C16 116 16 123 26 123H44C48 119 46 114 42 112ZM64 112C60 114 58 119 62 123H82C90 123 90 116 84 112Z" fill="${C.dat}" ${S4}/>` },
    { id: 'body', pivot: [54, 119], when: base, svg: vol('m1', BODY, C.la, C.laDam, warts(RIM, C.laSang, C.laDam)) + belly(C.hoeSang, C.hoe) },
    { id: 'top', parent: 'body', pivot: [54, 29], when: base, svg: leaf(52, 20, 188, 42, 10, C.la) + stem + leaf(54, 18, -14, 34, 9, C.laSang) },

    // Mít Tố Nữ: áo tứ thân, khăn vấn, tay cầm quạt
    { id: 'gown', pivot: [54, 119], when: A, svg: vol('m2', 'M30 74C24 92 14 104 8 114C18 122 36 122 54 122C74 122 92 122 101 114C95 104 84 92 78 74Z', C.son, C.sonDam, `<path d="M40 74L32 124H46L50 74ZM60 74L64 124H76L70 74Z" fill="${C.hoe}"/><path d="M10 113C22 119 40 119 54 119C72 119 88 118 99 112" stroke="${C.hoeSang}" stroke-width="4"/>`, '-6 -3') + swirl(24, 107, 6, { sw: 2.6 }) + swirl(85, 107, 6, { sw: 2.6, turn: 2 }) },
    { id: 'bodyA', pivot: [54, 112], when: A, svg: vol('m3', 'M20 56C18 34 34 22 53 22C74 22 89 35 87 57C86 74 76 88 54 88C32 88 21 74 20 56Z', C.laSang, C.la, warts([[28, 68, 0.8], [80, 68, 0.8], [36, 80, 0.8], [72, 80, 0.8]], C.hoeSang, C.la), '-7 -6') + `<path d="M36 86C44 92 64 92 72 86L68 95C60 99 48 99 40 95Z" fill="${C.diep}" ${S4}/>` },
    { id: 'hairA', parent: 'bodyA', pivot: [54, 30], when: A, svg: `<path d="M21 52C16 30 32 12 54 12C76 12 92 30 86 52C80 42 68 36 54 33C40 36 28 42 21 52Z" fill="${C.than}" ${S}/><path d="M22 40C26 24 38 16 52 15" stroke="${C.thanSang}" stroke-width="4"/><path d="M54 33V20" ${s}/><path d="M17 44C14 18 34 4 54 4C74 4 94 18 91 44C84 26 70 18 54 18C38 18 24 26 17 44Z" fill="${C.cham}" ${S4}/><path d="M28 16L33 24M41 9L44 18M54 6V17M67 9L64 18M80 16L75 24" ${s}/>` },
    { id: 'trio', pivot: [18, 96], when: A, svg: `${leaf(24, 90, 192, 19, 6, C.la)}${[[14.5, 100, -14], [32, 104, 12], [23, 112, 0]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="9.5" ry="11" fill="${C.la}" ${S4}/><path d="M-3 -4h.1M3 -3h.1M-3 3h.1M3 4h.1" stroke="${C.hoeSang}" stroke-width="4"/></g>`).join('')}` },

    // Mít Mật: mật chảy tràn từ đỉnh đầu
    { id: 'bodyB', pivot: [54, 119], when: B, svg: vol('m4', 'M6 92C4 66 22 30 53 29C84 29 101 64 101 92C100 110 82 120 53 120C24 120 8 110 6 92Z', C.la, C.laDam, warts([[15, 88], [18, 74], [92, 74], [94, 88], [24, 104], [84, 104], [40, 108], [66, 109]], C.laSang, C.laDam)) },
    { id: 'honey', parent: 'bodyB', pivot: [54, 34], when: B, svg: vol('hn', 'M14 66C16 44 30 21 53 21C76 21 91 42 94 64C95 74 88 78 85 71C83 64 80 60 77 62C74 65 76 84 70 86C63 87 66 60 60 52C55 47 50 50 47 53C43 58 42 62 38 60C34 58 32 60 31 68C31 80 32 92 26 93C19 93 22 78 20 72C18 74 13 74 14 66Z', C.hoe, C.hoeDam, `<path d="M25 50C30 38 38 31 48 28" stroke="${C.diep}" stroke-width="5.5"/><path d="M26 72V84M70 66V76" stroke="${C.hoeSang}" stroke-width="3.5"/>`, '-5 -4') },
    { id: 'topB', parent: 'bodyB', pivot: [54, 25], when: B, svg: `<g transform="translate(0 -3)">${leaf(52, 20, 196, 36, 9, C.la)}${stem}</g>` },
    { id: 'drip', pivot: [90, 72], when: B, svg: `<path d="M90 72C95 79 97 83 95 88C93 92 87 92 85 88C83 83 86 79 90 72Z" fill="${C.hoe}" ${S4}/>` },

    { id: 'eyes', parent: 'body', pivot: [57, 54], when: base, svg: eye(44, 53, 9.5, { look: [0.55, -0.1] }) + eye(70, 53, 9.5, { look: [0.55, -0.1] }) },
    { id: 'mouth', parent: 'body', pivot: [58, 66], when: base, svg: `${cheek(31, 65, 5.5)}${cheek(83, 65, 5)}<path d="M45 64C52 68 64 68 71 64C71 74 65 79 58 79C51 79 45 74 45 64Z" fill="${C.sonDam}" ${s}/><path d="M53 66.5H61V71H53Z" fill="${C.diep}" stroke="${INK}" stroke-width="2"/>` },
    { id: 'eyesA', parent: 'bodyA', pivot: [56, 56], when: A, svg: `${eye(42, 55, 8.5, { look: [0.6, 0], lid: 0.24, tilt: 0.05, lidColor: C.la })}${eye(68, 55, 8.5, { look: [0.6, 0], lid: 0.24, tilt: -0.05, lidColor: C.la })}<path d="M33 52L28 48M36 47L32 42M76 51L82 47M73 47L78 42" ${s}/>` },
    { id: 'mouthA', parent: 'bodyA', pivot: [56, 72], when: A, svg: `${cheek(31, 67, 5.5)}${cheek(79, 67, 5)}<path d="M49 71C52 68 54 70 56 71C58 70 60 68 63 71C61 77 51 77 49 71Z" fill="${C.son}" ${s}/><circle cx="68" cy="75" r="1.7" fill="${INK}"/>` },
    { id: 'eyesB', parent: 'bodyB', pivot: [57, 76], when: B, svg: eye(43, 75, 10, { look: [0.5, 0.2], lid: 0.46, tilt: -0.12, lidColor: C.hoeDam }) + eye(73, 76, 10, { look: [0.5, 0.2], lid: 0.4, tilt: 0.12, lidColor: C.hoeDam }) },
    { id: 'mouthB', parent: 'bodyB', pivot: [58, 92], when: B, svg: `${cheek(29, 88, 6)}${cheek(88, 88, 5.5)}<path d="M42 91C52 97 66 97 76 91C76 103 68 109 59 109C50 109 42 103 42 91Z" fill="${C.sonDam}" ${s}/><path d="M60 98C66 96 74 97 74 104C75 113 71 116 67 116C62 116 60 111 60 98Z" fill="${C.hong}" ${s}/><path d="M67 102V109" ${s}/>` },

    // Rổ múi (cấp 2)
    { id: 'basket', pivot: [96, 120], when: { minLevel: 2, not: { minLevel: 3 } }, svg: `<g transform="translate(-3 0)">${seg(88, 99, -16, 0.72)}${seg(108, 99, 16, 0.72)}${seg(98, 95, 0, 0.78)}${vol('bk', 'M78 103H118C117 113 112 122 104 122H92C84 122 79 113 78 103Z', C.datSang, C.dat, `<path d="M80 109H118M83 115H114M87 103V122M96 103V122M105 103V122M113 103V120" stroke="${C.datDam}" stroke-width="2.6"/>`, '-6 0', S4)}<path d="M78 103H117" stroke="${C.hoe}" stroke-width="2"/></g>` },

    // Tay ném: múi mít gắn vào tay, tới k = 0,4 thì rời
    { id: 'arm', parent: 'body', pivot: [86, 66], when: base, svg: limb('M86 66C98 62 103 50 101 38', C.laSang) },
    { id: 'ammo', parent: 'arm', pivot: [100, 32], when: base, svg: seg(100, 20, 12, 1.02) + palm(100, 36, C.laSang) },
    { id: 'armA', parent: 'bodyA', pivot: [84, 80], when: A, svg: limb('M82 82C94 78 101 64 101 46', C.son) + `<path d="M94 52L108 54" ${S4}/>` },
    { id: 'ammoA', parent: 'armA', pivot: [101, 38], when: A, svg: `${seg(92, 28, -28, 0.7)}${seg(110, 29, 24, 0.7)}${seg(101, 21, 0, 0.78)}${palm(101, 42, C.laSang)}` },
    { id: 'armB', parent: 'bodyB', pivot: [92, 78], when: B, svg: limb('M90 78C102 72 106 58 103 42', C.laSang) },
    { id: 'ammoB', parent: 'armB', pivot: [101, 34], when: B, svg: `<path d="M88 28C84 14 92 7 101 7C110 7 118 14 115 28C115 33 110 32 109 36C108 41 105 41 104 36C102 33 99 34 97 38C94 42 92 38 92 34C90 33 88 32 88 28Z" fill="${C.hoe}" ${S4}/>${seg(101, 21, 10, 0.72, s)}<path d="M92 20C93 15 96 12 100 11" stroke="${C.diep}" stroke-width="3.5"/>${palm(102, 41, C.laSang)}` },
  ],
  motion(t, s) {
    const p = t * 1.8 + s.seed * 6.28, w = Math.sin(p), k = s.state === 'attack' ? s.k : 0, off = s.state === 'stunned' ? 1 : 0;
    // Ném qua đầu: ngửa người, tay vung ra sau, quật tới; buông ở k = 0,4 rồi theo đà.
    const lean = tw(k, 0, 0, 0.27, -0.15, 0.44, 0.17, 0.66, -0.04, 1, 0), arm = tw(k, 0, 0, 0.27, -0.72, 0.4, 0.24, 0.54, 1.02, 0.8, -0.12, 1, 0), sq = tw(k, 0, 0, 0.2, -0.07, 0.42, 0.06, 0.6, -0.05, 1, 0);
    const got = k ? (k < 0.4 ? 1 : tw(k, 0.4, 0, 0.72, 0, 0.92, 1.12, 1, 1)) : 1;
    const body = { r: 0.022 * w + lean + 0.07 * off, sx: 1 + 0.016 * w - sq * 0.6, sy: 1 - 0.02 * w + sq - 0.05 * off }, a = { r: 0.05 * Math.sin(p - 0.7) + arm + 0.5 * off, sy: 1 + 0.16 * Math.max(0, -arm) }, ammo = { sx: 0.35 + 0.65 * got, sy: 0.35 + 0.65 * got, o: got < 0.05 ? 0 : 1, r: 0.05 * Math.sin(p - 1.1) - arm * 0.15 };
    const goo = { r: 0.018 * w + lean * 0.8 + 0.07 * off, sx: 1 + 0.03 * w - sq, sy: 1 - 0.035 * w + sq * 1.4 - 0.05 * off }, eyes = { sy: off ? 0.35 : blink(t, s.seed) }, dr = (t * 0.45 + s.seed) % 1;
    return {
      body, bodyA: { r: 0.03 * w + lean + 0.08 * off, dy: -0.8 * w }, bodyB: goo, gown: { r: lean * 0.25, sx: 1 + 0.02 * Math.sin(p - 0.8) - lean * 0.3 }, legs: { sx: 1 + sq * 0.2 },
      top: { r: 0.05 * Math.sin(p - 0.8) - lean * 1.2 }, topB: { r: 0.05 * Math.sin(p - 0.8) - lean }, hairA: { r: -lean * 0.12 }, honey: { sy: 1 + 0.045 * Math.sin(p - 0.9) + 0.2 * Math.max(0, lean), sx: 1 - 0.012 * Math.sin(p - 0.9) },
      eyes, eyesA: eyes, eyesB: { sy: off ? 0.35 : blink(t * 0.7, s.seed) }, mouth: { sy: 1 + 0.07 * w + 1.6 * Math.max(0, lean) }, mouthA: { sx: 1 + 0.8 * Math.max(0, lean) }, mouthB: { sy: 1 + 0.04 * w },
      arm: a, armA: { ...a, r: a.r * (arm < 0 ? 0.7 : 1), sy: 1 + 0.3 * Math.max(0, -arm) }, armB: { ...a, r: a.r * 0.95 }, ammo, ammoA: ammo, ammoB: ammo, trio: { r: 0.04 * Math.sin(p + 1) }, basket: { sy: 1 + sq * 0.6 },
      puddle: { sx: 1 + 0.015 * w }, drip: { dy: 34 * dr * dr, o: dr < 0.12 ? dr / 0.12 : dr > 0.85 ? (1 - dr) / 0.15 : 1, sx: 0.6 + 0.4 * Math.min(1, dr * 4), sy: 0.6 + 0.4 * Math.min(1, dr * 4) },
    };
  },
};
