import { eye } from '../ink.js';
import { C, INK, s, vol, paw, swirl, trot } from './kit.js';
export default {
  id: 'cho', w: 130, h: 120, anchor: [62, 112],
  layers: [
    { id: 'tail', pivot: [22, 74], svg: `<path d="M24 78C6 74 2 56 12 46C20 38 30 44 26 52C22 54 18 56 21 62C23 67 28 68 32 68Z" fill="${C.hoe}" stroke="${INK}" stroke-width="5"/>` },
    { id: 'f2', pivot: [38, 90], svg: paw(38, C.hoeDam) }, { id: 'f4', pivot: [80, 90], svg: paw(80, C.hoeDam) },
    { id: 'body', pivot: [54, 104], svg: vol('pcb', 'M18 80C18 62 38 58 56 60C76 60 92 64 92 82C92 98 76 102 54 102C32 102 18 98 18 80Z', C.hoe, C.hoeDam, `<path d="M40 102C46 92 74 92 82 102Z" fill="${C.diep}"/><path d="M30 68C36 64 42 64 48 65" stroke="${C.hoeSang}" stroke-width="5"/>`) + swirl(40, 82, 11, { color: C.datDam, sw: 3 }) },
    { id: 'f1', pivot: [26, 90], svg: paw(26, C.hoe) }, { id: 'f3', pivot: [70, 90], svg: paw(70, C.hoe) },
    { id: 'khan', pivot: [82, 78], svg: `<path d="M66 72C76 82 94 84 106 76L108 86C94 94 74 92 62 82Z" fill="${C.son}" stroke="${INK}" stroke-width="4"/><circle cx="86" cy="92" r="6.5" fill="${C.hoeSang}" ${s}/><path d="M86 91V95" ${s}/>` },
    { id: 'jaw', parent: 'head', pivot: [92, 66], svg: `<path d="M86 64C92 78 108 80 118 68L116 62Z" fill="${C.sonDam}" stroke="${INK}" stroke-width="4"/><path d="M98 71C102 68 109 68 112 70C109 75 101 75 98 71Z" fill="${C.hong}"/>` },
    { id: 'head', pivot: [80, 70], svg: vol('pch', 'M58 46C58 28 72 20 88 22C102 23 108 32 110 42C120 42 127 48 126 56C125 66 112 70 96 69C76 72 58 66 58 46Z', C.hoe, C.hoeDam, `<path d="M92 52C104 44 122 44 130 54C126 72 100 74 90 68C86 62 86 56 92 52Z" fill="${C.diep}"/><path d="M68 34C73 28 80 26 86 27" stroke="${C.hoeSang}" stroke-width="5"/>`) + `<path d="M116 42C122 40 128 44 126 50C122 54 116 50 116 42Z" fill="${INK}" ${s}/><path d="M121 53C119 60 110 62 102 60" ${s}/><circle cx="78" cy="58" r="5.5" fill="${C.hong}"/>` + eye(86, 42, 9, { look: [0.6, 0.1] }) + eye(104, 41, 8, { look: [0.6, 0.1] }) },
    { id: 'ear', parent: 'head', pivot: [68, 30], svg: vol('pce', 'M76 26C66 16 50 20 48 36C46 50 52 60 60 58C68 54 66 42 76 34Z', C.dat, C.datDam) },
  ],
  motion: (t, q) => trot(t, q, { wag: 0.32 }),
};
