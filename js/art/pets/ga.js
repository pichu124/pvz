import { eye } from '../ink.js';
import { C, INK, s, vol, swirl, trot } from './kit.js';
const leg = (x) => `<path d="M${x} 90V106M${x - 8} 111L${x} 105L${x + 11} 111M${x} 105L${x + 2} 112" stroke="${INK}" stroke-width="9"/><path d="M${x} 90V106M${x - 8} 111L${x} 105L${x + 11} 111M${x} 105L${x + 2} 112" stroke="${C.hoe}" stroke-width="4"/>`;
export default {
  id: 'ga', w: 130, h: 120, anchor: [62, 112],
  layers: [
    { id: 'tail', pivot: [32, 66], svg: `<path d="M40 74C22 78 6 66 6 48C14 52 16 50 14 40C22 46 25 43 24 32C36 38 46 52 48 62Z" fill="${C.la}" stroke="${INK}" stroke-width="5"/><path d="M14 52C20 62 30 66 38 66M24 44C28 54 34 58 40 60" stroke="${C.laDam}" stroke-width="3.5"/>` },
    { id: 'f1', pivot: [52, 92], svg: leg(52) }, { id: 'f3', pivot: [70, 92], svg: leg(70) },
    { id: 'body', pivot: [60, 98], svg: vol('pgb', 'M28 66C32 56 46 58 58 52C70 44 76 34 92 36C106 42 104 62 98 78C92 94 76 100 60 99C40 98 24 84 28 66Z', C.son, C.sonDam, `<path d="M98 52C104 66 96 90 78 98L104 104Z" fill="${C.hoe}"/><path d="M80 42C84 39 89 39 92 40" stroke="${C.sonSang}" stroke-width="5"/>`) },
    { id: 'arm', pivot: [46, 68], svg: vol('pgw', 'M38 66C50 60 70 62 78 72C74 88 56 92 44 86C36 80 34 72 38 66Z', C.hoe, C.hoeDam) + swirl(56, 76, 9, { color: C.datDam, sw: 3 }) },
    { id: 'jaw', parent: 'head', pivot: [102, 36], svg: `<path d="M102 38L120 40L104 47Z" fill="${C.hoeDam}" stroke="${INK}" stroke-width="4"/>` },
    { id: 'head', pivot: [90, 48], svg: `<path d="M76 24C70 14 78 8 83 14C84 4 94 4 95 12C101 6 108 12 103 22Z" fill="${C.son}" stroke="${INK}" stroke-width="4.5"/><path d="M98 44C106 46 106 58 99 60C92 58 92 48 98 44Z" fill="${C.son}" stroke="${INK}" stroke-width="4"/>` + vol('pgh', 'M74 36C73 24 82 18 92 19C103 20 108 28 107 37C105 47 98 51 90 51C81 51 75 46 74 36Z', C.hoeSang, C.hoe) + `<path d="M104 29L124 36L104 41Z" fill="${C.hoe}" stroke="${INK}" stroke-width="4"/><circle cx="83" cy="42" r="4.5" fill="${C.hong}"/>` + eye(94, 32, 7.5, { look: [0.6, 0] }) },
  ],
  motion(t, q) {
    const m = trot(t, q, { wag: 0.08, speed: 18 });
    if (q.state === 'attack') { const b = Math.sin(Math.min(1, q.k) * Math.PI); return { body: { r: 0.3 * b }, head: { r: 0.5 * b, dx: 10 * b, dy: 22 * b }, jaw: { r: 0.3 * b }, tail: { r: 0.3 * b, dy: -6 * b }, arm: { r: -0.3 * b } }; }
    if (q.state === 'walk') { m.arm = { r: -0.4 + 0.5 * Math.sin(t * 22), dy: m.body.dy }; m.head.dx = 5 * Math.sin(t * 18); } else { const p = (t * 0.45 + q.seed) % 1, n = p < 0.2 ? Math.sin(p * 5 * Math.PI) : 0; m.head = { dx: 5 * n, dy: 3 * n, r: 0.1 * n }; }
    return m;
  },
};
