// Tự chế màn: những gì được chọn và số liệu của từng mức khó.
export const MAKER = {
  after: '1-5',              // qua màn này thì mở xưởng chế màn; màn bạn gửi thì lúc nào cũng chơi được
  keep: 12,                  // giữ được chừng này màn của mình
  nameMax: 24,
  waves: [5, 15], maxFoes: 6, maxRivers: 3,
  maxCells: 18,              // tổng ô gốc cây và ô nước, chừa đất mà trồng
  startSun: 200, gap: 24, riverEvery: 9,
  prize: 50,                 // thắng lần đầu màn của người khác
  coinRate: 0.3,             // xu từ quái chỉ tính chừng này phần, khỏi chế màn dễ để cày xu
  levels: [
    { name: 'Nhẹ', budget: 1.4, growth: 1.22, hp: 0.1 },
    { name: 'Vừa', budget: 2.4, growth: 1.23, hp: 0.35 },
    { name: 'Căng', budget: 3.6, growth: 1.23, hp: 0.55 },
    { name: 'Dữ', budget: 5, growth: 1.23, hp: 0.75 },
    { name: 'Điên', budget: 6.4, growth: 1.23, hp: 1 },
  ],
};
