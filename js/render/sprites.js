// Nạp nhân vật SVG nhiều lớp thành ảnh, rồi vẽ lên canvas kèm biến đổi từng lớp.
const NS = 'http://www.w3.org/2000/svg';
const REST = { r: 0, dx: 0, dy: 0, sx: 1, sy: 1, o: 1 };

export function layerOn(when, s) {
  if (!when) return true;
  if (when.minLevel && !(s.level >= when.minLevel)) return false;
  if (when.branch && s.branch !== when.branch) return false;
  if (when.flag && !(s.flags && s.flags[when.flag])) return false;
  if (when.not && layerOn(when.not, s)) return false;
  return true;
}

/** Chuỗi SVG tĩnh để đặt trong HTML (thẻ cây, sổ tay). */
export function spriteSVG(sprite, s = {}, cls = '') {
  const st = { state: 'idle', k: 0, level: 1, branch: null, flags: {}, seed: 0, ...s };
  // clipPath trong từng lớp có thể trùng id giữa các nhân vật nên thêm tiền tố.
  const pre = `${sprite.id}${st.level}${st.branch || ''}-${(spriteSVG.n = (spriteSVG.n || 0) + 1)}-`;
  const body = sprite.layers.filter((l) => layerOn(l.when, st)).map((l) => `<g>${l.svg}</g>`).join('')
    .replace(/id="([^"]+)"/g, (_, id) => `id="${pre}${id}"`).replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${pre}${id})`);
  return `<svg class="${cls}" viewBox="0 0 ${sprite.w} ${sprite.h}" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;
}

function rasterize(svg, w, h, scale) {
  const W = Math.max(1, Math.ceil(w * scale)), H = Math.max(1, Math.ceil(h * scale));
  const doc = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}" fill="none" stroke-linejoin="round" stroke-linecap="round">${svg}</svg>`;
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      c.getContext('2d').drawImage(img, 0, 0, W, H);
      ok(c);
    };
    img.onerror = () => fail(new Error('SVG lỗi: ' + svg.slice(0, 120)));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(doc);
  });
}

export class SpriteBank {
  constructor() { this.map = new Map(); this.want = new Map(); }

  /** Nạp (hoặc nạp lại nếu cần nét hơn). scale: số điểm ảnh thật trên một đơn vị khung. */
  async load(sprites, scale) {
    await Promise.all(sprites.map(async (sp) => {
      const had = this.map.get(sp.id);
      this.want.set(sp.id, scale);
      if (had && had.scale >= scale * 0.92 && had.scale <= scale * 2.2) return;
      const layers = await Promise.all(sp.layers.map(async (l) => ({ ...l, img: await rasterize(l.svg, sp.w, sp.h, scale), tint: new Map() })));
      if (this.map.has(sp.id) && this.want.get(sp.id) !== scale) return; // cỡ này đã cũ: khung lại vừa đổi trong lúc nạp
      const entry = { sprite: sp, scale, layers, byId: Object.fromEntries(layers.map((l) => [l.id, l])) };
      this.finish(entry, sp); // xong hẳn mới thay, trong lúc chờ vẫn vẽ bằng bản cũ
      this.map.set(sp.id, entry);
    }));
  }

  finish() {}

  has(id) { return this.map.has(id); }

  /** tint: màu CSS phủ lên hình (nháy trắng khi trúng đòn, xanh khi đóng băng). */
  static tinted(layer, color) {
    let c = layer.tint.get(color);
    if (!c) {
      c = document.createElement('canvas');
      c.width = layer.img.width; c.height = layer.img.height;
      const g = c.getContext('2d');
      g.drawImage(layer.img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
      layer.tint.set(color, c);
    }
    return c;
  }

  /**
   * Vẽ nhân vật, điểm chân đất đặt tại (x, y), size là số điểm ảnh canvas trên một đơn vị khung.
   * o: { flip, rot, sx, sy, alpha, tint, tintAlpha }
   */
  draw(g, id, x, y, size, t, s, o = {}) {
    const e = this.map.get(id);
    if (!e) return false;
    const { sprite, layers, byId } = e;
    const st = { state: 'idle', k: 0, level: 1, branch: null, flags: {}, seed: 0, ...s };
    const pose = (sprite.motion && sprite.motion(t, st)) || {};
    const base = g.globalAlpha;
    g.save();
    g.translate(x, y);
    if (o.rot) g.rotate(o.rot);
    g.scale(size * (o.sx ?? 1) * (o.flip ? -1 : 1), size * (o.sy ?? 1));
    g.translate(-sprite.anchor[0], -sprite.anchor[1]);
    const apply = (l) => {
      if (l.parent && byId[l.parent]) apply(byId[l.parent]);
      const p = pose[l.id];
      if (!p) return;
      const m = { ...REST, ...p }, [cx, cy] = l.pivot || sprite.anchor;
      g.translate(cx + m.dx, cy + m.dy);
      if (m.r) g.rotate(m.r);
      if (m.sx !== 1 || m.sy !== 1) g.scale(m.sx, m.sy);
      g.translate(-cx, -cy);
    };
    for (const l of layers) {
      if (!layerOn(l.when, st)) continue;
      const op = pose[l.id]?.o ?? 1;
      if (op <= 0) continue;
      g.save();
      apply(l);
      g.globalAlpha = base * (o.alpha ?? 1) * op;
      g.drawImage(l.img, 0, 0, sprite.w, sprite.h);
      if (o.tint) {
        g.globalAlpha *= o.tintAlpha ?? 0.6;
        g.drawImage(SpriteBank.tinted(l, o.tint), 0, 0, sprite.w, sprite.h);
      }
      g.restore();
    }
    g.restore();
    return true;
  }
}
