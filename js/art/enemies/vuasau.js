import { INK, C, eye, swirl, comb } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
/** Khối có bóng: tô màu đậm rồi đè màu nền lệch về phía sáng, cắt gọn trong viền. */
const vol = (id, d, base, dark, dx, dy, inner = '', sw = 5) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${-dx} ${-dy})"/>${inner}</g><path d="${d}" stroke="${INK}" stroke-width="${sw}"/>`;
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const foot = (x, w = 13) => vol(`f${x}`, `M${x - w} 262C${x - w - 5} 280 ${x - w} 284 ${x - 2} 283C${x + w} 284 ${x + w + 3} 278 ${x + w - 1} 262Z`, C.son, C.sonDam, 5, 3, '', 4);
const leaf = (x, y, r, k, fill, dark, vein) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${vol(`l${Math.round(x)}${Math.round(r + 90)}`, 'M0 6C-20 -6 -21 -34 0 -62C21 -34 20 -6 0 6Z', fill, dark, 9, 0, '', 5 / k)}<path d="M0 0V-44M0 -14L-9 -23M0 -14L9 -23M0 -28L-7 -36M0 -28L7 -36" stroke="${vein}" stroke-width="${2.6 / k}"/></g>`;
const berry = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.son}" stroke="${INK}" stroke-width="4"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.28}" fill="${C.hongSang}"/>`;
const dizzy = (x, y, r, turn) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="4"/>${swirl(x, y, r - 5, { sw: 3.2, turn })}`;
const shut = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.la}" stroke="${INK}" stroke-width="4"/><path d="M${x - r + 3} ${y + 5}Q${x} ${y + 14} ${x + r - 3} ${y + 5}" stroke="${INK}" stroke-width="4"/>`;
/** Miếng da khép miệng: vẽ lại đúng màu và bóng của mặt trong vùng hole nên không lộ mép. */
const seal = (id, hole, d, base, dark, dx, dy) => `<clipPath id="${id}p"><path d="${hole}"/></clipPath><clipPath id="${id}h"><path d="${d}"/></clipPath><g clip-path="url(#${id}p)"><g clip-path="url(#${id}h)"><path d="M0 0H320V300H0Z" fill="${base}"/><path d="M-60 -60H400V400H-60Z${d}" fill-rule="evenodd" fill="${dark}" transform="translate(${-dx} ${-dy})"/></g><path d="${d}" ${S}/></g>`;
const spark = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z" fill="${C.hoeSang}" stroke="${INK}" stroke-width="3.5"/>`;

const HEAD = 'M26 134C20 90 52 56 112 54C172 52 206 88 205 134C205 152 198 164 188 172C172 190 146 194 116 194C84 194 58 190 42 174C32 166 27 152 26 134Z';
const BELLY = 'M88 190C68 220 74 268 126 276C186 284 228 264 230 222C232 190 210 166 180 158C140 156 104 166 88 190Z';
const CAPE = 'M128 152C176 122 238 140 268 190C280 210 286 226 285 244C274 234 263 238 256 250C246 236 232 236 223 250C213 234 198 236 190 248C186 210 164 176 128 152Z';

const smooth = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };

export default {
  id: 'vuasau', w: 320, h: 300, anchor: [160, 284],
  layers: [
    // Vòng sao nấp sau bụng, lúc choáng mới bay lên đỉnh đầu.
    ...[0, 1, 2].map((i) => ({ id: `star${i}`, pivot: [150, 226], svg: spark(150, 226, 17) })),
    { id: 'feetB', pivot: [200, 270], svg: foot(108) + foot(176) + foot(244) },
    { id: 'tail', pivot: [276, 268], svg: `<path d="M296 236C308 224 313 208 310 190" stroke="${INK}" stroke-width="13"/><path d="M296 236C308 224 313 208 310 192" stroke="${C.son}" stroke-width="5"/>${vol('ta', disc(288, 250, 23), C.laDam, '#24592a', 7, 6)}` },
    { id: 'seg3', pivot: [258, 274], svg: vol('s3', disc(256, 234, 39), C.la, C.laDam, 11, 9, comb(256, 234, 33, -0.4, 1.5, 6, 9, { color: C.laDam, sw: 4 })) },
    { id: 'seg2', pivot: [212, 276], svg: vol('s2', disc(212, 218, 55), C.la, C.laDam, 14, 12, swirl(222, 236, 22, { sw: 3.5, color: C.laDam })) },
    { id: 'cape', pivot: [160, 160], svg: vol('cp', CAPE, C.son, C.sonDam, 16, 14, `<path d="${CAPE}" stroke="${INK}" stroke-width="25"/><path d="${CAPE}" stroke="${C.hoe}" stroke-width="19"/>${[[196, 168], [228, 172], [252, 204], [214, 204]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${C.hoeSang}"/>${comb(x, y, 11, 0, 5.24, 6, 3, { color: C.hoeSang, sw: 3 })}`).join('')}`) },
    { id: 'feetA', pivot: [160, 270], svg: foot(136) + foot(210) },
    { id: 'belly', pivot: [150, 278], svg: vol('be', BELLY, C.laSang, C.la, 18, 14, `<path d="M70 200C108 226 160 222 196 196M66 228C108 254 170 250 214 220M84 258C120 276 180 272 220 246" stroke="${C.la}" stroke-width="5"/>`) },
    { id: 'staff', pivot: [62, 236], svg: `<path d="M52 282L38 196" stroke="${INK}" stroke-width="13"/><path d="M52 281L38 196" stroke="${C.datSang}" stroke-width="5"/>${vol('lf', 'M36 210C12 204 4 184 8 158C18 162 20 168 22 172C28 164 32 160 38 158C40 166 46 168 52 166C60 184 54 202 36 210Z', C.hoe, C.hoeDam, 8, 4)}<path d="M35 206C28 192 24 184 18 176M31 194L42 184" ${s}/><path d="M100 232C84 240 68 240 52 230" stroke="${INK}" stroke-width="25"/><path d="M100 232C84 240 68 240 52 230" stroke="${C.son}" stroke-width="15"/><path d="M96 238C84 243 70 242 58 236" stroke="${C.sonDam}" stroke-width="5"/><path d="M47 222L58 226M46 231L57 234" ${s}/>` },
    { id: 'feelers', parent: 'head', pivot: [116, 70], svg: `<path d="M66 74C52 44 38 34 20 32M172 74C186 44 202 34 222 36" stroke="${INK}" stroke-width="7"/>${berry(18, 32, 9)}${berry(224, 36, 9)}` },
    { id: 'crownB', parent: 'head', pivot: [116, 72], svg: leaf(66, 74, -34, 0.88, C.la, C.laDam, C.laDam) + leaf(166, 72, 34, 0.88, C.la, C.laDam, C.laDam) },
    { id: 'head', pivot: [122, 186], svg: vol('hd', HEAD, C.laSang, C.la, 20, 12, `<path d="M38 128C40 110 46 97 56 88" stroke="${C.diep}" stroke-width="7"/>${swirl(180, 150, 18, { sw: 3.5, color: C.laDam })}`) },
    { id: 'maw', parent: 'head', pivot: [92, 146], svg: `<path d="M46 150C66 140 124 140 142 148C142 178 122 190 94 190C66 190 48 178 46 150Z" fill="${C.sonDam}" ${S}/><path d="M66 184C74 170 108 168 122 182C112 190 78 191 66 184Z" fill="${C.hong}"/><path d="M58 146L66 162L76 144ZM112 143L122 161L130 145Z" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>` },
    { id: 'grin', parent: 'head', pivot: [92, 158], svg: `${seal('sl', 'M36 146C60 134 132 130 154 144C160 176 132 198 94 198C56 198 36 176 36 146Z', HEAD, C.laSang, C.la, 20, 12)}<path d="M46 158C66 175 118 177 144 151" ${S}/><path d="M59 166L68 182L78 171Z" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/><path d="M140 145C147 147 151 152 151 158" ${s}/>` },
    { id: 'shut', parent: 'head', pivot: [102, 116], svg: shut(72, 116, 21) + shut(130, 112, 24) },
    { id: 'daze', parent: 'head', pivot: [102, 116], svg: dizzy(72, 116, 21, 0) + dizzy(130, 112, 24, 2) },
    { id: 'glare', parent: 'head', pivot: [102, 116], svg: eye(72, 116, 21, { look: [-0.5, 0], lid: 0.2, tilt: 0.42, lidColor: C.la, sw: 4 }) + eye(130, 112, 24, { look: [-0.5, 0], lid: 0.2, tilt: -0.42, lidColor: C.la, sw: 4 }) },
    { id: 'eyes', parent: 'head', pivot: [102, 116], svg: eye(72, 116, 21, { look: [-0.6, 0.25], lid: 0.42, tilt: 0.16, lidColor: C.la, sw: 4 }) + eye(130, 112, 24, { look: [-0.6, 0.3], lid: 0.42, tilt: -0.16, lidColor: C.la, sw: 4 }) },
    { id: 'brows', parent: 'head', pivot: [102, 92], svg: `<path d="M46 94C58 86 74 88 86 98M112 94C126 82 146 82 160 90" stroke="${INK}" stroke-width="8"/>` },
    { id: 'tash', parent: 'head', pivot: [96, 142], svg: `<path d="M92 142C74 134 54 142 44 160C38 172 26 172 20 162M100 142C122 132 148 142 158 162C164 174 178 174 184 164" stroke="${INK}" stroke-width="7"/><path d="M96 129V132M106 128V131" stroke="${INK}" stroke-width="5"/>` },
    { id: 'crownC', parent: 'head', pivot: [116, 60], when: { not: { flag: 'hurt' } }, svg: leaf(116, 56, 0, 0.84, C.laSang, C.la, C.laDam) },
    { id: 'crownC2', parent: 'head', pivot: [116, 60], when: { flag: 'hurt' }, svg: vol('lb', 'M108 60C98 46 98 34 108 24C112 28 118 22 122 26C128 20 142 24 150 36C140 34 134 38 130 44C128 50 126 56 122 60Z', C.laSang, C.la, 6, 3) + `<path d="M115 58C113 46 116 38 126 32" stroke="${C.laDam}" stroke-width="3"/>` },
    { id: 'crown', parent: 'head', pivot: [116, 78], svg: leaf(90, 57, -15, 0.8, C.hoe, C.hoeDam, C.hoeDam) + leaf(143, 56, 15, 0.8, C.hoe, C.hoeDam, C.hoeDam) + vol('bd', 'M50 82C84 58 148 56 182 78L186 62C150 38 82 40 46 66Z', C.hoe, C.hoeDam, 0, 7) + berry(116, 56, 9) + berry(80, 61, 5.5) + berry(152, 60, 5.5) },
    { id: 'hurtA', parent: 'head', pivot: [160, 100], when: { flag: 'hurt' }, svg: `<g transform="rotate(-28 170 112)"><path d="M150 104H190V120H150Z" fill="${C.giay}" stroke="${INK}" stroke-width="3.5"/><path d="M164 105V119M176 105V119" ${s}/></g><path d="M50 128C58 142 72 144 86 138" stroke="${C.tim}" stroke-width="6"/>` },
    { id: 'hurtB', pivot: [150, 278], when: { flag: 'hurt' }, svg: `<path d="M112 238L124 248L118 256L132 264M172 196L166 208L178 212L174 224" stroke="${INK}" stroke-width="3.5"/>` },
  ],
  motion(t, st) {
    const k = st.k || 0, seed = st.seed * 6.28, is = (x) => st.state === x;
    const p = t * (is('walk') ? 3.4 : 2.2) + seed, amp = is('stunned') ? 0 : is('walk') ? 1 : 0.45;
    // Sóng bò chạy từ đuôi lên đầu.
    const wave = (lag) => Math.max(0, Math.sin(p - lag)) * amp;
    let hx = -10 * Math.sin(p - 2.4) * amp, hy = -11 * wave(2.2), hr = 0.05 * Math.sin(p - 2) * amp, hsx = 1, hsy = 1;
    let bsx = 1 + 0.035 * Math.sin(p - 1.4) * (amp || 0.4), bsy = 1 - 0.035 * Math.sin(p - 1.4) * (amp || 0.4), open = 0, staff = 0.05 * Math.sin(p - 1) * amp, crown = 0.05 * Math.sin(p - 3) * amp;
    if (is('eat')) {
      const e = (t * 0.92 + st.seed) % 1, up = smooth(0, 0.3, e) - smooth(0.32, 0.42, e), bite = smooth(0.32, 0.42, e) - smooth(0.6, 0.95, e);
      const chew = e > 0.42 ? Math.abs(Math.sin((e - 0.42) * 16)) * (1 - e) : 0;
      hx += 8 * up - 22 * bite; hy += -12 * up + 16 * bite; hr += 0.1 * up - 0.13 * bite; open = up; hsy = 1 + 0.05 * up - 0.07 * bite - 0.05 * chew; hsx = 1 + 0.05 * bite + 0.03 * chew; crown += -0.1 * bite;
    } else if (is('cast') || is('spit')) {
      const gulp = smooth(0, 0.34, k) - smooth(0.34, 0.46, k), roar = smooth(0.36, 0.48, k) - smooth(0.74, 1, k), shake = roar * Math.sin(t * 46);
      bsx += 0.1 * gulp - 0.06 * roar; bsy += -0.1 * gulp + 0.09 * roar;
      hy += 20 * gulp - 18 * roar; hr += -0.06 * gulp + 0.12 * roar + 0.012 * shake; hsx = 1 + 0.07 * gulp; hsy = 1 - 0.09 * gulp + 0.06 * roar; open = roar; staff += 0.16 * gulp - 0.42 * roar; crown += 0.02 * shake;
    } else if (is('stunned')) {
      hr = 0.07 * Math.sin(t * 2.6) - 0.06; hy = 10; hx = 6 * Math.sin(t * 2.6); staff = -0.22; crown = 0.16 + 0.03 * Math.sin(t * 2.6 - 0.8); bsy = 0.96; bsx = 1.03; open = 0.55;
    }
    const blink = (t * 0.31 + st.seed) % 1 > 0.965, daze = is('stunned');
    const f = (lag) => ({ dx: 6 * Math.sin(p - lag) * amp, dy: -6 * Math.max(0, Math.cos(p - lag)) * amp });
    return {
      feetB: f(0.4), feetA: f(3.4),
      tail: { dx: -8 * Math.sin(p) * amp, dy: -4 * wave(0), r: 0.12 * Math.sin(p - 0.4) * amp },
      seg3: { dy: -11 * wave(0.7), sx: 1 - 0.03 * Math.sin(p - 0.7) * amp }, seg2: { dy: -10 * wave(1.3), sx: bsx, sy: bsy },
      cape: { dy: -9 * wave(1.5) + (1 - bsy) * 90, r: 0.03 * Math.sin(p - 2.2), sx: bsx, sy: 1 + 0.02 * Math.sin(p - 2) },
      belly: { sx: bsx, sy: bsy, dy: -3 * wave(1.6) }, hurtB: { sx: bsx, sy: bsy, dy: -3 * wave(1.6) }, staff: { r: staff, dy: -4 * wave(1.8) },
      head: { dx: hx, dy: hy, r: hr, sx: hsx, sy: hsy },
      feelers: { r: 0.05 * Math.sin(p - 3.4) - crown * 0.7, sy: 1 + 0.05 * Math.sin(p - 3) }, crown: { r: crown * 0.6, dy: -Math.abs(crown) * 12 }, crownB: { r: crown * 0.9 },
      grin: { o: open > 0.12 ? 0 : 1 }, maw: { sy: 0.45 + 0.6 * open, sx: 0.94 + 0.08 * open },
      tash: { r: 0.05 * Math.sin(p - 2.8), sy: 1 + 0.12 * Math.sin(p - 2.6) * amp - 0.2 * open, dy: -4 * open },
      brows: { dy: daze ? -6 : 4 * open * !daze + 0.6 * Math.sin(p), r: daze ? 0.08 : 0 },
      eyes: { o: daze || blink || is('cast') && open > 0.2 ? 0 : 1 }, glare: { o: daze || blink ? 0 : 1 }, daze: { o: daze ? 1 : 0 }, crownC: { r: crown }, crownC2: { r: 0.1 * Math.sin(p - 3.6) + crown },
      ...(daze && Object.fromEntries([0, 1, 2].map((i) => { const a = t * 3.4 + i * 2.09; return [`star${i}`, { dx: -34 + 112 * Math.cos(a), dy: -196 + 24 * Math.sin(a), r: 0.4 * Math.sin(a * 2), sx: 1 + 0.2 * Math.sin(a), sy: 1 + 0.2 * Math.sin(a) }]; }))),
    };
  },
};
