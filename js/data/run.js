// Chuyến Đi Buôn: ba chặng đường, mỗi chặng 5 bến, ngã rẽ tự chọn. Mọi con số và lời kể của chế độ này nằm ở đây.
// Tiền dọc đường gọi là "đồng", chỉ tiêu trong chuyến; xu thì về tới nhà mới tính.

export const RUN = {
  after: '1-5',                         // qua màn này thì mở
  start: { plants: { sen: 0, ot: 0 }, money: 30 },
  meta: { gui: 1 },                     // nhà vườn mang theo: ai đi buôn cũng như ai
  maxPlants: 8, step: 2, maxLv: 10,     // mỗi lần chăm được bấy nhiêu cấp vườn ươm
  money: { danh: 35, du: 60, trum: 80 }, moneyPerAct: 8, skip: 15,
  price: { plant: 65, up: 45, thuong: 32, hiem: 52, quy: 85, charm: 105, trau: 35 },
  restUp: 3,
  pay: { stop: 12, boss: 60, win: 300, perLv: 0.25 }, // xu mang về
  maxTier: 5, tierHp: 0.13, tierBudget: 0.05,         // cấp chuyến: mỗi cấp quái thêm máu, thêm đông
};

/** Loại bến. */
export const STOPS = {
  danh: { name: 'Quái chặn đường', desc: 'Thắng thì được chọn một món.' },
  du: { name: 'Ổ quái dữ', desc: 'Khó hơn hẳn, thắng thì được thêm một lá bùa.' },
  cho: { name: 'Chợ ven đường', desc: 'Mua cây, thẻ, bùa bằng đồng nhặt được.' },
  la: { name: 'Chuyện lạ', desc: 'Không biết trước là hên hay xui.' },
  nghi: { name: 'Quán nước', desc: 'Gọi trâu về, hoặc chăm một cây.' },
  trum: { name: 'Trùm giữ ải', desc: 'Hạ được là qua chặng, trâu về đủ, được chọn bùa.' },
};
/** Mỗi chặng 5 bến: số lối và trọng số loại bến ở từng bến. */
export const ROAD = [
  { n: 3, kinds: { danh: 1 } },
  { n: 3, kinds: { danh: 3, la: 2, cho: 1 } },
  { n: 3, kinds: { danh: 2, du: 2, la: 1.5 } },
  { n: 2, kinds: { nghi: 1, cho: 1 }, all: true },
  { n: 1, kinds: { trum: 1 } },
];

const FOES = {
  vuon: { pool: { sau: 3, kien: 2, chuot: 2 }, dread: { heo: 1 } },
  ruong: { pool: { sau: 2, oc: 1.5, caocao: 2, cua: 1.5, chuot: 1 }, dread: { heo: 1, boxit: 1 } },
  cho: { pool: { sau: 2, ech: 2, caloc: 1.5, chuot: 1.5 }, dread: { dia: 2, cua: 1 } },
  dem: { pool: { sau: 2, qua: 2, boxit: 1.5, chuot: 1.5, buom: 0.7 }, dread: { heo: 1, cua: 1.5 } },
  rung: { pool: { sau: 1.5, kien: 1.5, caocao: 1.5, boxit: 1.5, cua: 1 }, dread: { heo: 1.5, buom: 1 } },
};
/** Chặng nào có thể đi qua vườn nào, ai giữ ải. */
export const ACTS = [
  [{ garden: 'vuon', boss: 'vuasau', bossHp: 0.62 }],
  [{ garden: 'ruong', boss: 'cuachua', bossHp: 0.72 }, { garden: 'cho', boss: 'sauchua', bossHp: 0.34 }],
  [{ garden: 'dem', boss: 'quachua', bossHp: 1.25 }, { garden: 'rung', boss: 'heotinh', bossHp: 0.8 }],
];
export const foesOf = (garden) => FOES[garden];
export const LAND = {
  ruong: [{ water: [[2, 0], [2, 1]] }, { water: [[0, 1], [4, 1]] }, {}],
  rung: [{ blocked: [[1, 5], [3, 5]] }, { blocked: [[0, 4], [4, 4]] }, {}],
  cho: [{ riverEvery: 10, river: [{ row: 2, cols: [0, 1, 2, 3, 4, 5, 6, 7], swing: 3 }] }],
};
/** Sức quái theo độ sâu d (0 là bến đầu, 14 là trùm cuối). */
export const POWER = {
  waves: { danh: 5, du: 6, trum: 6 }, gap: 21, startSun: 275, growth: 1.27, hpPerWave: 0.1,
  budget: (d) => 1.15 + d * 0.19, hp: (d) => 0.85 + d * 0.08,
  hard: { danh: 1, du: 1.35, trum: 0.8 },
};

// Bùa: mỗi lá đổi luật cả chuyến. mods và special như thẻ (js/data/cards.js); rules nhân vào def.rules; sun cộng nắng đầu trận.
// need: phải có một trong các cây này thì mới đưa ra.
export const CHARMS = [
  { id: 'ba-nong', name: 'Ớt Ba Nòng', icon: 'ot', need: ['ot'], desc: 'Ớt bắn cả ba hàng, nhưng mỗi viên yếu đi 40%.', mods: [{ plant: 'ot', set: { lanes: 1 }, mul: { dmg: 0.6 } }] },
  { id: 'sen-tham', name: 'Sen Tham Nắng', icon: 'sen', need: ['sen'], desc: 'Sen tạo thêm 70% nắng, nhưng mọi hạt đắt thêm 15%.', mods: [{ plant: 'sen', mul: { sunAmount: 1.7 } }], rules: { costMul: 1.15 } },
  { id: 'nong-voi', name: 'Nóng Vội', pic: 'chi-mang', desc: 'Mọi cây đánh nhanh hơn 35%, nhưng chỉ còn nửa máu.', mods: [{ mul: { every: 0.74, hp: 0.5 } }] },
  { id: 'trau-say', name: 'Trâu Say', pic: 'ram', desc: 'Thanh húc đầy nhanh gấp đôi, nhưng quái đi nhanh hơn 8%.', special: { rageMul: 1, enemySpeedMul: 1.08 } },
  { id: 'cua-de-danh', name: 'Của Để Dành', pic: 'tui-nang', desc: 'Vào trận có thêm 300 nắng, nhưng trời không rơi nắng nữa.', sun: 300, rules: { noSky: true } },
  { id: 'troi-thuong', name: 'Trời Thương', pic: 'giong', desc: 'Nắng rơi nhanh gấp đôi, nhưng Sen tạo ít đi 30%.', mods: [{ plant: 'sen', mul: { sunAmount: 0.7 } }], rules: { skyMul: 2 } },
  { id: 'bua-yeu', name: 'Bùa Ếm', pic: 'dam-lay', desc: 'Quái mất 25% máu, nhưng kéo tới đông hơn 20%.', rules: { hpMul: 0.75, budgetMul: 1.2 } },
  { id: 'tay-moc', name: 'Mắn Hạt', pic: 'hat-giong', desc: 'Hạt hồi nhanh gần gấp đôi, nhưng đắt thêm 10%.', rules: { cdMul: 0.55, costMul: 1.1 } },
  { id: 'gai-gia', name: 'Gai Già', icon: 'saurieng', need: ['saurieng'], desc: 'Gai Sầu Riêng đau gấp bốn, nhưng vỏ mỏng đi một phần tư.', mods: [{ plant: 'saurieng', mul: { reflect: 4, hp: 0.75 } }] },
  { id: 'trai-to', name: 'Trái Khổng Lồ', icon: 'mit', need: ['mit', 'dua'], desc: 'Mít và Dừa nổ rộng, đau thêm 40%, nhưng ném chậm hơn 20%.', mods: [{ tag: 'nem', mul: { dmg: 1.4, every: 1.2 }, max: { splash: 1.6, splashMul: 0.6 } }] },
  { id: 'hoi-cua', name: 'Hôi Của', pic: 'thu-hoach', desc: 'Hạ quái được thêm 6 nắng, nhưng vào trận ít đi 100 nắng.', sun: -100, special: { sunOnKill: 6 } },
  { id: 'bang-gia', name: 'Băng Giá', icon: 'bacha', need: ['bacha'], desc: 'Bạc Hà cứ 4 phát lại đóng băng quái, nhưng yếu đi 25%.', mods: [{ plant: 'bacha', max: { freezeTime: 1.4 }, set: { freezeEvery: 4 }, mul: { dmg: 0.75 } }] },
  { id: 'phao-day', name: 'Xác Pháo', pic: 'no-xac', desc: 'Quái chết có 40% cơ hội nổ, nhưng cây mất 15% máu.', mods: [{ mul: { hp: 0.85 } }], special: { boomChance: 0.4, boomDmg: 90 } },
  { id: 'sinh-doi', name: 'Bóng Đôi', pic: 'song-sinh', desc: 'Một phần ba số phát bắn ra đôi, nhưng mọi đòn yếu đi 12%.', mods: [{ mul: { dmg: 0.88 } }], special: { doubleShot: 0.33 } },
  { id: 'mat-lao', name: 'Lao Hai Đầu', icon: 'tre', need: ['tre', 'khom'], desc: 'Tre và Khóm phóng cả ba hàng, nhưng yếu đi 45%.', mods: [{ tag: 'xuyen', set: { lanes: 1 }, mul: { dmg: 0.55 } }] },
  { id: 'loi-khoe', name: 'Khéo Miệng', pic: 'xu-le', desc: 'Mọi thứ ở chợ rẻ đi 40%.', shop: 0.6 },
  { id: 'chuong-dong', name: 'Chuông Đồng', pic: 'chuong', desc: 'Thắng một trận là một con trâu đi lạc tìm về.', back: 1 },
];
export const CHARM = Object.fromEntries(CHARMS.map((c) => [c.id, c]));

// Chuyện lạ. Mỗi lựa chọn: text, cost (đồng), do (được gì), hoặc odds + win + lose (hên xui).
// do: money, buffalo (+ gọi về, - mất), plant, up (số lần chăm cây ngẫu nhiên), card (bậc thẻ), charm, sun (nắng đầu mọi trận).
export const TALES = [
  { id: 'thay-boi', name: 'Thầy bói mù', pic: ['item', 'seedbag'], text: 'Ông thầy sờ tay bạn rồi gật gù: "Có tiền thì có bùa."', choices: [{ text: 'Mua một lá', cost: 45, do: { charm: 1 } }, { text: 'Xin coi chay', odds: 0.3, win: { charm: 1 }, lose: {} }, { text: 'Đi tiếp', do: {} }] },
  { id: 'ba-cu', name: 'Bà cụ gánh hạt', pic: ['plant', 'mit'], text: 'Gánh nặng quá, bà cụ nhờ trâu của bạn chở giúp một đoạn.', choices: [{ text: 'Cho mượn trâu, nhận hạt lạ', do: { buffalo: -1, plant: 1 } }, { text: 'Tự gánh giúp, nhận 30 đồng', do: { money: 30 } }] },
  { id: 'gieng-co', name: 'Giếng cổ', pic: ['item', 'coin'], text: 'Dưới đáy giếng lấp lánh thứ gì đó. Thò tay xuống không?', choices: [{ text: 'Thò tay', odds: 0.6, win: { money: 70 }, lose: { buffalo: -1 } }, { text: 'Múc nước tưới cây', do: { up: 1 } }] },
  { id: 'ong-tien', name: 'Ông tiên câu cá', pic: ['enemy', 'caloc'], text: 'Ông cụ râu bạc bảo: "Ta chỉ cho một món thôi nhé."', choices: [{ text: 'Xin một lá thẻ hiếm', do: { card: 'hiem' } }, { text: 'Xin nắng', do: { sun: 40 } }, { text: 'Xin trâu về', do: { buffalo: 2 } }] },
  { id: 'xoc-dia', name: 'Sòng xóc đĩa', pic: ['item', 'coin'], text: 'Mấy chú chuột chụm đầu bên gốc đa: "Chẵn hay lẻ nào?"', choices: [{ text: 'Đặt 30 đồng', cost: 30, odds: 0.5, win: { money: 80 }, lose: {} }, { text: 'Lật chiếu đuổi bạc', odds: 0.55, win: { money: 40, up: 1 }, lose: { buffalo: -1 } }, { text: 'Đi tiếp', do: {} }] },
  { id: 'mieu-hoang', name: 'Miếu hoang', pic: ['enemy', 'qua'], text: 'Trong miếu có lá bùa cũ. Quạ đậu kín mái, nhìn bạn chằm chằm.', choices: [{ text: 'Lấy bùa, mất một con trâu', do: { charm: 1, buffalo: -1 } }, { text: 'Thắp nhang rồi đi', do: { sun: 20 } }] },
  { id: 'vuon-hoang', name: 'Vườn bỏ hoang', pic: ['plant', 'thanhlong'], text: 'Vườn không chủ, cây còn sống, đất còn tốt.', choices: [{ text: 'Bứng một cây', do: { plant: 1 } }, { text: 'Lấy đất tốt bón cây', do: { up: 2 } }] },
  { id: 'lai-buon', name: 'Lái buôn vội', pic: ['item', 'seedbag'], text: '"Đang gấp, bán rẻ hết, không trả giá nha!"', choices: [{ text: 'Mua hai lần chăm cây', cost: 45, do: { up: 2 } }, { text: 'Mua thẻ hiếm', cost: 35, do: { card: 'hiem' } }, { text: 'Đi tiếp', do: {} }] },
  { id: 'trau-lac', name: 'Trâu lạc', pic: ['enemy', 'trau'], text: 'Một con trâu lạ đứng giữa đường, không ai nhận.', choices: [{ text: 'Dắt theo', do: { buffalo: 1 } }, { text: 'Tìm chủ trả lại', odds: 0.6, win: { money: 60 }, lose: { money: 15 } }] },
];
export const TALE = Object.fromEntries(TALES.map((t) => [t.id, t]));
