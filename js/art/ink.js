// Bảng màu khoáng Đông Hồ và vài nét khắc dùng chung.
export const INK = '#2a1a14';

export const C = {
  diep: '#fff8e7',      // trắng điệp
  giay: '#f3e2bd',      // giấy quét điệp
  son: '#d83a26', sonDam: '#a82618', sonSang: '#f0664a',     // đỏ son
  hoe: '#f4b52e', hoeDam: '#cf8a17', hoeSang: '#ffd76a',     // vàng hoa hòe
  la: '#4f9d3f', laDam: '#2f7233', laSang: '#8cc85a',        // xanh lá
  cham: '#2f6690', chamDam: '#1d4567', chamSang: '#6aa7c8',  // xanh chàm
  bang: '#a9e0dc', bangDam: '#62b3b8',                       // xanh băng
  hong: '#f28d8a', hongDam: '#d4596a', hongSang: '#ffc1b8',  // hồng cánh sen
  dat: '#8a5a34', datDam: '#5f3a20', datSang: '#b98350',     // nâu đất
  than: '#4a3b3a', thanDam: '#2f2526', thanSang: '#76635f',  // than
  tim: '#7a4a7e', timDam: '#53305a', timSang: '#a878a8',     // tím mồng tơi
};

const f = (n) => +n.toFixed(2);

/** Mắt tròn to. look: [-1..1, -1..1] hướng nhìn. lid: 0 mở to .. 1 nhắm; tilt: độ xếch (radian, dương là dữ ở mắt trái). */
export function eye(x, y, r, { look = [0.35, 0.1], lid = 0, tilt = 0, white = C.diep, lidColor = null, sw = 3.5 } = {}) {
  const p = r * 0.52;
  const px = f(x + look[0] * (r - p) * 0.9), py = f(y + look[1] * (r - p) * 0.9);
  const cut = f(y - r + lid * 2 * r);
  const id = `e${Math.round(x * 10)}_${Math.round(y * 10)}`;
  const lidShape = lid > 0
    ? `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><g clip-path="url(#${id})"><g transform="rotate(${f(tilt * 57.3)} ${x} ${cut})"><rect x="${f(x - 2 * r)}" y="${f(cut - 3 * r)}" width="${4 * r}" height="${3 * r}" fill="${lidColor || INK}"/><path d="M${f(x - 2 * r)} ${cut}H${f(x + 2 * r)}" stroke="${INK}" stroke-width="${sw}"/></g></g>`
    : '';
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${white}"/><circle cx="${px}" cy="${py}" r="${f(p)}" fill="${INK}"/><circle cx="${f(px - p * 0.35)}" cy="${f(py - p * 0.4)}" r="${f(p * 0.34)}" fill="${C.diep}"/>${lidShape}<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${INK}" stroke-width="${sw}"/>`;
}

/** Má hồng tròn kiểu em bé Đông Hồ. */
export const cheek = (x, y, r = 5, color = C.hong) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

/** Xoáy âm dương, họa tiết đặc trưng trên lợn gà Đông Hồ. */
export function swirl(x, y, r, { color = INK, sw = 3, turn = 0 } = {}) {
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const a = turn + i * 0.42, q = r * (1 - i / 29);
    pts.push(`${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)}`);
  }
  return `<path d="M${pts.join('L')}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** Răng lược: n vạch ngắn dọc theo cung tròn, dùng cho gân lá, vảy, lông. */
export function comb(x, y, r, a0, a1, n, len, { color = INK, sw = 2.6 } = {}) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / Math.max(1, n - 1);
    d += `M${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}L${f(x + Math.cos(a) * (r - len))} ${f(y + Math.sin(a) * (r - len))}`;
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;
}
