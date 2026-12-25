// Số và tên chỉ số cho người chơi đọc.
const nf = (d) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: d });
const n0 = nf(0), n1 = nf(1), n2 = nf(2);
export const num = (v) => (Math.abs(v) >= 100 ? n0 : Math.abs(v) >= 10 ? n1 : n2).format(v);
export const int = (v) => n0.format(v);
const pct = (v) => `${n0.format(v * 100)}%`, sec = (v) => `${num(v)} giây`, tiles = (v) => `${num(v)} ô`;

// khóa chỉ số: [nhãn, cách ghi, nhỏ hơn là tốt]
const STAT = {
  cost: ['Giá trồng', int, true],
  sunAmount: ['Nắng mỗi lần', int],
  sunEvery: ['Nhịp nắng', sec, true],
  dmg: ['Sát thương', num],
  every: ['Nhịp đánh', sec, true],
  hp: ['Máu', int],
  reflect: ['Gai đâm lại', num],
  range: ['Tầm đánh', (v) => (v >= 9 ? 'cả hàng' : tiles(v))],
  lanes: ['Số hàng đánh', (v) => int(v * 2 + 1)],
  splash: ['Nổ lan', tiles],
  splashMul: ['Sát thương lan', pct],
  burn: ['Cháy mỗi giây', num],
  slow: ['Làm chậm', pct],
  slowTime: ['Chậm trong', sec],
  freezeEvery: ['Đóng băng sau', (v) => `${int(v)} phát`],
  freezeTime: ['Đóng băng', sec],
  rootEvery: ['Khép lá mỗi', sec, true],
  rootTime: ['Giữ chân', sec],
  stun: ['Gây choáng', sec],
  armorMul: ['Phá giáp', (v) => `gấp ${num(v)}`],
  vuln: ['Quái dễ đau', pct],
  knock: ['Đẩy lùi', tiles],
  cluster: ['Múi con', int],
  sapSlow: ['Nhựa làm chậm', pct],
  bossMul: ['Lên trùm', (v) => `gấp ${num(v)}`],
  sunOnKill: ['Nắng khi hạ quái', int],
  regen: ['Tự hồi mỗi giây', num],
  healAura: ['Hồi máu xung quanh', num],
  slowAura: ['Làm chậm xung quanh', pct],
  auraRadius: ['Phủ rộng', tiles],
  haste: ['Tăng tốc cây', pct],
  dmgAura: ['Tăng sát thương cây', pct],
  cooldown: ['Hạt hồi trong', sec, true],
};
const ORDER = Object.keys(STAT);
// Chưa có chỉ số thì coi như giá trị này khi so trước và sau.
const NONE = { armorMul: 1, bossMul: 1 };

/** Các chỉ số khác nhau giữa hai bảng: [{ label, now, after, up }] */
export function diffStats(now, after, max = 5) {
  const out = [];
  for (const k of ORDER) {
    const a = now[k] || NONE[k] || 0, b = after[k] || NONE[k] || 0;
    if (Math.abs(a - b) < 1e-6) continue;
    const [label, show, lowGood] = STAT[k];
    const ta = a || k === 'lanes' ? show(a) : 'chưa có', tb = show(b);
    if (ta === tb) continue;
    const u = tb.match(/ (giây|ô|phát)$/)?.[0]; // cùng đơn vị thì chỉ ghi một lần, đỡ chật
    out.push({ key: k, label, now: u && ta.endsWith(u) ? ta.slice(0, -u.length) : ta, after: tb, up: lowGood ? !a || b < a : b > a });
  }
  return out.slice(0, max);
}
/** Bảng chỉ số để đọc: [[nhãn, giá trị]] */
export const listStats = (s, max = 6) => ORDER.filter((k) => s[k] != null && !(k === 'armorMul' && s[k] === 1)).slice(0, max).map((k) => [STAT[k][0], STAT[k][1](s[k])]);

export const ROLE = { sun: 'Tạo nắng', shot: 'Bắn thẳng', lance: 'Đâm xuyên hàng', lob: 'Ném qua đầu', spray: 'Xịt tầm gần', trap: 'Bẫy dưới đất', wall: 'Đỡ đòn', aura: 'Hỗ trợ' };

export function clock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
