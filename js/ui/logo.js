// Tên game khắc như bản gỗ Đông Hồ. Thân chữ dựa trên nét Lalezar (SIL OFL 1.1),
// móc của ư, ơ giữ nguyên nét phông cho dễ đọc; dấu chấm là mặt trời, dấu ngã là con sâu, dấu huyền là chiếc lá.
import { INK, C } from '../art/ink.js';

const D = {
  U: 'M608-515Q608-469 582-434Q555-398 501-380V0H362L343-77Q271 10 171 10Q135 10 104 0Q72-10 56-29Q47-40 42-84Q38-128 38-218V-460H209V-220Q209-200 210-173Q211-146 216-139Q223-129 256-129L272-130Q300-131 330-143V-460H486Q494-478 494-496Q494-528 473-564L588-597Q608-554 608-515Z',
  O: 'M524-515Q524-443 462-402Q506-348 506-239Q506-109 447-48Q388 13 263 13Q143 13 84-44Q24-100 24-222Q24-289 36-340Q49-390 67-410Q90-436 152-453Q213-470 267-470Q344-470 396-450Q410-472 410-496Q410-528 389-564L504-597Q524-554 524-515ZM329-229Q329-278 324-304Q319-331 306-344Q292-356 264-356Q224-356 218-349Q210-342 205-305Q200-268 200-228Q200-160 214-132Q227-104 266-104Q305-104 317-132Q329-159 329-229Z',
  G: 'M548-316V-31Q481-9 421 1Q361 11 320 11Q184 11 107-60Q30-131 30-278Q30-428 111-502Q192-577 339-577Q416-577 524-554Q524-534 520-494Q516-455 512-439L476-440Q410-442 373-442Q262-442 252-429Q236-410 230-370Q223-330 223-293Q223-226 238-189Q253-152 284-137Q315-122 368-122H372V-316Z',
  i: 'M44-460H215V0H44Z',
  V: 'M380-570H570L416 0H155L0-570H191L283-124H288Z',
  n: 'M504-242V0H333V-240V-281Q333-313 328-321Q320-331 291-331Q277-331 270-330Q242-329 212-317V0H41V-460H180L199-383Q271-470 371-470Q407-470 438-460Q470-450 486-431Q495-420 500-376Q504-332 504-242Z',
};
// chữ, x, y chân chữ, cỡ, nghiêng (độ), màu
const Y = [C.hoe, C.hoeDam, C.hoeSang], R = [C.son, C.sonDam, C.sonSang];
const LETTERS = [
  ['G', 150, 860, 1.36, -3, Y], ['i', 942, 868, 1.36, 2, Y], ['U', 1248, 858, 1.36, -1.5, Y],
  ['V', -10, 1766, 1.1, 2, R], ['U', 570, 1774, 1.1, -2, R], ['O', 1262, 1766, 1.1, 2, R], ['n', 1862, 1774, 1.1, -1.5, R],
];
const place = ([, x, y, k, r]) => `translate(${x} ${y}) rotate(${r}) scale(${k})`;

const sun = () => {
  let rays = '';
  for (let i = 0; i < 12; i++) rays += `<path d="M0-118V-168" transform="rotate(${i * 30 + 8})"/>`;
  return `<g transform="translate(1122 112)"><g stroke="${INK}" stroke-width="62">${rays}</g><g stroke="${C.hoeSang}" stroke-width="26">${rays}</g>
  <circle r="98" fill="${C.son}" stroke="${INK}" stroke-width="30"/><path d="M-30 76A82 82 0 0 0 66-48C70 20 30 66-30 76Z" fill="${C.sonDam}"/><path d="M-52-30Q-36-58-6-62" stroke="${C.hongSang}" stroke-width="18"/></g>`;
};
// Mầm cây nhú trên đầu móc chữ ữ.
const sprout = (x, y, k, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">
  <path d="M0 0C46-22 70-70 58-128" stroke="${INK}" stroke-width="84"/><path d="M0 0C46-22 70-70 58-128" stroke="${C.la}" stroke-width="34"/>
  <path d="M58-118C10-150-10-214 20-276C84-250 106-180 58-118Z" fill="${C.laSang}" stroke="${INK}" stroke-width="28"/><path d="M52-138C74-180 66-226 30-258" stroke="${INK}" stroke-width="13"/>
  <path d="M58-118C90-176 154-196 212-170C194-104 126-78 58-118Z" fill="${C.laSang}" stroke="${INK}" stroke-width="28"/><path d="M80-124C120-126 160-138 192-160" stroke="${INK}" stroke-width="13"/></g>`;
// Con sâu uốn mình thành dấu ngã.
const worm = () => `<g transform="translate(1392 112) rotate(-4)">
  <path d="M0 0C70-96 170-96 236-34C296 22 366 22 420-58" stroke="${INK}" stroke-width="148"/><path d="M0 0C70-96 170-96 236-34C296 22 366 22 420-58" stroke="${C.la}" stroke-width="92"/>
  <path d="M10-22C76-104 164-104 230-46C290 2 356 2 404-66" stroke="${C.laSang}" stroke-width="30"/>
  <path d="M104-120C124-92 126-58 112-24M196-104C202-76 192-40 172-14M286-42C284-14 268 16 246 38M372-62C382-36 382-8 372 20" stroke="${INK}" stroke-width="18"/>
  <path d="M-42-84C-54-122-78-140-104-146M12-92C20-128 40-146 66-152" stroke="${INK}" stroke-width="20"/><circle cx="-108" cy="-148" r="21" fill="${C.son}" stroke="${INK}" stroke-width="16"/><circle cx="72" cy="-154" r="21" fill="${C.son}" stroke="${INK}" stroke-width="16"/>
  <circle cx="-10" cy="0" r="92" fill="${C.laSang}" stroke="${INK}" stroke-width="30"/><path d="M18 78A82 82 0 0 0 66-34C72 28 52 64 18 78Z" fill="${C.la}"/>
  <circle cx="-40" cy="-18" r="28" fill="${C.diep}" stroke="${INK}" stroke-width="13"/><circle cx="26" cy="-18" r="28" fill="${C.diep}" stroke="${INK}" stroke-width="13"/><circle cx="-48" cy="-14" r="13" fill="${INK}"/><circle cx="18" cy="-14" r="13" fill="${INK}"/>
  <path d="M-74-58L-22-42M58-58L10-42" stroke="${INK}" stroke-width="16"/><path d="M-50 36C-28 28 8 28 28 36C22 70-40 70-50 36Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="12"/></g>`;
// Chiếc lá rụng thay dấu huyền.
const leaf = () => `<g transform="translate(1530 1052) rotate(33)"><path d="M-176 0C-120-92 40-98 176 10C52 84-104 92-176 0Z" fill="${C.la}" stroke="${INK}" stroke-width="30"/><path d="M-90 52C10 62 90 48 160 10C80 4-10 14-90 52Z" fill="${C.laDam}"/><path d="M-214-8C-130-6 20-10 130 4M-70-8L-34-50M10-8L48-46M-46-4L-10 40M36-2L66 32" stroke="${INK}" stroke-width="14"/></g>`;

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
  const orn = sun() + worm() + sprout(2010, 66, 0.72, 20) + leaf();
  return `<svg class="${cls}" viewBox="-90 -150 2600 2040" fill="none" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="Giữ Vườn">
  <g transform="translate(22 34)" fill="${INK}" stroke="${INK}" stroke-width="112">${all}</g>
  <g fill="${C.diep}" stroke="${C.diep}" stroke-width="112">${all}</g>
  <g fill="${INK}" stroke="${INK}" stroke-width="54">${all}</g>${faces}${orn}</svg>`;
}
