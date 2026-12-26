// Cảnh năm khu vườn và tranh bìa. Hợp đồng: docs/CONTRACT.md mục 4.
import { COLS } from '../data/field.js';
import { GARDEN } from '../data/levels.js';
import { SCENES } from './scenery/gardens.js';
import { grain, put, rng, sheet } from './scenery/print.js';
import { paintBoard } from './scenery/tiles.js';

const SEED = { vuon: 11, ruong: 23, dem: 37, rung: 53, cho: 67 };
const cache = new WeakMap(); // layout -> { gardenId: ảnh dựng sẵn }
const lastDef = {};          // paintAmbient không nhận def nên nhớ lại của lần vẽ nền gần nhất

function assets(g, L, id, def) {
  let per = cache.get(L);
  if (!per) cache.set(L, (per = {}));
  let A = per[id];
  if (!A || (def && A.def !== def)) {
    const S = SCENES[id], scale = Math.min(3, Math.max(1, g.getTransform().a || L.dpr || 1)), use = def || lastDef[id] || {};
    const strip = sheet(L.w, L.y0 + L.cellH * 0.7, scale, (q) => {
      S.strip(q, L, rng(SEED[id] + 1), use);
      q.globalCompositeOperation = 'source-atop'; grain(q, 0, 0, L.w, L.y0);
    });
    // Mỗi khung chỉ vẽ lại phần trên sân và lề trái, để cỏ rủ dưới chân rào không đè lên hàng ô đầu.
    const { width: W, height: H } = strip.img, top = Math.floor((L.y0 - 6) * scale), side = Math.floor((L.x0 - 7) * scale);
    const outside = (q) => {
      q.drawImage(strip.img, 0, 0, W, top, 0, 0, W / scale, top / scale);
      if (side > 0) q.drawImage(strip.img, 0, top, side, H - top, 0, top / scale, side / scale, (H - top) / scale);
    };
    A = per[id] = { ...S.assets(L, scale, use), def: use, whole: (q) => put(q, strip, 0, 0), strip: outside, fogFrom: GARDEN[id]?.fogFrom ?? COLS };
  }
  return A;
}

/** Tranh nền tĩnh, đơn vị px CSS. Gọi một lần rồi lưu ảnh. */
export function paintGround(g, layout, gardenId, def) {
  const L = layout, id = SCENES[gardenId] ? gardenId : 'vuon', S = SCENES[id], d = def || {};
  lastDef[id] = d;
  g.save();
  g.lineJoin = g.lineCap = 'round';
  S.sky(g, L, rng(SEED[id]));
  S.ground(g, L, rng(SEED[id] + 2), d);
  assets(g, L, id, d).whole(g);
  paintBoard(g, L, S.tiles, d);
  S.after(g, L, rng(SEED[id] + 3), d);
  grain(g, 0, 0, L.w, L.h);
  g.restore();
}

/** Phần chuyển động. layer: 'back' vẽ ngay trên nền, 'front' vẽ trên nhân vật. */
export function paintAmbient(g, layout, gardenId, t, layer, calm = false) {
  const id = SCENES[gardenId] ? gardenId : 'vuon', S = SCENES[id];
  const A = assets(g, layout, id);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  S[layer](g, layout, A, t, calm);
  g.restore();
}

export { paintTitle, titleScale, TITLE_SPRITES } from './scenery/title.js';
