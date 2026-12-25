// Phần thuần của âm thanh: bản nhạc, xếp lịch, chống ồn, ánh xạ sự kiện, mẫu âm. Không cần AudioContext.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../js/audio.js';
import { PLANTS } from '../js/data/plants.js';
import { ENEMIES, BOSSES } from '../js/data/enemies.js';

const EVENTS = ['place', 'upgrade', 'sell', 'shoot', 'hit', 'block', 'armorBreak', 'splash', 'spray', 'trap', 'freeze', 'burn', 'heal', 'bite', 'plantHit', 'plantDie', 'revive', 'die', 'jump', 'drift', 'lixi', 'phaoHang', 'phao', 'charge', 'spit', 'bossSkill', 'molt', 'boom', 'sunSpawn', 'sunPick', 'sunGone', 'coin', 'waveStart', 'cardOffer', 'cardPick', 'buffalo', 'breach', 'win', 'lose'];
const known = (c) => (c.j ? c.j in A.JINGLES : c.n ? !!A.pick(c.n, 80) : A.SAMPLE_NAMES.includes(c.s));

test('đủ bảy bản nhạc, mỗi bản ít nhất 32 ô nhịp, khác nhịp và khác điệu', () => {
  assert.deepEqual([...A.TRACKS].sort(), ['cho', 'dem', 'nha', 'rung', 'ruong', 'trum', 'vuon']);
  for (const id of A.TRACKS) assert.ok(A.songBars(id) >= 32, `${id}: ${A.songBars(id)} ô nhịp`);
  assert.equal(new Set(A.TRACKS.map((id) => A.SONGS[id].bpm)).size, 7);
  assert.ok(new Set(A.TRACKS.map((id) => A.SONGS[id].scale)).size >= 5);
});

test('thang âm đều là ngũ cung', () => {
  for (const [n, s] of Object.entries(A.SCALES)) {
    assert.equal(s.length, 5, n);
    assert.equal(s[0], 0);
    assert.ok(s.every((v, i) => i === 0 || v > s[i - 1]) && s[4] < 12, n);
  }
});

test('mọi mẫu ký hiệu đọc được và mỗi đoạn chia hết ô nhịp', () => {
  for (const id of A.TRACKS) {
    const S = A.SONGS[id], used = new Set();
    for (const [n, p] of Object.entries(S.pat)) assert.ok(A.parse(p).notes.length, `${id}.${n}`);
    for (const [bars, harm, play] of S.form) {
      if (harm) assert.equal(harm.split(' ').length, bars, `${id}: hòa âm "${harm}"`);
      for (const [ch, v] of Object.entries(play)) {
        assert.ok(S.ch[ch], `${id}: thiếu kênh ${ch}`);
        for (const n of [].concat(v)) {
          if (!n) continue;
          n.split(' ').forEach((x) => { assert.ok(S.pat[x], `${id}: thiếu mẫu ${x}`); used.add(x); });
          if (S.ch[ch].wide) continue; // tiếng mưa, dế chạy tự do, cắt đâu cũng được
          const len = n.split(' ').reduce((s, x) => s + A.parse(S.pat[x]).bars, 0);
          assert.equal(bars % len, 0, `${id}: ${n} dài ${len} ô trong đoạn ${bars} ô`);
        }
      }
    }
    assert.deepEqual(Object.keys(S.pat).filter((n) => !used.has(n)), [], `${id}: mẫu bỏ không`);
  }
  assert.throws(() => A.parse('1 2 3 4 5'), /ô nhịp/);
  assert.throws(() => A.parse('1 2 x? 4'), /không hiểu/);
});

test('ngân, quãng tám, láy được dịch đúng', () => {
  const { notes } = A.parse("1' - - 2,~ | . 3o . .");
  assert.deepEqual(notes.map((n) => [n.tick, n.len, n.deg, n.orn]), [[0, 36, 5, ''], [36, 12, -4, '~'], [60, 12, 2, 'o']]);
});

test('nốt nằm trong thang, trong tầm nhạc cụ, đúng thứ tự, không lố bản nhạc', () => {
  for (const id of A.TRACKS) for (const pass of [0, 1, 2, 5]) {
    const S = A.SONGS[id], ok = new Set(A.SCALES[S.scale].map((s) => (S.root + s) % 12)), list = A.compile(id, pass);
    assert.ok(list.length > 200, id);
    let last = 0;
    for (const e of list) {
      assert.ok(e.t >= last && e.t < A.songLen(id), `${id}@${e.t}`);
      last = e.t;
      assert.ok(e.v > 0 && e.v < 1.6, `${id} v=${e.v}`);
      if (!e.m) { assert.ok(A.SAMPLE_NAMES.includes(e.s), e.s); continue; }
      assert.ok(ok.has(e.m % 12), `${id}: nốt ${e.m} ngoài thang`);
      assert.ok(e.d > 0);
      const { rate } = A.pick(e.s, e.m);
      assert.ok(rate > 0.55 && rate < 1.9, `${id}: ${e.s} ${e.m} kéo quá xa mẫu gốc (${rate.toFixed(2)})`);
    }
  }
});

test('mỗi lượt lặp khác nhau, cùng một lượt thì y hệt', () => {
  for (const id of A.TRACKS) {
    assert.deepEqual(A.compile(id, 3), A.compile(id, 3));
    const tune = (p) => A.compile(id, p).filter((e) => e.m && A.SONGS[id].ch[e.ch].soft !== true).map((e) => `${e.ch}${e.m}`).join();
    assert.notEqual(tune(0), tune(1), id);
  }
});

test('bộ xếp lịch: kéo từng khúc cho kết quả như kéo một lần, nối vòng liền mạch', () => {
  const get = (p) => [{ t: 0, p }, { t: 0.5, p }, { t: 1.9, p }], one = A.createSequencer(get, 2, 10), many = A.createSequencer(get, 2, 10);
  const all = one.pull(10, 17).map((x) => x.at), bits = [];
  for (let t = 10; t < 17 - 1e-9; t += 0.25) bits.push(...many.pull(t, t + 0.25).map((x) => x.at));
  assert.deepEqual(bits, all);
  assert.deepEqual(all, [10, 10.5, 11.9, 12, 12.5, 13.9, 14, 14.5, 15.9, 16, 16.5]);
  assert.equal(one.pass, 3);
});

test('timer bị bóp còn 1 lần mỗi giây vẫn đủ nốt khi nhìn trước 1,5 giây', () => {
  const list = A.compile('vuon'), seq = A.createSequencer((p) => A.compile('vuon', p), A.songLen('vuon'), 0), got = [];
  let lastT = 0;
  for (let now = 0; now < 40; now += 1) { got.push(...seq.pull(now, now + 1.5).map((x) => x.at)); lastT = now + 1.5; }
  assert.equal(got.length, list.filter((e) => e.t < lastT).length);
});

test('ngủ quên lâu thì bỏ nốt cũ, không dồn cục', () => {
  const L = A.songLen('trum'), seq = A.createSequencer((p) => A.compile('trum', p), L, 0);
  seq.pull(0, 1.5);
  const now = L * 7 + 20, late = seq.pull(now, now + 1.5);
  assert.ok(late.length > 5 && late.length < 90, `${late.length} nốt`);
  assert.ok(late.every((x) => x.at >= now && x.at < now + 1.5));
  assert.equal(seq.pass, 7);
});

test('đường cong luyến bắt đầu và kết thúc đúng chỗ', () => {
  const up = A.bendCurve(['len', 2], 0.6), press = A.bendCurve(['nhan', 2], 0.8), shake = A.bendCurve(['rung', 0.4], 1.2);
  assert.ok(Math.abs(up[0] - 2 ** (-2 / 12)) < 1e-3 && Math.abs(up.at(-1) - 1) < 1e-3);
  assert.ok(Math.abs(press[0] - 1) < 1e-3 && Math.max(...press) > 1.1 && Math.abs(press.at(-1) - 1) < 0.01);
  assert.ok(Math.max(...shake) < 2 ** (0.45 / 12) && Math.min(...shake) > 2 ** (-0.45 / 12));
});

test('mọi sự kiện trong hợp đồng có tiếng, hoặc được ghi rõ là im', () => {
  for (const t of EVENTS) {
    const cues = A.cuesFor({ t, id: 'sau', art: 'ot', plant: 'ot' });
    if (A.SILENT.includes(t)) assert.equal(cues.length, 0, t); else assert.ok(cues.length > 0, t);
    for (const c of cues) { assert.ok(known(c), `${t}: ${JSON.stringify(c)}`); assert.ok(c.g > 0 && c.g <= 1, t); assert.ok(A.RULES[c.k || c.j || c.s], `${t}: thiếu luật ${c.k || c.j || c.s}`); }
  }
  assert.deepEqual(A.cuesFor({ t: 'chua-biet' }), []);
});

test('mỗi cây, mỗi quái, mỗi trùm có màu tiếng riêng', () => {
  const shots = PLANTS.filter((p) => ['shot', 'lance', 'lob'].includes(p.attack)).map((p) => p.id);
  for (const t of ['shoot', 'hit']) assert.equal(new Set(shots.map((id) => A.cuesFor({ t, plant: id, art: id })[0].s)).size, shots.length, t);
  assert.equal(A.cuesFor({ t: 'hit', art: 'ot-b' })[0].s, 'trung-ot');
  assert.notEqual(A.cuesFor({ t: 'splash', art: 'ot' })[0].s, A.cuesFor({ t: 'splash', art: 'dua' })[0].s);
  assert.equal(new Set(ENEMIES.map((e) => { const c = A.cuesFor({ t: 'die', id: e.id })[0]; return c.s + c.r; })).size, ENEMIES.length);
  assert.equal(new Set(BOSSES.map((b) => A.cuesFor({ t: 'bossSkill', id: b.id })[0].s)).size, BOSSES.length);
});

test('mọi đòn trùm mà engine phát ra đều có tiếng và có luật', () => {
  for (const kind of ['stomp', 'summon', 'shield', 'swoop', 'charge', 'dazed', 'wave']) for (const b of BOSSES) {
    const cues = A.cuesFor({ t: 'bossSkill', id: b.id, kind });
    assert.ok(cues.length && cues.every((c) => known(c) && A.RULES[c.s]), `${b.id}/${kind}`);
  }
});

test('nhặt nắng liên tiếp thì leo cao, sao lên dần', () => {
  const mem = {}, deg = [0, 0.3, 0.6].map((t) => A.cuesFor({ t: 'sunPick' }, mem, t)[0].deg);
  assert.deepEqual(deg, [0, 1, 2]);
  assert.equal(A.cuesFor({ t: 'sunPick' }, mem, 5)[0].deg, 0);
  const m2 = {}, star = [0, 0.4, 0.8].map((t) => A.cuesForUi('star', m2, t)[0].deg);
  assert.ok(star[0] < star[1] && star[1] < star[2]);
});

test('đủ tiếng giao diện, tên lạ thì im', () => {
  for (const n of ['tap', 'open', 'buy', 'deny', 'card', 'star', 'win', 'lose']) { const c = A.cuesForUi(n); assert.ok(c.length && c.every(known), n); for (const x of c) assert.ok(A.RULES[x.k || x.j || x.s], `${n}: ${x.k || x.j || x.s}`); }
  assert.deepEqual(A.cuesForUi('la'), []);
});

test('câu nhạc ngắn dịch được, không quá dài', () => {
  for (const n of Object.keys(A.JINGLES)) for (const key of A.TRACKS.map((id) => A.SONGS[id].key)) {
    const l = A.compileJingle(n, key);
    assert.ok(l.length && l.every((e) => e.t >= 0 && e.v > 0 && (e.m ? A.pick(e.s, e.m).rate < 2 : A.SAMPLE_NAMES.includes(e.s))), n);
    assert.ok(l.at(-1).t < 4.5, n);
  }
});

test('cổng chống ồn: 60 phát mỗi giây bị chặn bớt và nhỏ lại, tiếng quan trọng vẫn lọt', () => {
  const g = A.createGate(), gains = [];
  let most = 0;
  for (let i = 0; i < 180; i++) { const k = g.ask('trung-ot', i / 60, 0.2); if (k) gains.push(k); most = Math.max(most, g.live); }
  assert.ok(gains.length <= 3 / A.RULES['trung-ot'].gap + 1 && gains.length > 20, `${gains.length} lần`);
  assert.ok(most <= A.RULES['trung-ot'].cap);
  assert.ok(gains[0] === 1 && gains.at(-1) < 0.5, `cuối ${gains.at(-1)}`);
  const h = A.createGate(A.RULES, 10), low = Object.keys(A.RULES).filter((n) => A.RULES[n].p <= 1);
  for (const n of low) for (let k = 0; k < 3; k++) h.ask(n, k * 0.5, 9);
  assert.ok(h.live <= 7);
  assert.equal(h.ask('cay-chet', 1.6, 0.7), 1);
  assert.equal(h.ask('thang', 1.6, 4), 1);
  assert.equal(h.ask('thang', 3, 4), 0); // sự kiện win và ui('win') cùng tới thì chỉ kêu một lần
});

test('mẫu âm: không hỏng, không vượt đỉnh, không im, không lệch một chiều', () => {
  for (const name of A.SAMPLE_NAMES) {
    const d = A.renderSample(name);
    let peak = 0, sum = 0;
    for (const v of d) { if (!Number.isFinite(v)) assert.fail(`${name}: số hỏng`); peak = Math.max(peak, Math.abs(v)); sum += v; }
    assert.ok(peak > 0.1 && peak < 0.98, `${name}: đỉnh ${peak}`);
    assert.ok(Math.abs(sum / d.length) < 0.01, `${name}: lệch ${sum / d.length}`);
    assert.ok(Math.abs(d.at(-1)) < 0.01, `${name}: đuôi bị cắt ngang`);
  }
});

test('nhạc cụ đúng cao độ', () => {
  for (const name of A.SAMPLE_NAMES.filter((n) => /^(tranh|nguyet|bau|sao|trung):/.test(n))) {
    const d = A.renderSample(name), f = A.mtof(+name.split(':')[1]), n = 6400, power = (hz) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), p = (2 * Math.PI * hz * i) / A.SR; a += w * d[2600 + i] * Math.cos(p); b += w * d[2600 + i] * Math.sin(p); } return a * a + b * b; };
    const semi = 2 ** (1 / 12);
    if (f > 90) assert.ok(power(f) > power(f * semi) * 1.5 && power(f) > power(f / semi) * 1.5, name);
  }
});

test('không có AudioContext: mọi hàm im lặng bỏ qua', () => {
  const a = A.createAudio();
  assert.deepEqual(Object.keys(a).sort(), ['music', 'play', 'resume', 'setLevels', 'suspend', 'ui', 'unlock']);
  assert.doesNotThrow(() => { a.unlock(); a.music('nha'); a.play([{ t: 'hit', art: 'ot' }], { quiet: true }); a.play(null); a.ui('tap'); a.setLevels({ music: 0.5, sfx: 1 }); a.setLevels(); a.suspend(); a.resume(); a.music(null); });
});

// AudioContext giả: đếm nguồn phát để kiểm tra vòng đời, không phát tiếng
function fake() {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {}, setValueCurveAtTime() {} });
  const node = (extra = {}) => ({ connect() {}, disconnect() {}, gain: param(), pan: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), frequency: param(), Q: param(), ...extra });
  const ctx = {
    state: 'suspended', currentTime: 0, sampleRate: 48000, destination: {}, started: 0,
    resume() { ctx.state = 'running'; return Promise.resolve(); }, suspend() { ctx.state = 'suspended'; return Promise.resolve(); },
    createBuffer: (c, n, sr) => ({ duration: n / sr, getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => node({ playbackRate: param(), start() { ctx.started++; }, stop() {} }),
  };
  for (const k of ['Gain', 'WaveShaper', 'DynamicsCompressor', 'Convolver', 'StereoPanner', 'BiquadFilter']) ctx[`create${k}`] = () => node();
  return ctx;
}
const flush = () => new Promise((r) => setTimeout(r, 0));

test('im cho tới unlock(), sau đó mới có nhạc và tiếng', async () => {
  const ctx = fake(), a = A.createAudio({ context: ctx });
  a.music('vuon'); a.play([{ t: 'win' }], {}); a.ui('tap');
  assert.equal(ctx.started, 0);
  a.unlock(); a.ui('tap');
  await flush();
  assert.ok(ctx.started > 5, `${ctx.started} nguồn`);
  const n = ctx.started;
  a.play([{ t: 'plantDie', col: 2 }], {});
  assert.ok(ctx.started > n);
  a.suspend();
  const m = ctx.started;
  a.play([{ t: 'boom' }], {}); a.ui('buy');
  assert.equal(ctx.started, m, 'đang dừng thì không xếp thêm tiếng');
  a.music(null); a.resume(); a.suspend();
});

test('quiet chỉ giữ tiếng cần biết; tắt tiếng động thì không tạo nguồn nào', async () => {
  const ctx = fake(), a = A.createAudio({ context: ctx });
  a.unlock();
  await flush();
  const n = ctx.started;
  a.play([{ t: 'hit', art: 'ot' }, { t: 'shoot', plant: 'ot' }, { t: 'bite' }], { quiet: true });
  assert.equal(ctx.started, n);
  a.play([{ t: 'plantDie' }], { quiet: true });
  assert.ok(ctx.started > n);
  a.setLevels({ sfx: 0 });
  const m = ctx.started;
  a.play([{ t: 'boom' }], {}); a.ui('tap');
  assert.equal(ctx.started, m);
  a.suspend();
});

test('một giây 60 phát trúng: số nguồn phát có trần', async () => {
  const ctx = fake(), a = A.createAudio({ context: ctx });
  a.unlock();
  await flush();
  const n = ctx.started, arts = PLANTS.map((p) => p.id);
  for (let i = 0; i < 60; i++) { ctx.currentTime = i / 60; a.play([{ t: 'hit', art: arts[i % arts.length], x: i % 9 }, { t: 'shoot', plant: arts[(i * 3) % arts.length], x: 1 }, { t: 'die', id: 'kien', x: 5 }], {}); }
  assert.ok(ctx.started - n < 75, `${ctx.started - n} nguồn trong một giây`);
  assert.ok(ctx.started - n > 15);
  a.suspend();
});
