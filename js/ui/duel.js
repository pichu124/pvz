// Thách bạn bè: màn nhận lời thách, bảng gửi link, ô dán link.
import { h, button, modal } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, enemyFig } from './art.js';
import { foes, plantField, stars } from './bits.js';
import { panelScene } from './panels.js';
import { copy } from './brag.js';
import { PLANT } from '../data/plants.js';
import { GARDEN } from '../data/levels.js';
import { dayText } from '../data/daily.js';
import { enemiesOf, DUEL_COINS } from '../meta.js';
import { duelLink, ticketDef, readLink, duelBattle, cleanName, duelKey, NAME_MAX } from '../duel.js';
import { int } from './format.js';

export function ticketName(t) {
  const d = ticketDef(t);
  return t.mode === 'campaign' || t.mode === 'hard' ? `Màn ${t.id}${t.mode === 'hard' ? ' Dữ' : ''}: ${d.name}` : t.mode === 'daily' ? `Phiên chợ ${dayText(t.id)}: ${d.name}` : t.mode === 'endless' ? `Vô tận ở ${GARDEN[t.garden].name}` : d.name;
}
const who = (t) => t.name || 'Bạn của bạn';

export function duelScreen(app, { ticket: t }) {
  const back = () => app.go('home'), def = duelBattle(t).def, belt = !!def.rules?.belt, kit = belt ? Object.keys(def.rules.belt.pool) : t.loadout;
  const mine = app.save.duels.best[duelKey(t)] || 0;
  const go = () => { app.audio.ui('open'); app.go('battle', duelBattle(t)); };
  const el = h('main', { class: 'scr daily duel f-son', 'aria-label': 'Lời thách' }, app.beam('Lời thách', back),
    h('div', { class: 'day-body scroll' },
      h('article', { class: 'day-post' },
        h('div', { class: 'cover', 'aria-hidden': 'true' }, h('div', { class: 'scene', html: panelScene(t.garden, false).replace('xMidYMid', 'xMidYMin') }), enemyFig(def.boss || Object.keys(def.pool).at(-1), {}, { live: true, cls: def.boss ? 'day-boss' : 'day-foe' })),
        h('div', { class: 'day-t' }, h('p', { class: 'role' }, GARDEN[t.garden].name), h('h2', {}, ticketName(t)), def.desc ? h('p', {}, def.desc) : null, foes(app, enemiesOf(def)))),
      h('section', { class: 'paper day-side' },
        h('div', { class: 'dare' }, h('p', {}, h('b', {}, who(t)), ' được'), h('b', { class: 'd' }, int(t.score)), h('p', {}, 'điểm', t.stars ? stars(t.stars) : null)),
        h('h3', {}, belt ? 'Chợ sẽ phát' : 'Bộ cây dùng chung'),
        h('ul', { class: 'kit' }, kit.map((id) => h('li', { class: `c-${plantField(id)}`, title: PLANT[id].name }, plantFig(id, {}, { label: PLANT[id].name }), h('span', {}, PLANT[id].name)))),
        h('p', { class: 'fair' }, 'Cùng đợt quái, cùng cây, cùng cấp cây với người thách. Chỉ khác tay chơi.'),
        h('p', { class: 'line' }, mine ? `Bạn từng được ${int(mine)} điểm.` : `Vượt điểm này thì nhận thêm ${DUEL_COINS} xu.`)),
      h('footer', { class: 'day-go' }, app.battle ? h('p', { class: 'warn' }, 'Nhận lời là khép trận đang dở, xu đã nhặt vẫn giữ.') : null, button('Để sau', () => { app.audio.ui('tap'); back(); }), button(mine ? 'Đấu lại' : 'Nhận lời', go, { cls: 'son big' }))));
  return { el, back };
}

/** Bảng gửi link chung cho lời thách và màn tự chế. link(name) trả link, text(name) trả lời nhắn. */
export function openShare(app, host, { title, note: intro, link, text }) {
  const name = h('input', { type: 'text', class: 'field-in', maxlength: NAME_MAX, placeholder: 'Tên của bạn', 'aria-label': 'Tên của bạn', autocomplete: 'off', value: app.save.name });
  const note = h('p', { class: 'note', role: 'status' });
  const keep = () => { const n = cleanName(name.value); if (n !== app.save.name) app.update({ ...app.save, name: n }); return n; };
  const shut = () => { keep(); box.close(); };
  const chep = async () => { const n = keep(), l = link(n); note.textContent = (await copy(`${text(n)} ${l}`)) ? 'Đã chép, dán vào chỗ nhắn tin là xong.' : l; };
  const box = modal(host, h('form', { class: 'sheet stack share', on: { submit: (e) => { e.preventDefault(); chep(); } } }, h('h2', {}, title), h('p', {}, intro), name,
    h('div', { class: 'row' },
      navigator.share ? button('Gửi bạn bè', async () => { const n = keep(); try { await navigator.share({ title: 'Giữ Vườn', text: text(n), url: link(n) }); } catch (e) { if (e?.name !== 'AbortError') chep(); } }, { cls: 'son' }) : null,
      button('Chép link', chep, { cls: navigator.share ? 'hoe' : 'son' }), button('Đóng', shut)), note), { label: title, onEsc: shut });
}
export const dareButton = (app, host, ticket) => button('Thách bạn', () => {
  app.audio.ui('tap');
  openShare(app, host(), { title: 'Thách bạn bè', note: `Bạn được ${int(ticket.score)} điểm. Người nhận link sẽ chơi đúng trận này, cùng bộ cây.`, link: (name) => duelLink({ ...ticket, name }), text: () => `Tớ được ${int(ticket.score)} điểm ở Giữ Vườn, ${ticketName(ticket)}. Có giỏi thì vượt qua đi!` });
}, { cls: 'hoe', icon: ICON.horn });

/** Mở thứ nằm trong link. Trả false khi link không đọc được. */
export function openLink(app, text) {
  const got = readLink(text);
  if (!got) return false;
  app.screen?.hide?.();
  if (got.map) app.go('mapview', { id: got.map }); else app.go('duel', got);
  return true;
}
/** Ô dán link, cho người chơi trên app: link bấm vào sẽ mở trình duyệt chứ không mở app. */
export function pasteBox(app) {
  const input = h('input', { type: 'text', class: 'field-in', placeholder: 'Dán link bạn gửi vào đây', 'aria-label': 'Link bạn gửi', autocomplete: 'off' });
  const go = (e) => { e.preventDefault(); if (input.value.trim() && openLink(app, input.value)) app.audio.ui('open'); else { app.audio.ui('deny'); app.toast('Link này thiếu hoặc hỏng, chép lại cả dòng thử nhé', 2600); } };
  return h('form', { class: 'paste', on: { submit: go } }, input, h('button', { type: 'submit', class: 'btn hoe' }, h('span', { class: 'btn-t' }, 'Mở link')));
}
