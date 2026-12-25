// Bạn đồng hành: mỗi trận dắt theo một con. every: giây giữa hai lần ra tay, mỗi số là một cấp.
export const PETS = [
  { id: 'ga', name: 'Gà Mái Mơ', after: '1-3', cost: [80, 140, 260, 460, 800], every: [4.5, 3.8, 3.1, 2.5, 2], extra: [0, 2, 4, 6, 8],
    desc: 'Chạy ra nhặt nắng rơi trên sân, còn bới thêm được chút ít.', tell: (p, i) => `Cứ ${num(p.every[i])} giây nhặt một nắng${p.extra[i] ? `, bới thêm ${p.extra[i]}` : ''}` },
  { id: 'cho', name: 'Chó Vàng', after: '1-5', cost: [160, 240, 380, 600, 950], every: [20, 18, 16, 14, 12], dmg: [260, 340, 440, 560, 700], stun: 1.6, reach: 1.7,
    desc: 'Nằm giữ cửa. Con nào mò tới sát nhà thì lao ra cắn cho choáng.', tell: (p, i) => `Cắn ${p.dmg[i]} máu, nghỉ ${num(p.every[i])} giây` },
  { id: 'meo', name: 'Mèo Mướp', after: '2-2', cost: [160, 240, 380, 600, 950], every: [16, 14, 12, 10, 8], dmg: [90, 120, 160, 210, 270], prey: ['chuot', 'kien', 'caocao'], reach: 7,
    desc: 'Vồ một phát chết ngay Chuột, Kiến, Cào Cào. Con khác thì cào cho chảy máu.', tell: (p, i) => `Cứ ${num(p.every[i])} giây vồ một con, cào ${p.dmg[i]} máu` },
];
const num = (x) => String(x).replace('.', ',');
export const PET = Object.fromEntries(PETS.map((p) => [p.id, p]));
export const PET_MAX = 5;
/** Nhịp ra tay: chạy ra, đánh lúc HIT, chạy về, xong lúc END (giây). */
export const PET_ACT = { hit: 0.42, end: 1.15 };
/** Chỗ nằm chờ: góc dưới bên trái sân, tính theo ô. */
export const PET_HOME = { x: 0.1, row: 4.62 };
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** Nắn { id, lv } lạ về đúng, không có thì null. */
export const normalizePet = (x) => (x && has(PET, x.id) && Number.isFinite(x.lv) && x.lv >= 1 ? { id: x.id, lv: Math.min(PET_MAX, Math.floor(x.lv)) } : null);
