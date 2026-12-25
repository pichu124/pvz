import test from 'node:test';
import assert from 'node:assert/strict';
import { SpriteBank } from '../js/render/sprites.js';

/** Trình duyệt giả: ảnh chỉ nạp xong khi bài kiểm bảo nạp xong. */
function fakeDom(t) {
  const pending = [];
  globalThis.Image = class { set src(_) { pending.push(this); } };
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }) }) };
  t.after(() => { delete globalThis.Image; delete globalThis.document; });
  return pending;
}
const SP = [{ id: 'ot', w: 10, h: 10, layers: [{ id: 'than', svg: '<g/>' }] }];

test('thu nhỏ rồi phóng lại ngay: bản nhỏ nạp trễ không đè bản nét đang dùng', async (t) => {
  const q = fakeDom(t), bank = new SpriteBank();
  const first = bank.load(SP, 4); q.shift().onload(); await first;
  const small = bank.load(SP, 1), back = bank.load(SP, 4);
  while (q.length) q.shift().onload();
  await Promise.all([small, back]);
  assert.equal(bank.map.get('ot').scale, 4);
});

test('lần nạp đầu tiên luôn được dùng, kể cả khi đã xin cỡ khác', async (t) => {
  const q = fakeDom(t), bank = new SpriteBank();
  const a = bank.load(SP, 1), b = bank.load(SP, 4);
  q.shift().onload(); await a;
  assert.equal(bank.map.get('ot').scale, 1);
  q.shift().onload(); await b;
  assert.equal(bank.map.get('ot').scale, 4);
});
