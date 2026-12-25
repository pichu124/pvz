# Giữ Vườn: thiết kế game

Trạng thái: đã duyệt trong hội thoại ngày 25/12/2026.

## Mục đích

Game thủ thành theo hàng kiểu Plants vs Zombies, chơi trên trình duyệt, trọng tâm là **nâng cấp**.
Cây trái Việt Nam giữ vườn trước quái phá vườn. Hình, tên và luật là đồ tự làm, không dùng tài sản của PvZ.

## Làm được gì là đạt

- Mở link là chơi, trên điện thoại (dọc và ngang) lẫn máy tính, không cài đặt.
- Ba kiểu nâng cấp chạy thật và ảnh hưởng rõ tới trận đấu:
  1. **Trong trận:** chạm cây, tốn nắng lên cấp 1→2→3, cấp 3 chọn 1 trong 2 nhánh.
  2. **Giữa các đợt:** chọn 1 trong 3 thẻ, cộng dồn trong trận.
  3. **Ngoài trận (Vườn ươm):** dùng xu nâng cây vĩnh viễn, mở cây mới, nâng nhà vườn.
- Ba chế độ: **Chiến dịch** 20 màn qua 4 khu vườn, mỗi khu có trùm ở màn cuối; **Vô tận** có thẻ và kỷ lục; **Thử thách** luật lạ.
- Tự lưu tiến trình trên máy, có mã lưu để chép sang máy khác.

## Không làm ở bản này

Chơi online, tài khoản, bảng xếp hạng, mua bán, dịch sang tiếng khác.

## Điều phải tránh

- Trông như bản sao PvZ, hoặc trông như bản nháp với emoji làm nhân vật.
- Nâng cấp chỉ là con số, nhìn cây không thấy khác.
- Màn không thể thắng nếu không cày xu, hoặc thắng dễ mà không cần nâng cấp.

## Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| **Web thuần: canvas cho sân, HTML/CSS cho giao diện, không build (chọn)** | Mở là chạy, sửa trực tiếp, đưa lên GitHub Pages hay artifact đều được | Tự viết phần vẽ và hiệu ứng |
| Phaser/Pixi | Có sẵn hoạt ảnh, vật lý | Thêm thư viện nặng, giao diện chữ tiếng Việt vẫn phải làm bằng HTML |
| Godot/Unity xuất web | Công cụ mạnh | File nặng, vào chậm trên điện thoại, khó sửa nhanh |

## Mỹ thuật

Lấy từ **tranh Đông Hồ**: nét than đen dày, mảng màu phẳng (đỏ son, vàng hòe, xanh chàm, xanh lá, trắng điệp),
hoa văn xoáy và nét khắc. Chi tiết ở `docs/ART.md`. Phần hình tách file để Gemini vẽ lại từng nhân vật được.

## Luật chơi

Sân 5 hàng × 9 ô, quái đi từ phải sang trái. Nắng rơi từ trời và do Sen tạo; rê hoặc chạm để nhặt.
Mỗi hàng có một con trâu, húc sạch hàng một lần khi quái lọt tới nhà. Hết trâu mà quái lọt tiếp là thua.
Số liệu là nguồn duy nhất ở `js/data/*.js`; hành vi từng loại ở `docs/CONTRACT.md`.

Khu vườn: **Vườn Nhà** (nắng đều), **Ruộng Nước** (ô ngập chỉ trồng được Sen), **Vườn Đêm** (nắng trời rơi chậm một nửa),
**Rừng Sương** (sương che 3 cột phải, có gốc cây chắn ô).

Sao mỗi màn: 1 sao khi thắng; 2 sao nếu dùng không quá 1 trâu; 3 sao nếu không dùng trâu và mất không quá 5 cây.
