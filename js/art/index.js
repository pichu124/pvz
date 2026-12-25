// Bảng tra hình theo id.
import { PLANTS } from '../data/plants.js';
import { ENEMIES, BOSSES } from '../data/enemies.js';
import { ITEMS } from './items.js';

const pick = async (dir, ids) => Object.fromEntries(await Promise.all(ids.map(async (id) => [id, (await import(`./${dir}/${id}.js`)).default])));

export const PLANT_ART = await pick('plants', PLANTS.map((p) => p.id));
export const ENEMY_ART = await pick('enemies', [...ENEMIES, ...BOSSES].map((e) => e.id).concat('trau'));
export const ITEM_ART = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
