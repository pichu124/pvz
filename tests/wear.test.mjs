import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAR, SLOTS } from '../js/data/wear.js';
import { dress, setWorn, wearSprite, FIT, DRAW } from '../js/art/wear.js';
import { PLANT_ART } from '../js/art/index.js';
import { layerOn } from '../js/render/sprites.js';
import { newSave, normalizeSave, buyWear, putOn } from '../js/meta.js';

const FORMS = [{ level: 1 }, { level: 2 }, { level: 3, branch: 'a' }, { level: 3, branch: 'b' }];
test('mọi cây, mọi dáng đều mặc được đúng một lớp mỗi món, bám vào lớp có thật', () => {
  assert.deepEqual(Object.keys(FIT).sort(), Object.keys(PLANT_ART).sort());
  for (const w of WEAR) { assert.ok(DRAW[w.id] && SLOTS.some(([k]) => k === w.slot)); assert.ok(!/undefined|NaN/.test(wearSprite(w.id).layers[0].svg));
    for (const sp of Object.values(PLANT_ART)) { const d = dress(sp, { [w.slot]: w.id }); assert.equal(d.id, sp.id);
      for (const f of FORMS) { const add = d.layers.slice(sp.layers.length).filter((l) => layerOn(l.when, f)); assert.equal(add.length, 1, `${sp.id} ${w.id}`); assert.ok(!/undefined|NaN/.test(add[0].svg)); const par = sp.layers.find((l) => l.id === add[0].parent); assert.ok(par, `${sp.id}: lớp ${add[0].parent}`); } } }
});
test('không mặc gì thì hình giữ nguyên; bảng đang mặc tự áp vào', () => {
  assert.equal(dress(PLANT_ART.sen), PLANT_ART.sen); setWorn({ sen: { dau: 'non-la' } }); assert.equal(dress(PLANT_ART.sen).layers.length, PLANT_ART.sen.layers.length + 1); assert.equal(dress(PLANT_ART.sen), dress(PLANT_ART.sen)); assert.equal(dress(PLANT_ART.ot), PLANT_ART.ot); assert.equal(dress(undefined), undefined); setWorn(null);
});
test('mua, mặc, thay, cởi; bản lưu bẩn được nắn lại', () => {
  let s = { ...newSave(), coins: 300 }; assert.equal(buyWear(s, 'sen', 'x').ok, false); s = buyWear(s, 'sen', 'non-la').save; assert.equal(s.coins, 240); assert.deepEqual(s.wear.on, { sen: { dau: 'non-la' } }); assert.equal(buyWear(s, 'sen', 'non-la').reason, 'max');
  assert.equal(putOn(s, 'ot', 'kinh-ram').wear.on.ot, undefined); s = putOn(s, 'ot', 'non-la'); s = buyWear(s, 'sen', 'khan-dong').save; assert.deepEqual(s.wear.on, { sen: { dau: 'khan-dong' }, ot: { dau: 'non-la' } });
  assert.equal(buyWear(s, 'sen', 'ao-dai').reason, 'xu'); assert.deepEqual(normalizeSave(JSON.parse(JSON.stringify(s))), s); assert.deepEqual(putOn(s, 'ot', 'non-la').wear.on, { sen: { dau: 'khan-dong' } });
  assert.deepEqual(normalizeSave({ ...s, wear: { own: ['non-la', 'x', 3], on: { sen: { dau: 'non-la', mat: 'non-la' }, voi: { dau: 'non-la' }, ot: { dau: 'khan-dong' }, tre: 4 } } }).wear, { own: ['non-la'], on: { sen: { dau: 'non-la' } } });
});
