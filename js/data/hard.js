// Vườn Dữ: 20 màn cũ chơi lại sau khi hạ Heo Tinh. Quái đông và dày đòn hơn, trời trở liên tục, trùm có chiêu mới.
// Màn được sinh từ LEVELS bằng công thức, nên sửa màn gốc thì màn dữ đổi theo. Sao lưu riêng ở save.hard.
import { LEVELS } from './levels.js';

export const HARD = {
  after: '4-5',
  gardens: ['vuon', 'ruong', 'dem', 'rung'],
  waves: 11, budget: 6.1, budgetPer: 0.13, growth: 1.23, hp: 1.1, hpPer: 0.072, // Per: cộng thêm mỗi màn, đếm từ màn đầu
  startSun: 250, gap: 23, reward: 130, rewardPer: 15,
  bossHp: 1.5, bossHpPer: 0.01,
};

// Chiêu mới của trùm, chỉ dùng khi rules.fierce.
export const FIERCE = {
  vuasau: { name: 'Nhả tơ', desc: 'Vua Sâu nhả tơ trói chặt 3 cây.', bind: 3, time: 5 },
  cuachua: { name: 'Thổi bọt', desc: 'Cua Chúa thổi bọt, bọc cho cả đàn một lớp giáp.', shield: 260 },
  quachua: { name: 'Cuỗm nắng', desc: 'Quạ Chúa bổ xuống là cuỗm theo một phần nắng của bạn.', steal: 0.2, max: 250 },
  heotinh: { name: 'Húc liên hoàn', desc: 'Heo Tinh húc xong quay lại húc luôn hàng khác.', again: 1.2 },
};

const EXTRA = { vuon: { cua: 1, qua: 1 }, ruong: { boxit: 1, buom: 0.5 }, dem: { heo: 0.6, cua: 1 }, rung: { oc: 1, buom: 0.5 } };
const EASE = { '2-3': 0.82, '3-2': 0.88, '4-1': 0.76, '4-3': 0.86 }; // màn nào ghép quái ra khó vọt thì nới tay
const SKY = ['mua', 'gio', 'sam'];

export const HARD_LEVELS = LEVELS.filter((l) => HARD.gardens.includes(l.garden)).map((l, i) => {
  const { tutorial, meet, from, ...base } = l, waves = Math.max(HARD.waves, l.waves - 2), mid = Math.ceil(waves / 2);
  return {
    ...base, hard: true, rows: [0, 1, 2, 3, 4], waves, gap: HARD.gap, startSun: HARD.startSun,
    budget: (HARD.budget + HARD.budgetPer * i) * (EASE[l.id] || 1), growth: HARD.growth, hpFrom: 2, hpPerWave: HARD.hp + HARD.hpPer * i,
    pool: { ...EXTRA[l.garden], ...l.pool }, flags: l.boss ? [mid] : [mid, waves],
    cardsAfter: [2, 4, 6, 8, 10].filter((n) => n < waves),
    weather: [[3 + (i % 2), SKY[i % 3]], [mid + 2, SKY[(i + 1) % 3]]],
    rules: { fierce: true, bossHp: HARD.bossHp + HARD.bossHpPer * i },
    reward: (HARD.reward + HARD.rewardPer * i) * (l.boss ? 2 : 1),
  };
});
export const HARD_LEVEL = Object.fromEntries(HARD_LEVELS.map((l) => [l.id, l]));
