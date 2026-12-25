// Lời nhắc trong trận: hướng dẫn từng bước ở màn 1-1, giới thiệu quái và luật mới ở mọi màn.
import { h, svg, clamp } from './dom.js';
import { ICON } from './icons.js';
import { enemyFig, itemFig, plantFig } from './art.js';
import { ENEMY } from '../data/enemies.js';
import { GARDEN } from '../data/levels.js';
import { PLANT } from '../data/plants.js';
import { markSeen } from '../meta.js';

/**
 * env: { app, stage, root(), state(), ui, layout(), seedEl(i), callEl, canCall(), info(uid), popOpen(), bossTell(text), bossTelling() }
 * Trả { els (đặt trong sân), hand (đặt ở gốc màn hình), update(dt), noCall, clearTip() }.
 */
export function createTutor(env) {
  const { app } = env, st = env.state();
  const seen = (id) => app.save.seen.tips.includes(id);
  const learn = (id) => { if (!seen(id)) app.update(markSeen(app.save, 'tips', id)); };
  const note = h('aside', { class: 'note-box paper', role: 'status', hidden: true }), tip = h('p', { class: 'tip', role: 'status', hidden: true }), hand = h('i', { class: 'hand', 'aria-hidden': 'true', hidden: true }, svg(ICON.hand));

  /* ---- Hàng đợi giới thiệu: mỗi lần một mẩu ---- */
  const raid = st.raid;
  const queue = [];
  let left = 0;
  const say = (fig, title, text, ms = 5200) => queue.push({ fig, title, text, ms });
  function nextNote() {
    const n = queue.shift();
    note.hidden = !n;
    if (!n) return;
    note.replaceChildren(h('span', { class: 'note-fig' }, n.fig), h('span', {}, h('b', { class: 'd' }, n.title), h('span', { class: 'note-t' }, n.text)));
    note.classList.remove('in'); void note.offsetWidth; note.classList.add('in');
    left = n.ms / 1000;
  }
  // Bảng nhắc không chặn tay: chạm trúng nó thì vẫn trồng xuống ô bên dưới, còn bảng thì tắt.
  env.stage.addEventListener('pointerdown', (e) => {
    if (note.hidden) return;
    const b = note.getBoundingClientRect();
    if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) { left = 0; nextNote(); }
  }, true);

  const g = GARDEN[st.garden], rules = st.def.rules || {};
  if (raid) { if (st.time < 1) say(enemyFig(st.def.raid.foes[0], {}), st.def.name, st.def.desc, 7000); }
  else if (st.time < 1) {
    if (st.mode === 'challenge') say(itemFig(st.tet ? 'lixi' : st.fest ? (st.fest.den ? 'den-keo' : 'dieu') : 'seedbag'), st.def.name, st.def.desc, 6000);
    if (st.garden !== 'vuon' && !seen(`g-${st.garden}`)) { learn(`g-${st.garden}`); say(itemFig('sun'), g.name, g.desc, 6000); }
    if (st.def.id === '1-2' && st.slots.some((s) => s.id === 'saurieng') && !seen('tuong')) { learn('tuong'); say(plantFig('saurieng', {}), 'Sầu Riêng đỡ đòn', 'Trồng phía trước, cây sau sẽ được yên.'); }
  }

  /* ---- Bài học đầu tiên ---- */
  const cellOf = (row, col) => { const L = env.layout(); return { x: L.px(col + 0.5), y: L.py(row) - L.unit * 20 }; };
  const free = (row, from) => { const s = env.state(); for (let c = from; c < 9; c++) if (!s.plants.some((p) => p.row === row && p.col === c)) return cellOf(row, c); return cellOf(row, from); };
  const seedOr = (id, row, col) => { const s = env.state(), i = s.slots.findIndex((x) => x.id === id); return env.ui.slot === i ? free(row, col) : env.seedEl(i); };
  const has = (id) => env.state().plants.some((p) => p.id === id);
  const upg = (lv) => env.state().plants.find((p) => p.level === lv && env.info(p.uid)?.next.some((n) => n.afford));
  const guarded = () => { const s = env.state(); return s.enemies.every((e) => s.plants.some((p) => p.row === e.row && !['sun', 'wall', 'aura'].includes(PLANT[p.id].attack))); };
  const front = () => env.state().enemies.reduce((a, e) => (!a || e.x < a.x ? e : a), null);
  const LESSON = [
    { id: 'l-sen', on: () => st.slots.some((s) => s.id === 'sen'), text: () => (env.ui.slot == null ? 'Chạm hạt Sen để cầm lên.' : 'Chạm một ô đất sát nhà để trồng.'), at: () => seedOr('sen', 2, 0), done: () => has('sen') },
    { id: 'l-nang', on: () => env.state().suns.length > 0, text: () => 'Nắng kìa! Chạm hoặc rê tay qua để nhặt.', at: () => { const s = env.state().suns[0], L = env.layout(); return s && { x: L.px(s.x), y: L.py(s.row) - L.unit * 34 }; }, done: () => env.state().stats.sunEarned > 0 },
    { id: 'l-ot', on: () => has('sen') && env.state().sun >= PLANT.ot.cost, text: () => (env.ui.slot == null ? 'Chọn Ớt, trồng cùng hàng với quái để bắn.' : front() ? 'Trồng vào đúng hàng quái đang đi.' : 'Trồng vào hàng nào, Ớt canh hàng đó.'), at: () => seedOr('ot', front()?.row ?? 2, 2), done: () => has('ot') },
    { id: 'l-len', on: () => env.state().wave.index >= 1 && !!upg(1), text: () => 'Chạm vào cây để dùng nắng nâng cấp.', at: () => { const p = upg(1); return p && cellOf(p.row, p.col); }, done: () => env.state().stats.upgrades > 0 || env.popOpen(), hold: 9 },
    { id: 'l-goi', on: () => env.state().wave.index >= 2 && env.canCall() && guarded(), text: () => 'Rảnh tay thì bấm Gọi sớm: đợt kế tới ngay, bạn được thêm nắng.', at: () => env.callEl, done: () => false, hold: 6 },
  ];
  // Mấy câu này nhắc ở bất cứ màn nào, lần đầu chuyện xảy ra.
  const LATER = [
    { id: 'l-nhanh', on: () => !!upg(2), text: () => 'Cây cấp 2 lên cấp 3 được chọn 1 trong 2 nhánh.', at: () => { const p = upg(2); return p && cellOf(p.row, p.col); }, done: () => env.popOpen(), hold: 7 },
    { id: 'l-trau', on: () => env.state().enemies.some((e) => e.x < 1.4 && !e.boss), text: () => 'Quái lọt tới nhà thì trâu húc sạch hàng đó. Mỗi hàng chỉ có một con.', at: () => null, done: () => false, hold: 6 },
    { id: 'l-ghe', on: () => !!env.state().river && env.state().river.t < 3 && env.state().plants.length > 1, text: () => 'Mũi tên chớp là ghe sắp trôi một ô, chở theo cả cây trên đó.', at: () => { const b = env.state().river.boats[0]; return cellOf(b.row, b.dir > 0 ? Math.max(...b.cols) : Math.min(...b.cols)); }, done: () => false, hold: 6 },
    { id: 'l-lixi', on: () => env.state().suns.some((s) => s.lixi && s.age > 0.6), text: () => 'Lì xì đó! Chạm để mở: có nắng, xu hoặc dây pháo mới.', at: () => { const s = env.state().suns.filter((x) => x.lixi).sort((a, b) => b.row - a.row)[0], L = env.layout(); return s && { x: L.px(s.x), y: L.py(s.row) - L.unit * 34 }; }, done: () => false, hold: 6 },
    { id: 'l-huc', on: () => env.canRam(), text: () => (env.ui.ram ? 'Giờ chạm vào hàng đông quái nhất.' : 'Trâu hăng rồi! Bấm đây để cho trâu húc sạch một hàng.'), at: () => { if (!env.ui.ram) return env.ramEl; const f = front(); return f && cellOf(f.row, 3); }, done: () => !!env.state().ram, hold: 14 },
    { id: 'l-co', on: () => env.state().wave.flagNext && env.state().wave.index > 0 && env.state().wave.timer < 8, text: () => `Cờ đỏ là đợt đông gần gấp đôi. ${st.slots.some((s) => PLANT[s.id].attack === 'wall') ? 'Dựng tường' : 'Trồng thêm cây'} và nâng cấp đi.`, at: () => null, done: () => false, hold: 5 },
  ];
  const first = st.def.tutorial && !seen('l-goi');
  let cur = null, held = 0;
  const RAID_LESSON = [
    { id: 'l-tha', on: () => true, text: () => (env.ui.slot == null ? 'Chạm một con quái để cầm lên.' : 'Thả vào hàng muốn phá, bên phải vạch đỏ.'), at: () => (env.ui.slot == null ? env.seedEl(0) : cellOf(2, 6)), done: () => env.state().enemies.length > 0 },
    { id: 'l-cuop', on: () => env.state().stats.sunSpent > 0 && env.state().enemies.length > 0, text: () => 'Lọt vào nhà là phá xong hàng đó. Ăn được Sen thì cướp thêm nắng.', at: () => null, done: () => false, hold: 6 },
  ];
  const todo = (raid ? RAID_LESSON : [...(first ? LESSON : []), ...LATER]).filter((l) => !seen(l.id));

  function lesson(dt) {
    if (cur) {
      held += dt;
      if (cur.done() || (cur.hold && held > cur.hold) || (held > 1 && !cur.on())) { if (cur.done() || cur.hold) { learn(cur.id); todo.splice(todo.indexOf(cur), 1); } cur = null; } 
    }
    if (!cur && !env.popOpen()) { cur = todo.find((l) => l.on() && !l.done()) || null; held = 0; }
    tip.hidden = hand.hidden = !cur;
    document.querySelector('.hinted')?.classList.remove('hinted');
    if (!cur) return;
    const text = cur.text(), at = cur.at();
    if (tip.textContent !== text) tip.textContent = text;
    hand.hidden = !at;
    if (!at) return;
    let p = at;
    if (at instanceof Element) {
      at.classList.add('hinted');
      const a = at.getBoundingClientRect();
      p = { x: a.left + a.width / 2, y: a.top + a.height * 0.62 };
    } else { const b = env.stage.getBoundingClientRect(); p = { x: at.x + b.left, y: at.y + b.top }; }
    const o = env.root().getBoundingClientRect(); // bàn tay chỉ được cả khay hạt lẫn ô đất nên nằm ngoài khung sân
    p = { x: p.x - o.left, y: p.y - o.top };
    hand.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(clamp(p.y, -200, 2000))}px)`;
  }

  let acc = 0;
  return {
    els: [note, tip],
    hand,
    get noCall() { return first && env.state().wave.index < 1; },
    /** Gọi mỗi khung hình lúc trận đang chạy. */
    update(dt) {
      if (!env.bossTelling()) left -= dt; // trùm đang ra chiêu thì bảng nhắc đợi tới lượt
      if (left <= 0 && !env.bossTelling() && (queue.length || !note.hidden)) nextNote();
      acc += dt;
      if (acc < 0.12) return;
      lesson(acc);
      acc = 0;
      if (raid) return;
      for (const e of env.state().enemies) if (!app.save.seen.enemies.includes(e.id)) {
        app.update(markSeen(app.save, 'enemies', e.id));
        const d = ENEMY[e.id];
        if (d.boss) env.bossTell(d.desc); else say(enemyFig(e.id, {}), d.name, d.desc, 5600);
      }
    },
    say,
    /** Trời đổi lần đầu thì nói rõ nó làm gì. */
    sky(w) { if (!seen(`t-${w.id}`)) { learn(`t-${w.id}`); say(svg(ICON[w.id]), w.name, w.desc, 6000); } },
    clearTip() { tip.hidden = hand.hidden = true; },
  };
}
