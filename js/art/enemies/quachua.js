import { INK, C, eye, swirl, comb } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
/** Khối có bóng: tô màu đậm rồi đè màu nền lệch về phía sáng, cắt gọn trong viền. */
const vol = (id, d, base, dark, dx, dy, inner = '', sw = 5) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${-dx} ${-dy})"/>${inner}</g><path d="${d}" stroke="${INK}" stroke-width="${sw}"/>`;
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const spark = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z" fill="${C.hoeSang}" stroke="${INK}" stroke-width="3.5"/>`;
const dizzy = (x, y, r, turn) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="4"/>${swirl(x, y, r - 4, { sw: 3, turn })}`;
const shut = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.thanSang}" stroke="${INK}" stroke-width="4"/><path d="M${x - r + 3} ${y + 3}Q${x} ${y + 11} ${x + r - 3} ${y + 3}" stroke="${INK}" stroke-width="4"/>`;
const mirror = (svg) => `<g transform="translate(322 0) scale(-1 1)">${svg}</g>`;

// Cánh trái vẽ một lần rồi lật gương cho cánh phải; vai tại (128, 158).
const WING = 'M140 146C112 118 70 108 34 116C20 119 8 128 6 142C16 142 22 145 27 150C16 158 12 170 14 184C24 180 32 181 38 185C30 196 30 208 36 220C44 212 52 210 60 212C56 224 60 236 70 244C76 232 84 226 92 224C94 234 100 242 110 246C118 226 134 200 146 190Z';
const COVERT = 'M142 146C112 120 72 111 40 119C30 126 36 136 46 138C44 150 54 158 66 156C68 168 80 174 90 170C94 182 108 186 118 180C126 188 138 190 146 186Z';
const wing = (id) => vol(id, WING, C.than, C.thanDam, -7, 10, `<path d="M27 150L74 146M38 185L84 162M60 212L98 176M92 224L118 184" ${S}/><path d="M12 135C18 126 28 121 40 120" stroke="${C.chamSang}" stroke-width="7"/>`) + vol(`${id}c`, COVERT, C.cham, C.chamDam, -4, 7, `${comb(140, 150, 58, 2.55, 3.35, 5, 16, { color: C.chamSang, sw: 4 })}${comb(142, 150, 84, 2.75, 3.35, 5, 14, { color: C.chamSang, sw: 4 })}`, 4);
const CLOAK = 'M120 140C92 178 74 218 66 262L82 252L86 280L102 262L112 286L122 258L136 266L142 240L154 250L166 236L178 250L188 240L194 266L208 256L218 286L228 260L244 282L248 252L264 264C256 218 238 178 210 140Z';
const BODY = 'M118 158C108 196 122 236 164 240C206 236 222 196 210 158C194 138 136 138 118 158Z';
const HEAD = 'M118 104C112 66 136 44 168 46C202 48 222 74 216 110C214 130 204 146 196 156L186 146L178 162L166 150L156 164L146 150L134 156C124 142 120 124 118 104Z';
const talon = (x) => `<path d="M${x} 232V252" stroke="${INK}" stroke-width="19"/><path d="M${x} 230V252" stroke="${C.hoeDam}" stroke-width="9"/><path d="M${x - 2} 248C${x - 18} 250 ${x - 24} 262 ${x - 20} 276C${x - 14} 266 ${x - 8} 264 ${x - 4} 266C${x - 6} 274 ${x - 4} 280 ${x + 2} 284C${x + 4} 276 ${x + 6} 270 ${x + 8} 266C${x + 14} 266 ${x + 18} 270 ${x + 20} 276C${x + 26} 262 ${x + 18} 250 ${x + 2} 248Z" fill="${C.hoe}" ${S}/>`;

const smooth = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };

export default {
  id: 'quachua', w: 320, h: 300, anchor: [160, 284],
  layers: [
    // Sao nấp sau thân, lúc choáng mới bay lên quanh vương miện.
    ...[0, 1, 2].map((i) => ({ id: `star${i}`, pivot: [164, 200], svg: spark(164, 200, 17) })),
    { id: 'moon', pivot: [172, 92], svg: vol('mo', disc(172, 86, 80), C.hoeSang, C.hoe, 12, 9, `<circle cx="112" cy="62" r="9" fill="${C.hoe}"/><circle cx="222" cy="52" r="12" fill="${C.hoe}"/><circle cx="232" cy="96" r="7" fill="${C.hoeDam}"/><circle cx="118" cy="120" r="7" fill="${C.hoe}"/>`, 4) },
    { id: 'cloak', pivot: [164, 150], svg: vol('ck', CLOAK, C.tim, C.timDam, 14, 0, `<path d="M104 206L92 256M122 226L114 262M208 226L216 264M226 206L240 256" stroke="${C.timDam}" stroke-width="5"/><path d="M100 196C92 212 86 226 82 240" stroke="${C.timSang}" stroke-width="5"/>`) + `<path d="M98 232C106 226 114 232 110 242C104 248 96 242 98 232ZM226 226C234 222 240 228 238 238C232 242 224 236 226 226Z" fill="${C.thanDam}" ${s}/>` },
    { id: 'wingL', parent: 'body', pivot: [130, 160], svg: wing('wl') },
    { id: 'wingR', parent: 'body', pivot: [192, 160], svg: mirror(wing('wr')) },
    { id: 'legs', parent: 'body', pivot: [164, 226], svg: talon(142) + talon(188) },
    { id: 'body', pivot: [164, 190], svg: vol('bo', BODY, C.than, C.thanDam, 14, 12, `${[[132, 206], [150, 212], [168, 214], [186, 212], [140, 222], [158, 228], [176, 228]].map(([x, y]) => `<path d="M${x - 8} ${y - 4}Q${x} ${y + 9} ${x + 8} ${y - 4}" stroke="${C.thanSang}" stroke-width="4"/>`).join('')}`) },
    { id: 'collar', parent: 'body', pivot: [164, 160], svg: vol('co', 'M164 178C142 184 116 178 104 158C100 146 102 132 108 122C120 140 142 150 164 152C186 150 210 140 222 122C228 132 230 146 226 158C214 178 186 184 164 178Z', C.son, C.sonDam, 10, 8, `<path d="M108 122C120 140 142 150 164 152C186 150 210 140 222 122" stroke="${INK}" stroke-width="19"/><path d="M108 122C120 140 142 150 164 152C186 150 210 140 222 122" stroke="${C.hoe}" stroke-width="13"/>`) },
    // Dây chuyền toàn đồ ăn trộm: khuy áo, đồng xu, thìa.
    { id: 'loot', parent: 'body', pivot: [164, 172], svg: `<path d="M126 176C138 196 190 196 202 176" stroke="${INK}" stroke-width="7"/><path d="M126 176C138 196 190 196 202 176" stroke="${C.giay}" stroke-width="2.5"/><circle cx="164" cy="200" r="13" fill="${C.hoe}" stroke="${INK}" stroke-width="4"/><path d="M159 195H169V205H159Z" fill="${C.than}" ${s}/><circle cx="140" cy="192" r="8" fill="${C.bang}" stroke="${INK}" stroke-width="3.5"/><path d="M138 190V190.1M142 194V194.1" stroke="${INK}" stroke-width="3.5"/><path d="M188 190L193 204" stroke="${INK}" stroke-width="8"/><path d="M188 190L193 204" stroke="${C.giay}" stroke-width="2.5"/><ellipse cx="195" cy="211" rx="6.5" ry="8.5" transform="rotate(-18 195 211)" fill="${C.giay}" stroke="${INK}" stroke-width="3.5"/>` },
    { id: 'head', parent: 'body', pivot: [168, 146], svg: vol('hd', HEAD, C.than, C.thanDam, 14, 6, `<path d="M128 100C126 80 134 66 146 60" stroke="${C.thanSang}" stroke-width="7"/>${swirl(196, 118, 13, { sw: 3.5, color: C.thanSang })}`) },
    { id: 'gape', parent: 'head', pivot: [138, 116], svg: `<path d="M154 102C116 100 86 110 72 124C88 134 110 142 154 137Z" fill="${C.sonDam}" ${S}/><path d="M106 126C118 118 136 118 146 124C136 133 118 134 106 126Z" fill="${C.hong}"/>` },
    { id: 'beakLow', parent: 'head', pivot: [146, 120], svg: vol('bl', 'M150 118C128 116 106 120 90 128C104 142 132 146 154 136Z', C.hoeDam, '#a86a10', 6, 5) },
    { id: 'beak', parent: 'head', pivot: [150, 104], svg: vol('bk', 'M156 84C122 76 78 86 52 116C46 124 46 136 52 146C62 132 78 126 98 126C118 126 142 126 158 120C164 108 164 94 156 84Z', C.hoe, C.hoeDam, 5, 11, `<path d="M70 112C82 98 100 91 118 90" stroke="${C.hoeSang}" stroke-width="6"/>`) + `<path d="M124 100L134 97" ${S}/>` },
    { id: 'shut', parent: 'head', pivot: [152, 84], svg: shut(126, 80, 15) + shut(172, 82, 20) },
    { id: 'daze', parent: 'head', pivot: [152, 84], svg: dizzy(126, 80, 15, 0) + dizzy(172, 82, 20, 2) },
    { id: 'glare', parent: 'head', pivot: [152, 84], svg: eye(126, 80, 15, { look: [-0.4, 0.2], lid: 0.2, tilt: 0.4, lidColor: C.thanSang, sw: 4, white: C.hoeSang }) + eye(172, 82, 20, { look: [-0.4, 0.2], lid: 0.2, tilt: -0.4, lidColor: C.thanSang, sw: 4, white: C.hoeSang }) },
    { id: 'eyes', parent: 'head', pivot: [152, 84], svg: eye(126, 80, 15, { look: [-0.6, 0.3], lid: 0.38, tilt: 0.24, lidColor: C.thanSang, sw: 4 }) + eye(172, 82, 20, { look: [-0.6, 0.3], lid: 0.38, tilt: -0.24, lidColor: C.thanSang, sw: 4 }) },
    { id: 'scar', parent: 'head', pivot: [172, 82], svg: `<path d="M186 54L196 72M184 66L194 60" stroke="${C.hong}" stroke-width="4"/>` },
    { id: 'crown', parent: 'head', pivot: [172, 58], when: { not: { flag: 'hurt' } }, svg: `<g transform="rotate(9 172 50)">${vol('cr', 'M136 58L128 22L148 36L160 8L176 32L194 8L200 36L218 24L210 58C188 66 158 66 136 58Z', C.hoe, C.hoeDam, 8, 0, `<path d="M130 50C158 58 188 58 216 50" ${S}/>`)}<circle cx="173" cy="46" r="7" fill="${C.son}" stroke="${INK}" stroke-width="4"/><circle cx="128" cy="21" r="5" fill="${C.bang}" ${s}/><circle cx="218" cy="23" r="5" fill="${C.bang}" ${s}/></g>` },
    { id: 'crown2', parent: 'head', pivot: [172, 58], when: { flag: 'hurt' }, svg: `<g transform="rotate(20 180 50)">${vol('cx', 'M136 58L128 22L148 36L156 26L164 32L170 22L180 34L200 36L218 24L210 58C188 66 158 66 136 58Z', C.hoe, C.hoeDam, 8, 0, `<path d="M130 50C158 58 188 58 216 50" ${S}/>`)}<circle cx="173" cy="46" r="7" fill="${C.son}" stroke="${INK}" stroke-width="4"/><path d="M190 34L184 44L192 48" ${s}/></g>` },
    { id: 'hurtA', parent: 'head', pivot: [168, 100], when: { flag: 'hurt' }, svg: `<g transform="rotate(-24 78 108)"><path d="M62 100H96V114H62Z" fill="${C.giay}" stroke="${INK}" stroke-width="3.5"/><path d="M74 101V113M85 101V113" ${s}/></g><path d="M152 104C162 112 180 112 190 104" stroke="${C.tim}" stroke-width="6"/>` },
  ],
  motion(t, st) {
    const k = st.k || 0, seed = st.seed * 6.28, is = (x) => st.state === x, daze = is('stunned'), dive = is('charge') || is('jump');
    // Nhịp vỗ: hạ cánh nhanh, nâng cánh chậm; thân nhích lên khi cánh đập xuống.
    const p = t * 4.6 + seed, beat = Math.sin(p + 0.55 * Math.sin(p)), lag = Math.sin(p - 0.9 + 0.55 * Math.sin(p - 0.9));
    let flap = 0.26 + 0.34 * beat, spread = 1 - 0.05 * lag, dx = 0, dy = -10 - 9 * lag, r = 0.02 * Math.sin(p * 0.5), sx = 1, sy = 1 + 0.02 * lag;
    let hx = 0, hy = -3 * beat, head = 0.03 * lag, low = 0.02, legR = 0.06 * lag, cloak = 0.05 * lag, cloakY = 1 + 0.05 * lag, crown = 0.03 * beat, wide = false;
    if (is('eat')) {
      const e = (t * 1.0 + st.seed) % 1, up = smooth(0, 0.3, e) - smooth(0.32, 0.4, e), peck = smooth(0.32, 0.4, e) - smooth(0.5, 0.85, e);
      dx = 10 * up - 22 * peck; dy += -6 * up + 20 * peck; r += 0.06 * up - 0.16 * peck; hx = 6 * up - 14 * peck; hy += -8 * up + 14 * peck; head += 0.14 * up - 0.2 * peck; low = 0.34 * up; legR += 0.3 * peck; crown += 0.08 * up - 0.12 * peck; wide = up > 0.4;
    } else if (is('cast') || is('spit')) {
      const hold = smooth(0, 0.3, k) - smooth(0.32, 0.42, k), caw = smooth(0.32, 0.42, k) - smooth(0.76, 1, k), shake = caw * Math.sin(t * 44);
      flap = flap * (1 - hold - caw) - 0.36 * hold + 0.86 * caw + 0.03 * shake; dy += 12 * hold - 20 * caw; sx = 1 + 0.05 * hold; sy = 1 - 0.07 * hold + 0.08 * caw; hy += 10 * hold - 10 * caw; hx = 6 * hold - 12 * caw; head += 0.16 * hold - 0.07 * caw + 0.015 * shake; low = 0.42 * caw; crown += 0.03 * shake - 0.08 * hold; cloakY += 0.1 * caw; wide = caw > 0.2;
    } else if (dive) {
      // Bổ nhào: giật ngược lấy đà, cụp cánh lao xuống, xòe vuốt chộp mồi đúng lúc k = 1.
      const wind = smooth(0, 0.12, k) - smooth(0.14, 0.3, k), fall = smooth(0.14, 0.42, k), grab = smooth(0.62, 0.95, k);
      flap = 0.7 * wind + flap * (1 - wind - fall) + (1 - 0.35 * grab) * fall; spread = 1 - 0.34 * fall + 0.3 * grab; dy = -10 - 26 * wind + 14 * fall; dx = 16 * wind - 16 * fall; r = 0.18 * wind - 0.3 * fall + 0.2 * grab; sy = 1 + 0.05 * fall; head += 0.12 * wind - 0.16 * fall; low = 0.3 * fall; legR = 0.6 * fall + 0.3 * grab - 0.3 * wind; cloak = 0.22 * wind - 0.34 * fall; cloakY = 1 + 0.12 * fall; wide = true;
    } else if (daze) {
      flap = -0.52 + 0.05 * Math.sin(t * 3); dy = 4 + 4 * Math.sin(t * 2.4); r = 0.1 * Math.sin(t * 2.4); head = 0.14 * Math.sin(t * 2.4 - 0.6); low = 0.3; crown = 0.2; cloak = 0.04 * Math.sin(t * 2.4 - 1); legR = 0.1 * Math.sin(t * 2.4 - 1); cloakY = 1; sy = 1;
    }
    const blink = (t * 0.29 + st.seed) % 1 > 0.965;
    return {
      moon: { dy: dy * 0.55, dx: dx * 0.4, r: 0.03 * Math.sin(t * 0.7), sx: 1 + 0.012 * Math.sin(t * 1.6), sy: 1 + 0.012 * Math.sin(t * 1.6) },
      cloak: { dx, dy, r: r + cloak, sy: cloakY, sx: 1 - 0.04 * lag }, body: { dx, dy, r, sx, sy },
      wingL: { r: flap, sx: spread }, wingR: { r: -flap, sx: spread }, legs: { r: legR, dy: 2 * lag }, collar: { sx: 1 + 0.02 * lag }, loot: { r: -r * 0.9 - 0.06 * lag },
      head: { dx: hx, dy: hy, r: head }, beakLow: { r: -low }, beak: { r: low * 0.3 }, gape: { o: low > 0.08 ? 1 : 0, sy: 0.6 + low * 1.6, r: -low * 0.4 }, crown: { r: crown, dy: -Math.abs(crown) * 16 }, crown2: { r: crown * 1.5, dx: daze ? 8 : 0 },
      eyes: { o: daze || blink || wide ? 0 : 1 }, glare: { o: daze || blink ? 0 : 1 }, daze: { o: daze ? 1 : 0 },
      ...(daze && Object.fromEntries([0, 1, 2].map((i) => { const a = t * 3.4 + i * 2.09; return [`star${i}`, { dx: 116 * Math.cos(a), dy: -166 + 24 * Math.sin(a), r: 0.4 * Math.sin(a * 2), sx: 1 + 0.2 * Math.sin(a), sy: 1 + 0.2 * Math.sin(a) }]; }))),
    };
  },
};
