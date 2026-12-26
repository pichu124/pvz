// Các dịp trong năm ngoài Tết: Trung Thu và mùa hè. Mùa mở theo ngày trên máy người chơi, như Tết.
import { TET_LEVELS, tetSeason, tetLine } from './tet.js';

// Rằm tháng Tám âm lịch. Hết bảng thì bổ sung thêm năm mới.
const FULL_MOON = ['2026-09-25', '2027-09-15', '2028-10-03', '2029-09-22', '2030-09-12', '2031-10-01', '2032-09-19', '2033-09-08', '2034-09-27', '2035-09-16', '2036-10-04', '2037-09-24', '2038-09-13', '2039-10-02', '2040-09-20'];
export const MOON = { before: 30, after: 5 };
export const SUMMER = { from: '06-01', to: '08-31' };
const DAY = 86_400_000, at = (key) => Date.parse(`${key}T00:00:00Z`);

export function moonSeason(key) {
  const now = at(key);
  for (const day of Number.isNaN(now) ? [] : FULL_MOON) {
    const left = Math.round((at(day) - now) / DAY);
    if (left > MOON.before || left < -MOON.after) continue;
    const end = new Date(at(day) + MOON.after * DAY);
    return { year: +day.slice(0, 4), name: 'Tết Trung Thu', left, until: `${end.getUTCDate()}/${end.getUTCMonth() + 1}` };
  }
  return null;
}
export function summerSeason(key) {
  if (Number.isNaN(at(key))) return null;
  const md = key.slice(5);
  return md >= SUMMER.from && md <= SUMMER.to ? { year: +key.slice(0, 4), name: 'Nghỉ Hè', left: 0, until: '31/8' } : null;
}

// Đèn kéo quân: ánh đèn quay lần lượt từng hàng. Quái trong hàng sáng mải xem nên đi chậm và ăn đòn đau hơn.
export const DEN = { every: 5, slow: 0.35, vuln: 0.25 };
// Lân: đợt cờ nào cũng ra múa ở hàng đông quái nhất. dmg nhân theo máu quái của đợt. gift: nắng để lại khi múa xong.
export const LAN = { wait: 10, speed: 1.5, r: 0.7, dmg: 260, stun: 1.4, gift: 75 };
// Diều: quắp con quái đi đầu (không quắp trùm) đem thả ngược về phía bờ rào.
export const DIEU = { every: 11, reach: 8, back: 3.4, dur: 1.5 };

const F = (id, season, garden, name, desc, o) => ({ id, garden, name, desc, season, hpFrom: 2, rows: [0, 1, 2, 3, 4], water: [], blocked: o.fest.den || [], ...o, rules: o.rules || {} });
export const FEST_LEVELS = [
  F('trang-1', 'trang', 'vuon', 'Rước Đèn', 'Đèn kéo quân soi từng hàng: quái mải xem, đi chậm và dễ bị đánh. Đợt cờ có lân ra múa.', { after: '1-5', reward: 200,
    fest: { den: [[2, 5]], lan: true }, startSun: 175, waves: 8, budget: 3.4, growth: 1.25, hpPerWave: 0.5, gap: 23, flags: [3, 6, 8], cardsAfter: [3, 6], pool: { sau: 3, chuot: 2, kien: 2, oc: 1 } }),
  F('trang-2', 'trang', 'dem', 'Phá Cỗ Đêm Rằm', 'Cua Chúa ngửi thấy mùi bánh nướng. Giữ mâm cỗ tới khi trăng lên đỉnh.', { after: '3-5', reward: 400,
    fest: { den: [[1, 5], [3, 5]], lan: true }, rules: { bosses: { 10: 'cuachua' } }, startSun: 225, waves: 10, budget: 3.7, growth: 1.23, hpPerWave: 0.7, gap: 25, flags: [4, 7, 9], cardsAfter: [2, 5, 8], pool: { sau: 3, chuot: 2, kien: 2, cua: 1 }, from: { cua: 5 } }),
  F('he-1', 'he', 'ruong', 'Thả Diều', 'Diều quắp con đi đầu đem thả ra xa. Chiều nào cũng có mưa rào.', { after: '2-5', reward: 250,
    fest: { dieu: true }, weather: [[3, 'mua'], [6, 'mua'], [9, 'mua']], startSun: 200, waves: 9, budget: 4, growth: 1.25, hpPerWave: 0.7, gap: 23, flags: [5, 9], cardsAfter: [3, 6], pool: { caocao: 3, sau: 2, chuot: 2, oc: 1 } }),
  F('he-2', 'he', 'vuon', 'Trưa Hè Cháy Nắng', 'Nắng rơi nhiều gấp rưỡi, quái cũng hăng hơn. Vua Sâu trốn nắng vào vườn.', { after: '3-5', reward: 400,
    fest: { dieu: true }, rules: { skyMul: 1.5, speedMul: 1.1, bosses: { 10: 'vuasau' } }, startSun: 225, waves: 10, budget: 4.3, growth: 1.24, hpPerWave: 0.8, gap: 24, flags: [4, 8], cardsAfter: [2, 5, 8], pool: { caocao: 2, kien: 2, boxit: 1, chuot: 2, heo: 1 } }),
];
const moonLine = (s) => (s.left > 0 ? `Còn ${s.left} ngày nữa là rằm.` : s.left === 0 ? 'Đêm nay trăng rằm!' : 'Trăng vẫn còn sáng.');

/** Mọi dịp trong năm. item: hình ở dải tên mùa; tag: chữ nhỏ trên nút Thử thách ở trang chủ. */
export const SEASONS = [
  { id: 'tet', item: 'lixi', tag: 'Tết!', levels: TET_LEVELS, of: tetSeason, line: tetLine },
  { id: 'trang', item: 'den-keo', tag: 'Rằm!', levels: FEST_LEVELS.filter((l) => l.season === 'trang'), of: moonSeason, line: moonLine },
  { id: 'he', item: 'dieu', tag: 'Hè!', levels: FEST_LEVELS.filter((l) => l.season === 'he'), of: summerSeason, line: () => 'Ve kêu, diều bay, nắng đầy sân.' },
];
export const seasonsOn = (key) => SEASONS.map((s) => ({ ...s, now: s.of(key) })).filter((s) => s.now);
