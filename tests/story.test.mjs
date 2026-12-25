import test from 'node:test';
import assert from 'node:assert/strict';
import { STORY, storyBefore, storyAfter, storyOpen } from '../js/data/story.js';
import { GARDENS, LEVELS } from '../js/data/levels.js';
import { PLANT_ART, ENEMY_ART, ITEM_ART, PET_ART } from '../js/art/index.js';
import { newSave, normalizeSave } from '../js/meta.js';

test('mỗi vườn một hồi ba bức, đặt trước đúng màn đầu, hình có thật', () => {
  assert.deepEqual(STORY.filter((s) => s.at).map((s) => [s.id, s.at]), GARDENS.map((g) => [g.id, LEVELS.find((l) => l.garden === g.id).id]));
  assert.equal(STORY.at(-1).after, LEVELS.at(-1).id); const pics = { plant: PLANT_ART, enemy: ENEMY_ART, item: ITEM_ART, pet: PET_ART };
  for (const s of STORY) { assert.equal(s.panels.length, 3); for (const p of s.panels) { assert.ok(GARDENS.some((g) => g.id === p.scene)); assert.ok(p.text.length > 20 && p.text.length <= 105, p.text); for (const [k, id] of p.who) assert.ok(pics[k][id], id); } }
});
test('chiếu đúng một lần, không làm phiền người đã qua, trận dở thì vào thẳng', () => {
  let s = newSave(); assert.equal(storyBefore(s, 'battle', { mode: 'campaign', id: '1-1' }), 'vuon'); assert.equal(storyBefore(s, 'battle', { resume: {}, mode: 'campaign', id: '1-1' }), null); assert.equal(storyBefore(s, 'loadout', { mode: 'hard', id: '2-1' }), null); assert.equal(storyBefore(s, 'map', {}), null); assert.equal(storyBefore(s, 'loadout', { mode: 'campaign', id: '1-2' }), null);
  assert.equal(storyBefore({ ...s, story: ['vuon'] }, 'battle', { mode: 'campaign', id: '1-1' }), null); assert.equal(storyBefore({ ...s, levels: { '2-1': 1 } }, 'loadout', { mode: 'campaign', id: '2-1' }), null);
  assert.equal(storyAfter(s), null); s = { ...s, levels: { '5-5': 1 } }; assert.equal(storyAfter(s), 'het'); assert.ok(storyOpen(s, STORY.at(-1))); s = { ...s, story: ['het'] }; assert.equal(storyAfter(s), null);
  assert.deepEqual(normalizeSave({ ...s, story: ['het', 'x', 5, 'het'] }).story, ['het']); assert.deepEqual(normalizeSave({ ...s, story: 'x' }).story, []);
});
