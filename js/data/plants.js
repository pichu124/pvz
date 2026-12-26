// Cây trồng. Mọi con số cân bằng của cây nằm ở đây.
//
// stats là một bảng phẳng. Nâng cấp, vườn ươm và thẻ đều chỉ sửa bảng này qua
//   mul: nhân, add: cộng, set: gán.
// Đơn vị: giây, ô (1 ô = 1 cột), điểm máu.
//
// attack: 'sun'   tạo nắng          'shot'  bắn thẳng, trúng quái đầu tiên
//         'lance' đâm xuyên cả hàng (returns: bay hết range thì vòng về) 'lob'   ném vòng cung, bỏ qua khiên trước
//         'spray' xịt tầm ngắn, trúng mọi quái trong tầm
//         'trap'  nằm dưới đất, quái không ăn được
//         'wall'  chỉ chặn          'aura'  tăng sức cho cây xung quanh

export const PLANTS = [
  {
    id: 'sen', name: 'Sen', attack: 'sun', tags: ['nang'], cost: 50, cooldown: 5,
    desc: 'Tạo nắng đều đặn. Cây duy nhất trồng được trên ô ngập.',
    waterOk: true, unlock: { start: true },
    stats: { hp: 260, sunAmount: 25, sunEvery: 17, sunFirst: 6 },
    l2: { cost: 60, desc: 'Nắng nhiều hơn 60%', mul: { sunAmount: 1.6, hp: 1.2 } },
    a: { name: 'Sen Vàng', cost: 120, desc: 'Mỗi lần tạo thêm 75% nắng', mul: { sunAmount: 1.75 } },
    b: { name: 'Sen Hộ Mệnh', cost: 100, desc: 'Hồi 14 máu mỗi giây cho cây xung quanh', mul: { hp: 1.8 }, set: { healAura: 14, auraRadius: 1 } },
  },
  {
    id: 'ot', name: 'Ớt', attack: 'shot', tags: ['ban', 'lua'], cost: 100, cooldown: 5,
    desc: 'Bắn đạn lửa dọc hàng. Rẻ, bắn được cả quái bay.',
    unlock: { start: true },
    stats: { hp: 300, dmg: 20, every: 1.4, range: 12, projSpeed: 6 },
    l2: { cost: 60, desc: 'Sát thương gấp đôi', mul: { dmg: 2, hp: 1.2 } },
    a: { name: 'Ớt Hiểm', cost: 130, desc: 'Bắn nhanh gấp đôi', mul: { every: 0.5 } },
    b: { name: 'Ớt Cháy Rừng', cost: 150, desc: 'Đạn nổ lan và đốt cháy 3 giây', mul: { dmg: 1.25 }, set: { splash: 0.9, splashMul: 0.6, burn: 18, burnTime: 3 } },
  },
  {
    id: 'saurieng', name: 'Sầu Riêng', attack: 'wall', tags: ['tuong'], cost: 50, cooldown: 16,
    desc: 'Tường gai rất trâu. Quái cắn vào là bị gai đâm lại.',
    unlock: { level: '1-1' },
    stats: { hp: 2400, reflect: 14 },
    l2: { cost: 40, desc: 'Máu thêm 60%, gai đau hơn 50%', mul: { hp: 1.6, reflect: 1.5 } },
    a: { name: 'Vỏ Thép', cost: 90, desc: 'Máu thêm 60%, tự hồi 35 máu mỗi giây', mul: { hp: 1.6 }, set: { regen: 35 } },
    b: { name: 'Gai Độc', cost: 90, desc: 'Gai đau gấp 3, mùi nồng làm quái gần đó chậm 30%', mul: { reflect: 3 }, set: { burn: 16, burnTime: 4, slowAura: 0.3, auraRadius: 1.6 } },
  },
  {
    id: 'bacha', name: 'Bạc Hà', attack: 'shot', tags: ['ban', 'bang'], cost: 150, cooldown: 6,
    desc: 'Bắn hơi lạnh, làm quái đi và cắn chậm lại.',
    unlock: { level: '1-3' },
    stats: { hp: 300, dmg: 15, every: 1.6, range: 12, projSpeed: 6, slow: 0.4, slowTime: 2.6 },
    l2: { cost: 90, desc: 'Sát thương thêm 80%, chậm sâu hơn', mul: { dmg: 1.8, hp: 1.2 }, set: { slow: 0.5 } },
    a: { name: 'Bạc Hà Băng', cost: 160, desc: 'Cứ 5 phát thì 1 phát đóng băng 1,6 giây', mul: { dmg: 1.3 }, set: { freezeEvery: 5, freezeTime: 1.6 } },
    b: { name: 'Gió Bấc', cost: 180, desc: 'Bắn cùng lúc 3 hàng', set: { lanes: 1 } },
  },
  {
    id: 'macco', name: 'Mắc Cỡ', attack: 'trap', tags: ['bay', 'gai'], cost: 100, cooldown: 8,
    desc: 'Nằm sát đất, chích quái đi ngang. Quái không ăn được.',
    unlock: { level: '1-5' },
    stats: { hp: 1, dmg: 17, every: 0.8, slow: 0.25, slowTime: 0.9 },
    l2: { cost: 60, desc: 'Chích đau gấp đôi', mul: { dmg: 2 } },
    a: { name: 'Xấu Hổ Khép Lá', cost: 120, desc: 'Cứ 6 giây khép lá giữ chân quái 1,6 giây', mul: { dmg: 1.2 }, set: { rootEvery: 6, rootTime: 1.6 } },
    b: { name: 'Gai Máu', cost: 120, desc: 'Chích đau thêm 50%, hạ quái được 10 nắng', mul: { dmg: 1.5 }, set: { sunOnKill: 10 } },
  },
  {
    id: 'tre', name: 'Tre', attack: 'lance', tags: ['ban', 'xuyen'], cost: 200, cooldown: 8,
    desc: 'Phóng lao tre xuyên qua mọi quái trong hàng.',
    unlock: { level: '2-2' },
    stats: { hp: 350, dmg: 32, every: 2.6, range: 12, projSpeed: 9 },
    l2: { cost: 110, desc: 'Sát thương gấp đôi', mul: { dmg: 2, hp: 1.2 } },
    a: { name: 'Tre Đực', cost: 200, desc: 'Phá giáp gấp đôi, đẩy lùi quái', mul: { dmg: 1.4 }, set: { armorMul: 2, knock: 0.35 } },
    b: { name: 'Rặng Tre', cost: 200, desc: 'Phóng nhanh gần gấp đôi', mul: { every: 0.55 } },
  },
  {
    id: 'chanh', name: 'Chanh', attack: 'spray', tags: ['gan', 'axit'], cost: 125, cooldown: 6,
    desc: 'Xịt chua tầm ngắn. Phá giáp gấp 3 và làm quái dễ bị thương hơn.',
    unlock: { level: '2-4' },
    stats: { hp: 420, dmg: 13, every: 0.5, range: 2.3, armorMul: 3, vuln: 0.2, vulnTime: 3 },
    l2: { cost: 75, desc: 'Sát thương thêm 90%', mul: { dmg: 1.9, hp: 1.25 } },
    a: { name: 'Chanh Muối', cost: 140, desc: 'Tầm xịt 3,6 ô, quái dễ bị thương thêm', mul: { dmg: 1.2 }, set: { range: 3.6, vuln: 0.35 } },
    b: { name: 'Chanh Dây', cost: 150, desc: 'Xịt cả 3 hàng', set: { lanes: 1 } },
  },
  {
    id: 'gung', name: 'Gừng', attack: 'aura', tags: ['hotro', 'lua'], cost: 125, cooldown: 14,
    desc: 'Làm ấm cây xung quanh: đánh nhanh và tạo nắng nhanh hơn.',
    unlock: { level: '3-1' },
    stats: { hp: 380, haste: 0.2, auraRadius: 1 },
    l2: { cost: 75, desc: 'Nhanh hơn 35% thay vì 20%', mul: { hp: 1.2 }, set: { haste: 0.35 } },
    a: { name: 'Gừng Cay', cost: 150, desc: 'Cây xung quanh gây thêm 35% sát thương', set: { dmgAura: 0.35 } },
    b: { name: 'Gừng Gió', cost: 150, desc: 'Phủ rộng 2 ô, cây gần đó hồi 10 máu mỗi giây', set: { auraRadius: 2, healAura: 10 } },
  },
  {
    id: 'mit', name: 'Mít', attack: 'lob', tags: ['nem', 'no'], cost: 225, cooldown: 9,
    desc: 'Ném múi mít nổ lan sang ô và hàng bên cạnh.',
    unlock: { coins: 500, after: '2-1' },
    stats: { hp: 320, dmg: 56, every: 3, range: 12, splash: 1.1, splashMul: 0.6 },
    l2: { cost: 130, desc: 'Sát thương thêm 90%', mul: { dmg: 1.9, hp: 1.2 } },
    a: { name: 'Mít Tố Nữ', cost: 230, desc: 'Nổ thêm 3 múi con quanh chỗ rơi', set: { cluster: 3, clusterMul: 0.4 } },
    b: { name: 'Mít Mật', cost: 220, desc: 'Nổ rộng hơn, để lại nhựa dính làm chậm 50%', set: { splash: 1.6, sapTime: 3.5, sapSlow: 0.5 } },
  },
  {
    id: 'dua', name: 'Dừa', attack: 'lob', tags: ['nem', 'choang'], cost: 325, cooldown: 14,
    desc: 'Ném trái dừa nặng vào con trâu nhất hàng, gây choáng.',
    unlock: { coins: 900, after: '3-1' },
    stats: { hp: 460, dmg: 165, every: 4.5, range: 12, stun: 0.8, targetStrongest: 1 },
    l2: { cost: 180, desc: 'Sát thương thêm 80%', mul: { dmg: 1.8, hp: 1.2 } },
    a: { name: 'Dừa Sáp', cost: 290, desc: 'Vỡ lan ra xung quanh, choáng 1,5 giây', set: { splash: 1.2, splashMul: 0.55, stun: 1.5 } },
    b: { name: 'Dừa Xiêm', cost: 290, desc: 'Ném nhanh hơn 25%, gấp đôi sát thương lên trùm', mul: { every: 0.75 }, set: { bossMul: 2 } },
  },
  {
    id: 'khom', name: 'Khóm', attack: 'lance', tags: ['ban', 'xuyen'], cost: 175, cooldown: 7,
    desc: 'Ném trái khóm bay ra 5 ô rồi vòng về, trúng quái hai lượt. Lượt về né được khiên.',
    unlock: { level: '4-5' },
    stats: { hp: 340, dmg: 24, every: 2.6, range: 5, projSpeed: 7, returns: 1 },
    l2: { cost: 100, desc: 'Sát thương gấp đôi', mul: { dmg: 2, hp: 1.2 } },
    a: { name: 'Khóm Xoáy', cost: 190, desc: 'Ném nhanh gần gấp đôi', mul: { every: 0.55 } },
    b: { name: 'Khóm Chúa', cost: 200, desc: 'Bay hết hàng, lượt về đau gấp đôi', set: { range: 12, backMul: 2 } },
  },
  {
    id: 'thanhlong', name: 'Thanh Long', attack: 'spray', tags: ['gan', 'lua'], cost: 175, cooldown: 7,
    desc: 'Phun lửa tầm 3 ô, đốt cháy mọi quái trong đó, cả con đang bay.',
    unlock: { level: '5-2' },
    stats: { hp: 480, dmg: 10, every: 0.6, range: 3, burn: 9, burnTime: 2.5 },
    l2: { cost: 100, desc: 'Lửa mạnh gấp đôi', mul: { dmg: 1.9, burn: 2, hp: 1.25 } },
    a: { name: 'Lửa Rồng', cost: 190, desc: 'Phun xa 5 ô, cháy dữ hơn', mul: { burn: 1.5 }, set: { range: 5 } },
    b: { name: 'Ruột Đỏ', cost: 180, desc: 'Máu dày, tự lành, cây xung quanh đánh đau thêm 25%', mul: { hp: 1.8 }, set: { regen: 25, dmgAura: 0.25, auraRadius: 1 } },
  },
];

export const PLANT = Object.fromEntries(PLANTS.map((p) => [p.id, p]));
export const SELL_RATE = 0.5; // bán cây hoàn lại nửa số nắng đã bỏ ra
