// Phiên chợ mỗi ngày: đề hôm nay, chuỗi ngày đi chợ, điểm cao và nút khoe.
import { h, svg, button } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, enemyFig, itemFig } from './art.js';
import { foes, gardenText, plantField, stars } from './bits.js';
import { panelScene } from './panels.js';
import { bragButton } from './brag.js';
import { PLANT } from '../data/plants.js';
import { GARDEN } from '../data/levels.js';
import { ENEMY } from '../data/enemies.js';
import { DAILY, dailyDef, dayKey, dayText } from '../data/daily.js';
import { dailyState, enemiesOf } from '../meta.js';
import { int } from './format.js';

export const today = () => dayKey(new Date());

export function dailyScreen(app) {
  const back = () => app.go('home'), key = today(), def = dailyDef(key), st = dailyState(app.save, key), g = GARDEN[def.garden], belt = !!def.rules.belt;
  const n = Math.min(DAILY.streakMax, st.streak), full = st.streak >= DAILY.streakMax;
  // Bảy ô triện: ô nào đã đi thì đóng dấu, ô kế tiếp ghi sẵn tiền thưởng.
  const days = h('ol', { class: 'streak', 'aria-label': `Đi chợ ${st.streak} ngày liền` }, Array.from({ length: DAILY.streakMax }, (_, i) => h('li', { class: i < n ? 'on' : i === n && !st.went ? 'next' : '' }, i < n ? svg(ICON.star) : h('b', {}, `+${DAILY.streak * (i + 1)}`), h('small', {}, `Ngày ${i + 1}`))));
  const line = st.went ? `Hôm nay đã điểm danh, chuỗi ${int(st.streak)} ngày. Mai quay lại nhận ${DAILY.streak * Math.min(DAILY.streakMax, st.streak + 1)} xu.`
    : full ? `Chuỗi ${int(st.streak)} ngày. Qua ${DAILY.minWaves} đợt để giữ chuỗi và nhận ${st.next} xu.`
      : `Qua ${DAILY.minWaves} đợt là được điểm danh, hôm nay thêm ${st.next} xu.`;
  const go = () => { app.audio.ui('open'); app.go('battle', { mode: 'daily', id: key, loadout: belt ? [] : def.loadout, garden: def.garden }); };
  const kit = belt ? Object.keys(def.rules.belt.pool) : def.loadout;

  const el = h('main', { class: 'scr daily f-son', 'aria-label': 'Phiên chợ hôm nay' }, app.beam(app.w < 380 ? `Chợ ${dayText(key)}` : `Phiên chợ ${dayText(key)}`, back),
    h('div', { class: 'day-body scroll' },
      h('article', { class: 'day-post' },
        h('div', { class: 'cover', 'aria-hidden': 'true' }, h('div', { class: 'scene', html: panelScene(def.garden, false).replace('xMidYMid', 'xMidYMin') }), def.boss ? enemyFig(def.boss, {}, { live: true, cls: 'day-boss' }) : enemyFig(Object.keys(def.pool).at(-1), {}, { live: true, cls: 'day-foe' })),
        h('div', { class: 'day-t' }, h('p', { class: 'role' }, g.name, def.boss ? `, có trùm ${ENEMY[def.boss].name}` : ''), h('h2', {}, def.name), h('p', {}, def.desc),
          gardenText({ ...g, desc: '' }, def) ? h('p', { class: 'rule' }, gardenText({ ...g, desc: '' }, def)) : null, foes(app, enemiesOf(def)))),
      h('section', { class: 'paper day-side' },
        h('h2', {}, belt ? 'Chợ sẽ phát' : 'Bộ cây hôm nay'),
        h('ul', { class: 'kit' }, kit.map((id) => h('li', { class: `c-${plantField(id)}`, title: PLANT[id].name }, plantFig(id, {}, { label: PLANT[id].name }), h('span', {}, PLANT[id].name)))),
        h('p', { class: 'fair' }, 'Đề giống nhau cho mọi người, không tính cây đã nâng ở Vườn ươm.'),
        days, h('p', { class: 'line' }, st.back ? 'Ngày trên máy đang lùi về trước, hôm nay chơi không tính thưởng.' : line),
        st.score ? h('p', { class: 'day-best' }, st.stars ? stars(st.stars) : null, h('span', {}, 'Hôm nay ', h('b', {}, int(st.score)), ' điểm'), st.top > st.score ? h('small', {}, `cao nhất từ trước tới giờ ${int(st.top)}`) : null) : null),
      h('footer', { class: 'day-go' }, st.score ? bragButton(app, () => el, def, { score: st.score, stars: st.stars, streak: st.streak }) : null,
        app.battle ? h('p', { class: 'warn' }, 'Vào chợ là khép trận đang dở, xu đã nhặt vẫn giữ.') : null,
        h('button', { type: 'button', class: 'btn son big', on: { click: go } }, h('span', { class: 'btn-t' }, st.score ? 'Chơi lại' : 'Vào chợ'), st.won ? null : h('span', { class: 'cost' }, itemFig('coin'), `+${def.reward}`)))));
  return { el, back, start() { /* qua nửa đêm mà vẫn mở màn này thì đổi đề */ this.t = setInterval(() => { if (today() !== key) app.go('daily'); }, 20000); }, destroy() { clearInterval(this.t); } };
}
