import { eye } from '../ink.js';
import { C, INK, s, vol, paw, trot } from './kit.js';
const G = '#a9a297', D = '#7f776d', L = '#cfc8ba';
const ear = (x, id) => vol(id, `M${x - 11} 32L${x - 5} 8C${x - 3} 5 ${x} 5 ${x + 2} 8L${x + 13} 26Z`, G, D, `<path d="M${x - 5} 28L${x - 2} 15L${x + 6} 26Z" fill="${C.hong}"/>`, -3, -3);
export default {
  id: 'meo', w: 130, h: 120, anchor: [62, 112],
  layers: [
    { id: 'tail', pivot: [22, 88], svg: `<path d="M26 92C6 92 2 72 12 60C20 50 16 40 8 38" stroke="${INK}" stroke-width="17"/><path d="M26 92C6 92 2 72 12 60C20 50 16 40 8 38" stroke="${G}" stroke-width="8.5"/><path d="M8 76H14M12 60L17 64" stroke="${INK}" stroke-width="4"/>` },
    { id: 'f2', pivot: [38, 90], svg: paw(38, D) }, { id: 'f4', pivot: [78, 90], svg: paw(78, D) },
    { id: 'body', pivot: [54, 104], svg: vol('pmb', 'M20 82C20 64 38 62 56 64C76 64 90 68 90 84C90 98 74 102 54 102C32 102 20 98 20 82Z', G, D, `<path d="M42 104C48 94 72 94 80 104Z" fill="${C.diep}"/>`) + `<path d="M34 66C38 72 38 78 35 83M46 64C50 71 50 78 47 84M58 65C61 71 61 77 58 82" stroke="${INK}" stroke-width="4.5"/>` },
    { id: 'f1', pivot: [28, 90], svg: paw(28, G) },
    { id: 'arm', pivot: [70, 88], svg: `<g>${paw(70, G)}</g>` },
    { id: 'no', pivot: [84, 80], svg: `<path d="M84 80L70 72C66 78 66 86 71 90Z" fill="${C.cham}" stroke="${INK}" stroke-width="4"/><path d="M86 80L100 72C104 78 104 86 99 90Z" fill="${C.cham}" stroke="${INK}" stroke-width="4"/><circle cx="85" cy="81" r="6" fill="${C.chamSang}" ${s}/>` },
    { id: 'earB', parent: 'head', pivot: [104, 28], svg: ear(104, 'pm2') },
    { id: 'head', pivot: [84, 74], svg: vol('pmh', 'M54 50C54 30 70 22 88 22C108 22 122 32 122 50C122 68 106 76 88 76C68 76 54 68 54 50Z', G, D, `<path d="M84 58C92 50 112 50 120 60C116 78 88 80 82 68Z" fill="${C.diep}"/><path d="M64 36C69 30 76 27 82 27" stroke="${L}" stroke-width="5"/>`) + `<path d="M80 24L83 33M90 23V33M100 24L97 33" stroke="${INK}" stroke-width="4"/><path d="M96 57H106L101 63Z" fill="${C.hongDam}" ${s}/><path d="M101 63C100 69 93 70 90 66M101 63C102 69 109 70 112 66" ${s}/><path d="M74 60L56 57M74 65L58 68M116 60L128 56M116 65L128 67" stroke="${INK}" stroke-width="2.6"/>` + eye(83, 47, 9.5, { look: [0.5, 0.1], white: C.hoeSang }) + eye(108, 47, 9, { look: [0.5, 0.1], white: C.hoeSang }) },
    { id: 'ear', parent: 'head', pivot: [70, 28], svg: ear(70, 'pm1') },
  ],
  motion: (t, q) => { const m = trot(t, q, { wag: 0.12, speed: 17 }); if (!m.arm) m.arm = m.f3 || {}; m.ear = { r: (m.ear?.r || 0) * 0.3 }; return m; },
};
