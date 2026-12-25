# Giữ Vườn

Game thủ thành theo hàng chạy trên trình duyệt: cây trái Việt Nam giữ vườn trước sâu bọ, vẽ theo phong cách tranh Đông Hồ. Chơi được trên điện thoại và máy tính, tiến trình tự lưu trên máy.

- **Chiến dịch:** 20 màn qua bốn khu vườn, mỗi khu có một trùm.
- **Vô tận:** chọn khu vườn rồi trụ càng lâu càng tốt.
- **Thử thách:** sáu luật lạ.
- **Nâng cấp ba tầng:** ngay trong trận (cấp 3 rẽ hai nhánh), thẻ chọn giữa các đợt, và Vườn ươm nâng vĩnh viễn bằng xu.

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
| `docs/` | Thiết kế, hợp đồng giữa các phần, quy ước vẽ |
