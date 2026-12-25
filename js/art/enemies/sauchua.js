import { INK, C, eye, swirl } from '../ink.js';
const S = `stroke="${INK}" stroke-width="5"`, s = `stroke="${INK}" stroke-width="3"`, S4 = `stroke="${INK}" stroke-width="4"`;
const vol = (id, d, base, dark, dx, dy, inner = '', sw = 5) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${-dx} ${-dy})"/>${inner}</g><path d="${d}" stroke="${INK}" stroke-width="${sw}"/>`;
const smooth = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
const HIDE = '#5f8a3e', DARK = '#355c2c', LIGHT = '#9dc163', BELLY = '#f0dc9c';
const tooth = (x, y, h, w = 9) => `<path d="M${x - w} ${y}L${x} ${y + h}L${x + w} ${y}Z" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/>`;
const plate = (x, y, r, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M-15 8L-3 -19C0 -23 4 -22 6 -18L16 8Z" fill="${C.hoe}" ${S4}/><path d="M-5 2L0 -11" stroke="${C.hoeSang}" stroke-width="4"/></g>`;
const claw = (x) => `<path d="M${x - 28} 283L${x - 33} 274L${x - 20} 272M${x - 14} 284L${x - 17} 273L${x - 4} 274" fill="${C.diep}" ${s}/>`;

const BODY = 'M118 178C124 138 160 116 202 120C246 124 272 158 274 200C276 240 258 268 214 272H156C124 268 110 224 118 178Z';
const TAIL = 'M246 176C272 172 288 150 286 118C285 98 274 86 280 66C300 78 314 104 312 142C310 196 288 236 252 254C236 236 232 200 246 176Z';
const HEAD = 'M8 142C6 124 24 116 48 116C78 116 92 108 104 94C116 78 150 70 176 82C202 94 208 124 198 148C188 170 156 174 128 168C96 162 60 164 36 162C18 160 9 154 8 142Z';
const JAW = 'M22 160C50 158 90 160 122 164C150 168 176 166 190 156C190 180 170 196 140 196C104 198 62 196 40 186C26 180 20 170 22 160Z';
/** Khăn rằn: ô vuông đen trắng của dân miệt sông nước. */
const checks = (x0, x1, y0, y1) => { let d = ''; for (let x = x0; x < x1; x += 13) d += `M${x} ${y0}V${y1}`; for (let y = y0; y < y1; y += 11) d += `M${x0} ${y}H${x1}`; return `<path d="${d}" stroke="${C.than}" stroke-width="5" opacity=".85"/>`; };

export default {
  id: 'sauchua', w: 320, h: 300, anchor: [160, 284],
  layers: [
    { id: 'tail', pivot: [250, 228], svg: vol('sc1', TAIL, HIDE, DARK, 9, 7, `<path d="M262 196L286 208M276 168L304 172M284 134L312 130M282 104L300 92" stroke="${DARK}" stroke-width="6"/>`) + plate(300, 178, 72, 0.72) + plate(309, 142, 88, 0.68) + plate(306, 106, 78, 0.58) },
    { id: 'legB', pivot: [224, 246], svg: vol('sc2', 'M204 232C222 224 250 232 254 254C256 268 258 284 250 285H208C198 285 196 276 204 270C206 258 198 244 204 232Z', DARK, '#264420', 8, 5) + claw(236) },
    { id: 'armB', pivot: [166, 190], svg: `<path d="M172 192C184 206 180 226 168 234" stroke="${INK}" stroke-width="29"/><path d="M172 192C184 206 180 226 168 234" stroke="${DARK}" stroke-width="19"/>` },
    { id: 'body', pivot: [196, 270], svg: plate(168, 124, -18, 0.95) + plate(204, 118, 4, 1.05) + plate(240, 136, 32, 1) + plate(264, 166, 58, 0.9) + vol('sc3', BODY, HIDE, DARK, 13, 10, `<path d="M108 190C124 176 158 180 172 204C182 226 176 256 164 280H100Z" fill="${BELLY}"/><path d="M112 206C130 200 154 204 172 212M112 226C132 222 156 226 174 232M116 246C134 244 152 246 170 252" stroke="${C.hoeDam}" stroke-width="4"/><path d="M206 154h.1M228 166h.1M212 178h.1M240 190h.1M220 202h.1M246 216h.1M226 228h.1M204 214h.1" stroke="${DARK}" stroke-width="11"/><path d="M182 134C196 130 212 132 224 138" stroke="${LIGHT}" stroke-width="7"/>`) },
    { id: 'legA', pivot: [168, 252], svg: vol('sc4', 'M136 240C154 226 192 232 198 254C200 268 204 284 196 285H146C134 285 132 276 142 270C146 260 134 250 136 240Z', HIDE, DARK, 9, 6) + claw(176) },
    { id: 'scarf', parent: 'body', pivot: [160, 178], svg: vol('sc5', 'M112 164C140 182 184 180 212 158C220 166 222 178 216 188C186 208 140 208 110 192C106 182 107 172 112 164Z', C.diep, C.giay, 6, 6, checks(100, 228, 158, 212)) + vol('sc6', 'M196 188C208 206 222 222 228 244L206 248L200 236L188 246C188 226 182 206 178 194Z', C.diep, C.giay, 5, 5, checks(174, 232, 186, 252)) },
    { id: 'maw', parent: 'head', pivot: [150, 164], svg: `<path d="M34 156C80 160 140 162 184 150C180 176 150 186 118 184C80 184 44 176 34 156Z" fill="#5e1410" ${S4}/><path d="M62 172C84 164 124 168 140 178C118 188 80 186 62 172Z" fill="${C.hong}"/>` },
    { id: 'jaw', parent: 'head', pivot: [168, 164], svg: vol('sc7', JAW, HIDE, DARK, 6, 7, `<path d="M20 180C60 192 120 196 176 186V204H20Z" fill="${BELLY}"/>`) + `<g transform="translate(0 162) scale(1 -1) translate(0 -160)">${tooth(46, 158, 15)}${tooth(76, 157, 14)}${tooth(104, 156, 14)}</g>` },
    { id: 'head', parent: 'body', pivot: [168, 150], svg: `${tooth(32, 158, 15)}${tooth(60, 160, 17)}${tooth(90, 161, 15)}${tooth(120, 164, 15)}` + vol('sc8', HEAD, HIDE, DARK, 10, 10, `<path d="M30 130C50 122 82 126 104 112" stroke="${LIGHT}" stroke-width="7"/><path d="M150 144h.1M168 134h.1M176 150h.1M156 158h.1M70 146h.1M88 138h.1M52 146h.1" stroke="${DARK}" stroke-width="9"/>`) + `<path d="M22 130C24 122 34 122 36 129" ${S4}/><path d="M12 146C40 158 92 154 128 160" stroke="${INK}" stroke-width="3" opacity=".001"/>` },
    // Mũ quả dưa của ông trùm chợ, giắt cọng lục bình
    { id: 'hat', parent: 'head', pivot: [152, 80], svg: `<path d="M172 34C184 16 198 12 210 16C206 28 196 38 180 44Z" fill="${C.la}" ${S4}/><circle cx="196" cy="24" r="8" fill="${C.timSang}" ${s}/>` + vol('sc9', 'M116 66C112 34 128 18 152 18C178 18 190 38 186 68Z', C.than, C.thanDam, 9, 3, `<path d="M128 44C130 34 138 28 148 28" stroke="${C.thanSang}" stroke-width="6"/><path d="M110 58C136 66 166 66 192 58" stroke="${C.son}" stroke-width="12"/>`) + `<path d="M98 72C116 60 188 58 208 74C190 88 116 88 98 72Z" fill="${C.than}" ${S}/>` },
    { id: 'brow', parent: 'head', pivot: [138, 100], svg: `<path d="M98 112C96 88 112 80 128 86C146 76 172 84 172 108C160 122 112 124 98 112Z" fill="${HIDE}" ${S}/>` },
    { id: 'eyes', parent: 'head', pivot: [136, 102], svg: eye(116, 102, 14, { look: [-0.7, 0.2], lid: 0.32, tilt: 0.35, lidColor: DARK, white: C.hoeSang, sw: 4 }) + eye(150, 100, 16, { look: [-0.7, 0.2], lid: 0.32, tilt: -0.35, lidColor: DARK, white: C.hoeSang, sw: 4 }) },
    { id: 'daze', parent: 'head', pivot: [136, 102], svg: [[116, 102, 14], [150, 100, 16]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.diep}" stroke="${INK}" stroke-width="4"/>${swirl(x, y, r - 4, { sw: 3 })}`).join('') },
    { id: 'hurtA', parent: 'body', pivot: [200, 170], when: { flag: 'hurt' }, svg: `<path d="M232 176L244 190L236 200L252 212M60 132L68 140L62 148" ${S4}/><g transform="rotate(-20 222 236)"><path d="M204 228H242V244H204Z" fill="${C.giay}" ${s}/><path d="M218 230V242M228 230V242" ${s}/></g>` },
    // Tay cầm mái chèo, quật xuống là dậy sóng
    { id: 'oar', parent: 'armA', pivot: [104, 226], svg: `<path d="M116 148L98 262" stroke="${INK}" stroke-width="15"/><path d="M116 148L98 262" stroke="${C.datSang}" stroke-width="6"/><path d="M106 238C116 244 114 280 100 284C84 284 80 246 92 238Z" fill="${C.dat}" ${S}/><path d="M97 248L95 274" stroke="${C.datSang}" stroke-width="4"/><path d="M107 144L126 150" stroke="${INK}" stroke-width="13"/><path d="M108 144L125 149" stroke="${C.son}" stroke-width="5"/>` },
    { id: 'armA', pivot: [150, 194], svg: `<path d="M152 194C146 214 128 224 108 224" stroke="${INK}" stroke-width="33"/><path d="M152 194C146 214 128 224 108 224" stroke="${HIDE}" stroke-width="23"/><path d="M140 206C134 214 126 218 116 219" stroke="${LIGHT}" stroke-width="5"/><path d="M118 208C102 204 90 212 92 224C92 238 106 242 118 238Z" fill="${HIDE}" ${S4}/><path d="M93 216L82 213L90 224M93 230L84 233L96 238" fill="${C.diep}" ${s}/>` },
  ],
  motion(t, st) {
    const k = st.k || 0, seed = st.seed * 6.28, is = (x) => st.state === x, daze = is('stunned');
    const p = t * (is('walk') ? 4.6 : 2.2) + seed, amp = daze ? 0 : is('walk') ? 1 : 0.4, w = Math.sin(p);
    let dy = -5 * Math.abs(w) * amp, dx = 3 * w * amp, r = 0.026 * w * amp, sx = 1, sy = 1, head = 0.03 * Math.sin(p - 0.8) * amp, open = 0.05 + 0.04 * Math.sin(t * 1.7 + seed), tail = 0.09 * Math.sin(p * 0.5 - 1), arm = 0.06 * Math.sin(p - 1) * amp, hat = 0.03 * Math.sin(p - 1.6) * amp, hatY = 0;
    if (is('eat')) {
      const e = (t * 0.84 + st.seed) % 1, back = smooth(0, 0.3, e) - smooth(0.32, 0.42, e), bite = smooth(0.32, 0.42, e) - smooth(0.62, 0.95, e);
      dx += 9 * back - 18 * bite; r += 0.05 * back - 0.06 * bite; open = 0.42 * back; head += 0.12 * back - 0.06 * bite; tail += 0.15 * back - 0.2 * bite; arm += 0.1 * back;
    } else if (is('cast') || is('charge')) {
      // Chồm lên, giơ mái chèo, quật xuống; đuôi quất ngược chiều.
      const crouch = smooth(0, 0.16, k) - smooth(0.16, 0.28, k), rear = smooth(0.18, 0.36, k) - smooth(0.42, 0.5, k), slam = smooth(0.44, 0.5, k) - smooth(0.6, 0.86, k);
      dy += 7 * crouch - 26 * rear + 8 * slam; sx = 1 + 0.05 * crouch - 0.03 * rear + 0.1 * slam; sy = 1 - 0.07 * crouch + 0.05 * rear - 0.12 * slam;
      r += 0.1 * rear - 0.05 * slam; arm = 0.95 * rear - 0.12 * slam; open = 0.38 * Math.max(rear, slam); head += 0.12 * rear - 0.05 * slam; tail = -0.35 * rear + 0.3 * slam; hatY = -20 * rear * 0.5 - 18 * slam; hat = 0.08 * rear;
    } else if (daze) { const q = Math.sin(t * 2.5); r = 0.04 * q; dy = 6; sy = 0.96; head = -0.08 + 0.05 * q; open = 0.24; hat = 0.2 + 0.03 * q; tail = 0.2; arm = -0.14; }
    const blink = (t * 0.27 + st.seed) % 1 > 0.965, step = (o) => ({ dx: 6 * Math.sin(p + o) * amp, dy: -7 * Math.max(0, Math.cos(p + o)) * amp });
    const lift = { dx, dy };
    return {
      body: { dx, dy, r, sx, sy }, head: { r: head + open * 0.35 }, jaw: { r: -open * 0.75, dy: open * 6 }, maw: { sy: 0.4 + open * 2.2, dy: open * 6, o: open > 0.12 ? 1 : 0 }, hat: { r: hat, dy: hatY }, brow: { dy: is('eat') ? 1 : 0 },
      eyes: { o: daze ? 0 : 1, sy: blink ? 0.12 : 1 }, daze: { o: daze ? 1 : 0 }, tail: { ...lift, r: tail + r }, armA: { ...lift, r: arm }, armB: { ...lift, r: arm * 0.7 }, oar: { r: arm * 0.4 }, scarf: { r: 0.02 * Math.sin(p - 1.2) }, legA: step(0), legB: step(3.14),
    };
  },
};
