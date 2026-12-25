# Mỹ thuật: tranh Đông Hồ sống dậy

Mọi hình trong game trông như bản khắc gỗ Đông Hồ được cắt ra và biết cử động. Không phải cartoon mobile chung chung, không phải PvZ.

## Luật vẽ (bắt buộc cho mọi nhân vật)

1. **Nét than tre**: viền ngoài `INK` dày 5, nét trong dày 3, `stroke-linejoin="round" stroke-linecap="round"`. Nét hơi phồng, không máy móc.
2. **Mảng màu phẳng** từ bảng `C` trong `js/art/ink.js`. Không gradient, không blur, không filter.
3. **Một hướng sáng: trái trên.** Mỗi khối lớn có 3 lớp: màu nền, một mảng bóng (tông đậm hơn) ở phải dưới, một mảng sáng nhỏ ở trái trên.
4. **Nét khắc**: mỗi nhân vật có 1 hoặc 2 họa tiết Đông Hồ: xoáy âm dương, vảy cá, răng lược, mây, chấm cúc. Dùng tiết chế, đặt chỗ to nhất.
5. **Mặt**: mắt to lòng trắng `C.diep`, viền mực dày, con ngươi mực có đốm sáng; mí hoặc lông mày quyết định tính cách. Cây có má hồng tròn (`C.hong`). Quái mắt xếch hoặc lờ đờ, không má hồng.
6. **Bóng dáng trước, chi tiết sau**: thu nhỏ còn 40px vẫn nhận ra ngay. Hình to, ít chi tiết vụn, chiếm gần hết khung.
7. Cây nhìn sang **phải**. Quái nhìn và đi sang **trái**.
8. Nâng cấp phải **thấy được**: cấp 2 thêm bộ phận (nụ, lá, trái, dây vải đỏ), nhánh a và b khác nhau cả bóng dáng lẫn màu.

## Khung

| Loại | w × h | Chân đất (anchor) |
|---|---|---|
| Cây | 120 × 130 | 60, 120 |
| Quái thường | 140 × 130 | 70, 120 |
| Trùm | 320 × 300 | 160, 284 |
| Trâu | 190 × 140 | 95, 130 |

Không vẽ bóng đổ dưới đất, phần vẽ sân tự lo.

## Định dạng file

```js
import { INK, C, eye, cheek, swirl } from '../ink.js';
export default {
  id: 'ot', w: 120, h: 130, anchor: [60, 120],
  muzzle: [100, 58],                    // chỗ đạn bay ra (cây bắn, ném, xịt; bọ xít)
  layers: [                             // vẽ từ dưới lên
    { id: 'stem', pivot: [60, 120], svg: `<path .../>` },
    { id: 'head', pivot: [60, 84], svg: `...` },
    { id: 'bow',  pivot: [60, 84], svg: `...`, when: { minLevel: 2 } },
    { id: 'hatA', pivot: [60, 84], svg: `...`, when: { branch: 'a' } },
    { id: 'plain', pivot: [60, 84], svg: `...`, when: { not: { minLevel: 2 } } },
    { id: 'claw', pivot: [30, 80], svg: `...`, when: { flag: 'shield' } },
  ],
  motion(t, s) {                        // t: giây; trả về biến đổi từng lớp, thiếu lớp nào thì đứng yên
    return { head: { r: 0.05 * Math.sin(t * 2), dx: 0, dy: 0, sx: 1, sy: 1, o: 1 } };
  },
};
```

- `r` radian, `dx, dy` theo đơn vị khung hình, `sx, sy` co giãn quanh `pivot`, `o` độ mờ.
- Lớp có `parent: 'head'` thì đi theo biến đổi của lớp cha trước rồi mới tới của mình.
- `when` có thể ghép nhiều điều kiện, phải đúng hết: `minLevel`, `branch`, `flag`, `not`.
- `s` = `{ state, k, level, branch, flags, seed }`. `k` từ 0 đến 1 là tiến độ của động tác trong `state`; khi `state` là `idle` hoặc `walk` thì `k` = 0.
  - Cây: `idle`, `attack` (k chạy 0→1 trong 0,35 giây; đạn ra lúc k = 0,4), `stunned`.
  - Quái: `walk`, `eat`, `jump`, `charge`, `spit`, `cast`, `stunned`, `fly`.
  - `flags`: `shield` (càng, vỏ còn), `hurt` (dưới 40% máu), `charging`, `carry`.
- Cộng `s.seed` (0..1) vào pha để cả đàn không nhịp giống nhau.
- `motion` là hàm thuần, không giữ trạng thái.

Xem kết quả: `node tools/sheet.mjs sen ot` chụp ra `shots/sheet.png` (mỗi nhân vật: các cấp/nhánh, dáng động tác, cỡ nhỏ 40px, trên 4 nền đất).
