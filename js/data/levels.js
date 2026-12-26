// Khu vườn, 25 màn chiến dịch, vô tận và thử thách.
//
// Mỗi màn: waves số đợt; budget điểm ngân sách đợt đầu; growth hệ số tăng mỗi đợt;
// gap giây giữa hai đợt; flags đợt lớn (đếm từ 1, ngân sách x1.7);
// pool trọng số từng loại quái; from: đợt sớm nhất loại đó xuất hiện (mặc định 1);
// hpPerWave: từ sau đợt hpFrom, mỗi đợt quái thêm bấy nhiêu lần máu gốc (0.2 là thêm 20%; trùm và quái trùm gọi ra không tính, trừ vô tận);
// weather: [đợt, loại trời] (js/data/weather.js); cardsAfter: sau đợt nào thì được chọn thẻ; water/blocked: ô [hàng, cột];
// river: các dãy ghe { row, cols: cột lúc đầu, swing: trôi xa nhất mấy ô, dir }, riverEvery: mấy giây trôi một ô.

import { TET_LEVELS } from './tet.js';
import { FEST_LEVELS } from './fest.js';

export const GARDENS = [
  { id: 'vuon', name: 'Vườn Nhà', desc: 'Nắng đều, đất tốt.', skyEvery: 9, skyAmount: 25 },
  { id: 'ruong', name: 'Ruộng Nước', desc: 'Nắng rơi chậm hơn một chút.', cell: { water: 'Ô ngập chỉ trồng được Sen.' }, skyEvery: 10, skyAmount: 25 },
  { id: 'dem', name: 'Vườn Đêm', desc: 'Nắng trời rơi chậm một nửa. Sống nhờ Sen.', skyEvery: 18, skyAmount: 25 },
  { id: 'rung', name: 'Rừng Sương', desc: 'Sương che 3 cột bên phải.', cell: { blocked: 'Ô có gốc cây không trồng được.' }, skyEvery: 11, skyAmount: 25, fogFrom: 9 },
  { id: 'cho', name: 'Chợ Nổi', desc: 'Nước chảy, ghe trôi, cây trên ghe trôi theo.', cell: { river: 'Hàng sông chỉ trồng được trên ghe.' }, skyEvery: 10, skyAmount: 25 },
];
export const GARDEN = Object.fromEntries(GARDENS.map((g) => [g.id, g]));

const L = (id, garden, name, o) => ({ id, garden, name, startSun: 150, gap: 24, hpFrom: 2, flags: [], cardsAfter: [], water: [], blocked: [], rows: [0, 1, 2, 3, 4], reward: 60, ...o });

export const LEVELS = [
  L('1-1', 'vuon', 'Sáng đầu tiên', { rows: [1, 2, 3], waves: 7, budget: 1, growth: 1.33, gap: 26, startSun: 200, pool: { sau: 1 }, flags: [7], reward: 50, tutorial: true }),
  L('1-2', 'vuon', 'Tường gai', { waves: 10, budget: 1.5, growth: 1.28, pool: { sau: 1 }, flags: [4, 10], cardsAfter: [4], reward: 55, meet: 'sau' }),
  L('1-3', 'vuon', 'Bầy kiến', { waves: 10, budget: 2, growth: 1.28, hpPerWave: 0.15, pool: { sau: 3, kien: 2 }, from: { kien: 2 }, flags: [5, 10], cardsAfter: [3, 6], meet: 'kien' }),
  L('1-4', 'vuon', 'Chuột phá bờ', { waves: 10, budget: 2, growth: 1.27, hpPerWave: 0.3, pool: { sau: 3, kien: 1, chuot: 2 }, from: { chuot: 2 }, flags: [4, 10], cardsAfter: [3, 6], reward: 65, meet: 'chuot' }),
  L('1-5', 'vuon', 'Vua Sâu', { waves: 11, budget: 2.2, growth: 1.24, hpPerWave: 0.4, pool: { sau: 3, kien: 2, chuot: 2 }, flags: [5], boss: 'vuasau', cardsAfter: [2, 5, 7], reward: 120 }),

  L('2-1', 'ruong', 'Nước lên', { waves: 11, budget: 2.4, growth: 1.29, hpPerWave: 0.15, pool: { sau: 3, chuot: 2, oc: 1 }, from: { oc: 3 }, flags: [5, 11], cardsAfter: [3, 6], water: [[2, 0], [2, 1], [2, 2], [2, 3]], reward: 70, meet: 'oc' }),
  L('2-2', 'ruong', 'Ốc bám bờ', { weather: [[4, 'mua'], [8, 'mua']], waves: 11, budget: 2.6, growth: 1.29, hpPerWave: 0.4, pool: { sau: 2, kien: 2, oc: 2, chuot: 1 }, flags: [5, 11], cardsAfter: [3, 6], water: [[0, 1], [1, 1], [3, 1], [4, 1]], reward: 75 }),
  L('2-3', 'ruong', 'Cào cào nhảy', { waves: 12, budget: 2.6, growth: 1.29, hpPerWave: 0.2, pool: { sau: 2, caocao: 2, oc: 1, chuot: 1 }, from: { caocao: 2 }, flags: [5, 12], cardsAfter: [3, 6, 8], water: [[1, 0], [1, 1], [3, 0], [3, 1]], reward: 80, meet: 'caocao' }),
  L('2-4', 'ruong', 'Càng cua', { weather: [[6, 'mua'], [9, 'mua']], waves: 12, budget: 2.8, growth: 1.29, hpPerWave: 0.1, pool: { sau: 2, kien: 1, cua: 2, caocao: 1 }, from: { cua: 3 }, flags: [5, 12], cardsAfter: [3, 6, 8], water: [[2, 0], [2, 1], [2, 7], [2, 8]], reward: 85, meet: 'cua' }),
  L('2-5', 'ruong', 'Cua Chúa', { waves: 12, budget: 3.2, growth: 1.29, hpPerWave: 0.5, pool: { sau: 2, cua: 1, oc: 1, chuot: 2 }, flags: [5], boss: 'cuachua', cardsAfter: [2, 4, 6, 8], water: [[0, 0], [0, 1], [4, 0], [4, 1]], reward: 160 }),

  L('3-1', 'dem', 'Trăng lên', { waves: 12, budget: 3, growth: 1.25, hpPerWave: 0.8, startSun: 200, pool: { sau: 3, chuot: 2, kien: 2 }, flags: [5, 12], cardsAfter: [3, 6, 8], reward: 85 }),
  L('3-2', 'dem', 'Tiếng quạ', { weather: [[4, 'gio'], [8, 'gio']], waves: 12, budget: 3.4, growth: 1.25, hpPerWave: 0.5, startSun: 200, pool: { sau: 2, qua: 2, chuot: 1, caocao: 1 }, from: { qua: 2 }, flags: [5, 12], cardsAfter: [3, 6, 8], reward: 90, meet: 'qua' }),
  L('3-3', 'dem', 'Phấn bướm', { weather: [[5, 'mua'], [9, 'gio']], waves: 13, budget: 3.8, growth: 1.25, hpPerWave: 0.7, startSun: 200, pool: { sau: 2, buom: 1, oc: 1, cua: 1, kien: 1 }, from: { buom: 3 }, flags: [6, 13], cardsAfter: [3, 6, 9], reward: 95, meet: 'buom' }),
  L('3-4', 'dem', 'Mùi hôi trong đêm', { weather: [[4, 'sam'], [8, 'sam']], waves: 13, budget: 4, growth: 1.25, hpPerWave: 0.6, startSun: 200, pool: { sau: 2, boxit: 2, qua: 1, chuot: 1 }, from: { boxit: 2 }, flags: [6, 13], cardsAfter: [3, 6, 9], reward: 100, meet: 'boxit' }),
  L('3-5', 'dem', 'Quạ Chúa', { waves: 13, budget: 4.2, growth: 1.25, hpPerWave: 0.95, startSun: 225, pool: { sau: 2, qua: 2, buom: 1, chuot: 1 }, flags: [6], boss: 'quachua', cardsAfter: [2, 4, 7, 9], reward: 200 }),

  L('4-1', 'rung', 'Vào rừng', { weather: [[5, 'gio'], [9, 'mua']], waves: 13, budget: 4.2, growth: 1.23, hpPerWave: 0.6, startSun: 200, pool: { sau: 2, caocao: 2, boxit: 1, kien: 1 }, flags: [6, 13], cardsAfter: [3, 6, 9], blocked: [[1, 5], [3, 5]], reward: 105 }),
  L('4-2', 'rung', 'Heo húc', { waves: 13, budget: 5.6, growth: 1.24, hpPerWave: 0.5, startSun: 200, pool: { sau: 2, heo: 1, chuot: 2, kien: 1 }, from: { heo: 4 }, flags: [6, 13], cardsAfter: [3, 6, 9], blocked: [[0, 4], [4, 4]], reward: 110, meet: 'heo' }),
  L('4-3', 'rung', 'Trên trời dưới đất', { weather: [[4, 'gio'], [8, 'sam'], [11, 'gio']], waves: 14, budget: 5, growth: 1.23, hpPerWave: 0.7, startSun: 200, pool: { qua: 2, buom: 1, cua: 2, oc: 1, caocao: 1 }, flags: [6, 14], cardsAfter: [3, 6, 9], blocked: [[2, 7]], reward: 120 }),
  L('4-4', 'rung', 'Tổng tấn công', { weather: [[3, 'mua'], [6, 'gio'], [10, 'sam']], waves: 14, budget: 5.8, growth: 1.23, hpPerWave: 0.75, startSun: 200, pool: { sau: 1, chuot: 1, oc: 1, caocao: 1, qua: 1, cua: 1, boxit: 1, buom: 1, heo: 1 }, flags: [4, 8, 14], cardsAfter: [2, 5, 8, 10], blocked: [[1, 3], [3, 8]], reward: 140 }),
  L('4-5', 'rung', 'Heo Tinh', { waves: 14, budget: 6, growth: 1.24, hpPerWave: 1.05, startSun: 200, pool: { sau: 1, chuot: 2, heo: 1, cua: 1, boxit: 1, kien: 2 }, flags: [6], boss: 'heotinh', cardsAfter: [2, 4, 6, 8, 10], blocked: [], reward: 300 }),

  L('5-1', 'cho', 'Ghe cập bến', { waves: 14, budget: 5.4, growth: 1.22, hpPerWave: 0.7, startSun: 225, pool: { sau: 1, ech: 3, chuot: 1, cua: 1 }, flags: [6, 14], cardsAfter: [2, 5, 8, 10], riverEvery: 10, river: [{ row: 2, cols: [0, 1, 2, 3, 4, 5, 6, 7], swing: 3 }], reward: 150, meet: 'ech' }),
  L('5-2', 'cho', 'Cá quẫy', { weather: [[5, 'mua'], [9, 'gio']], waves: 14, budget: 5.5, growth: 1.23, hpPerWave: 0.72, startSun: 225, pool: { sau: 2, caloc: 2, ech: 1, cua: 1 }, from: { caloc: 2 }, flags: [6, 14], cardsAfter: [2, 5, 8, 10], riverEvery: 9, river: [{ row: 1, cols: [0, 1, 2, 3, 4, 5, 6], swing: 3 }, { row: 3, cols: [3, 4, 5, 6, 7, 8, 9], swing: 3, dir: -1, off: 3 }], reward: 160, meet: 'caloc' }),
  L('5-3', 'cho', 'Nước xiết', { weather: [[4, 'gio'], [8, 'mua']], waves: 14, budget: 5.7, growth: 1.21, hpPerWave: 0.75, startSun: 250, pool: { sau: 2, dia: 2, chuot: 1, qua: 1, ech: 1 }, from: { dia: 2 }, flags: [6, 14], cardsAfter: [2, 5, 8, 10], riverEvery: 7, river: [{ row: 2, cols: [0, 1, 2, 3, 5, 6, 7], swing: 3 }, { row: 3, cols: [1, 2, 3, 4, 6, 7, 8], swing: 3 }], reward: 170, meet: 'dia' }),
  L('5-4', 'cho', 'Chợ đông', { weather: [[3, 'mua'], [7, 'sam'], [11, 'gio']], waves: 15, budget: 5.9, growth: 1.2, hpPerWave: 0.82, startSun: 250, pool: { ech: 1, caloc: 1, dia: 1, chuot: 1, boxit: 1, heo: 1, buom: 1, cua: 1 }, flags: [4, 9, 15], cardsAfter: [2, 4, 7, 10, 12], riverEvery: 9, river: [{ row: 1, cols: [0, 1, 2, 3, 4, 5, 6, 7], swing: 3 }, { row: 2, cols: [1, 2, 3, 4, 5, 6, 7], swing: 3 }, { row: 3, cols: [0, 1, 2, 3, 4, 5, 6, 7], swing: 3 }], reward: 190 }),
  L('5-5', 'cho', 'Sấu Chúa', { waves: 15, budget: 5.8, growth: 1.2, hpPerWave: 0.88, startSun: 250, pool: { sau: 1, caloc: 2, ech: 1, dia: 1, kien: 2 }, flags: [7], boss: 'sauchua', cardsAfter: [2, 4, 6, 8, 10, 12], riverEvery: 10, river: [{ row: 1, cols: [0, 1, 2, 3, 4, 5, 6, 7], swing: 3 }, { row: 3, cols: [0, 1, 2, 3, 4, 5, 6, 7], swing: 3 }], reward: 400 }),
];
export const LEVEL = Object.fromEntries(LEVELS.map((l) => [l.id, l]));

// Vô tận: không có đợt cuối. Loại quái mở dần, trùm mỗi 10 đợt.
export const ENDLESS = {
  id: 'vo-tan', name: 'Vô Tận', startSun: 250, gap: 23, budget: 2, growth: 1.17,
  rows: [0, 1, 2, 3, 4], water: [], blocked: [],
  cells: { ruong: { water: [[1, 0], [1, 1], [3, 0], [3, 1]] }, rung: { blocked: [[0, 5], [4, 5]] },
    cho: { riverEvery: 9, river: [{ row: 1, cols: [0, 1, 2, 3, 4, 5, 6, 7], swing: 3 }, { row: 3, cols: [0, 1, 2, 3, 4, 5, 6, 7], swing: 3 }], // chợ nổi có đàn riêng
      pool: { sau: 3, kien: 2, chuot: 2, ech: 1.5, caloc: 1.5, qua: 1.5, cua: 1.5, dia: 1.5, boxit: 1, buom: 1, heo: 1 }, from: { kien: 2, chuot: 3, ech: 4, caloc: 6, qua: 8, cua: 9, dia: 10, boxit: 12, buom: 13, heo: 15 },
      bossOrder: ['vuasau', 'cuachua', 'sauchua', 'quachua', 'heotinh'] } }, // ô riêng của từng vườn
  pool: { sau: 3, kien: 2, chuot: 2, oc: 1.5, caocao: 1.5, qua: 1.5, cua: 1.5, boxit: 1.5, buom: 1, heo: 1 },
  from: { kien: 2, chuot: 3, oc: 5, caocao: 6, qua: 8, cua: 9, boxit: 11, buom: 13, heo: 15 },
  flagEvery: 5, bossEvery: 10, bossOrder: ['vuasau', 'cuachua', 'quachua', 'heotinh'],
  cardEvery: 2, hpFrom: 3, hpPerWave: 0.9,
  weatherFrom: 7, weatherEvery: 4,
  coinPerWave: 9,
  unlockAfter: '1-3',
};

// Thử thách: rules do engine đọc.
export const CHALLENGES = [
  { id: 'nang-han', name: 'Nắng Hạn', garden: 'vuon', desc: 'Không có nắng rơi, không được mang Sen. Vào trận với 1500 nắng.', after: '1-5', reward: 180,
    rules: { noSky: true, ban: ['sen'] }, startSun: 1500, waves: 8, budget: 3, growth: 1.25, hpPerWave: 0.55, gap: 22, flags: [4, 8], cardsAfter: [4], pool: { sau: 3, kien: 2, chuot: 2, oc: 1 } },
  { id: 'ba-cay', name: 'Ba Cây Chụm Lại', garden: 'ruong', desc: 'Chỉ mang được 3 loại cây.', after: '2-2', reward: 200,
    rules: { slots: 3 }, startSun: 200, waves: 8, budget: 3, growth: 1.24, hpPerWave: 0.95, gap: 24, flags: [4, 8], cardsAfter: [3, 6], pool: { sau: 3, chuot: 2, oc: 1, caocao: 1 } },
  { id: 'phien-cho', name: 'Chợ Phát Cây', garden: 'vuon', desc: 'Chợ phát cây ngẫu nhiên, trồng không tốn nắng. Nắng rơi để dành nâng cấp.', after: '2-3', reward: 220,
    rules: { belt: { every: 7, max: 8, pool: { ot: 4, bacha: 2, saurieng: 3, tre: 2, mit: 2, macco: 2, chanh: 2 } } }, startSun: 0, waves: 10, budget: 3, growth: 1.22, hpPerWave: 1.59, gap: 22, flags: [5, 10], cardsAfter: [3, 6], pool: { sau: 3, kien: 2, chuot: 2, oc: 1, caocao: 1 } },
  { id: 'loan-the', name: 'Loạn Thẻ', garden: 'dem', desc: 'Đợt nào cũng được chọn thẻ, nhưng quái đông gấp rưỡi.', after: '3-1', reward: 240,
    rules: { cardEveryWave: true, budgetMul: 1.5 }, startSun: 250, waves: 10, budget: 3, growth: 1.2, hpPerWave: 1.27, gap: 23, flags: [5, 10], cardsAfter: [], pool: { sau: 3, kien: 2, chuot: 2, qua: 1, caocao: 1 } },
  { id: 'mua-bao', name: 'Mùa Bão', garden: 'ruong', desc: 'Đợt nào trời cũng trở: mưa, gió, sét thay nhau tới.', after: '3-4', reward: 260,
    rules: {}, weatherFrom: 1, weatherEvery: 1, startSun: 225, waves: 10, budget: 3.4, growth: 1.22, hpPerWave: 1.4, gap: 23, flags: [5, 10], cardsAfter: [3, 6, 8], pool: { sau: 2, chuot: 2, qua: 2, caocao: 1, cua: 1 } },
  { id: 'khong-trau', name: 'Mất Trâu', garden: 'rung', desc: 'Không có trâu giữ nhà, quái chạy nhanh hơn 20%.', after: '4-1', reward: 280,
    rules: { noBuffalo: true, speedMul: 1.2 }, startSun: 200, waves: 9, budget: 3.6, growth: 1.2, hpPerWave: 0.88, gap: 24, flags: [5, 9], cardsAfter: [3, 6], pool: { sau: 2, chuot: 2, caocao: 1, cua: 1, boxit: 1 } },
  { id: 'bon-trum', name: 'Họp Mặt Trùm', garden: 'rung', desc: 'Bốn trùm lần lượt ra sân.', after: '4-5', reward: 600,
    rules: { bosses: { 3: 'vuasau', 6: 'cuachua', 9: 'quachua', 12: 'heotinh' } }, startSun: 400, waves: 12, budget: 6, growth: 1.27, hpPerWave: 1.56, gap: 28, flags: [], cardsAfter: [2, 4, 6, 8, 10], pool: { sau: 2, chuot: 1, oc: 1, cua: 1, qua: 1, boxit: 1 } },
].map((c) => ({ hpFrom: 2, rows: [0, 1, 2, 3, 4], water: [], blocked: [], ...c }));
export { TET_LEVELS, FEST_LEVELS };
export const CHALLENGE = Object.fromEntries([...CHALLENGES, ...TET_LEVELS, ...FEST_LEVELS].map((c) => [c.id, c]));
