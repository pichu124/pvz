// Bố cục sân: đổi giữa tọa độ ô của engine và px CSS của canvas. Hàm thuần, không DOM.
import { ROWS, COLS } from '../data/field.js';
export { ROWS, COLS };
const LEFT = 0.9, RIGHT = 0.4;  // chừa chỗ cho nhà và trâu bên trái, cửa quái ra bên phải (đơn vị ô)
const FOOT = 0.84;              // đường chân đất nằm ở 84% chiều cao ô
const TOP = 0.62, BOTTOM = 0.1; // phần tối thiểu trên hàng đầu (cho đầu nhân vật thò lên) và dưới hàng cuối

/**
 * w, h: px CSS của canvas. Trả về:
 *  x0, y0        góc trái trên của ô (0, 0)
 *  x1, y1        góc phải dưới của ô (ROWS - 1, COLS - 1)
 *  horizon       y của đường chân trời; đất ruộng từ đây xuống, cảnh xa ở trên
 *  unit          px CSS trên một đơn vị khung nhân vật (cây 120 × 130)
 *  px(x), py(r)  nhận cả số lẻ
 */
export function makeLayout(w, h, dpr = 1) {
  w = Math.max(1, w); h = Math.max(1, h);
  const portrait = h > w * 0.7; // sân gần vuông cũng dùng ô cao, không thì ô co lại còn hai phần ba
  let cellW = w / (LEFT + COLS + RIGHT);
  let cellH = h / (TOP + ROWS + BOTTOM);
  if (portrait) cellH = Math.min(cellH, cellW * 1.95);
  else {
    cellH = Math.min(cellH, cellW * 1.12);
    cellW = Math.min(cellW, cellH * 1.65);
  }
  // Ngang: nhân vật cao hơn ô một chút, đè nhẹ lên hàng trên. Dọc: tràn ngang nhẹ sang ô bên.
  const unit = portrait ? Math.min(cellW / 78, cellH / 100) : Math.min(cellW / 110, cellH / 106);

  const boardW = cellW * COLS, boardH = cellH * ROWS;
  const freeX = w - cellW * (LEFT + COLS + RIGHT);
  const freeY = h - cellH * (TOP + ROWS + BOTTOM);
  const x0 = LEFT * cellW + freeX * 0.6;
  const y0 = TOP * cellH + freeY * 0.62;
  const horizon = y0 - Math.min(cellH * 0.2, y0 * 0.35);

  return {
    w, h, dpr, portrait, x0, y0, cellW, cellH, unit, horizon,
    x1: x0 + boardW, y1: y0 + boardH, rows: ROWS, cols: COLS,
    px: (x) => x0 + x * cellW,
    py: (row) => y0 + (row + FOOT) * cellH,
    cell(px, py) {
      const col = Math.floor((px - x0) / cellW), row = Math.floor((py - y0) / cellH);
      return row >= 0 && row < ROWS && col >= 0 && col < COLS ? { row, col } : null;
    },
  };
}
