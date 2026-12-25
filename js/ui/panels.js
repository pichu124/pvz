// Bốn bức tranh phong cảnh cho bản đồ. Khung 300 × 460, cắt giữa. line = bức chưa lên màu.
import { INK, C, swirl } from '../art/ink.js';
const S = `stroke="${INK}" stroke-width="4"`, s = `stroke="${INK}" stroke-width="2.600"`;
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const tuft = (x, y, c = C.laDam) => `<path d="M${x} ${y}l-6-12M${x} ${y}l0-15M${x} ${y}l7-11" stroke="${c}" stroke-width="3.500"/>`;
const cloud = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-46 14C-62 14-62-8-44-8C-42-26-14-30-8-14C6-26 28-14 24 0C42-4 48 14 32 14Z" fill="${c}" ${S}/>${swirl(-26, 0, 9, { sw: 2.8 })}${swirl(8, 2, 8, { sw: 2.8 })}</g>`;
const bamboo = (x, y, H, c, d) => `<path d="M${x} ${y}V${y - H}" stroke="${INK}" stroke-width="17"/><path d="M${x} ${y}V${y - H}" stroke="${c}" stroke-width="9"/>${rep(Math.floor(H / 34), (i) => `<path d="M${x - 7} ${y - 20 - i * 34}h14" ${s}/>`)}<path d="M${x} ${y - H * 0.7}C${x + 20} ${y - H * 0.8} ${x + 34} ${y - H * 0.76} ${x + 44} ${y - H * 0.66}C${x + 26} ${y - H * 0.64} ${x + 12} ${y - H * 0.64} ${x} ${y - H * 0.7}Z" fill="${d}" ${s}/>`;

const SCENE = {
  vuon: () => `<rect width="300" height="460" fill="${C.hoe}"/>
    <g stroke="${C.hoeSang}" stroke-width="9">${rep(16, (i) => `<path d="M222 92L${222 + Math.cos(i * 0.393) * 420} ${92 + Math.sin(i * 0.393) * 420}"/>`)}</g>
    <circle cx="222" cy="92" r="42" fill="${C.son}" ${S}/><path d="M200 122A36 36 0 0 0 256 80C254 112 230 128 200 122Z" fill="${C.sonDam}"/>
    ${cloud(66, 92, 0.8, C.diep)}
    <path d="M-10 236C40 176 96 188 140 222C190 178 254 182 310 226V470H-10Z" fill="${C.laSang}" ${S}/><path d="M-10 316C60 276 120 300 170 308C220 290 270 286 310 300V470H-10Z" fill="${C.la}" ${S}/><path d="M-10 396C80 366 160 402 310 372V470H-10Z" fill="${C.laDam}" ${S}/>
    <g transform="translate(214 226)"><path d="M-34 0V-34H40V0Z" fill="${C.dat}" ${S}/><path d="M-50-30L-28-66H32L56-30Z" fill="${C.hoeSang}" ${S}/><path d="M-30-50L-36-34M-10-52V-34M12-52V-34M30-52L38-34" ${s}/><path d="M-6 0V-22H14V0" fill="${INK}" ${s}/></g>
    ${bamboo(24, 262, 150, C.la, C.laSang)}${tuft(120, 350)}${tuft(250, 340)}${tuft(50, 372)}${tuft(190, 440, C.la)}${tuft(80, 434, C.la)}`,
  ruong: () => `<rect width="300" height="460" fill="${C.bang}"/>${cloud(80, 70, 0.9, C.diep)}${cloud(238, 122, 0.7, C.diep)}
    <path d="M-10 170L60 108L112 158L180 96L310 176V230H-10Z" fill="${C.cham}" ${S}/><path d="M60 108L112 158L98 176L70 140ZM180 96L310 176H232L196 136Z" fill="${C.chamDam}"/>
    <path d="M-10 196H310V470H-10Z" fill="${C.chamSang}" ${S}/>
    ${rep(6, (r) => `<path d="M${-30 + (r % 2) * 34} ${232 + r * 42}${rep(6, () => 'q16-14 32 0t32 0')}" stroke="${C.cham}" stroke-width="4"/>`)}
    ${rep(4, (i) => `<path d="M${-10} ${262 + i * 60}C70 ${248 + i * 60} 190 ${276 + i * 60} 310 ${256 + i * 60}" stroke="${INK}" stroke-width="13"/><path d="M${-10} ${262 + i * 60}C70 ${248 + i * 60} 190 ${276 + i * 60} 310 ${256 + i * 60}" stroke="${C.la}" stroke-width="6"/>`)}
    ${rep(9, (i) => { const x = 22 + ((i * 67) % 262), y = 250 + ((i * 53) % 190); return tuft(x, y, C.laDam); })}
    <g transform="translate(246 412)"><path d="M-44 0C-40-18 40-18 44 0C38 16-38 16-44 0Z" fill="${C.la}" ${S}/><path d="M0-4C-20-16-20-40 0-56C20-40 20-16 0-4Z" fill="${C.hong}" ${S}/><path d="M0-4C-30-6-38-24-34-40C-16-36-4-22 0-4ZM0-4C30-6 38-24 34-40C16-36 4-22 0-4Z" fill="${C.hongSang}" ${S}/></g>`,
  dem: () => `<rect width="300" height="460" fill="${C.chamDam}"/><circle cx="86" cy="96" r="52" fill="${C.hoeSang}" ${S}/><path d="M60 138A46 46 0 0 0 128 72C132 118 100 150 60 138Z" fill="${C.hoe}"/>
    ${cloud(196, 82, 1, C.cham)}${cloud(120, 172, 0.72, C.cham)}
    ${rep(14, (i) => { const x = 14 + ((i * 83) % 276), y = 20 + ((i * 47) % 170); return `<path d="M${x} ${y}v7M${x - 3.5} ${y + 3.5}h7" stroke="${C.hoeSang}" stroke-width="2.600"/>`; })}
    <path d="M-10 232C50 200 100 216 150 236C210 204 260 212 310 236V470H-10Z" fill="${C.cham}" ${S}/><path d="M-10 312C70 280 140 312 310 292V470H-10Z" fill="#275a80" ${S}/><path d="M-10 398C90 372 190 410 310 380V470H-10Z" fill="${C.tim}" ${S}/>
    <g transform="translate(250 268)"><path d="M0 34C-6 0-2-30 4-60" stroke="${INK}" stroke-width="15"/><path d="M0 34C-6 0-2-30 4-60" stroke="${C.dat}" stroke-width="7"/>${[-150, -110, -60, -20, 20].map((a) => `<path d="M4-60C24-76 48-72 60-52C40-54 20-52 4-60Z" transform="rotate(${a} 4 -60)" fill="${C.laDam}" ${s}/>`).join('')}</g>
    ${rep(8, (i) => `<circle cx="${30 + ((i * 71) % 250)}" cy="${270 + ((i * 59) % 170)}" r="5" fill="${C.hoeSang}" stroke="${INK}" stroke-width="2"/>`)}`,
  rung: () => { const mist = (y, c) => `<path d="M-10 ${y}q26-24 54 0t54 0t54 0t54 0t54 0t54 0V${y + 26}q-30 16-60 0t-60 0t-60 0t-60 0t-60 0t-60 0Z" fill="${c}" ${s}/>`;
    const trunk = (x, w, c, d) => `<path d="M${x} 470C${x + 6} 320 ${x - 4} 160 ${x + 4}-10H${x + w - 4}C${x + w + 6} 160 ${x + w - 8} 320 ${x + w + 8} 470Z" fill="${c}" ${S}/><path d="M${x + w * 0.6} 470C${x + w * 0.6} 320 ${x + w * 0.5} 160 ${x + w * 0.6}-10H${x + w - 4}C${x + w + 6} 160 ${x + w - 8} 320 ${x + w + 8} 470Z" fill="${d}"/><path d="M${x + w * 0.3} 60v44M${x + w * 0.34} 200v60M${x + w * 0.24} 330v40" ${s}/>`;
    return `<rect width="300" height="460" fill="${C.la}"/>${trunk(116, 26, C.laDam, '#24592a')}${trunk(196, 22, C.laDam, '#24592a')}${mist(120, C.laSang)}${trunk(30, 42, C.dat, C.datDam)}${trunk(240, 48, C.dat, C.datDam)}${swirl(262, 250, 13, { sw: 3 })}${swirl(48, 160, 11, { sw: 3 })}${mist(196, C.diep)}
    <path d="M-10 330C70 300 170 336 310 306V470H-10Z" fill="${C.laDam}" ${S}/>${mist(352, C.giay)}<path d="M-10 412C70 392 180 424 310 398V470H-10Z" fill="#24592a" ${S}/>
    <path d="M-10-10H310V46C280 74 262 40 236 58C210 84 186 44 158 62C128 84 104 40 76 60C50 80 26 42-10 62Z" fill="${C.laDam}" ${S}/>${[[70, 424], [226, 436]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-6 0V-16H6V0" fill="${C.diep}" ${s}/><path d="M-20-14C-18-36 18-36 20-14Z" fill="${C.son}" ${S}/><circle cx="-6" cy="-22" r="3" fill="${C.diep}"/><circle cx="7" cy="-21" r="2.500" fill="${C.diep}"/></g>`).join('')}`; },
};

export function panelScene(id, line) {
  let body = SCENE[id]();
  if (line) body = body.replace(/(fill|stroke)="(#[0-9a-fA-F]{3,8})"/g, (m, a, c) => (c.toLowerCase() === INK ? m : `${a}="${C.giay}"`));
  return `<svg viewBox="0 0 300 460" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
