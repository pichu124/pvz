// Thời tiết: mưa hồi máu cây, gió thổi dạt đạn, sét đánh theo vòng báo trước. Số ở js/data/weather.js.
import { WEATHER } from '../data/weather.js';
import { COLS, rnd, pickOne, at, isTrap } from './util.js';
import { hurt, damagePlant, within } from './combat.js';

export const blowing = (s, kind) => !!s.weather && s.weather.kind === kind;

/** Loại trời của đợt i, null là trời quang. Vô tận: chia theo seed để gọi lại lúc nào cũng ra như nhau. */
export function weatherAt(s, i) {
  const { def } = s, every = def.weatherEvery;
  if (!every) return (def.weather || []).find(([w]) => w === i)?.[1] || null;
  if (i < def.weatherFrom || (i - def.weatherFrom) % every) return null;
  const kinds = Object.keys(WEATHER), k = (i - def.weatherFrom) / every;
  return kinds[(k + (s.seed % kinds.length)) % kinds.length];
}

/** Đầu đợt mới: đợt này có trời gì thì đổi ngay. Trời cũ chưa tan thì nhường. */
export function turnSky(c, i) {
  const { s } = c, kind = weatherAt(s, i);
  if (!kind) return;
  s.weather = { kind, t: 0, dur: WEATHER[kind].dur, dir: kind === 'gio' ? (rnd(s) < 0.5 ? -1 : 1) : 0, next: 1, bolts: [] };
  c.ev.push({ t: 'weather', kind, on: true });
}

function strike(c, b, k) {
  const { s } = c, x = b.col + 0.5;
  c.ev.push({ t: 'bolt', row: b.row, x });
  for (const e of s.enemies) if (!e.dead && within(e, b.row, x, k.r)) hurt(c, e, k.dmg, 'bolt', null, 'sam');
  const p = at(c, b.row, b.col);
  if (!p || p.dead || isTrap(p)) return;
  p.stunT = Math.max(p.stunT, k.stun);
  damagePlant(c, p, k.plantDmg, null);
}

export function stepWeather(c) {
  const { s, dt } = c, w = s.weather;
  if (!w) return;
  const k = WEATHER[w.kind];
  w.t += dt;
  if (w.kind === 'mua') {
    for (const p of s.plants) {
      if (p.dead || p.hp >= p.maxHp) continue;
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * k.heal * dt);
      if (Math.floor(w.t - dt) !== Math.floor(w.t)) c.ev.push({ t: 'heal', uid: p.uid, row: p.row, x: p.col + 0.5 });
    }
  } else if (w.kind === 'sam') {
    w.next -= dt;
    if (w.next <= 0 && w.t < w.dur - k.warn) {
      w.next += k.every;
      // Phần lớn sét tìm tới gần quái, còn lại đánh bừa.
      const foes = s.enemies.filter((e) => !e.dead && e.x > 0 && e.x < COLS), near = foes.length && rnd(s) < k.aim ? pickOne(s, foes) : null;
      w.bolts.push({ row: near ? near.row : pickOne(s, s.rows), col: near ? Math.floor(near.x) : Math.floor(rnd(s) * COLS), t: 0, dur: k.warn });
      c.ev.push({ t: 'boltWarn', row: w.bolts.at(-1).row, x: w.bolts.at(-1).col + 0.5 });
    }
    for (const b of w.bolts) if ((b.t += dt) >= b.dur) strike(c, b, k);
    w.bolts = w.bolts.filter((b) => b.t < b.dur);
  }
  if (w.t >= w.dur) { s.weather = null; c.ev.push({ t: 'weather', kind: w.kind, on: false }); }
}

/** Đạn thẳng gặp gió: bay quá mấy ô thì dạt sang hàng bên một lần. Mép vườn có rào nên không dạt ra ngoài. */
export function drift(c, k) {
  const { s } = c;
  if (k.blown || !blowing(s, 'gio') || k.x - k.x0 < WEATHER.gio.drift) return;
  k.blown = true;
  const row = k.row + s.weather.dir;
  if (s.rows.includes(row)) k.row = row;
}
