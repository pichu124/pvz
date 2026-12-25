// Kết quả trận: đóng dấu sao, đếm xu, in màu cây mới.
import { h, svg, button, wait } from './dom.js';
import { ICON } from './icons.js';
import { plantFig, enemyFig, itemFig, printPlates } from './art.js';
import { seal, plantField } from './bits.js';
import { PLANT } from '../data/plants.js';
import { ENEMY } from '../data/enemies.js';
import { ENDLESS } from '../data/levels.js';
import { levelAfter, plantState, PLANTS, HOME } from '../meta.js';
import { PLANT_META } from '../data/nursery.js';
import { defOf } from './loadout.js';
import { bragButton } from './brag.js';
import { dailyState } from '../meta.js';
import { dayText } from '../data/daily.js';
import { medalStrip } from './badges.js';
import { int, clock, ROLE } from './format.js';

/** Có thứ gì ở vườn ươm vừa túi tiền không. */
const canSpend = (s) => PLANTS.some((p) => { const st = plantState(s, p.id), lv = s.plants[p.id] || 0; return st === 'open' ? lv < PLANT_META.max && s.coins >= PLANT_META.cost(lv) : st.need === 'coins' && st.ready && s.coins >= st.coins; }) || HOME.some((u) => (s.home[u.id] || 0) < u.max && s.coins >= u.cost[s.home[u.id] || 0]);

const TIP = {
  spend: 'Bạn còn xu trong túi. Ghé Vườn ươm nâng vài cây rồi quay lại, sẽ dễ thở hơn nhiều.',
  few: 'Nâng cây ngay trong trận: chạm vào cây, cấp 3 mạnh hơn hẳn cấp 1.',
  none: 'Trồng Sen sớm ở hai cột đầu để có nhiều nắng, rồi mới dồn cây đánh.',
};

export function resultScreen(app, { mode, id, garden, result, gained, upgrades = 0, before }) {
  const def = defOf(mode, id), won = result.won, endless = mode === 'endless', daily = mode === 'daily';
  const next = mode === 'campaign' && won ? levelAfter(id) : null;
  const again = () => (daily ? app.go('battle', { mode, id, loadout: def.rules.belt ? [] : def.loadout, garden: def.garden }) : app.go(def.rules?.belt ? 'battle' : 'loadout', def.rules?.belt ? { mode, id, loadout: [] } : { mode, id, garden }));
  const home = () => app.go(mode === 'campaign' ? 'map' : mode === 'challenge' ? 'challenges' : daily ? 'daily' : 'home', mode === 'campaign' ? { id: next?.id || id } : {});
  const title = daily && !won && gained.record && gained.streak ? 'Đã điểm danh!' : endless ? (gained.record ? 'Kỷ lục mới!' : 'Hết một phiên') : won ? (def.boss ? `Hạ ${ENEMY[def.boss].name}!` : 'Giữ được vườn!') : 'Vườn thất thủ';

  const seals = h('div', { class: 'big-seals', role: 'img', 'aria-label': `${result.stars} trên 3 sao` }, [0, 1, 2].map(() => seal(false)));
  const count = h('b', {}, '0');
  const lines = [endless ? ['Đợt qua được', int(result.waves)] : ['Thời gian', clock(result.time)], ['Quái hạ được', int(result.kills)], ['Cây bị mất', int(result.plantsLost)], result.buffaloUsed ? ['Trâu đã chạy', int(result.buffaloUsed)] : null].filter(Boolean);
  if (gained.streakCoins) lines.push([`Đi chợ ${int(gained.streak)} ngày liền`, `+${gained.streakCoins} xu`]);
  const rule = mode === 'campaign' && won && result.stars < 3 ? (result.buffaloUsed > 1 ? 'Dùng không quá 1 trâu để được 2 sao.' : result.buffaloUsed ? 'Không để trâu phải chạy để được 3 sao.' : 'Mất không quá 5 cây để được 3 sao.') : null;
  const tip = daily && !won ? 'Đề giữ nguyên tới hết ngày, chơi lại bao nhiêu lần cũng được.' : !won && !endless ? (canSpend(app.save) ? TIP.spend : upgrades < 3 ? TIP.few : TIP.none) : null;

  const unlock = h('div', { class: 'unlock' });
  const acts = h('div', { class: 'acts' },
    next ? button('Màn tiếp', () => { app.audio.ui('open'); app.go('loadout', { mode, id: next.id }); }, { cls: 'son big' }) : null,
    button(won || endless ? 'Chơi lại' : 'Thử lại', () => { app.audio.ui('open'); again(); }, { cls: next ? 'hoe' : 'son big' }),
    daily ? bragButton(app, () => el, def, { score: gained.score, stars: result.stars, streak: dailyState(app.save, id).streak }) : null,
    daily ? null : button('Vườn ươm', () => { app.audio.ui('open'); app.go('nursery', { from: mode === 'campaign' ? 'map' : 'home' }); }, { cls: 'hoe', icon: canSpend(app.save) ? ICON.up : null }),
    button(mode === 'campaign' ? 'Bản đồ' : mode === 'challenge' ? 'Thử thách' : daily ? 'Phiên chợ' : 'Trang chủ', () => { app.audio.ui('tap'); home(); }));

  const hero = won || endless ? plantFig(before?.hero || 'ot', { level: 3, branch: 'a' }, { live: true, act: { state: 'attack', every: 1.6, dur: 0.5 }, cls: 'hero' }) : enemyFig(before?.killer || 'sau', { state: 'eat' }, { live: true, cls: 'hero foe' });
  const el = h('main', { class: `scr result ${won || gained.record ? 'win' : 'lose'}`, 'aria-label': title },
    h('div', { class: 'rays', 'aria-hidden': 'true', html: rays() }),
    h('div', { class: 'res-body scroll' },
      h('div', { class: 'res-hero' }, hero),
      h('section', { class: 'res-card paper' }, h('p', { class: 'res-sub' }, mode === 'campaign' ? `Màn ${id}. ${def.name}` : daily ? `Phiên chợ ${dayText(id)}. ${def.name}` : def.name), h('h1', {}, title), won && (mode === 'campaign' || daily) ? seals : null,
        daily ? h('p', { class: 'score' }, h('b', { class: 'd' }, int(gained.score)), h('small', {}, gained.record && app.save.daily.top <= gained.score ? 'điểm, cao nhất từ trước tới giờ' : gained.record ? 'điểm, cao nhất hôm nay' : `điểm, cao nhất hôm nay ${int(app.save.daily.score)}`)) : null,
        h('ul', { class: 'facts' }, lines.map(([a, b]) => h('li', {}, a, h('b', {}, b)))),
        h('p', { class: 'coins' }, itemFig('coin'), h('span', { class: 'd' }, '+', count), h('small', {}, 'xu')),
        rule ? h('p', { class: 'hint' }, rule) : null, tip ? h('p', { class: 'hint' }, tip) : null),
      unlock, acts));

  if (gained.badges?.length) unlock.append(medalStrip(gained.badges));

  let dead = false;
  async function show() {
    app.audio.ui(won || gained.record ? 'win' : 'lose');
    await wait(app.calm ? 0 : 450);
    if (won && (mode === 'campaign' || daily)) for (let i = 0; i < result.stars && !dead; i++) {
      const s = seal(true);
      s.classList.add('stamp');
      seals.children[i].replaceWith(s);
      app.audio.ui('star');
      await wait(app.calm ? 0 : 340);
    }
    const n = gained.coins, t0 = performance.now(), T = app.calm ? 1 : Math.min(1100, 300 + n * 6);
    await new Promise((ok) => { (function roll(now) { if (dead) return ok(); const k = Math.min(1, (now - t0) / T); count.textContent = int(Math.round(n * (1 - (1 - k) ** 2))); if (k < 1) requestAnimationFrame(roll); else ok(); })(t0); });
    for (const p of gained.plants) {
      if (dead) return;
      const fig = plantFig(p, { level: 1 }, { cls: 'new-fig' });
      const box = h('article', { class: `new paper`, role: 'status' }, h('div', { class: `portrait c-${plantField(p)}` }, fig), h('div', {}, h('p', { class: 'role' }, 'Cây mới'), h('h2', {}, PLANT[p].name), h('p', {}, PLANT[p].desc)), h('span', { class: 'seal new-seal' }, 'Mới'));
      box.querySelector('.new-seal').style.visibility = 'hidden';
      unlock.append(box);
      box.scrollIntoView({ block: 'nearest', behavior: app.calm ? 'auto' : 'smooth' });
      await printPlates(fig, { gap: 300, onPlate: () => app.audio.ui('card') });
      const s = box.querySelector('.new-seal'); s.style.visibility = ''; s.classList.add('stamp');
      app.audio.ui('star');
    }
  }
  return { el, start() { show(); }, back: home, destroy() { dead = true; } };
}

function rays() {
  let d = '';
  for (let i = 0; i < 18; i++) { const a = (i * 20 * Math.PI) / 180, b = a + 0.16; d += `M0 0L${(Math.cos(a) * 1200).toFixed(0)} ${(Math.sin(a) * 1200).toFixed(0)}L${(Math.cos(b) * 1200).toFixed(0)} ${(Math.sin(b) * 1200).toFixed(0)}Z`; }
  return `<svg viewBox="-500 -500 1000 1000" preserveAspectRatio="xMidYMid slice"><path d="${d}"/></svg>`;
}
