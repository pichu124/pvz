import { INK, C, swirl, cheek, comb } from './ink.js';
const S = `stroke="${INK}" stroke-width="4.5"`, s = `stroke="${INK}" stroke-width="3"`;
/** Khối có bóng: tô màu đậm rồi đè màu nền lệch về phía sáng, cắt gọn trong viền. */
const vol = (id, d, base, dark, dx, dy, inner = '', sw = 4.5) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${-dx} ${-dy})"/>${inner}</g><path d="${d}" stroke="${INK}" stroke-width="${sw}"/>`;
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const item = (id, layers, motion = () => ({})) => ({ id, w: 60, h: 60, anchor: [30, 30], layers, motion });
const lance = (id, layers, motion) => ({ id, w: 120, h: 40, anchor: [60, 20], layers, motion });
const at = (id, svg, pivot = [30, 30]) => ({ id, pivot, svg });
/** Chong chóng: n cánh quanh tâm 30, 30. */
const ring = (n, svg) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i} 30 30)">${svg}</g>`).join('');

const STAR = 'M30 5C32 5 33 7 34 9L39 20L51 22C55 22.5 56 26 53 29L45 37L47 49C47.5 53 44 55 41 53L30 47L19 53C16 55 12.5 53 13 49L15 37L7 29C4 26 5 22.5 9 22L21 20L26 9C27 7 28 5 30 5Z';
const POD = 'M18 20C6 28 3 43 12 51C21 58 40 58 48 51C57 42 53 28 42 20L37 26L31 20L25 26Z';
const flicker = (t, sp = 1) => ({ sx: 1 + 0.1 * Math.sin(t * 31 * sp), sy: 1 + 0.07 * Math.sin(t * 23 * sp + 1) });

export const ITEMS = [
  // Đạn ớt: đầu tròn bay sang phải, đuôi lửa phía sau.
  item('shot-ot', [
    at('tail', `<path d="M36 11C46 11 55 19 55 30C55 41 46 49 36 49C26 49 18 45 4 47C10 42 12 38 3 33C10 31 10 27 4 19C15 22 24 11 36 11Z" fill="${C.son}" ${S}/>`, [44, 30]),
    at('core', `<path d="M37 18C44 18 49 23 49 30C49 37 43 42 36 42C28 42 23 39 14 38C19 34 19 29 15 26C24 26 28 18 37 18Z" fill="${C.hoe}"/><circle cx="39" cy="29" r="7" fill="${C.hoeSang}"/>`, [44, 30]),
  ], (t) => ({ tail: flicker(t), core: flicker(t + 0.7) })),
  item('shot-ot-a', [
    at('streak', `<path d="M2 18L24 21L10 28L24 31L3 42L26 40" fill="${C.hoe}" ${s}/>`, [22, 30]),
    at('pod', `<g transform="translate(57 32) scale(0.9) translate(-57 -32)">${vol('pd', 'M18 22C30 14 46 19 57 33C43 42 28 46 18 38C12 34 12 26 18 22Z', C.son, C.sonDam, 3, 6)}<path d="M24 25C31 21 37 22 43 25" stroke="${C.hongSang}" stroke-width="3.5"/><path d="M22 19C14 20 12 25 13 30C12 36 15 41 21 41C20 36 24 34 20 30C24 27 20 23 22 19Z" fill="${C.la}" ${s}/></g>`),
  ], (t) => ({ streak: { sx: 1 + 0.22 * Math.sin(t * 40) }, pod: { r: 0.08 * Math.sin(t * 26) } })),
  item('shot-ot-b', [
    at('flame', ring(7, `<path d="M20 19C20 10 28 9 33 3C35 10 41 12 41 20Z" fill="${C.son}" ${S}/>`)),
    at('ball', `<circle cx="30" cy="30" r="17" fill="${C.son}"/>${vol('bb', disc(30, 30, 14), C.hoeSang, C.hoe, 4, 4, '', 3.5)}${swirl(30, 30, 8.5, { sw: 3.5, color: C.sonDam })}`),
  ], (t) => ({ flame: { r: t * 9, ...flicker(t) }, ball: { r: -t * 5 } })),
  item('shot-bacha', [
    at('wake', `<path d="M30 17C20 14 12 16 7 22M28 43C20 47 12 45 7 39M20 30H7" stroke="${INK}" stroke-width="9"/><path d="M30 17C20 14 12 16 7 22M28 43C20 47 12 45 7 39M20 30H7" stroke="${C.diep}" stroke-width="3.5"/>`, [36, 30]),
    at('ball', `${vol('ba', disc(37, 30, 18), C.bang, C.bangDam, 5, 5)}${swirl(37, 31, 10, { sw: 3.5, color: C.cham })}<path d="M25 25C27 20 31 17 35 17" stroke="${C.diep}" stroke-width="4"/>`, [37, 30]),
  ], (t) => ({ wake: { sx: 1 + 0.14 * Math.sin(t * 19), sy: 1 + 0.08 * Math.sin(t * 15) }, ball: { r: t * 10 } })),
  item('shot-bacha-a', [
    at('wake', `<path d="M16 18L7 12M14 42L7 48M14 30H6" stroke="${INK}" stroke-width="8"/><path d="M16 18L7 12M14 42L7 48M14 30H6" stroke="${C.diep}" stroke-width="3"/>`, [30, 30]),
    at('ice', `<path d="M10 30L24 11L42 15L57 30L42 45L24 49Z" fill="${C.bang}" ${S}/><path d="M24 11L42 15L38 30H18Z" fill="${C.diep}"/><path d="M18 30H38L42 45L24 49Z" fill="${C.bangDam}"/><path d="M42 15L57 30H38Z" fill="${C.bang}"/><path d="M57 30L42 45L38 30Z" fill="${C.chamSang}"/><path d="M24 12L18 30L24 48M42 16L38 30L42 44M18 30H56" stroke="${C.cham}" stroke-width="2.5"/><path d="M10 30L24 11L42 15L57 30L42 45L24 49Z" ${S}/>`),
  ], (t) => ({ wake: { sx: 1 + 0.16 * Math.sin(t * 21) }, ice: { sy: 1 + 0.08 * Math.sin(t * 17), r: 0.06 * Math.sin(t * 13) } })),

  // Lao tre vót xéo, mũi ở bên phải.
  lance('lance-tre', [
    at('leaf', `<path d="M22 19C14 8 8 6 2 7C4 14 10 20 22 21ZM22 21C14 32 9 34 3 34C4 27 11 21 22 19Z" fill="${C.la}" ${s}/>`, [22, 20]),
    at('pole', `${vol('po', 'M15 12H80C94 12 106 19 116 28C104 29 94 28 84 28H15C12 25 12 15 15 12Z', C.laSang, C.la, 0, 7, '', 4)}<path d="M78 12C92 11 106 18 115 27C100 28 84 24 78 12Z" fill="${C.diep}" stroke="${INK}" stroke-width="3.5"/><path d="M89 17C96 18 101 20 105 23" stroke="${C.hoeDam}" stroke-width="3"/><path d="M36 12V28M60 12V28" stroke="${INK}" stroke-width="7.5"/><path d="M36 14V26M60 14V26" stroke="${C.laDam}" stroke-width="3"/><path d="M20 17H29M43 17H53" stroke="${C.diep}" stroke-width="3"/>`, [60, 20]),
  ], (t) => ({ leaf: { r: 0.25 * Math.sin(t * 30), sy: 1 + 0.2 * Math.sin(t * 24) }, pole: { r: 0.012 * Math.sin(t * 50) } })),
  lance('lance-tre-a', [
    at('band', `<path d="M24 20C16 10 9 5 2 4C5 9 5 13 3 20C5 27 5 31 2 36C9 35 16 30 24 20Z" fill="${C.son}" ${s}/>`, [22, 20]),
    at('pole', `${vol('pg', 'M18 9H80V31H18C14 27 14 13 18 9Z', C.hoe, C.hoeDam, 0, 8, '', 4)}<path d="M42 9V31" stroke="${INK}" stroke-width="7.5"/><path d="M42 11V29" stroke="${C.dat}" stroke-width="3"/><path d="M22 15H33M50 15H60" stroke="${C.diep}" stroke-width="3.5"/>${vol('tp', 'M76 4L117 20L76 36C81 26 81 14 76 4Z', C.diep, C.chamSang, 0, 14, '', 4)}<path d="M64 7H77V33H64Z" fill="${C.son}" ${s}/><path d="M71 11V29" stroke="${C.sonSang}" stroke-width="3"/>`, [60, 20]),
  ], (t) => ({ band: { sy: 1 + 0.2 * Math.sin(t * 27), sx: 1 + 0.12 * Math.sin(t * 21) }, pole: { r: 0.012 * Math.sin(t * 50) } })),

  // Đồ ném: phần vẽ sân tự xoay theo cung bay, ở đây chỉ rung rinh.
  item('lob-mit', [at('all', `<g transform="rotate(18 30 32)"><ellipse cx="30" cy="16" rx="10.5" ry="12" fill="${C.dat}" ${S}/><path d="M25 14C26 10 28 8 30 8" stroke="${C.datSang}" stroke-width="4"/>${vol('mi', POD, C.hoe, C.hoeDam, 6, 5)}<path d="M25 32C22 37 22 43 24 48M36 32C39 37 39 43 37 48" stroke="${C.hoeDam}" stroke-width="3.5"/><path d="M13 40C12 36 13 32 16 29" stroke="${C.diep}" stroke-width="4"/></g>`)]),
  item('lob-mit-b', [
    at('all', `<ellipse cx="30" cy="14" rx="10.5" ry="11" fill="${C.dat}" ${S}/><path d="M25 12C26 8 28 6 30 6" stroke="${C.datSang}" stroke-width="4"/>${vol('mm', POD, C.hoeDam, '#a86a10', 6, 5)}`),
    at('drip', `<path d="M15 22C22 17 38 17 45 22C54 29 54 38 53 46C52 51 47 51 46 46C45 40 41 39 40 45V52C39 58 32 58 31 52V43C30 38 26 38 25 43C24 49 18 49 17 43C16 39 12 40 11 44C8 47 5 44 6 38C7 31 10 26 15 22Z" fill="${C.hoeSang}" ${S}/><path d="M14 32C15 28 18 26 22 25" stroke="${C.diep}" stroke-width="4.5"/><circle cx="41" cy="31" r="3" fill="${C.hoe}"/>`, [30, 22]),
  ], (t) => ({ drip: { sy: 1 + 0.12 * Math.sin(t * 14) } })),
  item('lob-dua', [at('all', `${vol('du', disc(30, 30, 25), C.dat, C.datDam, 7, 7, `${comb(30, 30, 24, 0.2, 2.2, 6, 8, { color: INK, sw: 2.6 })}`)}<path d="M12 28C13 20 18 14 25 12" stroke="${C.datSang}" stroke-width="5"/><circle cx="24" cy="27" r="4" fill="${INK}"/><circle cx="38" cy="25" r="4" fill="${INK}"/><ellipse cx="32" cy="37" rx="4" ry="5" fill="${INK}"/><path d="M28 7L31 3L34 7L38 5" ${s}/>`)]),
  item('lob-dua-a', [
    at('drops', `<circle cx="7" cy="14" r="4" fill="${C.diep}" ${s}/><circle cx="53" cy="12" r="5" fill="${C.diep}" ${s}/><circle cx="51" cy="51" r="3.5" fill="${C.diep}" ${s}/>`),
    at('all', `${vol('ds', disc(30, 31, 24), C.dat, C.datDam, 5, 5)}<path d="M13 32C10 18 22 11 32 12C44 13 50 24 48 34C47 40 42 38 40 42C38 48 32 46 30 42C27 38 24 46 19 43C15 40 14 37 13 32Z" fill="${C.diep}" ${s}/><path d="M22 29C22 21 32 18 38 23C42 28 38 35 31 34C25 33 22 33 22 29Z" fill="${C.giay}" ${s}/><path d="M27 27C29 24 32 24 34 25" stroke="${C.diep}" stroke-width="3"/>`),
  ], (t) => ({ drops: { r: -0.12 + 0.12 * Math.sin(t * 8), sx: 1 + 0.08 * Math.sin(t * 12), sy: 1 + 0.08 * Math.sin(t * 12) } })),
  // Nước hôi bay sang trái, màu tím để không lẫn với nền cỏ và đạn của cây.
  item('spit-boxit', [
    at('tail', `<path d="M36 14L52 10L43 20L58 25L46 32L56 43L42 41L44 51L30 47Z" fill="${C.timSang}" ${s}/><circle cx="54" cy="16" r="3" fill="${C.laSang}" ${s}/>`, [30, 30]),
    at('blob', `${vol('bl', 'M38 14C45 20 47 36 40 44C32 51 18 51 10 43C2 35 3 24 10 16C18 9 30 8 38 14Z', C.tim, C.timDam, 5, 6)}<path d="M12 28C13 22 17 18 22 16" stroke="${C.timSang}" stroke-width="4.5"/><circle cx="29" cy="24" r="6.5" fill="${C.laSang}" ${s}/><circle cx="19" cy="36" r="4.5" fill="${C.laSang}" ${s}/><circle cx="33" cy="38" r="2.5" fill="${C.laSang}"/>`, [28, 30]),
  ], (t) => ({ blob: { sx: 1 + 0.08 * Math.sin(t * 20), sy: 1 - 0.08 * Math.sin(t * 20) }, tail: { sx: 1 + 0.2 * Math.sin(t * 20 - 1), r: 0.1 * Math.sin(t * 13) } })),

  item('sun', [
    at('rays', ring(8, `<path d="M21 15L30 3.5L39 15Z" fill="${C.hoe}" ${s}/>`)),
    at('face', `${vol('sf', disc(30, 30, 18), C.hoeSang, C.hoe, 4, 4)}<path d="M17 26C18 21 22 18 26 17" stroke="${C.diep}" stroke-width="3.5"/><path d="M21 30Q24 26 27 30M34 30Q37 26 40 30" ${s}/><path d="M26 35C27 40 34 40 35 35Z" fill="${C.son}" stroke="${INK}" stroke-width="2.5"/>${cheek(20, 35, 3, C.sonSang)}${cheek(41, 35, 3, C.sonSang)}`),
  ], (t) => ({ rays: { r: t * 0.8, sx: 1 + 0.04 * Math.sin(t * 5), sy: 1 + 0.04 * Math.sin(t * 5) }, face: { sx: 1 + 0.03 * Math.sin(t * 3), sy: 1 - 0.03 * Math.sin(t * 3) } })),
  // Đồng xu lỗ vuông: đứng yên, lâu lâu lật một vòng.
  item('coin', [at('all', `<clipPath id="cn"><path d="${disc(30, 30, 25)}M22 22H38V38H22Z"/></clipPath><g clip-path="url(#cn)"><circle cx="30" cy="30" r="25" fill="${C.hoeDam}"/><circle cx="26" cy="26" r="25" fill="${C.hoe}"/><circle cx="30" cy="30" r="18.5" stroke="${C.hoeDam}" stroke-width="3"/></g><path d="${disc(30, 30, 25)}M22 22H38V38H22Z" ${S}/><path d="M13 24C15 18 19 14 24 12" stroke="${C.diep}" stroke-width="4"/><path d="M30 12V16M48 30H44M30 48V44M12 30H16" stroke="${INK}" stroke-width="3.5"/>`)], (t) => { const e = (t * 0.4) % 1; return { all: { sx: e < 0.75 ? 1 : Math.max(0.1, Math.abs(Math.cos((e - 0.75) * 12.57))) } }; }),
  item('seedbag', [
    at('sprout', `<path d="M30 18V11M30 11C24 11 20 9 18 4C25 2 30 5 30 11C30 5 35 2 42 4C40 9 36 11 30 11Z" fill="${C.laSang}" ${s}/>`, [30, 18]),
    at('bag', `${vol('sb', 'M20 20C8 28 3 42 9 51C14 58 46 58 51 51C57 42 52 28 40 20Z', C.giay, C.datSang, 7, 5)}<path d="M18 13L24 16L30 13L36 16L42 13L40 22H20Z" fill="${C.giay}" ${s}/><path d="M18 21C25 25 35 25 42 21" stroke="${INK}" stroke-width="8"/><path d="M18 21C25 25 35 25 42 21" stroke="${C.son}" stroke-width="3.5"/><path d="M30 34C22 36 20 44 26 50C34 50 38 42 34 32C33 33 32 34 30 34Z" fill="${C.la}" ${s}/><path d="M26 49C28 44 30 40 32 37" ${s}/>`, [30, 54]),
  ], (t) => ({ bag: { sy: 1 + 0.03 * Math.sin(t * 3), sx: 1 - 0.02 * Math.sin(t * 3) }, sprout: { r: 0.12 * Math.sin(t * 3 - 0.8) } })),
  // Vũng nhựa mít nằm bẹp dưới đất.
  item('sap', [
    at('pool', `${vol('sp', 'M5 32C3 24 13 22 19 21C25 15 37 16 42 21C50 20 58 25 55 32C57 39 48 42 41 41C35 46 24 45 19 41C11 42 4 39 5 32Z', C.hoe, C.hoeDam, 2, 6)}<path d="M13 29C17 26 21 25 26 24" stroke="${C.diep}" stroke-width="3.5"/><path d="M25 37C29 38 34 38 38 36" stroke="${C.hoeSang}" stroke-width="3"/>`),
    at('bub', `<circle cx="39" cy="28" r="5" fill="${C.hoeSang}" ${s}/><circle cx="37.5" cy="26.5" r="1.4" fill="${C.diep}"/>`, [39, 32]),
  ], (t) => { const b = (t * 0.6) % 1; return { pool: { sx: 1 + 0.02 * Math.sin(t * 2), sy: 1 - 0.03 * Math.sin(t * 2) }, bub: { sx: 0.3 + 0.8 * b, sy: 0.3 + 0.8 * b, o: b > 0.9 ? 0 : 1 } }; }),

  item('icon-shovel', [at('all', `<g transform="translate(29 31) rotate(45) scale(0.89) translate(-30 -32)"><path d="M30 1V34" stroke="${INK}" stroke-width="12"/><path d="M30 2V34" stroke="${C.datSang}" stroke-width="4"/><path d="M22 0H38" stroke="${INK}" stroke-width="10"/><path d="M22 0H38" stroke="${C.dat}" stroke-width="3"/>${vol('sh', 'M17 32H43C45 46 40 57 30 63C20 57 15 46 17 32Z', C.chamSang, C.cham, 6, 0)}<path d="M23 38C23 43 24 47 26 50" stroke="${C.diep}" stroke-width="3.5"/><path d="M25 29H35V34H25Z" fill="${C.son}" ${s}/></g>`)]),
  item('icon-water', [
    at('can', `<path d="M44 26C58 24 58 46 44 46" stroke="${INK}" stroke-width="10"/><path d="M44 26C58 24 58 46 44 46" stroke="${C.chamSang}" stroke-width="3"/><path d="M24 42L10 24" stroke="${INK}" stroke-width="13"/><path d="M24 42L11 25" stroke="${C.chamSang}" stroke-width="5"/><path d="M3 24L17 14L20 19L7 29Z" fill="${C.hoe}" ${s}/>${vol('ca', 'M22 22H46L49 52C49 56 20 56 20 52Z', C.chamSang, C.cham, 7, 0, `<path d="M16 44H54" stroke="${C.hoe}" stroke-width="5"/>`)}<path d="M20 22C24 12 44 12 48 22Z" fill="${C.cham}" ${S}/><path d="M27 28V38" stroke="${C.diep}" stroke-width="3.5"/>`),
    at('drops', `<path d="M5 34C1 40 3 44 6 44C9 44 11 40 5 34ZM12 42C8 48 10 52 13 52C16 52 18 48 12 42Z" fill="${C.bang}" stroke="${INK}" stroke-width="2.5"/>`, [9, 40]),
  ]),
  item('star', [at('all', `${vol('st', STAR, C.hoe, C.hoeDam, 4, 5)}<path d="M24 22L28 14M14 27L20 26" stroke="${C.diep}" stroke-width="4"/>`)]),
  // Khóm phóng: trái khóm con xoay tít, bay đi rồi quay về.
  ...['', '-a', '-b'].map((v) => item(`lance-khom${v}`, [
    at('all', `${v === '-a' ? `<path d="M4 40C2 20 14 6 32 4M56 20C58 40 46 54 28 56" stroke="${INK}" stroke-width="8"/><path d="M4 40C2 20 14 6 32 4M56 20C58 40 46 54 28 56" stroke="${C.hoeSang}" stroke-width="3.5"/>` : ''}<path d="M22 18L14 5L25 10L30 1L35 10L46 5L38 18Z" fill="${C.la}" ${s}/>${vol(`kp${v}`, 'M30 15C43 15 49 24 49 35C49 48 41 56 30 56C19 56 11 48 11 35C11 24 17 15 30 15Z', C.hoe, C.hoeDam, 4, 4, `<path d="M8 26L38 58M20 16L52 48M52 24L20 58M38 14L8 44" stroke="${C.hoeDam}" stroke-width="2.6"/><path d="M18 30C19 25 22 22 26 21" stroke="${C.diep}" stroke-width="4"/>`)}${v === '-b' ? `<path d="M13 27L16 38L24 33L30 41L36 33L44 38L47 27C36 22 24 22 13 27Z" fill="${C.son}" ${s}/>` : ''}`),
  ])),
  // Ghe chợ nổi: nhìn hơi từ trên xuống, mũi ghe vẽ mắt.
  { id: 'ghe', w: 150, h: 70, anchor: [75, 24], motion: () => ({}), layers: [{ id: 'all', pivot: [75, 24], svg: `${vol('ghe', 'M5 14C22 22 40 25 75 25C110 25 128 22 145 14C143 32 128 48 108 52H42C22 48 7 32 5 14Z', C.dat, C.datDam, 0, 9, `<path d="M10 30C40 40 110 40 140 30" stroke="${C.datDam}" stroke-width="3.5"/><path d="M44 46H106" stroke="${C.sonDam}" stroke-width="6"/>`)}<path d="M5 14C24 4 46 1 75 1C104 1 126 4 145 14C126 23 104 28 75 28C46 28 24 23 5 14Z" fill="${C.datSang}" ${S}/><path d="M24 14C40 7 56 6 75 6C94 6 110 7 126 14C110 20 94 22 75 22C56 22 40 20 24 14Z" fill="${C.dat}"/><path d="M48 8V20M66 6V22M84 6V22M102 8V20" stroke="${C.datDam}" stroke-width="3"/><ellipse cx="25" cy="31" rx="7" ry="5.5" fill="${C.diep}" ${s}/><circle cx="24" cy="31" r="2.6" fill="${INK}"/><ellipse cx="125" cy="31" rx="7" ry="5.5" fill="${C.diep}" ${s}/><circle cx="126" cy="31" r="2.6" fill="${INK}"/>` }] },
  // Tết: bao lì xì, dây pháo treo cây nêu và cây nêu trơ lại sau khi nổ.
  item('lixi', [
    at('all', `<g transform="rotate(-8 30 30)">${vol('lx', 'M13 6H47C49 6 50 7 50 9V52C50 54 49 55 47 55H13C11 55 10 54 10 52V9C10 7 11 6 13 6Z', C.son, C.sonDam, 4, 5)}<path d="M11 9L30 24L49 9" fill="${C.sonSang}" ${s}/><circle cx="30" cy="35" r="11" fill="${C.hoeSang}" ${s}/><path d="M26 31H34V39H26Z" fill="${C.son}" stroke="${INK}" stroke-width="2.5"/><path d="M15 48H45" stroke="${C.hoe}" stroke-width="3"/></g>`),
  ], (t) => ({ all: { r: 0.09 * Math.sin(t * 3.2), sy: 1 + 0.03 * Math.sin(t * 5) } })),
  ...[true, false].map((full) => ({ id: full ? 'day-phao' : 'neu', w: 60, h: 130, anchor: [30, 122], layers: [
    { id: 'pole', pivot: [22, 122], svg: `<path d="M20 122C20 80 19 40 24 14C27 6 36 5 41 12" stroke="${INK}" stroke-width="9"/><path d="M20 121C20 80 19 40 24 14C27 6 36 5 41 12" stroke="${C.laSang}" stroke-width="4"/><path d="M15 88H24M15 56H24" stroke="${INK}" stroke-width="3"/><path d="M12 122C16 114 26 114 30 122Z" fill="${C.dat}" ${s}/>` },
    { id: 'rope', pivot: [41, 12], svg: full ? `<path d="M41 12V104" stroke="${INK}" stroke-width="3"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M39 ${22 + i * 13}L26 ${28 + i * 13}L29 ${36 + i * 13}L41 ${30 + i * 13}Z" fill="${i % 2 ? C.sonSang : C.son}" ${s}/><path d="M43 ${22 + i * 13}L56 ${28 + i * 13}L53 ${36 + i * 13}L41 ${30 + i * 13}Z" fill="${C.son}" ${s}/>`).join('')}<path d="M41 104L36 116M41 104L46 116" stroke="${C.hoe}" stroke-width="3.5"/><circle cx="41" cy="15" r="5.5" fill="${C.hoeSang}" ${s}/>` : `<path d="M41 12V38" stroke="${INK}" stroke-width="3"/><path d="M37 32L45 34L41 42Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="2.5"/>` },
  ], motion: (t, q = {}) => ({ rope: { r: 0.06 * Math.sin(t * 1.9 + (q.seed || 0) * 6) } }) })),
  // Trung Thu: đèn kéo quân (bóng ngựa chạy vòng trong lòng đèn) và con lân. Mùa hè: con diều sáo.
  { id: 'den-keo', w: 110, h: 140, anchor: [55, 130], layers: [
    at('leg', `<path d="M26 128L34 104M84 128L76 104M55 126V104" stroke="${INK}" stroke-width="10"/><path d="M26 128L34 104M84 128L76 104M55 126V104" stroke="${C.dat}" stroke-width="4"/>`, [55, 130]),
    at('lamp', `<path d="M24 50H86V108H24Z" fill="${C.hoeSang}" ${S}/>`, [55, 80]),
    at('horse', `<path d="M36 92C38 82 46 80 54 81C58 74 62 72 67 74L72 80L66 82C66 86 65 88 63 90L66 99H61L57 92L47 92L42 99H37Z" fill="${C.thanDam}"/>`, [55, 88]),
    at('frame', `<path d="M24 50H86V108H24ZM45 50V108M65 50V108" ${S}/><path d="M18 108H92V116H18Z" fill="${C.son}" ${S}/><path d="M14 50C24 42 34 32 38 20H72C76 32 86 42 96 50Z" fill="${C.son}" ${S}/><path d="M60 20H72C76 32 86 42 96 50H76C70 42 63 32 60 20Z" fill="${C.sonDam}"/><path d="M14 50C24 42 34 32 38 20H72C76 32 86 42 96 50Z" ${S}/><path d="M46 20L50 8H60L64 20Z" fill="${C.hoe}" ${s}/><path d="M16 52V64M94 52V64" stroke="${C.hoe}" stroke-width="5"/>`, [55, 80]),
  ], motion: (t) => ({ horse: { dx: 15 * Math.sin(t * 1.8), sx: Math.cos(t * 1.8) >= 0 ? 1 : -1, dy: -2 * Math.abs(Math.sin(t * 7)) }, lamp: { o: 0.9 + 0.1 * Math.sin(t * 9) } }) },
  { id: 'lan', w: 200, h: 140, anchor: [96, 130], layers: [
    at('l2', `<path d="M36 96V120H54V96M74 98V120H92V98" fill="${C.son}" ${S}/><path d="M34 116H56V126H34ZM72 116H94V126H72Z" fill="${C.hoe}" ${S}/>`, [62, 98]),
    at('tail', `<path d="M24 74C8 72 2 58 10 46C14 54 20 56 28 58Z" fill="${C.hoe}" ${S}/>`, [26, 70]),
    at('body', `${vol('lanb', 'M18 104C14 74 34 60 66 58C98 56 122 64 126 84L124 108C112 100 104 112 92 104C80 112 70 102 58 108C44 100 30 112 18 104Z', C.son, C.sonDam, 5, 7)}<path d="M34 82C42 70 58 70 64 82M66 80C74 68 90 68 98 80" stroke="${C.hoe}" stroke-width="6"/><path d="M20 98C32 104 44 94 58 101C70 95 80 104 92 97C104 104 112 94 124 100" stroke="${C.diep}" stroke-width="5"/>`, [70, 104]),
    at('l1', `<path d="M112 98V120H130V98" fill="${C.sonSang}" ${S}/><path d="M110 116H132V126H110Z" fill="${C.hoe}" ${S}/>`, [120, 98]),
    { id: 'jaw', parent: 'head', pivot: [128, 88], svg: `<path d="M112 86C120 108 160 112 184 96L182 82Z" fill="${C.hoe}" ${S}/><path d="M122 89C134 100 158 102 174 93L172 84Z" fill="${C.sonDam}"/>` },
    at('head', `${vol('lanh', 'M98 66C94 38 116 20 146 22C176 22 194 42 192 66C190 82 178 88 160 88C138 92 102 90 98 66Z', C.son, C.sonDam, 5, 6)}<path d="M132 24C134 8 142 2 150 2C148 10 152 16 158 24Z" fill="${C.hoe}" ${S}/><path d="M108 60C104 44 88 40 82 46C88 50 88 58 94 66ZM106 72C96 66 84 70 82 78C90 78 94 84 104 84Z" fill="${C.hoe}" ${S}/><circle cx="134" cy="50" r="14" fill="${C.diep}" ${S}/><circle cx="168" cy="50" r="13" fill="${C.diep}" ${S}/><circle cx="138" cy="51" r="6.5" fill="${INK}"/><circle cx="171" cy="51" r="6" fill="${INK}"/><path d="M118 34C126 28 138 29 146 35M156 35C164 29 174 29 182 35" stroke="${C.hoe}" stroke-width="7"/><path d="M144 66H164L158 76H150Z" fill="${C.hoe}" ${s}/><path d="M106 80C130 90 170 90 190 74" stroke="${C.diep}" stroke-width="6"/>`, [118, 84]),
  ], motion: (t) => { const p = t * 9, g = Math.sin(p); return { head: { r: 0.12 * Math.sin(t * 6), dy: -9 * Math.abs(g), dx: 4 * g }, jaw: { r: 0.22 * Math.max(0, Math.sin(p * 1.5)) }, body: { dy: -5 * Math.abs(g), sy: 1 + 0.05 * g }, tail: { r: 0.3 * Math.sin(p), dy: -5 * Math.abs(g) }, l1: { r: 0.35 * g, dy: -6 * Math.max(0, g) }, l2: { r: -0.25 * g, dy: -6 * Math.max(0, -g) } }; } },
  { id: 'dieu', w: 140, h: 100, anchor: [70, 60], layers: [
    at('tailR', `<path d="M76 66C84 76 76 84 84 96" stroke="${INK}" stroke-width="8"/><path d="M76 66C84 76 76 84 84 96" stroke="${C.son}" stroke-width="3.5"/><path d="M64 66C56 76 64 84 56 96" stroke="${INK}" stroke-width="8"/><path d="M64 66C56 76 64 84 56 96" stroke="${C.hoe}" stroke-width="3.5"/>`, [70, 64]),
    at('wing', `${vol('dw', 'M70 34C44 34 20 22 4 6C6 36 28 58 60 60H80C112 58 134 36 136 6C120 22 96 34 70 34Z', C.hoeSang, C.hoe, 3, 5)}<path d="M22 24C30 38 44 48 60 50M118 24C110 38 96 48 80 50" stroke="${C.son}" stroke-width="6"/>`, [70, 46]),
    at('mid', `<path d="M70 18L86 48L70 74L54 48Z" fill="${C.son}" ${S}/><path d="M70 18L86 48L70 74Z" fill="${C.sonDam}"/><path d="M70 18L86 48L70 74L54 48Z" ${S}/>${swirl(70, 47, 9, { color: C.hoeSang, sw: 3 })}<path d="M50 14C62 8 78 8 90 14" stroke="${INK}" stroke-width="8"/><path d="M50 14C62 8 78 8 90 14" stroke="${C.laSang}" stroke-width="3.5"/>`, [70, 46]),
  ], motion: (t) => ({ wing: { sy: 1 + 0.08 * Math.sin(t * 5) }, tailR: { r: 0.18 * Math.sin(t * 6), dx: 3 * Math.sin(t * 4) } }) },
  // Vết nứt phủ lên vỏ, càng hoặc cây sắp gãy.
  item('crack', [at('all', `<path d="M31 6L38 19L29 28L39 36L32 45L37 58M38 19L51 15M29 28L13 24M39 36L54 42M32 45L19 52" stroke="${C.giay}" stroke-width="3"/><path d="M28 4L35 17L26 26L36 34L29 43L34 56M35 17L48 13M26 26L10 22M36 34L51 40M29 43L16 50" stroke="${INK}" stroke-width="4"/><path d="M31 15L38 17L33 22ZM30 31L38 33L33 38Z" fill="${INK}"/>`)]),
];
