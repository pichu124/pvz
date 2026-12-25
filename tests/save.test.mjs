import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../js/meta.js';
import * as S from '../js/save.js';

const fake = (over = {}) => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m, ...over }; };
const useStorage = (s) => Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true, writable: true });
const boom = () => { throw new Error('SecurityError'); };

test('lưu rồi nạp lại y hệt', () => {
  useStorage(fake());
  const s = { ...newSave(), coins: 321, levels: { '1-1': 3 }, settings: { music: 0, sfx: 1, calm: true, speed: 3 } };
  assert.equal(S.store(s), true);
  assert.deepEqual(S.load(), s);
});

test('chưa có hoặc hỏng thì trả null, không văng lỗi', () => {
  const ls = fake(); useStorage(ls);
  S.store(newSave());
  for (const k of ls.m.keys()) ls.m.set(k, '{hỏng');
  assert.equal(S.load(), null);
});

test('localStorage bị chặn: vẫn nhớ trong phiên', () => {
  useStorage({ getItem: boom, setItem: boom, removeItem: boom });
  const s = { ...newSave(), coins: 5 };
  assert.equal(S.store(s), false);
  assert.equal(S.load().coins, 5);
  Object.defineProperty(globalThis, 'localStorage', { get: boom, configurable: true });
  assert.equal(S.store({ ...s, coins: 6 }), false);
  assert.equal(S.load().coins, 6);
});

test('mã lưu đi khứ hồi, chịu được khoảng trắng và xuống dòng', () => {
  const s = { ...newSave(), coins: 777, seen: { enemies: ['sau'], tips: ['nắng ấm'] } };
  const code = S.exportCode(s);
  assert.match(code, /^GV1\.[\w-]+\.\w+$/);
  assert.deepEqual(S.importCode(code), s);
  assert.deepEqual(S.importCode(`  ${code.slice(0, 30)}\n${code.slice(30)} `), s);
});

test('mã sai trả null', () => {
  const code = S.exportCode(newSave());
  const i = 20, bad = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
  for (const t of ['', null, undefined, 'xin chào', 'GV1..', code.slice(0, -4), bad, 'GV1.e30.' + '0']) assert.equal(S.importCode(t), null);
});

test('trận dở: lưu, nạp, xóa, bỏ dữ liệu lạ', () => {
  useStorage(fake());
  const b = { mode: 'campaign', id: '1-1', state: { v: 1, status: 'play', plants: [], enemies: [], slots: [], wave: { index: 1 }, def: { id: '1-1' } } };
  S.storeBattle(b); assert.deepEqual(S.loadBattle(), b);
  S.storeBattle({ ...b, state: { ...b.state, status: 'won' } }); assert.equal(S.loadBattle(), null);
  S.storeBattle(null); assert.equal(S.loadBattle(), null);
  assert.equal(S.checkBattle({ mode: 'x', state: b.state }), null);
});
