// Quái phá vườn. speed: ô mỗi giây. cost: điểm ngân sách khi xếp đợt.
// shield chỉ chặn đòn từ phía trước ('shot', 'lance', 'spray'); 'shell' là giáp bao kín, mọi đòn đều phải phá.

export const ENEMIES = [
  { id: 'sau', name: 'Sâu Béo', hp: 200, speed: 0.22, bite: 60, biteEvery: 0.8, cost: 1, coin: 2,
    desc: 'Đi chậm, ăn nhiều. Quái cơ bản.' },
  { id: 'kien', name: 'Kiến Lửa', hp: 70, speed: 0.36, bite: 25, biteEvery: 0.6, cost: 1.2, coin: 1, group: 3,
    desc: 'Luôn đi ba con. Yếu nhưng đông.' },
  { id: 'chuot', name: 'Chuột Đồng', hp: 150, speed: 0.48, bite: 45, biteEvery: 0.6, cost: 1.5, coin: 3,
    desc: 'Chạy nhanh gấp đôi sâu.' },
  { id: 'oc', name: 'Ốc Bươu Vàng', hp: 200, shell: 480, speed: 0.15, bite: 55, biteEvery: 0.9, cost: 3, coin: 5,
    desc: 'Vỏ dày bao kín. Chanh và Tre Đực phá vỏ rất nhanh.' },
  { id: 'caocao', name: 'Cào Cào', hp: 260, speed: 0.36, bite: 50, biteEvery: 0.7, cost: 2.4, coin: 4, jump: 1,
    desc: 'Nhảy qua cây đầu tiên nó gặp.' },
  { id: 'qua', name: 'Quạ', hp: 190, speed: 0.34, bite: 50, biteEvery: 0.7, cost: 2.6, coin: 4, air: true,
    desc: 'Bay qua đầu mọi cây. Bẫy và đòn ném không với tới.' },
  { id: 'cua', name: 'Cua Đồng', hp: 320, shield: 460, speed: 0.19, bite: 80, biteEvery: 0.9, cost: 3.8, coin: 6,
    desc: 'Giơ càng che phía trước. Ném qua đầu hoặc đặt bẫy để né càng.' },
  { id: 'boxit', name: 'Bọ Xít', hp: 330, speed: 0.2, bite: 40, biteEvery: 0.9, cost: 3.6, coin: 6,
    spit: { range: 3, dmg: 38, every: 1.8 },
    desc: 'Dừng cách 3 ô rồi phun nước hôi vào cây.' },
  { id: 'buom', name: 'Bướm Đêm', hp: 240, speed: 0.24, bite: 20, biteEvery: 1, cost: 3.4, coin: 6, air: true,
    heal: { radius: 1.6, perSec: 22 }, holdX: 5.5,
    desc: 'Bay phía sau, rắc phấn hồi máu cho cả đàn.' },
  { id: 'heo', name: 'Heo Rừng', hp: 950, speed: 0.19, bite: 110, biteEvery: 0.9, cost: 8, coin: 12,
    charge: { speed: 0.75, dmg: 900 },
    desc: 'Lao thẳng vào cây đầu tiên. Phải có Sầu Riêng đỡ.' },
  // Chợ Nổi. dive: còn cách cây chừng này ô thì mới trồi lên; hop: giây giữa hai lần nhảy hàng; leech: mỗi miếng cắn tự hồi chừng này máu, tới khi hồi tổng cộng full lần máu gốc.
  { id: 'ech', name: 'Ếch Ộp', hp: 330, speed: 0.26, bite: 55, biteEvery: 0.8, cost: 3, coin: 5, hop: 4.5,
    desc: 'Cứ vài giây lại nhảy sang hàng bên cạnh.' },
  { id: 'caloc', name: 'Cá Lóc', hp: 420, speed: 0.3, bite: 85, biteEvery: 0.8, cost: 3.6, coin: 6, dive: 1.7,
    desc: 'Lặn dưới sông nên đạn bay qua đầu, tới gần cây mới trồi lên. Đòn ném và bẫy vẫn trúng.' },
  { id: 'dia', name: 'Đỉa Trâu', hp: 520, speed: 0.17, bite: 45, biteEvery: 0.7, cost: 4, coin: 6, leech: 40, full: 0.6,
    desc: 'Bám vào cây là hút máu tự hồi, hút no mới thôi. Hạ nó trước khi nó tới nơi.' },
];

// Trùm: to bằng 3 hàng (rowSpan 3) nên đạn của hàng trên và dưới cũng trúng.
export const BOSSES = [
  { id: 'vuasau', name: 'Vua Sâu', boss: true, rowSpan: 3, hp: 3600, speed: 0.07, bite: 240, biteEvery: 1.1, cost: 0, coin: 60,
    skill: { every: 9, summon: 'sau', count: 2 }, molt: [0.66, 0.33],
    desc: 'Đẻ sâu con liên tục. Mỗi lần lột xác lại đi nhanh hơn.' },
  { id: 'cuachua', name: 'Cua Chúa', boss: true, rowSpan: 3, hp: 6200, shield: 2400, shieldRegen: 12, speed: 0.06, bite: 280, biteEvery: 1.2, cost: 0, coin: 90,
    skill: { every: 11, stunRange: 3.5, stunTime: 3, summon: 'cua', count: 1 },
    desc: 'Giậm đất làm cây choáng. Càng gãy rồi mọc lại sau 12 giây.' },
  { id: 'quachua', name: 'Quạ Chúa', boss: true, rowSpan: 3, hp: 6800, speed: 0.035, bite: 200, biteEvery: 1, cost: 0, coin: 120, air: true, lobbable: true,
    skill: { every: 10, warn: 2, swoop: 650, summon: 'qua', count: 2 },
    desc: 'Đánh dấu một cây rồi bổ nhào xuống. Đổi hàng liên tục.' },
  { id: 'heotinh', name: 'Heo Tinh', boss: true, rowSpan: 3, hp: 13000, speed: 0.05, bite: 320, biteEvery: 1.1, cost: 0, coin: 160,
    skill: { every: 12, warn: 2.2, chargeDmg: 800, stopHp: 1500, dazed: 4.5, summon: 'heo', count: 1 },
    desc: 'Lao xuyên cả hàng. Đâm vào Sầu Riêng khỏe thì choáng và ăn đòn gấp đôi.' },
  { id: 'sauchua', name: 'Sấu Chúa', boss: true, rowSpan: 3, hp: 16000, speed: 0.055, bite: 340, biteEvery: 1.2, cost: 0, coin: 200,
    skill: { every: 11, stunRange: 2.8, stunTime: 2.5, wash: 170, summon: 'caloc', count: 2 }, molt: [0.5],
    desc: 'Quẫy đuôi tạo sóng: ghe bị xô đi, cây trên ghe đau. Bị thương nửa máu thì nổi khùng.' },
];

export const ENEMY = Object.fromEntries([...ENEMIES, ...BOSSES].map((e) => [e.id, e]));

export const BUFFALO = { speed: 5.5, bossDmg: 1500, triggerX: -0.25, loseX: -0.85 };

// Húc: hạ quái làm đầy thanh, bấm thì một con trâu khác lao dọc hàng được chọn, trâu giữ nhà vẫn còn nguyên.
// perWave: dọn sạch một đợt được bấy nhiêu phần thanh, đợt nào cũng như nhau dù đông hay vắng.
export const RAM = { perWave: 0.25, boss: 0.3, bossDmg: 900, speed: 7 };
