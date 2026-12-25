// Tên game khắc như bản gỗ Đông Hồ. Thân chữ dựa trên nét Lalezar (SIL OFL 1.1),
// dấu mũ, dấu móc, dấu chấm vẽ lại: mặt trời, mầm cây, con sâu, chiếc lá.
import { INK, C } from '../art/ink.js';

const D = {
  G: 'M548-316V-31Q481-9 421 1Q361 11 320 11Q184 11 107-60Q30-131 30-278Q30-428 111-502Q192-577 339-577Q416-577 524-554Q524-534 520-494Q516-455 512-439L476-440Q410-442 373-442Q262-442 252-429Q236-410 230-370Q223-330 223-293Q223-226 238-189Q253-152 284-137Q315-122 368-122H372V-316Z',
  i: 'M44-460H215V0H44Z',
  u: 'M501-460V0H362L343-77Q271 10 171 10Q135 10 104 0Q72-10 56-29Q47-40 42-84Q38-128 38-218V-460H209V-220Q209-200 210-173Q211-146 216-139Q223-129 256-129L272-130Q300-131 330-143V-460Z',
  V: 'M380-570H570L416 0H155L0-570H191L283-124H288Z',
  o: 'M24-222Q24-289 36-340Q49-390 67-410Q90-436 152-453Q213-470 267-470Q396-470 451-415Q506-360 506-239Q506-109 447-48Q388 13 263 13Q143 13 84-44Q24-100 24-222ZM329-229Q329-278 324-304Q319-331 306-344Q292-356 264-356Q224-356 218-349Q210-342 205-305Q200-268 200-228Q200-160 214-132Q227-104 266-104Q305-104 317-132Q329-159 329-229Z',
  n: 'M504-242V0H333V-240V-281Q333-313 328-321Q320-331 291-331Q277-331 270-330Q242-329 212-317V0H41V-460H180L199-383Q271-470 371-470Q407-470 438-460Q470-450 486-431Q495-420 500-376Q504-332 504-242Z',
};
// chữ, x, y chân chữ, cỡ, nghiêng (độ), màu
const Y = [C.hoe, C.hoeDam, C.hoeSang], R = [C.son, C.sonDam, C.sonSang];
const LETTERS = [
  ['G', 170, 860, 1.36, -3, Y], ['i', 962, 868, 1.36, 2, Y], ['u', 1268, 858, 1.36, -1.5, Y],
  ['V', 20, 1726, 1.12, 2, R], ['u', 610, 1734, 1.12, -2, R], ['o', 1216, 1726, 1.12, 2, R], ['n', 1788, 1734, 1.12, -1.5, R],
];
const place = ([, x, y, k, r]) => `translate(${x} ${y}) rotate(${r}) scale(${k})`;

const sun = () => {
  let rays = '';
  for (let i = 0; i < 12; i++) rays += `<path d="M0-118V-168" transform="rotate(${i * 30 + 8})"/>`;
  return `<g transform="translate(1142 112)"><g stroke="${INK}" stroke-width="62">${rays}</g><g stroke="${C.hoeSang}" stroke-width="26">${rays}</g>
  <circle r="98" fill="${C.son}" stroke="${INK}" stroke-width="30"/><path d="M-30 76A82 82 0 0 0 66-48C70 20 30 66-30 76Z" fill="${C.sonDam}"/><path d="M-52-30Q-36-58-6-62" stroke="${C.hongSang}" stroke-width="18"/></g>`;
};
// Mầm cây thay dấu móc.
const sprout = (x, y, k, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">
  <path d="M0 0C46-22 70-70 58-128" stroke="${INK}" stroke-width="84"/><path d="M0 0C46-22 70-70 58-128" stroke="${C.la}" stroke-width="34"/>
  <path d="M58-118C10-150-10-214 20-276C84-250 106-180 58-118Z" fill="${C.laSang}" stroke="${INK}" stroke-width="28"/><path d="M52-138C74-180 66-226 30-258" stroke="${INK}" stroke-width="13"/>
  <path d="M58-118C90-176 154-196 212-170C194-104 126-78 58-118Z" fill="${C.laSang}" stroke="${INK}" stroke-width="28"/><path d="M80-124C120-126 160-138 192-160" stroke="${INK}" stroke-width="13"/></g>`;
// Con sâu bò thay dấu ngã.
const worm = () => `<g transform="translate(1636 118) rotate(-5)">
  <g fill="${C.la}" stroke="${INK}" stroke-width="28"><circle cx="176" cy="26" r="54"/><circle cx="104" cy="-14" r="60"/><circle cx="18" cy="-4" r="66"/></g>
  <path d="M206 60A44 44 0 0 0 224 4M132 34A52 52 0 0 0 158-34M48 44A54 54 0 0 0 80-20" stroke="${C.laDam}" stroke-width="22"/>
  <path d="M-108-62C-126-104-150-118-178-122M-54-78C-50-118-34-140-8-152" stroke="${INK}" stroke-width="20"/><circle cx="-182" cy="-122" r="22" fill="${C.son}" stroke="${INK}" stroke-width="16"/><circle cx="0" cy="-154" r="22" fill="${C.son}" stroke="${INK}" stroke-width="16"/>
  <circle cx="-82" cy="12" r="92" fill="${C.laSang}" stroke="${INK}" stroke-width="30"/><path d="M-54 90A82 82 0 0 0-6-22C0 40-20 76-54 90Z" fill="${C.la}"/>
  <circle cx="-112" cy="-6" r="28" fill="${C.diep}" stroke="${INK}" stroke-width="13"/><circle cx="-46" cy="-6" r="28" fill="${C.diep}" stroke="${INK}" stroke-width="13"/><circle cx="-120" cy="-2" r="13" fill="${INK}"/><circle cx="-54" cy="-2" r="13" fill="${INK}"/>
  <path d="M-146-46L-94-30M-14-46L-62-30" stroke="${INK}" stroke-width="16"/><path d="M-122 48C-100 40-64 40-44 48C-50 82-112 82-122 48Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="12"/></g>`;
// Chiếc lá rụng thay dấu huyền.
const leaf = () => `<g transform="translate(1492 1108) rotate(26)"><path d="M-150 6C-96-74 40-84 138-6C54 66-78 78-150 6Z" fill="${C.hoe}" stroke="${INK}" stroke-width="28"/><path d="M-60 44C10 50 80 32 130-4C70-10 10 0-60 44Z" fill="${C.hoeDam}"/><path d="M-186 14C-120-4 20-22 108-8M-60-10L-26-46M6-18L42-50M-40-10L-6 30M34-16L64 14" stroke="${INK}" stroke-width="13"/></g>`;

let n = 0;
export function logoSVG(cls = 'logo') {
  const p = `lg${++n}`;
  const all = LETTERS.map((l) => `<path d="${D[l[0]]}" transform="${place(l)}"/>`).join('');
  const faces = LETTERS.map((l, i) => {
    const d = D[l[0]], [main, dark, light] = l[5], k = l[3];
    return `<g transform="${place(l)}"><clipPath id="${p}${i}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}" stroke="none"/>
    <g clip-path="url(#${p}${i})"><path d="${d}" fill="${main}" transform="translate(${-26 / k} ${-30 / k})"/>
    <path d="${d}" fill="none" stroke="${light}" stroke-width="${26 / k}" transform="translate(${17 / k} ${19 / k})" stroke-dasharray="${150 / k} ${1400 / k}" stroke-dashoffset="${-40 / k}"/>
    <path d="M-20-150L60-190M-20-112L70-156M-20-74L64-114M-20-36L48-70" stroke="${dark}" stroke-width="${13 / k}" opacity=".9"/></g></g>`;
  }).join('');
  const orn = sun() + sprout(1968, 262, 1, 14) + worm() + sprout(1176, 1236, 1.02, 2) + sprout(1786, 1222, 1.02, 10) + leaf();
  return `<svg class="${cls}" viewBox="-60 -110 2560 1960" fill="none" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="Giữ Vườn">
  <g transform="translate(22 34)" fill="${INK}" stroke="${INK}" stroke-width="112">${all}</g>
  <g fill="${C.diep}" stroke="${C.diep}" stroke-width="112">${all}</g>
  <g fill="${INK}" stroke="${INK}" stroke-width="54">${all}</g>${faces}${orn}</svg>`;
}
