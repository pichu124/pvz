// Khu vườn, 20 màn chiến dịch, vô tận và thử thách.
//
// Mỗi màn: waves số đợt; budget điểm ngân sách đợt đầu; growth hệ số tăng mỗi đợt;
// gap giây giữa hai đợt; flags đợt lớn (đếm từ 1, ngân sách x1.7);
// pool trọng số từng loại quái; from: đợt sớm nhất loại đó xuất hiện (mặc định 1);
// cardsAfter: sau đợt nào thì được chọn thẻ; water/blocked: ô [hàng, cột].

export const GARDENS = [
  { id: 'vuon', name: 'Vườn Nhà', desc: 'Nắng đều, đất tốt.', skyEvery: 9, skyAmount: 25 },
  { id: 'ruong', name: 'Ruộng Nước', desc: 'Ô ngập chỉ trồng được Sen.', skyEvery: 10, skyAmount: 25 },
  { id: 'dem', name: 'Vườn Đêm', desc: 'Nắng trời rơi chậm một nửa. Sống nhờ Sen.', skyEvery: 18, skyAmount: 25 },
  { id: 'rung', name: 'Rừng Sương', desc: 'Sương che 3 cột bên phải, có gốc cây chắn ô.', skyEvery: 11, skyAmount: 25, fogFrom: 6 },
];
export const GARDEN = Object.fromEntries(GARDENS.map((g) => [g.id, g]));

const L = (id, garden, name, o) => ({ id, garden, name, startSun: 150, gap: 24, flags: [], cardsAfter: [], water: [], blocked: [], rows: [0, 1, 2, 3, 4], reward: 60, ...o });

export const LEVELS = [
  L('1-1', 'vuon', 'Sáng đầu tiên', { rows: [1, 2, 3], waves: 4, budget: 1, growth: 1.45, startSun: 200, pool: { sau: 1 }, flags: [4], reward: 50, tutorial: true }),
  L('1-2', 'vuon', 'Tường gai', { waves: 5, budget: 1.6, growth: 1.38, pool: { sau: 1 }, flags: [5], reward: 55, meet: 'sau' }),
  L('1-3', 'vuon', 'Bầy kiến', { waves: 6, budget: 2, growth: 1.33, pool: { sau: 3, kien: 2 }, from: { kien: 2 }, flags: [6], cardsAfter: [3], meet: 'kien' }),
  L('1-4', 'vuon', 'Chuột phá bờ', { waves: 7, budget: 2.2, growth: 1.3, pool: { sau: 3, kien: 1, chuot: 2 }, from: { chuot: 2 }, flags: [4, 7], cardsAfter: [4], reward: 65, meet: 'chuot' }),
  L('1-5', 'vuon', 'Vua Sâu', { waves: 7, budget: 2.4, growth: 1.26, pool: { sau: 3, kien: 2, chuot: 2 }, flags: [4], boss: 'vuasau', cardsAfter: [2, 5], reward: 120 }),

  L('2-1', 'ruong', 'Nước lên', { waves: 7, budget: 2.6, growth: 1.28, pool: { sau: 3, chuot: 2, oc: 1 }, from: { oc: 3 }, flags: [4, 7], cardsAfter: [4], water: [[2, 0], [2, 1], [2, 2], [2, 3]], reward: 70, meet: 'oc' }),
  L('2-2', 'ruong', 'Ốc bám bờ', { waves: 8, budget: 2.8, growth: 1.25, pool: { sau: 2, kien: 2, oc: 2, chuot: 1 }, flags: [4, 8], cardsAfter: [4], water: [[0, 1], [1, 1], [3, 1], [4, 1]], reward: 75 }),
  L('2-3', 'ruong', 'Cào cào nhảy', { waves: 8, budget: 3, growth: 1.25, pool: { sau: 2, caocao: 2, oc: 1, chuot: 1 }, from: { caocao: 2 }, flags: [4, 8], cardsAfter: [3, 6], water: [[1, 0], [1, 1], [3, 0], [3, 1]], reward: 80, meet: 'caocao' }),
  L('2-4', 'ruong', 'Càng cua', { waves: 9, budget: 3.2, growth: 1.23, pool: { sau: 2, kien: 1, cua: 2, caocao: 1 }, from: { cua: 3 }, flags: [5, 9], cardsAfter: [3, 6], water: [[2, 0], [2, 1], [2, 5], [2, 6]], reward: 85, meet: 'cua' }),
  L('2-5', 'ruong', 'Cua Chúa', { waves: 8, budget: 3.4, growth: 1.22, pool: { sau: 2, cua: 1, oc: 1, chuot: 2 }, flags: [4], boss: 'cuachua', cardsAfter: [2, 4, 6], water: [[0, 0], [0, 1], [4, 0], [4, 1]], reward: 160 }),

  L('3-1', 'dem', 'Trăng lên', { waves: 8, budget: 3, growth: 1.25, startSun: 200, pool: { sau: 3, chuot: 2, kien: 2 }, flags: [4, 8], cardsAfter: [4], reward: 85 }),
  L('3-2', 'dem', 'Tiếng quạ', { waves: 9, budget: 3.4, growth: 1.23, startSun: 200, pool: { sau: 2, qua: 2, chuot: 1, caocao: 1 }, from: { qua: 2 }, flags: [5, 9], cardsAfter: [3, 6], reward: 90, meet: 'qua' }),
  L('3-3', 'dem', 'Phấn bướm', { waves: 9, budget: 3.8, growth: 1.22, startSun: 200, pool: { sau: 2, buom: 1, oc: 1, cua: 1, kien: 1 }, from: { buom: 3 }, flags: [5, 9], cardsAfter: [3, 6], reward: 95, meet: 'buom' }),
  L('3-4', 'dem', 'Mùi hôi trong đêm', { waves: 10, budget: 4, growth: 1.2, startSun: 200, pool: { sau: 2, boxit: 2, qua: 1, chuot: 1 }, from: { boxit: 2 }, flags: [5, 10], cardsAfter: [3, 7], reward: 100, meet: 'boxit' }),
  L('3-5', 'dem', 'Quạ Chúa', { waves: 9, budget: 4.2, growth: 1.19, startSun: 225, pool: { sau: 2, qua: 2, buom: 1, chuot: 1 }, flags: [5], boss: 'quachua', cardsAfter: [2, 4, 7], reward: 200 }),

  L('4-1', 'rung', 'Vào rừng', { waves: 9, budget: 4.2, growth: 1.21, pool: { sau: 2, caocao: 2, boxit: 1, kien: 1 }, flags: [5, 9], cardsAfter: [3, 6], blocked: [[1, 4], [3, 4]], reward: 105 }),
  L('4-2', 'rung', 'Heo húc', { waves: 9, budget: 4.8, growth: 1.2, pool: { sau: 2, heo: 1, chuot: 2, kien: 1 }, from: { heo: 4 }, flags: [5, 9], cardsAfter: [3, 6], blocked: [[0, 3], [4, 3]], reward: 110, meet: 'heo' }),
  L('4-3', 'rung', 'Trên trời dưới đất', { waves: 10, budget: 5, growth: 1.19, pool: { qua: 2, buom: 1, cua: 2, oc: 1, caocao: 1 }, flags: [5, 10], cardsAfter: [3, 6, 8], blocked: [[2, 5]], reward: 120 }),
  L('4-4', 'rung', 'Tổng tấn công', { waves: 11, budget: 5.4, growth: 1.185, pool: { sau: 1, chuot: 1, oc: 1, caocao: 1, qua: 1, cua: 1, boxit: 1, buom: 1, heo: 1 }, flags: [4, 8, 11], cardsAfter: [2, 5, 8], blocked: [[1, 2], [3, 6]], reward: 140 }),
  L('4-5', 'rung', 'Heo Tinh', { waves: 10, budget: 5.6, growth: 1.175, pool: { sau: 1, chuot: 2, heo: 1, cua: 1, boxit: 1, kien: 2 }, flags: [5], boss: 'heotinh', cardsAfter: [2, 4, 6, 8], blocked: [], startSun: 200, reward: 300 }),
];
export const LEVEL = Object.fromEntries(LEVELS.map((l) => [l.id, l]));

// Vô tận: không có đợt cuối. Loại quái mở dần, trùm mỗi 10 đợt.
export const ENDLESS = {
  id: 'vo-tan', name: 'Vô Tận', startSun: 250, gap: 23, budget: 2, growth: 1.13,
  rows: [0, 1, 2, 3, 4], water: [], blocked: [],
  pool: { sau: 3, kien: 2, chuot: 2, oc: 1.5, caocao: 1.5, qua: 1.5, cua: 1.5, boxit: 1.5, buom: 1, heo: 1 },
  from: { kien: 2, chuot: 3, oc: 5, caocao: 6, qua: 8, cua: 9, boxit: 11, buom: 13, heo: 15 },
  flagEvery: 5, bossEvery: 10, bossOrder: ['vuasau', 'cuachua', 'quachua', 'heotinh'],
  cardEvery: 2, hpFrom: 12, hpPerWave: 0.05, // sau đợt 12 quái thêm 5% máu mỗi đợt
  coinPerWave: 9,
  unlockAfter: '1-3',
};

// Thử thách: rules do engine đọc.
export const CHALLENGES = [
  { id: 'nang-han', name: 'Nắng Hạn', garden: 'vuon', desc: 'Không có nắng rơi, không được mang Sen. Vào trận với 1500 nắng.', after: '1-5', reward: 180,
    rules: { noSky: true, ban: ['sen'] }, startSun: 1500, waves: 8, budget: 3, growth: 1.25, gap: 22, flags: [4, 8], cardsAfter: [4], pool: { sau: 3, kien: 2, chuot: 2, oc: 1 } },
  { id: 'ba-cay', name: 'Ba Cây Chụm Lại', garden: 'ruong', desc: 'Chỉ mang được 3 loại cây.', after: '2-2', reward: 200,
    rules: { slots: 3 }, startSun: 200, waves: 8, budget: 3, growth: 1.24, gap: 24, flags: [4, 8], cardsAfter: [3, 6], pool: { sau: 3, chuot: 2, oc: 1, caocao: 1 } },
  { id: 'phien-cho', name: 'Phiên Chợ', garden: 'vuon', desc: 'Không tốn nắng để trồng. Chợ phát cây ngẫu nhiên, có gì dùng nấy.', after: '2-3', reward: 220,
    rules: { belt: { every: 6, max: 8, pool: { ot: 4, bacha: 2, saurieng: 3, tre: 2, mit: 2, macco: 2, chanh: 2 } }, noSky: true }, startSun: 0, waves: 10, budget: 3, growth: 1.22, gap: 22, flags: [5, 10], cardsAfter: [3, 6], pool: { sau: 3, kien: 2, chuot: 2, oc: 1, caocao: 1 } },
  { id: 'loan-the', name: 'Loạn Thẻ', garden: 'dem', desc: 'Đợt nào cũng được chọn thẻ, nhưng quái đông gấp rưỡi.', after: '3-1', reward: 240,
    rules: { cardEveryWave: true, budgetMul: 1.5 }, startSun: 250, waves: 10, budget: 3, growth: 1.2, gap: 23, flags: [5, 10], cardsAfter: [], pool: { sau: 3, kien: 2, chuot: 2, qua: 1, caocao: 1 } },
  { id: 'khong-trau', name: 'Mất Trâu', garden: 'rung', desc: 'Không có trâu giữ nhà, quái chạy nhanh hơn 20%.', after: '4-1', reward: 280,
    rules: { noBuffalo: true, speedMul: 1.2 }, startSun: 200, waves: 9, budget: 3.6, growth: 1.2, gap: 24, flags: [5, 9], cardsAfter: [3, 6], pool: { sau: 2, chuot: 2, caocao: 1, cua: 1, boxit: 1 } },
  { id: 'bon-trum', name: 'Họp Mặt Trùm', garden: 'rung', desc: 'Bốn trùm lần lượt ra sân.', after: '4-5', reward: 600,
    rules: { bosses: { 3: 'vuasau', 6: 'cuachua', 9: 'quachua', 12: 'heotinh' } }, startSun: 400, waves: 12, budget: 4, growth: 1.12, gap: 34, flags: [], cardsAfter: [2, 4, 6, 8, 10], pool: { sau: 2, chuot: 1, oc: 1, cua: 1, qua: 1, boxit: 1 } },
].map((c) => ({ rows: [0, 1, 2, 3, 4], water: [], blocked: [], ...c }));
export const CHALLENGE = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));
