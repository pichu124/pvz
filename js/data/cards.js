// Thẻ chọn giữa các đợt. mods sửa bảng stats của cây khớp điều kiện:
//   tag: chỉ cây có tag đó; plant: chỉ cây đó; bỏ trống: mọi cây.
// special: hiệu ứng riêng do engine xử lý, giá trị cộng dồn theo số thẻ.
// max: số lần cộng dồn tối đa.

export const RARITY = {
  thuong: { name: 'Thường', weight: 62 },
  hiem: { name: 'Hiếm', weight: 30 },
  quy: { name: 'Quý', weight: 8 },
};

export const CARDS = [
  { id: 'dat-tot', name: 'Đất Tốt', rarity: 'thuong', max: 5, desc: 'Mọi cây thêm 15% sát thương', mods: [{ mul: { dmg: 1.15 } }] },
  { id: 'tuoi-deu', name: 'Tưới Đều Tay', rarity: 'thuong', max: 5, desc: 'Mọi cây đánh nhanh hơn 10%', mods: [{ mul: { every: 0.9 } }] },
  { id: 'vo-day', name: 'Vỏ Dày', rarity: 'thuong', max: 5, desc: 'Mọi cây thêm 25% máu', mods: [{ mul: { hp: 1.25 } }] },
  { id: 'nang-som', name: 'Nắng Sớm', rarity: 'thuong', max: 4, desc: 'Sen tạo thêm 20% nắng', icon: 'sen', mods: [{ plant: 'sen', mul: { sunAmount: 1.2 } }] },
  { id: 'lua-to', name: 'Lửa To', rarity: 'thuong', max: 4, desc: 'Ớt thêm 30% sát thương', icon: 'ot', mods: [{ plant: 'ot', mul: { dmg: 1.3 } }] },
  { id: 'gai-nhon', name: 'Gai Nhọn', rarity: 'thuong', max: 4, desc: 'Sầu Riêng và Mắc Cỡ đâm đau hơn 40%', icon: 'saurieng', mods: [{ plant: 'saurieng', mul: { reflect: 1.4 } }, { plant: 'macco', mul: { dmg: 1.4 } }] },
  { id: 'gio-lanh', name: 'Gió Lạnh', rarity: 'thuong', max: 3, desc: 'Bạc Hà thêm 20% sát thương, chậm lâu hơn 40%', icon: 'bacha', mods: [{ plant: 'bacha', mul: { dmg: 1.2, slowTime: 1.4 } }] },
  { id: 'tay-nem', name: 'Tay Ném', rarity: 'thuong', max: 3, desc: 'Mít và Dừa thêm 25% sát thương', icon: 'mit', mods: [{ tag: 'nem', mul: { dmg: 1.25 } }] },
  { id: 'tui-nang', name: 'Túi Nắng', rarity: 'thuong', max: 9, desc: 'Nhận ngay 200 nắng', special: { sunNow: 200 } },
  { id: 'hat-giong', name: 'Hạt Giống Tốt', rarity: 'thuong', max: 3, desc: 'Hạt hồi nhanh hơn 15%', special: { seedCdMul: 0.85 } },
  { id: 'xu-le', name: 'Xu Lẻ', rarity: 'thuong', max: 5, desc: 'Nhặt thêm 25% xu từ quái', special: { coinMul: 0.25 } },

  { id: 'thu-hoach', name: 'Mùa Gặt', rarity: 'hiem', max: 3, desc: 'Hạ quái được 5 nắng', special: { sunOnKill: 5 } },
  { id: 'no-xac', name: 'Pháo Tép', rarity: 'hiem', max: 3, desc: 'Quái chết có 25% cơ hội nổ, gây 80 sát thương quanh đó', special: { boomChance: 0.25, boomDmg: 80 } },
  { id: 'chi-mang', name: 'Trúng Phóc', rarity: 'hiem', max: 3, desc: '12% cơ hội gây gấp 2,5 sát thương', special: { crit: 0.12 } },
  { id: 'tho-lanh-nghe', name: 'Thợ Vườn', rarity: 'hiem', max: 2, desc: 'Nâng cấp trong trận rẻ hơn 20%', special: { upgradeMul: 0.8 } },
  { id: 'moc-lai', name: 'Mọc Lại', rarity: 'hiem', max: 2, desc: 'Mọi cây tự hồi 6 máu mỗi giây', mods: [{ add: { regen: 6 } }] },
  { id: 'tre-gia', name: 'Tre Già Măng Mọc', rarity: 'hiem', max: 2, desc: 'Tre thêm 50% sát thương', icon: 'tre', mods: [{ plant: 'tre', mul: { dmg: 1.5 } }] },
  { id: 'chua-loet', name: 'Chua Loét', rarity: 'hiem', max: 2, desc: 'Chanh xịt xa thêm 1 ô, đau hơn 25%', icon: 'chanh', mods: [{ plant: 'chanh', add: { range: 1 }, mul: { dmg: 1.25 } }] },
  { id: 'dam-lay', name: 'Đất Lầy', rarity: 'hiem', max: 3, desc: 'Mọi quái đi chậm hơn 8%', special: { enemySpeedMul: 0.92 } },
  { id: 'san-trum', name: 'Săn Trùm', rarity: 'hiem', max: 2, desc: 'Thêm 35% sát thương lên trùm', special: { bossDmg: 0.35 } },

  { id: 'trau-ve', name: 'Trâu Về Chuồng', rarity: 'quy', max: 3, desc: 'Gọi lại trâu ở mọi hàng đã mất', special: { buffaloNow: 1 } },
  { id: 'song-sinh', name: 'Trái Sinh Đôi', rarity: 'quy', max: 2, desc: 'Cây bắn và ném có 25% cơ hội ra 2 phát', special: { doubleShot: 0.25 } },
  { id: 'dai-thu', name: 'Đại Thụ', rarity: 'quy', max: 2, desc: 'Cây cấp 3 thêm 40% sát thương và máu', mods: [{ minLevel: 3, mul: { dmg: 1.4, hp: 1.4 } }] },
  { id: 'hoi-xuan', name: 'Hồi Xuân', rarity: 'quy', max: 2, desc: 'Cây bị ăn lần đầu sống lại với nửa máu', special: { revive: 0.5 } },
];

export const CARD = Object.fromEntries(CARDS.map((c) => [c.id, c]));
