// Phiên chợ mỗi ngày: đề sinh từ ngày trên máy người chơi, cùng ngày thì ai cũng gặp đúng một đề.
// Để so điểm công bằng, trận này không tính Vườn ươm: mọi người đều chơi bằng cây gốc (DAILY.meta).
// Sửa số hay danh sách ở đây là đổi đề của mọi ngày, kể cả hôm nay.

export const DAILY = {
  after: '1-3',                 // qua màn này thì chợ mở
  reward: 120,                  // lần thắng đầu trong ngày
  streak: 25, streakMax: 7,     // chơi n ngày liên tiếp được thêm 25 × n xu, từ ngày thứ 7 giữ mức cao nhất
  minWaves: 3,                  // qua chừng này đợt thì tính là có đi chợ hôm đó
  meta: { plants: {}, home: { gui: 1 } },
};

const B = { waves: 9, budget: 2.6, growth: 1.22, hpPerWave: 0.22, hpFrom: 2, gap: 23, startSun: 225, flags: [5, 9], cardsAfter: [3, 6] };

// tune: hệ số nhân lên B, cho từng luật dễ khó ngang nhau. need: cây phải có trong bộ. ban: không phát.
export const TWISTS = [
  { id: 'nang-ngap', name: 'Nắng Ngập Vườn', desc: 'Nắng rơi nhanh gấp ba, quái kéo tới đông hơn.', rules: { skyMul: 3 }, tune: { budget: 1.45, hpPerWave: 1.3 } },
  { id: 'dai-ha-gia', name: 'Đại Hạ Giá', desc: 'Hạt giống bán nửa giá, quái dày đòn hơn.', rules: { costMul: 0.5 }, tune: { budget: 1.5, hpPerWave: 2.7 } },
  { id: 'quai-voi', name: 'Quái Vội', desc: 'Quái chạy nhanh hơn 40% nhưng mỏng máu.', rules: { speedMul: 1.4, hpMul: 0.85 }, tune: {} },
  { id: 'trau-nghi', name: 'Trâu Nghỉ Lễ', desc: 'Hôm nay không có trâu giữ nhà.', rules: { noBuffalo: true }, tune: { budget: 0.72, hpPerWave: 0.7 } },
  { id: 'the-day-tay', name: 'Thẻ Đầy Tay', desc: 'Đợt nào cũng được chọn thẻ, quái đông gần gấp rưỡi.', rules: { cardEveryWave: true, budgetMul: 1.4 }, tune: {} },
  { id: 'cay-gion', name: 'Cây Giòn', desc: 'Cây còn nửa máu nhưng đánh đau hơn 50%.', rules: { plantHp: 0.5, plantDmg: 1.5 }, tune: { hpPerWave: 1.9 } },
  { id: 'quai-khong-lo', name: 'Quái Khổng Lồ', desc: 'Quái ít hơn nhưng con nào cũng gấp đôi máu.', rules: { hpMul: 2, budgetMul: 0.6 }, tune: {} },
  { id: 'gio-lua', name: 'Hạt Nảy Vù Vù', desc: 'Hạt hồi nhanh gấp ba, mỗi đợt ập tới sớm hơn.', rules: { cdMul: 0.34 }, tune: { gap: 0.88 } },
  { id: 'cho-phat', name: 'Chợ Phát Hạt', desc: 'Không cần nắng để trồng: chợ đưa hạt nào trồng hạt đó.', rules: { belt: { every: 6, max: 8 } }, tune: { budget: 1.15, hpPerWave: 4, startSun: 0 } },
  { id: 'khong-nang', name: 'Trời Kín Mây', desc: 'Không có nắng rơi, không có Sen. Vào trận với 1700 nắng.', rules: { noSky: true, ban: ['sen'] }, tune: { startSun: 7.56 } },
];
export const TWIST = Object.fromEntries(TWISTS.map((t) => [t.id, t]));

const GARDEN_IDS = ['vuon', 'ruong', 'dem', 'rung'];
const WATER = [[[2, 0], [2, 1], [2, 2]], [[0, 1], [1, 1], [3, 1], [4, 1]], [[1, 0], [1, 1], [3, 0], [3, 1]]];
const BLOCKED = [[[1, 5], [3, 5]], [[0, 4], [4, 4]], [[2, 7], [1, 3]]];
const FOES = { kien: 3, chuot: 3, oc: 2, caocao: 2, qua: 2, cua: 1.5, boxit: 2, buom: 1, heo: 0.7 };
const FROM = { oc: 3, qua: 2, cua: 4, boxit: 3, buom: 4, heo: 5, caocao: 2 };
const FIGHTERS = { bacha: 2, macco: 1.5, tre: 2, chanh: 1.6, mit: 1.6, dua: 1.2 };
const AIR_OK = ['ot', 'bacha', 'tre', 'chanh'];
const BOSS = ['vuasau', 'cuachua', 'quachua', 'heotinh'];

const pad = (n) => String(n).padStart(2, '0');
const DAY = 86_400_000;
/** Ngày trên máy người chơi: '2026-12-25'. */
export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Số thứ tự của ngày, để biết hai ngày có liền nhau không. Khóa hỏng thì trả null. */
export function dayNumber(key) {
  const m = /^(20\d\d)-(\d\d)-(\d\d)$/.exec(key);
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]), d = new Date(t);
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? t / DAY : null;
}
export const dayText = (key) => { const [, m, d] = key.split('-'); return `${+d}/${+m}`; };

function dice(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (list) => list[Math.floor(next() * list.length)];
  /** n khóa khác nhau theo trọng số. */
  const draw = (weights, n) => {
    const left = { ...weights }, out = [];
    while (out.length < n && Object.keys(left).length) {
      let r = next() * Object.values(left).reduce((x, y) => x + y, 0), got = null;
      for (const k in left) { got = k; r -= left[k]; if (r < 0) break; }
      out.push(got); delete left[got];
    }
    return out;
  };
  return { next, pick, draw };
}

/** Luật xoay vòng theo từng lượt xáo, nên trong 10 ngày liền không luật nào lặp lại. */
function twistOf(n) {
  const len = TWISTS.length, round = Math.floor(n / len), order = TWISTS.map((t) => t.id), { next } = dice(Math.imul(round + 7, 0x9e3779b1));
  for (let i = len - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return TWIST[order[n % len]];
}

const cache = new Map();
/** Đề của một ngày, cùng dạng với CHALLENGES. Ngày không hợp lệ thì trả null. */
export function dailyDef(key) {
  if (cache.has(key)) return cache.get(key);
  const n = dayNumber(key);
  if (n === null) return null;
  const { next, pick, draw } = dice(Math.imul(n, 0x85ebca6b) ^ 0x5bd1e995), t = twistOf(n), sunday = (n + 4) % 7 === 0; // 1/1/1970 là thứ năm
  const garden = t.id === 'nang-ngap' ? pick(['vuon', 'ruong', 'rung']) : pick(GARDEN_IDS), ban = t.rules.ban || [];
  const boss = sunday ? BOSS[Math.floor(n / 7) % BOSS.length] : undefined;

  const foes = draw(FOES, 3 + Math.floor(next() * 2)).filter((id) => !(boss && id === 'heo'));
  const pool = { sau: 3 }, from = {};
  for (const id of foes) { pool[id] = Math.min(2, Math.max(1, Math.round(FOES[id] * 0.7))); if (FROM[id]) from[id] = FROM[id]; }

  // Bộ cây: Sen, một cây bắn rẻ, tường, rồi vài cây lạ; quái bay thì phải có đủ cây bắn tới.
  const kit = ban.includes('sen') ? ['ot', 'saurieng'] : ['sen', next() < 0.75 ? 'ot' : 'bacha', 'saurieng'];
  const extra = draw(Object.fromEntries(Object.entries(FIGHTERS).filter(([id]) => !kit.includes(id))), 3);
  if (next() < 0.3) extra[2] = 'gung';
  if ((pool.qua || pool.buom || boss === 'quachua') && !extra.some((id) => AIR_OK.includes(id))) extra[0] = kit.includes('bacha') ? 'tre' : 'bacha';
  const loadout = [...kit, ...extra];

  const by = (k) => B[k] * (t.tune[k] ?? 1), rules = JSON.parse(JSON.stringify(t.rules));
  if (rules.belt) rules.belt.pool = Object.fromEntries(loadout.filter((id) => id !== 'sen' && id !== 'gung').map((id) => [id, id === 'ot' ? 4 : id === 'saurieng' ? 3 : 2]));
  const def = {
    id: key, garden, name: t.name, desc: t.desc, twist: t.id, day: n, rules, loadout,
    rows: [0, 1, 2, 3, 4], waves: B.waves, budget: by('budget') * (boss ? 0.92 : 1), growth: B.growth, hpPerWave: by('hpPerWave') * (garden === 'dem' ? 0.8 : 1), hpFrom: B.hpFrom, gap: Math.round(by('gap')),
    startSun: Math.round(by('startSun') / 25) * 25 + (garden === 'dem' && !rules.noSky ? 50 : 0), flags: boss ? [5] : B.flags, cardsAfter: rules.cardEveryWave ? [] : boss ? [2, 4, 6, 8] : B.cardsAfter,
    pool, from, water: garden === 'ruong' ? pick(WATER) : [], blocked: garden === 'rung' ? pick(BLOCKED) : [], reward: DAILY.reward, seed: Math.imul(n, 0x9e3779b1) >>> 0,
    ...(boss ? { boss } : {}),
  };
  cache.set(key, def);
  return def;
}

/** Điểm để đem khoe: đợt qua được, quái hạ, thắng thì thêm sao và phần thắng nhanh. */
export function dailyScore(r) {
  const base = r.waves * 200 + r.kills * 10;
  return Math.max(0, Math.round(r.won ? base + 1000 + r.stars * 500 + Math.max(0, 420 - r.time) * 5 - r.plantsLost * 30 : base));
}
