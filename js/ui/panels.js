// Năm bức tranh phong cảnh cho bản đồ. Khung 300 × 460, cắt giữa. line = bức chưa lên màu.
// Bố cục đồ vật (nhà ngói, đàn gà, bù nhìn, chú Cuội, cú, đèn ông sao, nhà sàn, hổ) do Gemini phác, đã chỉnh nét
// và dời khỏi các nút màn ở (81,409) (207,354) (90,285) (201,220) (132,133).
import { INK, C, swirl, comb } from '../art/ink.js';
const S = `stroke="${INK}" stroke-width="4"`, s = `stroke="${INK}" stroke-width="2.6"`;
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const at = (x, y, k, body, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''} scale(${k})">${body}</g>`;
const tuft = (x, y, c = C.laDam) => `<path d="M${x} ${y}l-6-12M${x} ${y}l0-15M${x} ${y}l7-11" stroke="${c}" stroke-width="3.5"/>`;
const cloud = (x, y, k, c) => at(x, y, k, `<path d="M-46 14C-62 14-62-8-44-8C-42-26-14-30-8-14C6-26 28-14 24 0C42-4 48 14 32 14Z" fill="${c}" ${S}/>${swirl(-26, 0, 9, { sw: 2.8 })}${swirl(8, 2, 8, { sw: 2.8 })}`);
/** Vạch răng lược dọc theo sườn đồi: [x, y] là chân vạch. */
const teeth = (pts, c = INK, w = 2.6) => `<path d="${pts.map(([x, y]) => `M${x} ${y}l4-11`).join('')}" stroke="${c}" stroke-width="${w}"/>`;
const post = (d, c, w = 6) => `<path d="${d}" stroke="${INK}" stroke-width="${w + 6}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;

const house = `<path d="M-60 0H62V13H-60Z" fill="${C.datSang}" ${S}/><path d="M-40 13V1M-14 13V1M14 13V1M40 13V1" ${s}/>
  <path d="M-46 0V-30H48V0Z" fill="${C.diep}" ${S}/><path d="M-11 0V-24H13V0Z" fill="${C.datDam}" ${s}/><path d="M1 0V-24" ${s}/><path d="M-37-6V-22H-20V-6ZM22-6V-22H39V-6Z" fill="${C.hoe}" ${s}/><path d="M-28-22V-6M30-22V-6" ${s}/>
  <path d="M-62-26L-42-56H44L64-26C50-31 40-29 32-26C22-31 10-29 1-26C-8-31-20-29-30-26C-40-31-50-31-62-26Z" fill="${C.son}" ${S}/><path d="M-42-56H44" stroke="${INK}" stroke-width="10"/><path d="M-41-56H43" stroke="${C.hoeSang}" stroke-width="3.5"/>
  <path d="M-34-48L-42-34M-18-48L-22-34M-2-48V-33M16-48L20-34M34-48L42-34" stroke="${C.sonDam}" stroke-width="4"/>
  <path d="M-60-2C-72-2-76 6-74 14C-72 21-54 21-52 14C-50 6-52-2-60-2Z" fill="${C.hoeDam}" ${S}/><ellipse cx="-62.5" cy="-1" rx="8" ry="3" fill="${C.datDam}" ${s}/>`;
const palm = (H) => `${post(`M0 0C-5-${H * 0.4} 5-${H * 0.7} 2-${H}`, C.datSang, 6)}<path d="${rep(Math.floor(H / 17), (i) => `M-5-${12 + i * 17}h10`)}" ${s}/>
  <g fill="${C.la}" ${s}>${[[-172, 1], [-140, 0.95], [-96, 0.8], [-44, 0.95], [-8, 1]].map(([a, k]) => `<path d="M0 0C14-14 36-14 50 0C34-2 18 2 0 0Z" transform="translate(2 -${H}) rotate(${a}) scale(${k})"/>`).join('')}</g>
  <g fill="${C.hoe}" ${s}><circle cx="-5" cy="-${H - 9}" r="5"/><circle cx="8" cy="-${H - 9}" r="5"/><circle cx="2" cy="-${H - 15}" r="5"/></g>`;
const hen = `<path d="M-5 14V25M7 14V25M-9 25H-1M3 25H11" ${s}/><path d="M-27-8C-24 14 0 20 14 14C28 8 30-8 40-22C28-22 22-14 12-12C2-10-6-14-9-22C-11-32-27-32-28-19C-29-15-28-12-27-8Z" fill="${C.diep}" ${S}/><path d="M22-14C30-18 34-26 34-34C42-30 44-20 38-10" fill="${C.son}" ${s}/>
  <path d="M-26-28C-29-37-22-37-21-32C-20-40-13-38-14-31C-10-36-6-31-10-26Z" fill="${C.son}" ${s}/><path d="M-28-20L-38-16L-27-13Z" fill="${C.hoe}" ${s}/><path d="M-25-12C-25-6-21-6-20-11Z" fill="${C.son}" ${s}/><circle cx="-20" cy="-21" r="2.4" fill="${INK}"/>${swirl(6, 1, 8, { sw: 2.6 })}`;
const chick = `<path d="M-2 7V12M3 7V12" ${s}/><circle r="8" fill="${C.hoeSang}" ${s}/><path d="M-7-3L-13-1L-7 2Z" fill="${C.son}" ${s}/><circle cx="-3" cy="-2.5" r="1.5" fill="${INK}"/><path d="M2 2C5 3 7 1 7-2" ${s}/>`;
const fence = (n) => `<path d="M-4 9H${n * 15}M-4 21H${n * 15}" stroke="${INK}" stroke-width="7"/><path d="M-4 9H${n * 15}M-4 21H${n * 15}" stroke="${C.hoeDam}" stroke-width="2.6"/>${rep(n, (i) => `<path d="M${i * 15} 31V3L${i * 15 + 4}-3L${i * 15 + 8} 3V31Z" fill="${C.hoeSang}" ${s}/>`)}`;
const banana = `${post('M0 0C-3-16 2-28 0-44', C.laSang, 9)}<path d="M0-42C-22-66-46-58-54-34C-36-44-18-44 0-42Z" fill="${C.la}" ${S}/><path d="M0-42C-18-74-8-92 6-98C16-78 12-58 0-42Z" fill="${C.laSang}" ${S}/><path d="M0-42C20-68 44-62 52-40C34-48 18-46 0-42Z" fill="${C.la}" ${S}/><path d="M0-42C-14-40-24-28-22-14C-10-20-2-30 0-42Z" fill="${C.laDam}" ${S}/><path d="M-44-44L-14-44M2-88L2-54M42-50L14-45" ${s}/><path d="M6-30C16-28 18-16 12-8C6-14 4-22 6-30Z" fill="${C.sonDam}" ${s}/>`;
const mum = (x, y, k, c, m = C.hoe) => at(x, y, k, `${rep(8, (i) => `<ellipse cx="0" cy="-9" rx="4.5" ry="7" transform="rotate(${i * 45})" fill="${c}" ${s}/>`)}<circle r="5" fill="${m}" ${s}/>`);

const stork = `<path d="M-30 2C-18-10-8-8 0 0C8-8 18-10 30 2C20 0 12 2 6 8C2 12-4 12-7 8C-12 2-20 0-30 2Z" fill="${C.diep}" ${s}/><path d="M-6 9L-20 12" stroke="${INK}" stroke-width="5"/><path d="M-6 9L-20 12" stroke="${C.hoe}" stroke-width="2"/>`;
const buffalo = `<path d="M-40 6C-40-16-14-20 2-15C14-22 32-18 32 2V6Z" fill="${C.thanSang}" ${S}/><path d="M-26-4C-18-10-8-11 0-9" ${s}/><path d="M28 8C18 2 18-14 30-18C44-20 54-12 54 0C54 8 48 12 42 12C36 12 32 11 28 8Z" fill="${C.than}" ${S}/><path d="M24-14C10-22 10-36 22-40C20-30 26-24 34-20ZM46-18C60-22 64-34 56-42C54-32 48-26 40-22Z" fill="${C.giay}" ${s}/><circle cx="36" cy="-6" r="2.6" fill="${C.diep}"/><circle cx="48" cy="-5" r="2.6" fill="${C.diep}"/><ellipse cx="43" cy="5" rx="7" ry="4" fill="${C.giay}" ${s}/>
  <path d="M-52 8q8-6 16 0t16 0t16 0t16 0t16 0t16 0t16 0" stroke="${INK}" stroke-width="6"/><path d="M-52 8q8-6 16 0t16 0t16 0t16 0t16 0t16 0t16 0" stroke="${C.diep}" stroke-width="2.4"/>`;
const scare = `${post('M0 34V-20M-26-2H26', C.dat, 4)}<path d="M-16-12H16L20 16C8 22-8 22-20 16Z" fill="${C.son}" ${S}/><path d="M0-12V18M-9 0H-5M5 0H9" ${s}/><path d="M-26-7L-34-10M-26-2H-35M-26 3L-33 7M26-7L34-10M26-2H35M26 3L33 7" stroke="${C.hoeDam}" stroke-width="3.5"/><circle cy="-22" r="10" fill="${C.giay}" ${S}/><path d="M-4-22V-20M4-22V-20M-3-16Q0-14 3-16" ${s}/><path d="M-22-25C-10-32-4-40 0-44C4-40 10-32 22-25Z" fill="${C.hoeSang}" ${S}/>`;
const hut = `<path d="M-22 0V24M22 0V24" ${S}/><path d="M-24-22H24V4H-24Z" fill="${C.datSang}" ${S}/><path d="M-6 4V-14H10V4Z" fill="${C.datDam}" ${s}/><path d="M-38-18L-14-46H14L38-18C28-23 20-22 12-18C4-23-6-22-12-18C-20-23-30-23-38-18Z" fill="${C.hoe}" ${S}/><path d="M-16-38L-24-27M0-40V-26M16-38L24-27" ${s}/>`;
const duck = `<path d="M-18 4C-16-6-4-6 2-4C0-14 6-20 13-18C20-16 20-6 14-2C18 6 8 12-2 12C-12 12-18 10-18 4Z" fill="${C.diep}" ${S}/><path d="M19-12L30-9L19-6Z" fill="${C.hoe}" ${s}/><circle cx="12" cy="-11" r="2" fill="${INK}"/><path d="M-9 3C-4 8 2 7 5 3" ${s}/>`;
const lotus = `<path d="M-44 0C-40-18 40-18 44 0C38 16-38 16-44 0Z" fill="${C.la}" ${S}/><path d="M0-4C-20-16-20-40 0-56C20-40 20-16 0-4Z" fill="${C.hong}" ${S}/><path d="M0-4C-30-6-38-24-34-40C-16-36-4-22 0-4ZM0-4C30-6 38-24 34-40C16-36 4-22 0-4Z" fill="${C.hongSang}" ${S}/>`;
const reed = `<path d="M0 0C-2-24-4-40-10-56M10 0C10-30 12-46 14-66M20 0C22-20 26-36 34-48" stroke="${INK}" stroke-width="7"/><path d="M0 0C-2-24-4-40-10-56M10 0C10-30 12-46 14-66M20 0C22-20 26-36 34-48" stroke="${C.laDam}" stroke-width="3"/><g fill="${C.dat}" ${s}><ellipse cx="-11" cy="-60" rx="4" ry="9" transform="rotate(-14 -11 -60)"/><ellipse cx="14" cy="-70" rx="4" ry="10"/><ellipse cx="36" cy="-52" rx="4" ry="9" transform="rotate(24 36 -52)"/></g>`;

const lantern = (x, y, k) => at(x, y, k, `<path d="M0-60V-22" ${S}/><circle r="25" stroke="${INK}" stroke-width="7"/><circle r="25" stroke="${C.hoe}" stroke-width="2.6"/><path d="M0-22L6-7H22L9 3L14 19L0 9L-14 19L-9 3L-22-7H-6Z" fill="${C.son}" ${S}/><circle r="5" fill="${C.hoeSang}"/><path d="M0 26V42" ${S}/><path d="M0 29V41" stroke="${C.hoe}" stroke-width="2"/>`);
const banyan = `<path d="M-14 0C-6-24-12-44-16-66H16C12-44 10-24 22 0Z" fill="${C.datDam}" ${S}/><path d="M-2-6C0-26-4-44-6-60" ${s}/><path d="M-58-66C-58-100-30-118-4-110C22-122 54-106 54-82C62-66 48-54 34-58C22-50 8-52 0-58C-12-50-26-52-34-58C-46-54-58-56-58-66Z" fill="${C.laDam}" ${S}/>${swirl(-28, -82, 11, { sw: 3 })}${swirl(28, -84, 10, { sw: 3 })}<path d="M-36-54V-18M-24-52V-34M30-54V-24M40-56V-38" stroke="${INK}" stroke-width="5"/><path d="M-36-54V-18M-24-52V-34M30-54V-24M40-56V-38" stroke="${C.dat}" stroke-width="2"/>`;
const owl = `<path d="M-13-14L-11-26L-4-19H4L11-26L13-14C16 4 10 16 0 16C-10 16-16 4-13-14Z" fill="${C.datSang}" ${S}/><circle cx="-5.5" cy="-9" r="5.5" fill="${C.hoeSang}" ${s}/><circle cx="5.5" cy="-9" r="5.5" fill="${C.hoeSang}" ${s}/><circle cx="-5" cy="-9" r="2" fill="${INK}"/><circle cx="5" cy="-9" r="2" fill="${INK}"/><path d="M-2-4L0 0L2-4Z" fill="${C.hoe}" ${s}/><path d="M-6 6L-3 9L0 6L3 9L6 6" ${s}/>`;
const well = `<path d="M-30-2C-28 22-24 30-20 34H20C24 30 28 22 30-2Z" fill="${C.timSang}" ${S}/><path d="M-27 12H27M-24 24H24M-10 0V12M12 0V12M-2 12V24M-16 24V34M8 24V34" ${s}/><ellipse cy="-3" rx="31" ry="9" fill="${C.timSang}" ${S}/><ellipse cy="-3" rx="22" ry="5" fill="${C.chamDam}" ${s}/>${post('M-24-6V-42M24-6V-42M-30-42H30', C.dat, 3.6)}<path d="M4-40V-18" ${s}/><path d="M-4-18H12L10-6H-2Z" fill="${C.datSang}" ${s}/>`;
const lit = `<path d="M-30 0V-28H30V0Z" fill="${C.giay}" ${S}/><path d="M-20-6V-20H-4V-6ZM8 0V-20H22V0Z" fill="${C.hoe}" ${s}/><path d="M-12-20V-6M-20-13H-4" ${s}/><path d="M-44-24L-20-54H20L44-24C34-29 24-28 16-24C8-29-6-29-14-24C-22-28-34-29-44-24Z" fill="${C.dat}" ${S}/><path d="M-20-46L-30-33M-4-47L-6-33M12-47L16-33M24-44L32-33" ${s}/>`;

const stilt = `${post('M-30 4V40M-10 4V40M12 4V40M32 4V40', C.dat, 3.4)}<path d="M-38-22H40V5H-38Z" fill="${C.datSang}" ${S}/><path d="M-6 5V-15H10V5Z" fill="${C.datDam}" ${s}/><path d="M-28-6V-15H-16V-6ZM20-6V-15H32V-6Z" fill="${C.hoe}" ${s}/><path d="M-54-18C-40-26-26-44-20-58H22C28-44 42-26 56-18C40-24-38-24-54-18Z" fill="${C.giay}" ${S}/><path d="M-14-50L-30-30M0-52V-30M16-50L32-30" ${s}/><path d="M4 40L12 6M14 42L20 8M7 30H15M9 20H17" ${s}/>`;
const tiger = `<path d="M-30-20C-34-34-20-38-14-30ZM30-20C34-34 20-38 14-30Z" fill="${C.hoe}" ${S}/><path d="M-32 0C-34-24-16-34 0-34C16-34 34-24 32 0C32 20 16 28 0 28C-16 28-32 20-32 0Z" fill="${C.hoe}" ${S}/><path d="M0-32V-20M-10-31L-7-21M10-31L7-21M-31-6L-20-4M-31 6L-20 5M31-6L20-4M31 6L20 5M-26 16L-18 12M26 16L18 12" stroke="${INK}" stroke-width="4"/>
  <circle cx="-12" cy="-6" r="7" fill="${C.diep}" ${s}/><circle cx="12" cy="-6" r="7" fill="${C.diep}" ${s}/><circle cx="-11" cy="-5" r="3" fill="${INK}"/><circle cx="11" cy="-5" r="3" fill="${INK}"/><path d="M-19-13L-6-10M19-13L6-10" ${S}/><path d="M-14 14C-14 4 14 4 14 14C14 22-14 22-14 14Z" fill="${C.diep}" ${s}/><path d="M-5 4H5L0 10Z" fill="${C.son}" ${s}/><path d="M0 10V14M-7 16Q-3 19 0 14Q3 19 7 16" ${s}/>`;
const shroom = `<path d="M-6 0V-16H6V0" fill="${C.diep}" ${s}/><path d="M-20-14C-18-36 18-36 20-14Z" fill="${C.son}" ${S}/><circle cx="-6" cy="-22" r="3" fill="${C.diep}"/><circle cx="7" cy="-21" r="2.5" fill="${C.diep}"/>`;
const fern = (c) => { const d = 'M0 0C2-24 8-38 20-42C32-44 34-28 24-28C18-28 18-36 24-36M0 0C-4-18-12-28-22-30C-32-30-30-18-23-19'; return `<path d="${d}" stroke="${INK}" stroke-width="9"/><path d="${d}" stroke="${c}" stroke-width="4"/>`; };

const barge = (a, b, load) => `<path d="M-16-22V-84M-16-80H8" stroke="${INK}" stroke-width="7"/><path d="M-16-22V-83M-16-80H7" stroke="${C.datSang}" stroke-width="2.6"/><g fill="${a}" ${s}><ellipse cx="-6" cy="-70" rx="5" ry="6"/><ellipse cx="5" cy="-71" rx="5" ry="6"/></g><g fill="${b}" ${s}><ellipse cx="-7" cy="-57" rx="5" ry="6"/><ellipse cx="4" cy="-58" rx="5" ry="6"/></g>
  <path d="M-54-14C-54-44 4-44 4-14Z" fill="${C.hoeDam}" ${S}/><path d="M-40-36C-44-28-45-22-45-16M-25-37V-16M-10-34C-6-28-6-22-6-16" ${s}/><g fill="${load}" ${s}>${[10, 24, 38, 52].map((x, i) => `<ellipse cx="${x}" cy="${-15 - (i % 2) * 5}" rx="9" ry="8"/>`).join('')}</g>
  <path d="M-84-22C-56-10 56-10 86-24C84 4 66 16 46 16H-46C-66 16-82 4-84-22Z" fill="${C.dat}" ${S}/><path d="M-74-7C-46 5 46 5 76-8" stroke="${C.son}" stroke-width="4.5"/><ellipse cx="66" cy="-2" rx="6" ry="5" fill="${C.diep}" ${s}/><circle cx="67" cy="-2" r="2.2" fill="${INK}"/>`;
const croc = `<path d="M-60 6C-58-6-42-8-30-8C-28-20-14-22-10-10C0-20 14-18 16-6C30-10 48-6 56 6Z" fill="${C.la}" ${S}/><circle cx="-21" cy="-10" r="5" fill="${C.hoeSang}" ${s}/><circle cx="-22" cy="-10" r="2" fill="${INK}"/><circle cx="-52" cy="-1" r="2" fill="${INK}"/><path d="M22-6L28-15L34-6M38-5L43-12L48-3" fill="${C.hoe}" ${s}/><path d="M-66 8q8-6 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" stroke="${INK}" stroke-width="6"/><path d="M-66 8q8-6 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" stroke="${C.diep}" stroke-width="2.4"/>`;
const hya = `<g fill="${C.la}" ${s}><ellipse cx="-13" cy="0" rx="11" ry="8"/><ellipse cx="13" cy="0" rx="11" ry="8"/><ellipse cy="3" rx="12" ry="8" fill="${C.laSang}"/></g><path d="M0-4V-18" ${s}/><g fill="${C.timSang}" ${s}><circle cx="-5" cy="-17" r="5"/><circle cx="5" cy="-17" r="5"/><circle cy="-25" r="5.5"/></g>`;

const SCENE = {
  cho: () => `<rect width="300" height="460" fill="${C.sonSang}"/><path d="M-10 78C70 58 200 96 310 66V230H-10Z" fill="#f7a35c"/><path d="M-10 126C90 108 200 142 310 116V230H-10Z" fill="${C.hoeSang}"/>
    <circle cx="214" cy="160" r="46" fill="${C.son}" ${S}/>${swirl(214, 146, 18, { sw: 3.4, color: C.sonDam })}${cloud(52, 62, 0.8, C.diep)}${cloud(252, 52, 0.6, C.diep)}${at(120, 84, 0.7, stork)}${at(160, 64, 0.54, stork)}
    <path d="M-10 186C30 166 70 172 104 182C150 168 210 174 310 180V240H-10Z" fill="${C.la}" ${S}/>${teeth([[70, 186], [84, 190], [98, 194]], C.laDam, 3.4)}
    ${at(34, 176, 0.72, stilt)}${at(262, 190, 0.8, palm(96))}
    <path d="M-10 204H310V470H-10Z" fill="${C.cham}" ${S}/>
    ${rep(6, (r) => `<path d="M${-30 + (r % 2) * 34} ${238 + r * 42}${rep(6, () => 'q16-14 32 0t32 0')}" stroke="${C.chamSang}" stroke-width="3.4"/>`)}
    <path d="M196 214H232M186 226H244M200 238H226" stroke="${C.hoeSang}" stroke-width="5"/>
    ${at(262, 290, 0.66, barge(C.hong, C.hoeSang, C.la))}${at(48, 346, 0.74, barge(C.hoe, C.la, C.hoe))}${at(150, 330, 0.62, croc)}
    ${at(242, 442, 0.94, barge(C.son, C.laSang, C.sonSang))}${at(30, 238, 0.84, hya)}${at(140, 262, 0.7, hya)}${at(138, 432, 1, hya)}${at(22, 452, 1.05, hya)}${at(282, 340, 0.8, hya)}`,
  vuon: () => `<rect width="300" height="460" fill="${C.hoe}"/>
    <g stroke="${C.hoeSang}" stroke-width="9">${rep(16, (i) => `<path d="M236 84L${236 + Math.cos(i * 0.393) * 420} ${84 + Math.sin(i * 0.393) * 420}"/>`)}</g>
    <circle cx="236" cy="84" r="40" fill="${C.son}" ${S}/><path d="M214 112A34 34 0 0 0 268 72C266 102 244 118 214 112Z" fill="${C.sonDam}"/>
    ${cloud(58, 88, 0.76, C.diep)}
    <path d="M-10 222C40 166 96 180 140 214C190 172 254 176 310 214V470H-10Z" fill="${C.laSang}" ${S}/>${teeth([[92, 202], [106, 207], [120, 214], [238, 192], [252, 194], [266, 199]], C.la, 3.4)}
    ${at(26, 278, 1, palm(118))}${at(58, 286, 1, palm(92))}
    <path d="M-10 296C60 262 120 286 170 294C220 280 270 276 310 288V470H-10Z" fill="${C.la}" ${S}/>${teeth([[130, 306], [146, 309], [20, 308], [36, 304]], C.laDam, 3.4)}
    ${at(247, 306, 0.86, house)}
    <path d="M-10 392C80 366 160 396 310 372V470H-10Z" fill="${C.laDam}" ${S}/>
    ${at(6, 366, 0.8, fence(4))}${at(238, 366, 0.8, fence(5))}
    ${at(60, 346, 0.74, hen)}${at(26, 360, 0.8, chick)}
    ${at(276, 452, 0.7, banana)}${mum(150, 432, 0.9, C.hongSang)}${mum(174, 442, 0.8, C.hoeSang, C.son)}${mum(128, 446, 0.7, C.diep)}${at(204, 432, 0.95, chick)}${at(224, 442, 0.95, chick)}${tuft(24, 440, C.la)}`,
  ruong: () => `<rect width="300" height="460" fill="${C.bang}"/>${cloud(250, 62, 0.72, C.diep)}${cloud(30, 128, 0.6, C.diep)}
    ${at(50, 52, 0.8, stork)}${at(88, 74, 0.64, stork)}${at(34, 88, 0.56, stork)}
    <path d="M-10 170L34 124L60 146L92 108L128 152L186 96L232 146L262 116L310 160V230H-10Z" fill="${C.cham}" ${S}/><path d="M92 108L128 152L112 176L96 142ZM186 96L232 146L216 176L196 132ZM262 116L310 160V180L276 150Z" fill="${C.chamDam}"/>${swirl(150, 158, 9, { sw: 3, color: C.chamSang })}
    <path d="M-10 190H310V470H-10Z" fill="${C.chamSang}" ${S}/>
    ${rep(6, (r) => `<path d="M${-30 + (r % 2) * 34} ${226 + r * 42}${rep(6, () => 'q16-14 32 0t32 0')}" stroke="${C.cham}" stroke-width="3.4"/>`)}
    ${rep(4, (i) => `<path d="M-10 ${250 + i * 58}C70 ${236 + i * 58} 190 ${264 + i * 58} 310 ${244 + i * 58}" stroke="${INK}" stroke-width="14"/><path d="M-10 ${250 + i * 58}C70 ${236 + i * 58} 190 ${264 + i * 58} 310 ${244 + i * 58}" stroke="${C.la}" stroke-width="7"/>`)}
    ${rep(7, (i) => tuft(18 + i * 17, 232 - i * 1.5))}${rep(6, (i) => tuft(134 + i * 17, 288 + i))}${rep(3, (i) => tuft(140 + i * 17, 336 + i))}${rep(4, (i) => tuft(126 + i * 17, 388))}
    ${at(262, 214, 0.86, hut)}${at(252, 302, 0.9, scare)}${at(52, 346, 0.84, buffalo)}
    ${at(250, 432, 0.86, lotus)}${at(158, 432, 0.8, duck)}${at(188, 446, 0.7, duck)}${at(10, 464, 0.9, reed)}`,
  dem: () => `<rect width="300" height="460" fill="${C.chamDam}"/><circle cx="62" cy="84" r="50" fill="${C.hoeSang}" ${S}/>
    <g fill="${C.hoe}" transform="translate(122 0) scale(-1 1)"><path d="M36 122C44 104 42 88 38 76C22 72 26 52 40 54C48 40 70 46 68 60C78 70 66 80 54 76C52 92 54 110 62 124Z"/><circle cx="82" cy="98" r="6"/><path d="M74 124C74 110 76 106 82 106C90 106 92 114 92 120Z"/></g>
    ${cloud(214, 66, 0.9, C.cham)}${cloud(268, 128, 0.6, C.cham)}
    ${rep(14, (i) => { const x = 14 + ((i * 83) % 276), y = 20 + ((i * 47) % 150); return Math.hypot(x - 62, y - 84) < 62 ? '' : `<path d="M${x} ${y}v7M${x - 3.5} ${y + 3.5}h7" stroke="${C.hoeSang}" stroke-width="2.6"/>`; })}
    <path d="M-10 222C50 190 100 206 150 226C210 194 260 202 310 226V470H-10Z" fill="${C.cham}" ${S}/>${teeth([[108, 222], [122, 227], [214, 214], [230, 213], [246, 214]], C.chamDam, 3.4)}
    ${at(30, 296, 0.98, banyan)}${at(66, 200, 0.72, owl)}
    <path d="M-10 300C70 270 140 304 310 284V470H-10Z" fill="#275a80" ${S}/>
    ${at(250, 312, 0.9, lit)}${lantern(268, 210, 0.66)}${lantern(150, 318, 0.6)}
    <path d="M-10 388C90 364 190 400 310 372V470H-10Z" fill="${C.tim}" ${S}/>
    ${at(250, 420, 0.86, well)}${mum(24, 438, 1, C.diep, C.hoeSang)}${mum(48, 450, 0.8, C.diep, C.hoeSang)}${mum(152, 444, 0.8, C.timSang, C.hoeSang)}
    ${rep(9, (i) => `<circle cx="${26 + ((i * 71) % 250)}" cy="${262 + ((i * 59) % 180)}" r="4.5" fill="${C.hoeSang}" stroke="${INK}" stroke-width="2"/>`)}`,
  rung: () => { const mist = (y, c) => `<path d="M-10 ${y}q26-24 54 0t54 0t54 0t54 0t54 0t54 0V${y + 26}q-30 16-60 0t-60 0t-60 0t-60 0t-60 0t-60 0Z" fill="${c}" ${s}/>${swirl(34, y + 11, 8, { sw: 2.6 })}${swirl(196, y + 12, 8, { sw: 2.6 })}`;
    const trunk = (x, w, c, d) => `<path d="M${x} 470C${x + 6} 320 ${x - 4} 160 ${x + 4}-10H${x + w - 4}C${x + w + 6} 160 ${x + w - 8} 320 ${x + w + 8} 470Z" fill="${c}" ${S}/><path d="M${x + w * 0.6} 470C${x + w * 0.6} 320 ${x + w * 0.5} 160 ${x + w * 0.6}-10H${x + w - 4}C${x + w + 6} 160 ${x + w - 8} 320 ${x + w + 8} 470Z" fill="${d}"/><path d="M${x + w * 0.3} 60v44M${x + w * 0.34} 200v60M${x + w * 0.24} 330v40" ${s}/>`;
    const vine = (x, y, f) => `<path d="M${x} 40C${x - 8 * f} ${y * 0.5 + 20} ${x + 8 * f} ${y * 0.7} ${x} ${y}" stroke="${INK}" stroke-width="8"/><path d="M${x} 40C${x - 8 * f} ${y * 0.5 + 20} ${x + 8 * f} ${y * 0.7} ${x} ${y}" stroke="${C.laSang}" stroke-width="3.5"/>${mum(x, y, 0.72, C.son)}${mum(x - 3 * f, y - 32, 0.6, C.sonSang)}`;
    return `<rect width="300" height="460" fill="${C.la}"/>${trunk(116, 26, C.laDam, '#24592a')}${trunk(196, 22, C.laDam, '#24592a')}${mist(120, C.laSang)}${trunk(22, 42, C.dat, C.datDam)}${trunk(250, 46, C.dat, C.datDam)}${swirl(270, 236, 13, { sw: 3 })}${swirl(40, 152, 11, { sw: 3 })}${mist(188, C.diep)}
    ${at(248, 298, 0.82, stilt)}
    <path d="M-10 336C70 306 170 342 310 316V470H-10Z" fill="${C.laDam}" ${S}/>${at(52, 357, 0.84, tiger)}<path transform="translate(18 5)" d="M-10 392C-10 366 10 362 20 374C30 360 48 362 52 376C66 368 78 380 74 396Z" fill="${C.la}" ${S}/>${swirl(42, 389, 7, { sw: 2.6 })}${mist(382, C.giay)}<path d="M-10 424C70 404 180 434 310 408V470H-10Z" fill="#24592a" ${S}/>
    <path d="M-10-10H310V46C280 74 262 40 236 58C210 84 186 44 158 62C128 84 104 40 76 60C50 80 26 42-10 62Z" fill="${C.laDam}" ${S}/>${comb(36, 8, 44, 0.6, 2.5, 6, 9, { sw: 3 })}${comb(196, 4, 46, 0.6, 2.5, 6, 9, { sw: 3 })}
    ${vine(66, 116, 1)}${vine(212, 122, -1)}${at(252, 446, 0.95, shroom)}${at(30, 456, 0.8, shroom)}${at(166, 456, 0.9, fern(C.laSang))}${at(196, 458, 0.7, fern(C.laSang))}`; },
};

export function panelScene(id, line) {
  let body = SCENE[id]();
  if (line) body = body.replace(/(fill|stroke)="(#[0-9a-fA-F]{3,8})"/g, (m, a, c) => (c.toLowerCase() === INK ? m : `${a}="${C.giay}"`));
  return `<svg viewBox="0 0 300 460" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
