// Vườn ươm: nâng cấp vĩnh viễn bằng xu.

// Cấp vĩnh viễn của từng cây. Cấp 0 là chưa nâng.
export const PLANT_META = {
  max: 10,
  cost: (lv) => [40, 70, 110, 160, 230, 320, 430, 560, 720, 900][lv], // giá để lên từ lv
  // mỗi cấp: +6% các chỉ số này (every giảm 0% để nhịp đánh do nâng cấp trong trận quyết định)
  per: 0.06,
  keys: ['dmg', 'hp', 'sunAmount', 'reflect'],
  milestones: { 5: 'Giá trồng rẻ hơn 10%', 10: 'Hạt hồi nhanh hơn 20%' },
  costMulAt5: 0.9,
  cdMulAt10: 0.8,
};

export const HOME = [
  { id: 'giong', name: 'Lu Nắng', desc: 'Vào trận có thêm 25 nắng mỗi cấp', max: 4, cost: [60, 140, 260, 420], effect: { startSun: 25 } },
  { id: 'o-cay', name: 'Thúng Hạt', desc: 'Mang thêm 1 loại cây vào trận mỗi cấp', max: 3, cost: [150, 400, 800], effect: { slots: 1 } },
  { id: 'gui', name: 'Gùi Hứng Nắng', desc: 'Tự nhặt nắng: cấp 1 sau 5 giây, cấp 2 sau 2 giây', max: 2, cost: [180, 420], effect: { autoSun: [5, 2] } },
  { id: 'phan', name: 'Phân Xanh', desc: 'Hạt hồi nhanh hơn 7% mỗi cấp', max: 3, cost: [120, 260, 480], effect: { seedCd: 0.07 } },
  { id: 'nghe', name: 'Tay Nghề', desc: 'Nâng cấp trong trận rẻ hơn 6% mỗi cấp', max: 3, cost: [140, 300, 540], effect: { upgradeCost: 0.06 } },
  { id: 'chuong', name: 'Chuồng Trâu', desc: 'Trâu đã chạy quay lại sau 90 giây, cấp 2 còn 45 giây', max: 2, cost: [300, 700], effect: { buffaloBack: [90, 45] } },
  { id: 'cua-lim', name: 'Cửa Gỗ Lim', desc: 'Chịu thêm 1 lần quái lọt vào nhà mỗi cấp', max: 2, cost: [350, 750], effect: { lives: 1 } },
  { id: 'cho', name: 'Quen Mối Chợ', desc: 'Thêm 10% xu nhặt từ quái mỗi cấp', max: 3, cost: [160, 340, 620], effect: { coin: 0.1 } },
  { id: 'boc-the', name: 'Mát Tay', desc: 'Mỗi trận được đổi thẻ thêm 1 lần mỗi cấp', max: 3, cost: [100, 240, 460], effect: { rerolls: 1 } },
];

export const HOME_BY_ID = Object.fromEntries(HOME.map((h) => [h.id, h]));
export const BASE_SLOTS = 5;
