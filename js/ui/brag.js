// Ảnh khoe điểm phiên chợ: vẽ tại chỗ bằng canvas rồi gửi qua bảng chia sẻ của máy, không cần máy chủ.
// Chỗ nào không chia sẻ được (app Android, trình duyệt cũ) thì hiện ảnh to để chụp màn hình, kèm lời để chép.
import { h, button, modal } from './dom.js';
import { ICON } from './icons.js';
import { PLANT_ART, ENEMY_ART } from './art.js';
import { dress } from '../art/wear.js';
import { INK, C } from '../art/ink.js';
import { Puppets } from '../render/board.js';
import { makeLayout } from '../render/layout.js';
import { paintGround } from '../render/scenery.js';
import { GARDEN } from '../data/levels.js';
import { dayText } from '../data/daily.js';
import { inApp } from '../shell.js';
import { int } from './format.js';

const W = 1080, H = 1350, TOP = 640;

export const bragText = (def, score, stars) => `Giữ Vườn, phiên chợ ${dayText(def.id)}: ${int(score)} điểm${stars ? `, ${stars} sao` : ''}. Đề hôm nay là ${def.name} ở ${GARDEN[def.garden].name}. Bạn được bao nhiêu?`;

/** Cờ tròn, dấu sao và hộp chữ nhật viền mực cho ảnh. */
function star(g, x, y, r, on) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath();
  g.fillStyle = on ? C.hoe : C.giay; g.fill();
  g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
}
function plate(g, x, y, w, hh, fill, r = 26) {
  g.beginPath(); g.roundRect(x, y, w, hh, r);
  g.fillStyle = fill; g.fill();
  g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
}
function fitText(g, text, x, y, max, size, family) {
  do { g.font = `400 ${size}px ${family}`; size -= 3; } while (g.measureText(text).width > max && size > 20);
  g.fillText(text, x, y);
}

export async function drawBrag(def, { score, stars, streak }) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), show = "'Lalezar', 'Baloo 2', sans-serif", read = "'Be Vietnam Pro', 'Segoe UI', sans-serif";
  const bank = new Puppets(), cast = def.loadout.filter((id) => id !== 'sen' || def.loadout.length < 5).slice(0, 5), foes = [def.boss, ...Object.keys(def.pool).reverse()].filter(Boolean).slice(0, 3);
  await Promise.all([
    bank.load([...cast.map((id) => dress(PLANT_ART[id])), ...foes.map((id) => ENEMY_ART[id])], 2),
    Promise.race([Promise.all([document.fonts?.load(`400 40px 'Lalezar'`, 'Điểm phiên chợ 0123'), document.fonts?.load(`700 30px 'Be Vietnam Pro'`, 'Bạn được bao nhiêu')]).catch(() => {}), new Promise((ok) => setTimeout(ok, 1500))]),
  ]);

  const L = makeLayout(W, TOP, 1);
  g.save(); g.beginPath(); g.rect(0, 0, W, TOP); g.clip();
  paintGround(g, L, def.garden, def);
  const st = { state: 'idle', level: 3, branch: 'a', flags: {}, seed: 0.3 };
  // Cây một bên, quái một bên, hàng sau vẽ trước.
  const spots = [[1, 1.4], [2, 0.8], [2, 2.7], [3, 1.6], [4, 3.1]], actors = [];
  cast.forEach((id, i) => { const [r, x] = spots[i]; actors.push([r, id, x, 1.35, { ...st, level: PLANT_ART[id] ? 2 : 1, branch: null }]); });
  foes.forEach((id, i) => { const big = id === def.boss; actors.push([[2, 3, 4][i], id, big ? 7.6 : [6.8, 7.9, 6.2][i], big ? 1.1 : 1.35, { state: ENEMY_ART[id].id === 'qua' ? 'fly' : 'walk', flags: { shield: true }, seed: 0.5 }]); });
  actors.sort((a, b) => a[0] - b[0]);
  for (const [r, id, x, k, s] of actors) bank.draw(g, id, L.px(x), L.py(r), L.unit * k, 0.5, s);
  g.restore();

  g.fillStyle = C.giay; g.fillRect(0, TOP - 40, W, H - TOP + 40);
  g.fillStyle = INK; g.fillRect(0, TOP - 40, W, 10);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  plate(g, 130, TOP - 104, W - 260, 122, C.son);
  g.fillStyle = C.diep; fitText(g, `Phiên chợ ${dayText(def.id)}: ${def.name}`, W / 2, TOP - 24, W - 320, 62, show);
  g.fillStyle = INK; g.font = `700 32px ${read}`;
  g.fillText(`${GARDEN[def.garden].name}. ${streak > 1 ? `Đi chợ ${int(streak)} ngày liền` : 'Đề hôm nay ai cũng như ai'}`, W / 2, TOP + 78);
  g.fillStyle = C.sonDam; fitText(g, int(score), W / 2, TOP + 300, W - 200, 230, show);
  g.fillStyle = INK; g.font = `400 56px ${show}`; g.fillText('điểm', W / 2, TOP + 362);
  for (let i = 0; i < 3; i++) star(g, W / 2 + (i - 1) * 142, TOP + 456, 62, i < stars);
  plate(g, 90, H - 172, W - 180, 112, C.hoe);
  g.fillStyle = INK; fitText(g, 'Giữ Vườn. Bạn được bao nhiêu điểm?', W / 2, H - 98, W - 240, 56, show);
  g.lineWidth = 20; g.strokeStyle = INK; g.strokeRect(10, 10, W - 20, H - 20);
  g.lineWidth = 7; g.strokeStyle = C.hoe; g.strokeRect(24, 24, W - 48, H - 48);
  return cv;
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* khung bị chặn: thử lối cũ */ }
  const t = h('textarea', { style: { position: 'fixed', opacity: '0' } });
  t.value = text; document.body.append(t); t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* chịu */ }
  t.remove();
  return ok;
}

let busy = false;
/** Bấm "Khoe điểm": hiện ảnh, rồi gửi, lưu hoặc chép lời. */
export async function openBrag(app, host, def, info) {
  if (busy) return;
  busy = true;
  try {
    const cv = await drawBrag(def, info), text = bragText(def, info.score, info.stars);
    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    if (!host.isConnected) return;
    const name = `giu-vuon-${def.id}.png`, file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
    let can = false;
    try { can = !!file && !!navigator.canShare?.({ files: [file] }); } catch { /* không cho chia sẻ */ }
    const url = URL.createObjectURL(blob), note = h('p', { class: 'note', role: 'status' }, can ? '' : 'Chụp màn hình ảnh này để gửi bạn bè.');
    const shut = () => { box.close(); URL.revokeObjectURL(url); };
    const box = modal(host, h('div', { class: 'sheet stack brag' },
      h('img', { src: url, alt: text, width: W, height: H }), note,
      h('div', { class: 'row' },
        can ? button('Gửi bạn bè', async () => { try { await navigator.share({ files: [file], text }); } catch (e) { if (e?.name !== 'AbortError') note.textContent = 'Máy không mở được bảng chia sẻ. Lưu ảnh hoặc chụp màn hình nhé.'; } }, { cls: 'son' }) : null,
        inApp ? null : button('Lưu ảnh', () => { h('a', { href: url, download: name }).click(); note.textContent = 'Ảnh nằm trong thư mục tải về.'; }, { cls: 'hoe' }),
        button('Chép lời', async () => { note.textContent = (await copy(text)) ? 'Đã chép lời khoe, dán vào chỗ nhắn tin.' : text; }, { cls: 'hoe' }),
        button('Đóng', shut))), { label: 'Khoe điểm', onEsc: shut });
    app.audio.ui('star');
  } catch (e) { console.error(e); app.toast('Chưa vẽ được ảnh, thử lại lần nữa nhé'); } finally { busy = false; }
}
export const bragButton = (app, host, def, info) => button('Khoe điểm', () => { app.audio.ui('tap'); openBrag(app, host(), def, info); }, { cls: 'hoe', icon: ICON.star });
