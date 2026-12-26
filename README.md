# Giữ Vườn

Game thủ thành theo hàng chạy trên trình duyệt: cây trái Việt Nam giữ vườn trước sâu bọ, vẽ theo phong cách tranh Đông Hồ. Sân năm hàng, mười hai ô ngang. Chơi được trên điện thoại và máy tính, tiến trình tự lưu trên máy. Điện thoại luôn chơi ngang: cầm dọc thì game tự xoay, kể cả khi máy đang khóa xoay.

- **Chiến dịch:** 25 màn qua năm khu vườn, mỗi khu có một trùm. Khu cuối là Chợ Nổi: cây đặt trên ghe và ghe trôi theo dòng nước.
- **Vô tận:** chọn khu vườn rồi trụ càng lâu càng tốt.
- **Thử thách:** bảy luật lạ.
- **Chuyến Đi Buôn:** ba chặng đường rẽ nhánh, mỗi chuyến một khác. Nhặt cây, thẻ và bùa đổi luật dọc đường; thua một trận là hết chuyến.
- **Thách bạn bè:** đánh xong thì gửi link, bạn bè mở ra chơi đúng trận đó, cùng đợt quái và cùng bộ cây, để so điểm.
- **Làm quái:** đổi vai, thả quái phá mười khu vườn do máy trồng. Mỗi vườn là một câu đố về nắng.
- **Tự chế màn:** đặt sông, đặt gốc cây, chọn quái, trùm và trời. Tự qua được thì gửi link cho bạn bè chơi, không cần máy chủ.
- **Bạn đồng hành:** gà nhặt nắng, chó cắn con quái mò tới sát nhà, mèo bắt chuột. Nuôi ở Vườn ươm, mỗi con năm cấp.
- **Trang phục cho cây:** nón lá, khăn đóng, kính râm, áo dài, khăn rằn… mua một lần, cây nào cũng mặc được, chỉ để ngắm.
- **Trung Thu và mùa hè:** đèn kéo quân soi từng hàng, lân múa húc quái, diều quắp quái thả ra xa. Trung Thu mở từ 30 ngày trước rằm tháng Tám, mùa hè mở từ tháng 6 tới hết tháng 8.
- **Cốt truyện:** ba bức tranh trước mỗi khu vườn và một đoạn kết, đọc lại được trong Sổ tay.
- **Màn Tết:** ba màn có chậu mai, dây pháo và bao lì xì, tự mở trước Tết 45 ngày và đóng sau rằm tháng Giêng.
- **Nâng cấp ba tầng:** ngay trong trận (cấp 3 rẽ hai nhánh), thẻ chọn giữa các đợt, và Vườn ươm nâng vĩnh viễn bằng xu.

## Cài trên Android

[Tải giu-vuon.apk](https://github.com/pichu124/pvz/raw/main/app/giu-vuon.apk) (khoảng 0,5 MB, Android 7.1 trở lên) rồi mở file để cài; máy sẽ hỏi cho phép cài app ngoài CH Play. App chơi được khi không có mạng.

App **tự cập nhật** từ nhánh `main`: mỗi lần mở, nó xem `app/ban.txt`, tải ngầm những file đã đổi, kiểm mã băm rồi dùng luôn, không phải cài lại. Bản mới mà không mở được thì app tự quay về bản trước. Tắt bật ở Cài đặt, mục Cập nhật.

## Chạy thử

Không cần cài hay đóng gói gì, chỉ cần Node để mở máy chủ tĩnh:

```bash
node tools/serve.mjs   # in ra địa chỉ để mở
npm test               # bài kiểm luật chơi, dữ liệu, lưu trữ
node tools/balance.mjs # người chơi giả đo độ khó từng màn
```

## Trong repo

| Chỗ | Nội dung |
| --- | --- |
| `js/data/` | Mọi con số: cây, quái, màn, thẻ, vườn ươm. Chỉnh độ khó ở đây. |
| `js/engine/` | Luật chơi thuần, không đụng tới màn hình |
| `js/render/`, `js/art/` | Vẽ sân, cảnh vườn, nhân vật |
| `js/ui/`, `css/` | Các màn hình và giao diện trận |
| `js/shell.js`, `app/` | Phần nối với app Android, và vỏ app (Java) |
| `docs/` | Thiết kế, hợp đồng giữa các phần, quy ước vẽ |

## Phát hành cho app Android

Sửa game (`index.html`, `css/`, `js/`): chạy `npm run ban` để ghi lại `app/ban.txt` với số bản mới, rồi gộp vào `main`. Máy đã cài app sẽ tự nhận. `npm test` báo hỏng nếu quên bước này. Gỡ một bản lỗi cũng vậy: `git revert`, `npm run ban`, gộp vào `main`. Nếu `app/ban.txt` bị xung đột khi gộp thì cứ chạy lại `npm run ban`.

Sửa vỏ app (`app/`): tăng `versionCode` và `versionName` trong `app/AndroidManifest.xml`, rồi `ANDROID_HOME=... app/build.sh` để dựng lại `app/giu-vuon.apk`. App đang cài sẽ hiện nút Cài app mới. Bước này cần khóa ký (`app/khoa/`, không có trong repo): mất khóa thì không cài đè lên app cũ được nữa. `app/test.sh` kiểm phần tự cập nhật bằng Java thường.
