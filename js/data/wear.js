// Trang phục cho cây: chỉ để ngắm, không đổi chỉ số. Mua một lần, cây nào cũng mặc được.
export const SLOTS = [['dau', 'Đầu'], ['mat', 'Mắt'], ['minh', 'Mình']];
export const WEAR = [
  { id: 'non-la', slot: 'dau', name: 'Nón Lá', cost: 60 },
  { id: 'khan-dong', slot: 'dau', name: 'Khăn Đóng', cost: 120 },
  { id: 'vong-hoa', slot: 'dau', name: 'Vòng Hoa Cúc', cost: 150 },
  { id: 'tai-beo', slot: 'dau', name: 'Mũ Tai Bèo', cost: 100 },
  { id: 'kinh-ram', slot: 'mat', name: 'Kính Râm', cost: 90 },
  { id: 'kinh-can', slot: 'mat', name: 'Kính Cận', cost: 70 },
  { id: 'ao-dai', slot: 'minh', name: 'Áo Dài', cost: 240 },
  { id: 'khan-ran', slot: 'minh', name: 'Khăn Rằn', cost: 80 },
  { id: 'no', slot: 'minh', name: 'Nơ Đỏ', cost: 60 },
];
export const WEAR_BY_ID = Object.fromEntries(WEAR.map((w) => [w.id, w]));
