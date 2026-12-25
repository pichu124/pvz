import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`;
/** Khối có bóng: tô màu đậm rồi đè màu nền lệch về phía sáng, cắt gọn trong viền. */
const vol = (id, d, base, dark, dx, dy, inner = '', sw = 5) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${-dx} ${-dy})"/>${inner}</g><path d="${d}" stroke="${INK}" stroke-width="${sw}"/>`;
/** Miếng da khép miệng: vẽ lại đúng màu và bóng của mặt trong vùng hole nên không lộ mép. */
const seal = (id, hole, d, base, dark, dx, dy) => `<clipPath id="${id}p"><path d="${hole}"/></clipPath><clipPath id="${id}h"><path d="${d}"/></clipPath><g clip-path="url(#${id}p)"><g clip-path="url(#${id}h)"><path d="M0 0H320V300H0Z" fill="${base}"/><path d="M-60 -60H400V400H-60Z${d}" fill-rule="evenodd" fill="${dark}" transform="translate(${-dx} ${-dy})"/></g><path d="${d}" ${S}/></g>`;
const spark = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z" fill="${C.hoeSang}" stroke="${INK}" stroke-width="3.5"/>`;
const leg = (hx, hy, kx, ky, tx) => `<path d="M${hx} ${hy}L${kx} ${ky}" stroke="${INK}" stroke-width="24"/><path d="M${hx} ${hy}L${kx} ${ky}" stroke="${C.sonDam}" stroke-width="14"/><path d="M${kx - 11} ${ky - 3}C${kx - 12} ${ky + 18} ${tx - 4} 270 ${tx} 283C${tx + 7} 270 ${kx + 13} ${ky + 18} ${kx + 11} ${ky - 3}C${kx + 6} ${ky - 11} ${kx - 6} ${ky - 11} ${kx - 11} ${ky - 3}Z" fill="${C.son}" ${S}/>`;
const stalk = (x0, x, y) => `<path d="M${x0} 112L${x} ${y}" stroke="${INK}" stroke-width="21"/><path d="M${x0} 112L${x} ${y}" stroke="${C.son}" stroke-width="11"/>`;
const dizzy = (x, y, r, turn) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="4"/>${swirl(x, y, r - 5, { sw: 3.2, turn })}`;
const shut = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.sonDam}" stroke="${INK}" stroke-width="4"/><path d="M${x - r + 3} ${y + 4}Q${x} ${y + 13} ${x + r - 3} ${y + 4}" stroke="${INK}" stroke-width="4"/>`;
const whisker = (d) => `<path d="${d}" stroke="${INK}" stroke-width="13"/><path d="${d}" stroke="${C.diep}" stroke-width="6"/>`;
const lattice = (x0, x1, y) => { let d = ''; for (let x = x0; x <= x1; x += 13) d += `M${x} ${y - 9}L${x + 7} ${y + 9}M${x + 7} ${y - 9}L${x} ${y + 9}`; return `<path d="${d}" stroke="${C.thanSang}" stroke-width="2.6"/>`; };

const SHELL = 'M98 122C116 98 148 90 186 90C224 90 256 98 274 122L292 122L284 136L299 145L284 155L290 170L269 172C252 192 222 201 186 201C150 201 120 192 103 172L82 170L88 155L73 145L88 136L80 122Z';
const ROBE = 'M128 174C112 200 100 232 92 260C130 273 244 273 282 260C274 232 262 200 246 174Z';
const WL = 'M160 34C134 20 94 20 66 34C53 41 55 57 69 59C100 64 136 60 160 52Z', WR = 'M212 34C240 20 274 20 302 34C315 41 313 57 299 59C266 64 236 60 212 52Z';
const wing = (id, d, x0, x1) => vol(id, d, C.than, C.thanDam, 0, 6, `${lattice(x0, x1, 42)}<path d="${d}" stroke="${C.hoe}" stroke-width="12"/>`);
const PALM = 'M102 212C112 246 86 269 56 267C22 265 8 236 10 204C12 160 28 126 52 104C61 126 57 146 48 160C44 172 48 184 58 189C76 190 94 194 102 212Z';
const FINGER = 'M70 198C58 182 62 160 72 146C80 132 84 122 79 107C106 122 118 150 114 178C111 198 101 210 88 210C80 210 74 206 70 198Z';

const smooth = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };

export default {
  id: 'cuachua', w: 320, h: 300, anchor: [160, 284],
  layers: [
    // Sao nấp sau áo, lúc choáng mới bay lên quanh mũ.
    ...[0, 1, 2].map((i) => ({ id: `star${i}`, pivot: [186, 226], svg: spark(186, 226, 17) })),
    { id: 'legsB', pivot: [186, 284], svg: leg(130, 240, 96, 236, 84) + leg(170, 250, 156, 252, 150) + leg(236, 250, 246, 250, 254) },
    { id: 'legsA', pivot: [186, 284], svg: leg(150, 248, 124, 248, 116) + leg(206, 250, 212, 252, 218) + leg(246, 240, 286, 234, 298) },
    { id: 'armR', parent: 'robe', pivot: [246, 190], svg: `${vol('ho', 'M279 190C274 160 274 130 280 104C286 96 298 96 303 104C302 132 300 162 299 192Z', C.diep, C.giay, 7, 0)}<path d="M288 118V166" stroke="${C.hoeDam}" stroke-width="3"/>${vol('sr', 'M232 186C250 172 270 178 280 192L310 198C313 224 302 250 286 260C262 252 242 226 232 186Z', C.cham, C.chamDam, 9, 9, `<path d="M280 192L310 198C313 224 302 250 286 260" stroke="${INK}" stroke-width="25"/><path d="M280 192L310 198C313 224 302 250 286 260" stroke="${C.hoe}" stroke-width="19"/>`)}<path d="M268 186C262 172 268 160 280 158C282 168 284 172 290 174C296 170 298 164 298 156C312 160 316 176 308 188C300 200 276 200 268 186Z" fill="${C.son}" ${S}/>` },
    { id: 'robe', pivot: [186, 270], svg: vol('ro', ROBE, C.cham, C.chamDam, 20, 6, `<path d="M84 246C120 258 250 258 290 246V280H84Z" fill="${C.hoe}"/><path d="M84 246C120 258 250 258 290 246" ${s}/><path d="M96 268L108 252M112 270L124 254M130 272L140 256M148 273L156 257M166 273L172 258M206 273L200 258M224 273L216 257M242 272L232 256M260 270L248 254M276 267L264 252" stroke="${C.sonDam}" stroke-width="4.5"/>${swirl(128, 226, 13, { sw: 3.5, color: C.hoe })}${swirl(246, 226, 13, { sw: 3.5, color: C.hoe, turn: 1.6 })}`) + `<path d="M160 204H214V246H160Z" fill="${C.hoe}" ${S}/><path d="M168 211H206V239H168Z" fill="${C.son}" ${s}/>${swirl(187, 225, 10, { sw: 3, color: C.hoeSang })}` },
    { id: 'shell', parent: 'robe', pivot: [186, 196], svg: vol('sh', SHELL, C.son, C.sonDam, 14, 15, `<path d="M104 134C112 118 124 108 140 103" stroke="${C.hongSang}" stroke-width="7"/>${swirl(256, 150, 16, { sw: 3.5, color: '#7a1a10' })}<path d="M106 156C110 164 116 170 124 175" stroke="${C.sonDam}" stroke-width="5"/>`) + `<circle cx="240" cy="126" r="4" fill="${C.sonDam}"/>` },
    { id: 'maw', parent: 'shell', pivot: [180, 156], svg: `<path d="M146 158C160 146 204 146 220 156C222 178 206 192 182 192C160 192 146 178 146 158Z" fill="#5e1410" ${S}/><path d="M160 186C168 174 196 174 206 184C196 194 170 194 160 186Z" fill="${C.hong}"/><path d="M154 153L162 168L172 151ZM196 150L204 167L213 153Z" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>` },
    { id: 'grim', parent: 'shell', pivot: [180, 164], svg: `${seal('sl', 'M138 150C156 138 212 138 228 148C234 176 214 197 182 197C152 197 136 176 138 150Z', SHELL, C.son, C.sonDam, 14, 15)}<path d="M152 174C162 160 204 160 216 172" ${S}/><path d="M160 167L165 154L174 163ZM196 162L204 153L208 167Z" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>` },
    { id: 'wingL', parent: 'hat', pivot: [160, 43], svg: wing('wl', WL, 72, 150) },
    { id: 'wingR', parent: 'hat', pivot: [212, 43], when: { not: { flag: 'hurt' } }, svg: wing('wr', WR, 214, 290) },
    { id: 'wingR2', parent: 'hat', pivot: [212, 43], when: { flag: 'hurt' }, svg: wing('wx', 'M212 34C236 24 256 30 266 44C278 54 286 70 288 88C274 92 264 84 256 72C244 60 228 54 212 52Z', 214, 240) },
    { id: 'hat', parent: 'shell', pivot: [186, 98], svg: vol('hb', 'M154 66C146 30 160 10 187 10C214 10 226 30 220 66Z', C.than, C.thanDam, 13, 0, `<path d="M166 40C166 28 172 22 180 20" stroke="${C.thanSang}" stroke-width="6"/>`) + vol('hf', 'M136 102C130 66 150 52 186 52C222 52 242 66 236 102C206 90 166 90 136 102Z', C.than, C.thanDam, 14, 0, `<path d="M130 96C164 80 208 80 242 96" stroke="${INK}" stroke-width="25"/><path d="M130 97C164 81 208 81 242 97" stroke="${C.hoe}" stroke-width="18"/>`) + `<path d="M186 60L200 73L186 87L172 73Z" fill="${C.hoe}" ${S}/><circle cx="186" cy="73" r="6.5" fill="${C.son}" ${s}/><path d="M170 28C176 34 196 34 204 28" stroke="${C.hoe}" stroke-width="5"/>` },
    { id: 'stalks', parent: 'shell', pivot: [180, 112], svg: stalk(146, 137, 88) + stalk(226, 233, 86) },
    { id: 'shut', parent: 'stalks', pivot: [180, 86], svg: shut(136, 86, 20) + shut(234, 84, 21) },
    { id: 'daze', parent: 'stalks', pivot: [180, 86], svg: dizzy(136, 86, 20, 0) + dizzy(234, 84, 21, 2) },
    { id: 'glare', parent: 'stalks', pivot: [180, 86], svg: eye(136, 86, 20, { look: [-0.5, 0], lid: 0.22, tilt: 0.42, lidColor: C.sonDam, sw: 4 }) + eye(234, 84, 21, { look: [-0.6, 0], lid: 0.22, tilt: -0.42, lidColor: C.sonDam, sw: 4 }) },
    { id: 'eyes', parent: 'stalks', pivot: [180, 86], svg: eye(136, 86, 20, { look: [-0.6, 0.3], lid: 0.42, tilt: 0.2, lidColor: C.sonDam, sw: 4 }) + eye(234, 84, 21, { look: [-0.7, 0.3], lid: 0.42, tilt: -0.2, lidColor: C.sonDam, sw: 4 }) },
    { id: 'beard', parent: 'shell', pivot: [184, 190], svg: `<path d="M166 188C166 206 174 222 186 234C196 220 204 206 204 188C192 194 178 194 166 188Z" fill="${C.diep}" ${S}/><path d="M178 200C179 208 182 214 185 219M192 200C191 206 190 210 189 214" ${s}/>` },
    { id: 'tash', parent: 'shell', pivot: [184, 146], svg: whisker('M176 146C152 136 130 148 126 168C123 186 128 198 120 214') + whisker('M192 146C216 136 240 148 244 168C247 186 242 198 252 212') },
    { id: 'hurtA', parent: 'shell', pivot: [186, 150], when: { flag: 'hurt' }, svg: `<path d="M106 112L118 124L110 132L124 144M262 114L254 126L264 132L256 140" ${S}/><g transform="rotate(24 256 170)"><path d="M238 162H274V177H238Z" fill="${C.giay}" stroke="${INK}" stroke-width="3.5"/><path d="M250 163V176M262 163V176" ${s}/></g>` },
    { id: 'sleeve', parent: 'robe', pivot: [132, 190], svg: vol('sl', 'M140 186C122 172 100 180 90 194L62 206C62 234 78 258 98 264C120 254 136 228 140 186Z', C.cham, C.chamDam, 9, 9, `<path d="M90 194L62 206C62 234 78 258 98 264" stroke="${INK}" stroke-width="25"/><path d="M90 194L62 206C62 234 78 258 98 264" stroke="${C.hoe}" stroke-width="19"/>`) },
    { id: 'bud', parent: 'sleeve', pivot: [80, 224], when: { not: { flag: 'shield' } }, svg: `<path d="M88 226C82 240 64 242 54 232C44 220 46 204 58 196C58 206 60 212 66 214C72 210 74 204 72 196C86 200 92 212 88 226Z" fill="${C.hong}" ${S}/><path d="M56 218C58 212 58 210 57 206" stroke="${C.hongSang}" stroke-width="4"/><path d="M80 238C90 232 94 220 92 208" stroke="${C.giay}" stroke-width="9"/><path d="M74 243C90 238 100 222 97 206M80 232C86 228 88 220 87 212" ${s}/>` },
    { id: 'finger', parent: 'claw', pivot: [88, 200], when: { flag: 'shield' }, svg: `<g transform="translate(6 0)">` + vol('fi', FINGER, C.son, C.sonDam, 9, 6, `<path d="M70 176C68 166 72 156 78 150" stroke="${C.sonSang}" stroke-width="5"/>`) + `<path d="M66 172L55 170L64 160M72 148L62 143L77 135" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/></g>` },
    { id: 'claw', parent: 'sleeve', pivot: [92, 226], when: { flag: 'shield' }, svg: `<g transform="translate(6 0)">` + vol('pa', PALM, C.son, C.sonDam, 13, 12, `<path d="M22 208C22 176 32 152 44 134" stroke="${C.sonSang}" stroke-width="8"/>${swirl(58, 230, 21, { sw: 4.5, color: C.hoe })}`) + `<path d="M8 198L-2 190L11 180M14 164L5 155L20 149M18 248L10 258L30 261" fill="${C.hoe}" stroke="${INK}" stroke-width="4"/></g>` },
  ],
  motion(t, st) {
    const k = st.k || 0, seed = st.seed * 6.28, is = (x) => st.state === x, daze = is('stunned');
    const p = t * (is('walk') ? 5.2 : 2.4) + seed, amp = daze ? 0 : is('walk') ? 1 : 0.4;
    let dy = -6 * Math.abs(Math.sin(p)) * amp, dx = 5 * Math.sin(p) * amp, r = 0.034 * Math.sin(p) * amp, sx = 1, sy = 1, lift = 0;
    let head = 0.02 * Math.sin(p - 0.8) * amp, hat = 0.045 * Math.sin(p - 1.6) * amp, hatY = 0, flap = 0.1 * Math.sin(p * 2 - 1.2) * (amp || 0.3), claw = 0.05 * Math.sin(p * 0.5), snip = 0.05 + 0.05 * Math.sin(p * 0.5 - 0.6), arm = 0.05 * Math.sin(p - 1), open = 0, tash = 0.04 * Math.sin(p - 2);
    if (is('eat')) {
      const e = (t * 0.84 + st.seed) % 1, back = smooth(0, 0.3, e) - smooth(0.32, 0.42, e), bite = smooth(0.32, 0.42, e) - smooth(0.62, 0.95, e);
      dx += 9 * back - 20 * bite; r += 0.05 * back - 0.08 * bite; claw = 0.22 * back - 0.16 * bite; snip = 0.42 * back - 0.13 * bite; open = back; head -= 0.03 * bite; hat += 0.07 * back - 0.1 * bite; flap += 0.12 * bite; arm += 0.12 * back - 0.1 * bite;
    } else if (is('cast') || is('charge')) {
      // Nhún, chồm cao, dậm xuống; mũ quan bật khỏi đầu rồi rơi lại.
      const crouch = smooth(0, 0.16, k) - smooth(0.16, 0.28, k), rear = smooth(0.18, 0.36, k) - smooth(0.42, 0.5, k), slam = smooth(0.44, 0.5, k) - smooth(0.56, 0.82, k), fly = k > 0.5 ? Math.max(0, Math.sin((k - 0.5) * 7.4)) * (1.1 - k) * 2 : 0;
      lift = 34 * rear; dy += 8 * crouch - 34 * rear + 10 * slam; sx = 1 + 0.06 * crouch - 0.04 * rear + 0.12 * slam; sy = 1 - 0.08 * crouch + 0.06 * rear - 0.15 * slam;
      r += 0.07 * rear - 0.03 * slam; claw = 0.34 * rear - 0.22 * slam; snip = 0.38 * rear; arm = -0.3 * rear + 0.3 * slam; open = Math.max(rear, slam); hatY = -46 * fly; hat = -0.16 * fly + 0.05 * rear; flap = -0.3 * rear + 0.38 * slam - 0.35 * fly; tash = -0.2 * slam;
    } else if (daze) {
      r = 0.05 * Math.sin(t * 2.5); dy = 6; sy = 0.96; head = 0.05 * Math.sin(t * 2.5 - 0.5); hat = 0.26 + 0.03 * Math.sin(t * 2.5 - 1); hatY = 3; flap = 0.2; claw = -0.24; snip = 0.3; arm = 0.24; open = 0.5;
    }
    const blink = (t * 0.27 + st.seed) % 1 > 0.965;
    const legs = (o) => ({ dx: 7 * Math.sin(p + o) * amp, dy: -7 * Math.max(0, Math.cos(p + o)) * amp, sx: 1 + (sx - 1) * 1.4, sy: 1 + lift / 60 });
    return {
      legsA: legs(0), legsB: legs(Math.PI),
      robe: { dx, dy, r, sx, sy }, shell: { r: head, dy: -2 * Math.max(0, Math.sin(p - 1)) * amp },
      hat: { r: hat, dy: hatY, dx: daze ? 10 : 0 }, wingL: { r: -flap, sy: 1 - 0.1 * flap }, wingR: { r: flap }, wingR2: { r: flap * 1.6 },
      stalks: { r: 0.02 * Math.sin(p - 1.4), sy: 1 + 0.05 * Math.sin(p - 1.2) + 0.1 * open },
      sleeve: { r: claw * 0.45 }, claw: { r: claw * 0.55 }, finger: { r: snip }, bud: { r: 0.18 * Math.sin(t * 9) },
      armR: { r: arm }, beard: { r: -head * 1.6 - tash, sy: 1 + 0.05 * Math.sin(p - 1.6) }, tash: { r: tash, dy: -5 * open },
      grim: { o: open > 0.12 ? 0 : 1 }, maw: { sy: 0.45 + 0.55 * open, sx: 0.92 + 0.08 * open },
      eyes: { o: daze || blink || open > 0.2 ? 0 : 1 }, glare: { o: daze || blink ? 0 : 1 }, daze: { o: daze ? 1 : 0 },
      ...(daze && Object.fromEntries([0, 1, 2].map((i) => { const a = t * 3.4 + i * 2.09; return [`star${i}`, { dx: 124 * Math.cos(a), dy: -190 + 24 * Math.sin(a), r: 0.4 * Math.sin(a * 2), sx: 1 + 0.2 * Math.sin(a), sy: 1 + 0.2 * Math.sin(a) }]; }))),
    };
  },
};
