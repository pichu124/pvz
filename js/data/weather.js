// Thời tiết giữa trận. Màn nào có thì ghi `weather: [[đợt, loại]]`: đợt đó bắt đầu là trời đổi ngay.
// Vô tận và Mùa Bão dùng `weatherEvery` + `weatherFrom`: cứ mấy đợt lại đổi trời một lần, loại bốc ngẫu nhiên.
export const WEATHER = {
  mua: { id: 'mua', name: 'Mưa rào', dur: 16, heal: 0.03,       // mỗi giây cây hồi chừng này phần máu; nắng trời ngừng rơi
    desc: 'Cây hồi máu dần, nhưng nắng trời ngừng rơi tới khi tạnh.' },
  gio: { id: 'gio', name: 'Gió lớn', dur: 15, drift: 3, airMul: 0.45, // đạn thẳng bay quá `drift` ô thì dạt sang hàng bên; quái bay chậm lại
    desc: 'Đạn bay xa bị thổi dạt sang hàng bên. Quái bay ngược gió nên chậm hẳn.' },
  sam: { id: 'sam', name: 'Giông sét', dur: 18, every: 2.6, warn: 1.3, aim: 0.6, r: 0.95, dmg: 320, plantDmg: 90, stun: 2,
    desc: 'Sét đánh vào vòng sáng: quái cháy đen, cây đứng đó thì choáng.' },
};
