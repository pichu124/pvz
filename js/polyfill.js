// Safari 15, Firefox trước 112, Chrome trước 99 chưa có roundRect. Phải nạp trước mọi phần vẽ.
function roundRect(x, y, w, h, r = 0) {
  const [a, b = a, c = a, d = b] = [].concat(r);
  this.moveTo(x + a, y);
  this.arcTo(x + w, y, x + w, y + h, b);
  this.arcTo(x + w, y + h, x, y + h, c);
  this.arcTo(x, y + h, x, y, d);
  this.arcTo(x, y, x + w, y, a);
  this.closePath();
}
for (const P of [CanvasRenderingContext2D.prototype, Path2D.prototype]) if (!P.roundRect) P.roundRect = roundRect;
