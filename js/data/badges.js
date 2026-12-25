// Huy hiệu. Mỗi cái: id, tên, lời mô tả, xu thưởng, hình (pic), hạng (dong/bac/vang) và một trong hai cách đạt:
//   of(c)   -> [đã có, cần có]: đếm dần, Sổ tay vẽ thanh tiến độ.
//   when(c) -> đúng hay sai: thành tích của đúng một trận, chỉ xét lúc trận vừa xong.
// c = { s: bản lưu sau trận, open: số cây đã mở, r: kết quả trận, mode, def }. Ngoài trận thì chỉ có s và open.
// decor: đồ trang trí hiện lên ở tranh bìa trang chủ (js/render/scenery/decor.js).
import { LEVELS, CHALLENGES, TET_LEVELS, FEST_LEVELS } from './levels.js';
import { mapWon } from '../custom.js';
import { HARD_LEVELS } from './hard.js';
import { PLANTS, PLANT } from './plants.js';
import { PLANT_META } from './nursery.js';
import { WEAR } from './wear.js';
import { COMBOS } from './combos.js';
import { ENEMIES, BOSSES } from './enemies.js';

const passed = (garden) => ({ s }) => { const l = LEVELS.filter((x) => x.garden === garden); return [l.filter((x) => s.levels[x.id] > 0).length, l.length]; };
const stars = (s) => Object.values(s.levels).reduce((a, b) => a + b, 0);
const HITS = ['shot', 'lance', 'lob', 'spray', 'trap'];
const fighters = (r) => (r.used || []).filter((id) => HITS.includes(PLANT[id].attack));
/** Màn chiến dịch từ khu thứ hai trở đi: khu đầu dễ quá, không tính là thành tích. */
const real = ({ r, mode, def }) => r.won && mode === 'campaign' && def.garden !== 'vuon';

const festWon = (s, id) => FEST_LEVELS.filter((l) => l.season === id && s.challenges[l.id]).length;
export const BADGES = [
  { id: 'mo-hang', name: 'Mở Hàng', desc: 'Thắng màn đầu tiên', coins: 30, tier: 'dong', pic: ['plant', 'sen'], of: ({ s }) => [Math.min(1, s.levels['1-1'] || 0), 1] },
  { id: 'chu-vuon', name: 'Chủ Vườn', desc: 'Qua hết Vườn Nhà', coins: 60, tier: 'dong', pic: ['enemy', 'vuasau'], of: passed('vuon'), decor: 'long-den' },
  { id: 'lao-nong', name: 'Lão Nông', desc: 'Qua hết Ruộng Nước', coins: 80, tier: 'bac', pic: ['enemy', 'cuachua'], of: passed('ruong') },
  { id: 'thuc-dem', name: 'Thức Đêm', desc: 'Qua hết Vườn Đêm', coins: 110, tier: 'bac', pic: ['enemy', 'quachua'], of: passed('dem'), decor: 'den-sao' },
  { id: 'ke-giu-rung', name: 'Người Giữ Rừng', desc: 'Qua hết Rừng Sương', coins: 160, tier: 'vang', pic: ['enemy', 'heotinh'], of: passed('rung'), decor: 'cau-vong' },
  { id: 'lai-ghe', name: 'Lái Ghe', desc: 'Qua hết Chợ Nổi', coins: 200, tier: 'vang', pic: ['enemy', 'sauchua'], of: passed('cho') },
  { id: 'ba-chuc-sao', name: 'Ba Chục Sao', desc: 'Gom 30 sao chiến dịch', coins: 100, tier: 'bac', pic: ['icon', 'star'], of: ({ s }) => [stars(s), 30] },
  { id: 'du-sao', name: 'Sao Đầy Trời', desc: 'Đủ 3 sao ở mọi màn', coins: 400, tier: 'vang', pic: ['icon', 'star'], of: ({ s }) => [stars(s), LEVELS.length * 3] },

  { id: 'mat-tay-ghep', name: 'Mát Tay Ghép', desc: 'Tìm ra 5 cách ghép cây', coins: 50, tier: 'dong', pic: ['plant', 'gung'], of: ({ s }) => [s.combos.length, 5] },
  { id: 'vua-ghep', name: 'Vua Ghép Cây', desc: 'Tìm ra mọi cách ghép cây', coins: 200, tier: 'vang', pic: ['plant', 'mit'], of: ({ s }) => [s.combos.length, COMBOS.length], decor: 'co-hoi' },
  { id: 'nam-chieu', name: 'Vườn Kết Đôi', desc: 'Có 5 chiêu ghép khác nhau trong một trận thắng', coins: 80, tier: 'bac', pic: ['plant', 'bacha'], when: ({ r }) => r.won && (r.mixes || []).length >= 5 },

  { id: 'khong-trau', name: 'Trâu Ngủ Ngon', desc: 'Thắng mà không con trâu nào phải chạy', coins: 40, tier: 'dong', pic: ['enemy', 'trau'], when: ({ r, def }) => r.won && !r.buffaloUsed && !def.rules?.noBuffalo && !def.tutorial },
  { id: 'nguyen-vuon', name: 'Nguyên Vẹn', desc: 'Từ khu 2, thắng màn mà không mất cây nào', coins: 80, tier: 'bac', pic: ['plant', 'saurieng'], when: (c) => real(c) && !c.r.plantsLost },
  { id: 'huc-tam', name: 'Dọn Đường', desc: 'Một cú húc hạ 8 con quái', coins: 90, tier: 'bac', pic: ['icon', 'ram'], when: ({ r }) => r.bestRam >= 8 },
  { id: 'thot-tim', name: 'Thót Tim', desc: 'Thắng sau khi ít nhất 4 con trâu đã chạy', coins: 50, tier: 'dong', pic: ['icon', 'heart'], when: ({ r }) => r.won && r.buffaloUsed >= 4 },
  { id: 'chi-tre', name: 'Lũy Tre Làng', desc: 'Hạ trùm mà cây đánh chỉ có Tre', coins: 180, tier: 'vang', pic: ['plant', 'tre'], when: ({ r }) => r.won && r.bosses > 0 && !!r.used && fighters(r).length === 1 && r.used.includes('tre') },
  { id: 'khong-sen', name: 'Nhịn Nắng', desc: 'Thắng màn chiến dịch mà không trồng Sen', coins: 80, tier: 'bac', pic: ['item', 'sun'], when: ({ r, mode, def }) => r.won && mode === 'campaign' && !def.tutorial && !!r.used && !r.used.includes('sen') },
  { id: 'ba-loai', name: 'Ít Mà Chất', desc: 'Từ khu 2, thắng màn chỉ với 3 loại cây', coins: 90, tier: 'bac', pic: ['item', 'seedbag'], when: (c) => real(c) && !!c.r.used && c.r.used.length <= 3 },
  { id: 'khong-nang', name: 'Mộc Mạc', desc: 'Từ khu 2, thắng màn mà không nâng cấp cây nào', coins: 120, tier: 'bac', pic: ['plant', 'ot'], when: (c) => real(c) && c.r.upgrades === 0 },
  { id: 'cap-ba', name: 'Vườn Xịn', desc: 'Thắng khi trên sân có 8 cây cấp 3', coins: 80, tier: 'bac', pic: ['plant', 'dua'], when: ({ r }) => r.won && r.maxed >= 8 },
  { id: 'goi-som', name: 'Nóng Ruột', desc: 'Gọi sớm 5 đợt trong một trận thắng', coins: 60, tier: 'dong', pic: ['icon', 'horn'], when: ({ r }) => r.won && r.calls >= 5 },

  { id: 'diet-100', name: 'Bắt Sâu', desc: 'Hạ 100 con quái', coins: 40, tier: 'dong', pic: ['enemy', 'sau'], of: ({ s }) => [s.tally.kills, 100] },
  { id: 'diet-1000', name: 'Sạch Bờ Ruộng', desc: 'Hạ 1.000 con quái', coins: 120, tier: 'bac', pic: ['enemy', 'cua'], of: ({ s }) => [s.tally.kills, 1000] },
  { id: 'diet-5000', name: 'Khắc Tinh Của Sâu', desc: 'Hạ 5.000 con quái', coins: 300, tier: 'vang', pic: ['enemy', 'boxit'], of: ({ s }) => [s.tally.kills, 5000] },
  { id: 'trum-10', name: 'Thợ Săn Trùm', desc: 'Hạ 10 con trùm', coins: 150, tier: 'bac', pic: ['enemy', 'heo'], of: ({ s }) => [s.tally.bosses, 10] },

  { id: 'vo-tan-10', name: 'Trụ Được', desc: 'Qua 10 đợt Vô tận', coins: 60, tier: 'dong', pic: ['icon', 'loop'], of: ({ s }) => [s.endless.best, 10] },
  { id: 'vo-tan-20', name: 'Lì Lợm', desc: 'Qua 20 đợt Vô tận', coins: 130, tier: 'bac', pic: ['icon', 'loop'], of: ({ s }) => [s.endless.best, 20] },
  { id: 'vo-tan-35', name: 'Bất Khuất', desc: 'Qua 35 đợt Vô tận', coins: 300, tier: 'vang', pic: ['icon', 'loop'], of: ({ s }) => [s.endless.best, 35] },
  { id: 'vao-du', name: 'Gan Lì', desc: 'Thắng 5 màn Vườn Dữ', coins: 150, tier: 'bac', pic: ['enemy', 'heo'], of: ({ s }) => [Object.keys(s.hard).length, 5] },
  { id: 'chua-du', name: 'Chúa Vườn Dữ', desc: 'Thắng hết Vườn Dữ', coins: 500, tier: 'vang', pic: ['enemy', 'heotinh'], of: ({ s }) => [Object.keys(s.hard).length, HARD_LEVELS.length] },
  { id: 'mua-bao', name: 'Vững Như Kiềng', desc: 'Thắng thử thách Mùa Bão', coins: 100, tier: 'bac', pic: ['icon', 'sam'], when: (c) => !!c.s.challenges['mua-bao'] },
  { id: 'thu-thach', name: 'Chịu Chơi', desc: 'Thắng mọi thử thách', coins: 250, tier: 'vang', pic: ['icon', 'bolt'], of: ({ s }) => [CHALLENGES.filter((c) => s.challenges[c.id]).length, CHALLENGES.length], decor: 'ga-trong' },
  { id: 'an-tet', name: 'Ăn Tết Lớn', desc: 'Thắng cả ba màn Tết, chỉ mở dịp Tết', coins: 200, tier: 'vang', pic: ['item', 'lixi'], of: ({ s }) => [TET_LEVELS.filter((c) => s.challenges[c.id]).length, TET_LEVELS.length], decor: 'canh-mai' },
  { id: 'cho-quen', name: 'Khách Quen', desc: 'Đi phiên chợ 7 ngày', coins: 100, tier: 'bac', pic: ['icon', 'lantern'], of: ({ s }) => [s.daily.days, 7], decor: 'dieu' },
  { id: 'cho-ba-sao', name: 'Đắt Hàng', desc: 'Thắng phiên chợ với 3 sao', coins: 80, tier: 'bac', pic: ['item', 'coin'], when: ({ r, mode }) => r.won && mode === 'daily' && r.stars === 3 },

  { id: 'nhan-loi', name: 'Dám Chơi', desc: 'Thắng một lời thách của bạn bè', coins: 60, tier: 'dong', pic: ['icon', 'horn'], of: ({ s }) => [Math.min(1, s.duels.wins), 1] },
  { id: 'chua-thua-ai', name: 'Chưa Ngán Ai', desc: 'Thắng 10 lời thách', coins: 200, tier: 'bac', pic: ['icon', 'horn'], of: ({ s }) => [Math.min(10, s.duels.wins), 10] },
  { id: 'len-duong', name: 'Lên Đường', desc: 'Hạ trùm chặng đầu trong một chuyến đi buôn', coins: 80, tier: 'dong', pic: ['icon', 'cart'], of: ({ s }) => [Math.min(5, s.trip.best), 5] },
  { id: 'tron-chuyen', name: 'Buôn May Bán Đắt', desc: 'Đi trọn một chuyến buôn', coins: 250, tier: 'vang', pic: ['icon', 'cart'], of: ({ s }) => [Math.min(1, s.trip.wins), 1] },
  { id: 'lai-lon', name: 'Lái Buôn Lão Luyện', desc: 'Đi trọn chuyến cấp 3', coins: 400, tier: 'vang', pic: ['item', 'seedbag'], of: ({ s }) => [Math.min(4, s.trip.tier), 4] },

  { id: 'nhap-vai', name: 'Nhập Vai', desc: 'Phá được vườn đầu tiên khi làm quái', coins: 40, tier: 'dong', pic: ['enemy', 'sau'], of: ({ s }) => [Math.min(1, Object.keys(s.raids).length), 1] },
  { id: 'pha-lang', name: 'Phá Làng Phá Xóm', desc: 'Phá hết 10 vườn khi làm quái', coins: 250, tier: 'vang', pic: ['enemy', 'heo'], of: ({ s }) => [Object.keys(s.raids).length, 10] },
  { id: 'pha-co', name: 'Phá Cỗ', desc: 'Thắng cả hai màn Trung Thu, chỉ mở dịp rằm tháng Tám', coins: 150, tier: 'vang', pic: ['item', 'den-keo'], of: ({ s }) => [festWon(s, 'trang'), 2] },
  { id: 'nghi-he', name: 'Nghỉ Hè', desc: 'Thắng cả hai màn mùa hè, chỉ mở từ tháng 6 tới tháng 8', coins: 150, tier: 'vang', pic: ['item', 'dieu'], of: ({ s }) => [festWon(s, 'he'), 2] },
  { id: 'co-ban', name: 'Có Bạn Có Bè', desc: 'Đón cả ba con vật về nuôi', coins: 80, tier: 'bac', pic: ['pet', 'cho'], of: ({ s }) => [Object.keys(s.pets.own).length, 3] },
  { id: 'be-boi', name: 'Mát Tay Nuôi', desc: 'Nuôi một con vật lên cấp cao nhất', coins: 120, tier: 'vang', pic: ['pet', 'ga'], of: ({ s }) => [Math.max(0, ...Object.values(s.pets.own)), 5] },
  { id: 'thoi-trang', name: 'Vườn Thời Trang', desc: 'Sắm đủ mọi món trang phục', coins: 100, tier: 'bac', pic: ['wear', 'non-la'], of: ({ s }) => [s.wear.own.length, WEAR.length] },
  { id: 'tho-ve', name: 'Tay Thợ Vườn', desc: 'Tự chế một màn và tự qua được', coins: 60, tier: 'bac', pic: ['item', 'ghe'], of: ({ s }) => [s.maps.mine.some((id) => mapWon(s, id)) ? 1 : 0, 1] },
  { id: 'du-cay', name: 'Đủ Mặt Cây', desc: 'Mở được mọi loại cây', coins: 120, tier: 'bac', pic: ['plant', 'chanh'], of: ({ open }) => [open, PLANTS.length] },
  { id: 'cay-cap-10', name: 'Cây Quý', desc: `Nâng một cây lên cấp ${PLANT_META.max} ở Vườn ươm`, coins: 150, tier: 'vang', pic: ['icon', 'pot'], of: ({ s }) => [Math.max(0, ...Object.values(s.plants)), PLANT_META.max] },
  { id: 'gap-het', name: 'Quen Mặt', desc: 'Gặp đủ mọi loại quái và trùm', coins: 100, tier: 'bac', pic: ['enemy', 'buom'], of: ({ s }) => [s.seen.enemies.length, ENEMIES.length + BOSSES.length] },
];
export const BADGE = Object.fromEntries(BADGES.map((b) => [b.id, b]));
export const DECOR_NAME = { 'long-den': 'Dây đèn lồng', 'den-sao': 'Đèn ông sao', 'cau-vong': 'Cầu vồng', 'co-hoi': 'Cờ hội', 'ga-trong': 'Gà trống nóc nhà', dieu: 'Diều sáo', 'canh-mai': 'Cành mai Tết' };
/** Đồ trang trí đang có, theo huy hiệu đã nhận. */
export const decorOf = (ids) => BADGES.filter((b) => b.decor && ids.includes(b.id)).map((b) => b.decor);
