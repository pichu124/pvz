// Đổi vai làm quái: máy trồng vườn, người chơi thả quái phá. Mỗi màn là một câu đố, không có đợt.
// garden: mỗi hàng là các ô từ sát nhà ra, viết tắt theo KEY, thêm số là cấp cây; '.' là ô trống.
// foes: quái được thả; sun: nắng có sẵn; par: còn dư từng này nắng thì được 2 sao, 3 sao.
// Đổi vườn, quái hay nắng thì chạy lại: node tools/raid.mjs (tìm cách phá rẻ nhất của từng hàng).
export const KEY = { S: 'sen', O: 'ot', R: 'saurieng', B: 'bacha', C: 'macco', T: 'tre', H: 'chanh', G: 'gung', M: 'mit', D: 'dua', K: 'khom', L: 'thanhlong' };
export const RAID = {
  after: '1-4', reward: 90,
  line: 5,       // chỉ thả được từ cột này ra ngoài
  gain: 75,      // ăn được một cây Sen thì cướp chừng này nắng
  linger: 60,    // con quái đứng ì quá chừng này giây thì trận kết thúc, khỏi kẹt
  price: { sau: 50, kien: 75, chuot: 75, caocao: 100, oc: 125, qua: 175, ech: 125, buom: 175, boxit: 150, cua: 175, heo: 300 },
  cd: 0.6,
};
const L = (n, garden, name, desc, foes, sun, par, rows) => ({
  id: `quai-${n}`, n, garden, name, desc, raid: { sun, par, foes, plan: rows }, rows: rows.length === 3 ? [1, 2, 3] : [0, 1, 2, 3, 4], seed: 9000 + n * 77,
  waves: 0, budget: 0, growth: 1, gap: 1, startSun: sun, flags: [], cardsAfter: [], water: [], blocked: [], pool: Object.fromEntries(foes.map((f) => [f, 1])), reward: RAID.reward + n * 10, rules: { noSky: true, noBuffalo: true },
});
export const RAIDS = [
  L(1, 'vuon', 'Ăn vụng lần đầu', 'Ớt bắn từng con một. Thả cả đàn thì nó bắn không xuể.', ['sau', 'kien'], 225, [50, 125], ['S . O . .', 'S . . . .', 'O S . . .']),
  L(2, 'vuon', 'Qua tường gai', 'Sầu Riêng đâm lại ai cắn nó. Có con biết nhảy qua.', ['sau', 'chuot', 'caocao'], 425, [50, 150], ['S . O . R', '. S . . .', 'O . S . R', 'S . . R .', 'S O . . .']),
  L(3, 'dem', 'Bay đêm', 'Mắc Cỡ nằm sát đất, chỉ chích được con đi bộ.', ['sau', 'kien', 'qua'], 975, [75, 175], ['S . C C .', 'S S O . .', 'O . C . .', 'S . R C .', 'S . O C .']),
  L(4, 'ruong', 'Vỏ dày', 'Bạc Hà làm chậm. Vỏ ốc chịu được nhiều viên.', ['sau', 'chuot', 'oc', 'caocao'], 275, [50, 125], ['S . B . .', 'S O O . .', 'S . B R .', 'S . O . R', 'S S . . .']),
  L(5, 'rung', 'Khiên cua', 'Khiên đỡ đạn phía trước, nhưng Tre đâm xuyên được.', ['kien', 'chuot', 'oc', 'cua'], 1050, [100, 200], ['S O O O .', 'S . T . .', 'S . O B .', 'S . C . R', 'S T . . R']),
  L(6, 'vuon', 'Phun từ xa', 'Bọ Xít đứng xa mà phun, không cần cắn tường gai.', ['sau', 'caocao', 'boxit', 'qua'], 775, [50, 125], ['S . R R .', 'S . H . R', 'S O . R .', 'S G O . .', 'S . M . R']),
  L(7, 'dem', 'Bướm đi kèm', 'Bướm Đêm hồi máu cho bạn đi cạnh.', ['sau', 'chuot', 'oc', 'buom'], 1225, [100, 250], ['S . O2 . .', 'S B O . .', 'S . K . .', 'S O . O R', 'S . B2 . .']),
  L(8, 'rung', 'Ủi sập cổng', 'Heo Rừng lấy đà húc đổ mọi bức tường.', ['kien', 'chuot', 'qua', 'heo'], 1400, [75, 200], ['S O . R2 R2', 'S . H2 . .', 'S O . . R2', 'S . M . R', 'S . T . C']),
  L(9, 'ruong', 'Vườn nhà giàu', 'Nhiều Sen là nhiều nắng. Phá hàng nào trước mới đáng?', ['sau', 'caocao', 'cua', 'boxit', 'ech'], 300, [50, 125], ['S S O . .', 'S . B . R', 'S S . H .', 'S S T . R', 'S O O R .']),
  L(10, 'cho', 'Pháo đài cuối', 'Vườn kín nhất làng. Tính kỹ rồi hãy thả.', ['kien', 'oc', 'qua', 'boxit', 'buom', 'heo'], 1775, [100, 200], ['S O2 . R2 .', 'S B O . R', 'S M . C R', 'S G T . R', 'S . L . R2']),
];
export const RAID_BY_ID = Object.fromEntries(RAIDS.map((r) => [r.id, r]));
/** Các cây máy trồng: [{ id, row, col, level }]. */
export const planOf = (def) => def.raid.plan.flatMap((line, i) => line.split(' ').flatMap((w, col) => (w === '.' ? [] : [{ id: KEY[w[0]], row: def.rows[i], col, level: Number(w[1]) || 1 }])));
