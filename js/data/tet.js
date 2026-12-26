// Dịp Tết: mùa mở theo ngày trên máy người chơi, ba màn đặc biệt, luật bao lì xì và dây pháo.
// Trong mùa Tết các màn này nằm đầu trang Thử thách; hết mùa thì cất đi, dấu "Đạt" vẫn giữ.

// Mùng Một theo lịch Việt Nam. Năm 2030 lệch lịch Trung Quốc một ngày. Hết bảng thì bổ sung thêm năm mới.
const NEW_YEAR = ['2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02', '2031-01-23', '2032-02-11', '2033-01-31', '2034-02-19', '2035-02-08', '2036-01-28', '2037-02-15', '2038-02-04', '2039-01-24', '2040-02-12'];
export const SEASON = { before: 45, after: 14 }; // mở trước Tết chừng này ngày, đóng sau rằm tháng Giêng

const DAY = 86_400_000, CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'], CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
/** Đang mùa Tết nào theo khóa ngày 'YYYY-MM-DD'; ngoài mùa thì null. left: còn mấy ngày tới mùng Một, số âm là đã qua. */
export function tetSeason(key) {
  const now = Date.parse(`${key}T00:00:00Z`);
  if (Number.isNaN(now)) return null;
  for (const day of NEW_YEAR) {
    const at = Date.parse(`${day}T00:00:00Z`), left = Math.round((at - now) / DAY);
    if (left > SEASON.before || left < -SEASON.after) continue;
    const y = +day.slice(0, 4), end = new Date(at + SEASON.after * DAY);
    return { year: y, name: `Tết ${CAN[(y + 6) % 10]} ${CHI[(y + 8) % 12]}`, left, until: `${end.getUTCDate()}/${end.getUTCMonth() + 1}` };
  }
  return null;
}
export const tetLine = (s) => (s.left > 0 ? `Còn ${s.left} ngày nữa là Tết.` : s.left === 0 ? 'Mùng Một Tết, chúc mừng năm mới!' : 'Chúc mừng năm mới!');

// Bao lì xì: chậu mai nở mỗi đợt một bao, quái ngã xuống đôi khi cũng rơi ra. gifts: trọng số món bên trong.
export const LIXI = { drop: 0.05, boss: 4, ttl: 14, gifts: { nang: 6, xu: 2, phao: 2 }, sun: [25, 50, 50, 75, 100], coin: [4, 6, 8, 12] };
// Dây pháo treo trên hàng: con quái đầu tiên chạm tới là nổ, xong phải chờ lì xì hoặc đợt cờ mới có dây khác. dmg nhân theo máu quái của đợt.
export const PHAO = { r: 1.5, dmg: 230, stun: 1 };

const T = (id, garden, name, desc, o) => ({ id, garden, name, desc, season: 'tet', hpFrom: 2, rows: [0, 1, 2, 3, 4], water: [], ...o, blocked: o.tet.mai, rules: o.rules || {} });
export const TET_LEVELS = [
  T('tet-1', 'vuon', 'Tiễn Ông Táo', 'Chậu mai mỗi đợt nở một bao lì xì, chạm để mở. Dây pháo tự nổ khi quái tới.', { after: '1-5', reward: 200,
    tet: { mai: [[1, 5], [3, 5]], phao: 6 }, startSun: 175, waves: 8, budget: 3.2, growth: 1.25, hpPerWave: 0.45, gap: 23, flags: [4, 8], cardsAfter: [3, 6], pool: { sau: 3, kien: 2, chuot: 1, oc: 1 } }),
  T('tet-2', 'ruong', 'Đám Cưới Chuột', 'Cả họ nhà chuột kéo nhau đi rước dâu, đông và chạy nhanh.', { after: '2-5', reward: 300,
    tet: { mai: [[0, 4], [2, 7], [4, 4]], phao: 7 }, rules: { speedMul: 1.12 }, startSun: 200, waves: 9, budget: 4, growth: 1.24, hpPerWave: 0.7, gap: 23, flags: [5, 9], cardsAfter: [3, 6], pool: { chuot: 6, sau: 1, kien: 1 } }),
  T('tet-3', 'dem', 'Đêm Giao Thừa', 'Pháo hoa rực trời, Quạ Chúa đến xông đất. Đừng cho vào nhà!', { after: '3-5', reward: 450,
    tet: { mai: [[0, 5], [2, 5], [4, 5]], phao: 6, sky: true }, rules: { bosses: { 10: 'quachua' } }, startSun: 225, waves: 10, budget: 4.4, growth: 1.24, hpPerWave: 0.85, gap: 24, flags: [4, 8], cardsAfter: [2, 5, 8], pool: { sau: 2, chuot: 2, caocao: 1, qua: 1, cua: 1, oc: 1 } }),
];
