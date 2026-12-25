import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
/** Khối có bóng: tô màu đậm rồi đè màu nền lệch về phía sáng, cắt gọn trong viền. */
const vol = (id, d, base, dark, dx, dy, inner = '', sw = 5) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${-dx} ${-dy})"/>${inner}</g><path d="${d}" stroke="${INK}" stroke-width="${sw}"/>`;
/** Miếng da khép miệng: vẽ lại đúng màu và bóng của mặt trong vùng hole nên không lộ mép. */
const seal = (id, hole, d, base, dark, dx, dy) => `<clipPath id="${id}p"><path d="${hole}"/></clipPath><clipPath id="${id}h"><path d="${d}"/></clipPath><g clip-path="url(#${id}p)"><g clip-path="url(#${id}h)"><path d="M0 0H320V300H0Z" fill="${base}"/><path d="M-60 -60H400V400H-60Z${d}" fill-rule="evenodd" fill="${dark}" transform="translate(${-dx} ${-dy})"/></g><path d="${d}" ${S}/></g>`;
const spark = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z" fill="${C.hoeSang}" stroke="${INK}" stroke-width="3.5"/>`;
const dizzy = (x, y, r, turn) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="4"/>${swirl(x, y, r - 4, { sw: 3, turn })}`;
const shut = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.datDam}" stroke="${INK}" stroke-width="4"/><path d="M${x - r + 3} ${y + 3}Q${x} ${y + 11} ${x + r - 3} ${y + 3}" stroke="${INK}" stroke-width="4"/>`;
// Xoáy phát sáng: viền mực dày, lõi màu linh khí.
const coil = (x, y, r, turn, n) => Array.from({ length: n + 1 }, (_, i) => { const a = turn + i * 0.2, q = r * (1 - (i / n) * 0.92); return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('');
const glyph = (x, y, r, turn, color) => { const big = r > 20, d = coil(x, y, r, turn, big ? 58 : 38); return `<path d="${d}" stroke="${INK}" stroke-width="${big ? 13 : 10}"/><path d="${d}" stroke="${color}" stroke-width="${big ? 6.5 : 4}"/>`; };
const runes = (a, b) => glyph(234, 170, 37, 0.4, a) + glyph(288, 212, 15, 2.2, b) + glyph(206, 230, 14, 0.6, b);
const DARK = '#40261a';

const BODY = 'M86 196C86 130 128 86 196 84C262 82 306 124 308 184C310 232 288 262 244 262L132 262C102 260 86 232 86 196Z';
const HEAD = 'M70 132C92 112 134 114 152 140C168 166 168 214 146 238C124 256 84 254 60 246C48 242 38 240 28 238C10 234 4 214 8 200C10 188 20 180 34 176C42 158 52 144 70 132Z';
const PEAKS = 'M140 118L172 46L188 64L214 10L240 62L254 50L292 126C250 96 186 92 140 118Z';
const TUSK = 'M116 232C108 250 78 256 58 240C40 226 38 196 54 166C62 186 62 208 76 217C90 225 112 216 116 232Z', TUSK2 = 'M44 190C24 188 10 172 13 146C28 152 40 164 48 180Z';
const tusk = (d, id, glow) => `<path d="${d}" stroke="${glow}" stroke-width="15"/>${vol(id, d, C.diep, glow, 6, 2)}`;
const leg = (id, x, w, fill, dark) => vol(id, `M${x - w} 226C${x - w - 5} 244 ${x - w - 5} 262 ${x - w - 3} 280C${x - w} 285 ${x + w} 285 ${x + w + 3} 280C${x + w + 4} 262 ${x + w + 4} 244 ${x + w} 226C${x + w - 4} 218 ${x - w + 4} 218 ${x - w} 226Z`, fill, dark, 8, 0, `<path d="M${x - w - 10} 270Q${x} 262 ${x + w + 10} 270V290H${x - w - 10}Z" fill="${C.thanDam}" ${S}/><path d="M${x - 2} 268V286" ${s}/>`);
const FLAME = `<path d="M112 128C104 96 116 74 136 60C134 78 142 86 150 88C150 60 166 32 196 14C190 40 202 54 214 58C220 36 238 24 258 24C250 40 256 58 264 66C274 58 288 56 302 62C290 74 294 92 304 104C312 112 314 126 308 142L250 160L140 160Z" fill="${C.son}" ${S}/><path d="M140 118C140 104 150 98 160 102C160 78 172 58 186 48C186 66 200 80 214 80C222 72 232 64 240 60C240 78 252 88 262 90C274 88 282 90 288 98C282 110 286 124 292 132L200 150Z" fill="${C.hoe}"/>`;

const smooth = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };

export default {
  id: 'heotinh', w: 320, h: 300, anchor: [160, 284],
  layers: [
    // Sao và khói mũi nấp sau thân, tới lúc mới bay ra.
    ...[0, 1, 2].map((i) => ({ id: `star${i}`, pivot: [200, 200], svg: spark(200, 200, 17) })),
    { id: 'puff', pivot: [200, 200], svg: `<path d="M176 210C164 208 164 192 178 192C178 180 196 178 200 188C210 182 222 192 216 202C224 212 210 220 202 214C194 222 180 220 176 210Z" fill="${C.diep}" stroke="${INK}" stroke-width="4"/>${swirl(198, 202, 7, { sw: 3 })}` },
    { id: 'fire', parent: 'body', pivot: [210, 150], when: { flag: 'charging' }, svg: FLAME },
    { id: 'tail', parent: 'body', pivot: [300, 170], svg: `<path d="M298 172C312 168 314 150 302 146C294 144 290 154 298 158" stroke="${INK}" stroke-width="13"/><path d="M298 172C312 168 314 150 302 146C294 144 290 154 298 158" stroke="${C.dat}" stroke-width="5"/>` },
    { id: 'legF1', pivot: [122, 226], svg: leg('a', 122, 15, C.datDam, DARK) },
    { id: 'legB1', pivot: [222, 226], svg: leg('b', 222, 15, C.datDam, DARK) },
    { id: 'peaks', parent: 'body', pivot: [214, 116], when: { not: { flag: 'charging' } }, svg: vol('pk', PEAKS, C.cham, C.chamDam, 16, -4, `<path d="M172 40L156 84L166 78L172 88L180 74L190 78ZM214 4L194 54L206 48L212 60L220 46L236 56ZM254 44L246 66L254 64L260 74L268 66Z" fill="${C.diep}" ${s}/>`) },
    { id: 'pine', parent: 'peaks', pivot: [276, 112], when: { not: { flag: 'charging' } }, svg: `<path d="M276 114C278 96 272 84 278 70" stroke="${INK}" stroke-width="12"/><path d="M276 114C278 96 272 84 278 70" stroke="${C.dat}" stroke-width="4"/><path d="M254 92C246 92 246 80 256 80C258 72 270 72 272 80C282 78 286 90 276 94Z" fill="${C.la}" stroke="${INK}" stroke-width="4"/><path d="M266 66C256 66 256 52 266 52C268 42 284 40 288 50C300 48 302 62 292 66Z" fill="${C.laSang}" stroke="${INK}" stroke-width="4"/><path d="M280 86C276 80 282 74 288 78C296 74 304 82 298 88Z" fill="${C.la}" stroke="${INK}" stroke-width="4"/>` },
    { id: 'body', pivot: [196, 262], svg: vol('bo', BODY, C.dat, C.datDam, 18, 18, `<path d="M166 262L172 250L180 262L190 250L200 262L210 250L220 262L228 250L236 264" stroke="${INK}" stroke-width="4"/>`) },
    { id: 'runes', parent: 'body', pivot: [236, 176], when: { not: { flag: 'charging' } }, svg: runes(C.bang, C.bang) },
    { id: 'runesHot', parent: 'body', pivot: [236, 176], when: { flag: 'charging' }, svg: runes(C.hoeSang, C.hoe) },
    { id: 'cloud', parent: 'body', pivot: [216, 110], when: { not: { flag: 'charging' } }, svg: `<path d="M172 98C158 98 156 80 170 78C172 66 190 64 196 74C202 60 224 60 228 74C238 64 254 70 252 82C264 82 266 98 254 98C244 104 236 98 228 99C216 106 204 98 196 99C188 104 180 102 172 98Z" fill="${C.diep}" stroke="${INK}" stroke-width="4"/>${swirl(211, 80, 9, { sw: 3, color: C.chamSang })}<path d="M174 88C178 86 182 86 186 88M234 88C238 86 242 86 246 88" stroke="${C.chamSang}" stroke-width="3"/>` },
    { id: 'legB2', pivot: [262, 226], svg: leg('c', 262, 18, C.dat, C.datDam) },
    { id: 'legF2', pivot: [164, 226], svg: leg('d', 164, 18, C.dat, C.datDam) },
    { id: 'mane', parent: 'body', pivot: [142, 180], svg: vol('mn', 'M108 116L122 82L138 98L158 80L164 102L188 94L184 118L206 120L194 138L212 152L194 162L206 182L186 186L194 206L174 206L178 228L156 224L152 246C124 240 104 200 104 160Z', C.la, C.laDam, 14, 6, `<path d="M150 110L158 124M172 124L166 138M184 146L170 152M186 172L170 170M176 194L164 186" stroke="${C.laSang}" stroke-width="5"/>`) },
    { id: 'tusk2', parent: 'head', pivot: [44, 186], when: { not: { flag: 'charging' } }, svg: tusk(TUSK2, 't2', C.bang) },
    { id: 'tusk2Hot', parent: 'head', pivot: [44, 186], when: { flag: 'charging' }, svg: tusk(TUSK2, 't2', C.hoe) },
    { id: 'earF', parent: 'head', pivot: [84, 130], svg: vol('ef', 'M72 138C56 116 56 94 68 80C88 88 102 106 102 128Z', C.datDam, DARK, 6, 0) },
    { id: 'head', pivot: [150, 200], svg: vol('hd', HEAD, C.dat, C.datDam, 15, 13, `<path d="M58 154C66 142 78 134 90 131" stroke="${C.datSang}" stroke-width="7"/>${swirl(140, 186, 13, { sw: 3.5, color: DARK })}`) },
    { id: 'maw', parent: 'head', pivot: [86, 222], svg: `<path d="M50 220C66 200 112 190 134 200C142 230 114 252 80 251C58 250 48 238 50 220Z" fill="${C.sonDam}" ${S}/><path d="M74 246C84 230 112 226 124 234C112 250 90 253 74 246Z" fill="${C.hong}"/><path d="M72 206L84 222L94 199ZM108 196L118 213L128 197Z" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>` },
    { id: 'tongue', parent: 'head', pivot: [87, 208], svg: `<path d="M74 208C68 224 74 240 88 240C102 240 104 222 100 206Z" fill="${C.hong}" ${S}/><path d="M87 212V228" ${s}/>` },
    { id: 'lip', parent: 'head', pivot: [86, 226], svg: `${seal('sl', 'M42 214C64 190 118 182 142 194C152 222 136 268 84 270C48 266 36 240 42 214Z', HEAD, C.dat, C.datDam, 15, 13)}<path d="M52 226C74 226 108 226 130 210" ${S}/><path d="M124 202C131 204 135 210 135 217" ${s}/>` },
    { id: 'ear', parent: 'head', pivot: [136, 132], svg: vol('en', 'M116 134C110 104 122 82 146 70C162 92 164 118 150 142Z', C.dat, C.datDam, 9, 0, `<path d="M128 128C126 110 132 98 144 90C150 104 150 118 142 134Z" fill="${C.hongDam}"/>`) },
    { id: 'shut', parent: 'head', pivot: [90, 160], svg: shut(76, 160, 14) + shut(112, 160, 17) },
    { id: 'daze', parent: 'head', pivot: [90, 160], svg: dizzy(76, 160, 14, 0) + dizzy(112, 160, 17, 2) },
    { id: 'eyes', parent: 'head', pivot: [90, 160], svg: eye(76, 160, 14, { look: [-0.5, 0.2], lid: 0.3, tilt: 0.36, lidColor: C.datDam, sw: 4, white: C.hoeSang }) + eye(112, 160, 17, { look: [-0.5, 0.2], lid: 0.3, tilt: -0.36, lidColor: C.datDam, sw: 4, white: C.hoeSang }) },
    { id: 'brows', parent: 'head', pivot: [92, 144], svg: `<path d="M54 145L60 132L69 141L78 133L84 146L92 152C80 152 64 150 54 145ZM98 152L102 140L112 142L118 132L126 138L136 132L136 146C124 148 110 152 98 152Z" fill="${C.la}" stroke="${INK}" stroke-width="4"/>` },
    { id: 'snout', parent: 'head', pivot: [40, 206], svg: vol('sn', 'M28 180C42 180 48 192 47 208C46 226 38 240 25 239C11 238 6 224 8 208C9 192 16 180 28 180Z', C.hong, C.hongDam, 6, 6) + `<ellipse cx="20" cy="207" rx="4" ry="7" fill="${INK}"/><ellipse cx="35" cy="207" rx="4" ry="7" fill="${INK}"/><path d="M20 224C16 244 40 246 36 224" stroke="${INK}" stroke-width="10"/><path d="M20 224C16 244 40 246 36 224" stroke="${C.hoe}" stroke-width="4"/>` },
    { id: 'tusk', parent: 'head', pivot: [92, 228], when: { not: { flag: 'charging' } }, svg: tusk(TUSK, 't1', C.bang) },
    { id: 'tuskHot', parent: 'head', pivot: [92, 228], when: { flag: 'charging' }, svg: tusk(TUSK, 't1', C.hoe) },
    { id: 'hurtA', parent: 'head', pivot: [90, 200], when: { flag: 'hurt' }, svg: `<path d="M50 200L60 208L54 216L66 224" stroke="${INK}" stroke-width="3.5"/><path d="M96 180C104 186 118 186 126 180" stroke="${C.tim}" stroke-width="6"/>` },
    { id: 'hurtB', parent: 'body', pivot: [230, 200], when: { flag: 'hurt' }, svg: `<g transform="rotate(-20 262 112)"><path d="M240 120H280V136H240Z" fill="${C.giay}" stroke="${INK}" stroke-width="3.5"/><path d="M253 121V135M266 121V135" ${s}/></g><path d="M214 200L226 208L218 218L232 226" stroke="${INK}" stroke-width="3.5"/>` },
  ],
  motion(t, st) {
    const k = st.k || 0, seed = st.seed * 6.28, is = (x) => st.state === x, daze = is('stunned'), run = is('charge') || (st.flags && st.flags.charging && !daze);
    const p = t * 3 + seed, amp = daze ? 0 : is('walk') ? 1 : 0.25;
    // Mỗi bước chân nặng dậm xuống thì thân lún rồi nảy lại.
    const step = Math.abs(Math.sin(p)), sink = Math.pow(1 - step, 3);
    let bdx = 0, bdy = -7 * step * amp + 4 * sink * amp, br = 0.024 * Math.sin(p) * amp, bsx = 1 + 0.02 * sink * amp, bsy = 1 - 0.025 * sink * amp + 0.012 * Math.sin(t * 1.9 + seed);
    let hx = 0, hy = -4 * Math.sin(p - 0.7) * amp, hr = 0.06 * Math.sin(p - 0.9) * amp, open = 0, tongue = 0, peak = 0.03 * Math.sin(p - 1.2) * amp, ear = 0.08 * Math.sin(p - 1.5), puff = 0, puffX = 0, shake = 0;
    const lg = (o, a = amp) => ({ dx: 11 * Math.sin(p + o) * a, dy: -10 * Math.max(0, Math.cos(p + o)) * a, r: -0.1 * Math.sin(p + o) * a });
    let f1 = lg(0), b1 = lg(1.8), f2 = lg(3.14), b2 = lg(4.94);
    if (run) {
      // Phi nước đại: hai chân trước, hai chân sau thay nhau bật đất.
      const g = t * 13 + seed, a = Math.sin(g), b = Math.sin(g - 2.2);
      bdy = -10 * Math.max(0, Math.sin(g - 0.6)); br = -0.05 + 0.055 * Math.sin(g + 0.8); bsx = 1.04 + 0.03 * a; bsy = 0.97 - 0.03 * a;
      hx = -10 + 5 * a; hy = 16 + 5 * Math.sin(g + 0.4); hr = -0.2 + 0.05 * a; peak = 0.07 * Math.sin(g - 1.2); ear = 0.5 + 0.12 * a; open = 0.5; puff = 0.75 + 0.25 * b; puffX = -20 * ((t * 3) % 1);
      const fl = (q) => ({ dx: 24 * Math.sin(q), dy: -13 * Math.max(0, Math.cos(q)), r: -0.42 * Math.sin(q) });
      f1 = fl(g); f2 = fl(g + 0.5); b1 = fl(g + 3); b2 = fl(g + 3.5);
    } else if (is('eat')) {
      const e = (t * 0.9 + st.seed) % 1, low = smooth(0, 0.3, e) - smooth(0.32, 0.44, e), toss = smooth(0.32, 0.44, e) - smooth(0.55, 0.92, e);
      hx = 8 * low - 18 * toss; hy = 20 * low - 16 * toss; hr = -0.16 * low + 0.24 * toss; bdx = 7 * low - 9 * toss; br = -0.02 * low + 0.03 * toss; open = 0.8 * toss; ear = -0.2 * low + 0.35 * toss; peak = 0.05 * low - 0.07 * toss;
    } else if (is('cast')) {
      // Cào đất hai lượt lấy đà, rồi ngẩng đầu rống.
      const bow = smooth(0, 0.14, k) - smooth(0.54, 0.64, k), roar = smooth(0.56, 0.66, k) - smooth(0.88, 1, k), scr = bow * Math.sin(Math.min(1, k / 0.54) * 12.57);
      shake = roar * Math.sin(t * 42); hy = 24 * bow - 24 * roar; hx = 8 * bow - 6 * roar; hr = -0.17 * bow + 0.26 * roar + 0.014 * shake; br = -0.035 * bow + 0.04 * roar; bdx = 6 * bow; bdy = 4 * bow - 4 * roar; bsy = 1 - 0.03 * bow + 0.03 * roar; open = roar; ear = 0.4 * bow - 0.3 * roar; peak = 0.02 * shake - 0.05 * bow;
      b2 = { dx: 12 + 22 * scr, dy: -13 * Math.max(0, -Math.cos(Math.min(1, k / 0.54) * 12.57)) * bow, r: -0.4 * scr }; puff = bow * Math.abs(Math.sin(k * 15)); puffX = -24 * ((k * 3.5) % 1);
    } else if (daze) {
      // Ngồi bệt xuống, đầu gục lắc lư, lưỡi thè ra.
      const w = Math.sin(t * 2.3), w2 = Math.sin(t * 2.3 - 0.7);
      br = 0.085 + 0.015 * w; bdy = 9; bsy = 0.97 + 0.02 * Math.sin(t * 4.6); hx = -4 + 7 * w; hy = 16 + 2 * w2; hr = -0.14 + 0.09 * w2; tongue = 1; open = 0.42; ear = 0.55 + 0.1 * w2; peak = 0.07 * w2;
      f1 = { dx: -26, r: 0.42 }; f2 = { dx: -18, r: 0.36 }; b1 = { dx: 10, dy: 3, r: -0.3 }; b2 = { dx: 14, dy: 4, r: -0.34 };
    }
    const blink = (t * 0.23 + st.seed) % 1 > 0.97, pulse = 1 + 0.03 * Math.sin(t * 5 + seed), earF = { r: -ear * 0.7 };
    // Đầu gắn vào vai: dời theo thân rồi mới cộng động tác riêng.
    const head = { dx: bdx + hx, dy: bdy + hy - br * 70, r: br + hr };
    return {
      body: { dx: bdx, dy: bdy, r: br, sx: bsx, sy: bsy }, legF1: f1, legF2: f2, legB1: b1, legB2: b2,
      peaks: { r: peak }, pine: { r: peak * 2.2 }, cloud: { dx: 7 * Math.sin(t * 0.9), dy: 2 * Math.sin(t * 1.7) }, tail: { r: 0.35 * Math.sin(t * (run ? 16 : 5)), },
      fire: { sx: 1 + 0.05 * Math.sin(t * 19), sy: 1 + 0.12 * Math.sin(t * 23), r: 0.12 + 0.05 * Math.sin(t * 17) }, runes: { sx: pulse, sy: pulse, o: daze ? 0.45 : 1 }, runesHot: { sx: pulse + 0.05, sy: pulse + 0.05 },
      mane: { r: -0.03 * Math.sin(p - 1.8) + hr * 0.25, sx: 1 + 0.02 * Math.sin(p - 1) }, head, ear: { r: ear }, earF,
      lip: { o: open > 0.1 ? 0 : 1 }, maw: { sy: 0.5 + 0.55 * open }, tongue: { o: tongue, dx: 6, dy: 32, sy: 1 + 0.08 * Math.sin(t * 4.6), r: 0.1 * Math.sin(t * 2.3 - 1.2) }, snout: { sx: 1 + 0.03 * Math.sin(t * 7), dx: -2 * open, dy: -4 * open },
      brows: { dy: daze ? -9 : -2 + 2 * Math.sin(p * 0.5), r: daze ? 0.1 : 0 }, eyes: { o: daze || blink ? 0 : 1 }, daze: { o: daze ? 1 : 0 },
      puff: puff > 0 ? { dx: -186 + puffX, dy: 46 + puffX * 0.25, sx: 0.6 + 0.5 * puff, sy: 0.6 + 0.5 * puff, o: puff } : {},
      ...(daze && Object.fromEntries([0, 1, 2].map((i) => { const a = t * 3.4 + i * 2.09; return [`star${i}`, { dx: -104 + 92 * Math.cos(a), dy: -118 + 20 * Math.sin(a), r: 0.4 * Math.sin(a * 2), sx: 1 + 0.2 * Math.sin(a), sy: 1 + 0.2 * Math.sin(a) }]; }))),
    };
  },
};
