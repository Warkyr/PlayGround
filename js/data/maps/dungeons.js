// data/maps/dungeons.js — prison and temple dungeon layouts
import { fill, setRect, strings } from './shared.js';

// ---------------------------------------------------------------- PRISON
const prisonRows = fill(26, 18, '#');
setRect(prisonRows, 1, 7, 24, 9, 'u');
for (const cx of [1, 6, 11, 16, 21]) {
  setRect(prisonRows, cx, 1, 4, 6, 'u');
  setRect(prisonRows, cx + 1, 6, 3, 1, 'u');
}
setRect(prisonRows, 21, 14, 3, 2, 'u');

export const PRISON = {
  id: 'prison', name: 'Forte Abissal', theme: 'prison', bgm: 'prison', ambient: 'dust',
  w: 26, h: 18, ground: strings(prisonRows), spawn: { x: 7, y: 4, dir: 'down' },
  props: [
    { t: 'bars', x: 2, y: 6, openFlag: 'cellOpen' }, { t: 'bars', x: 7, y: 6, openFlag: 'cellOpen' },
    { t: 'bed', x: 1, y: 1 }, { t: 'bed', x: 6, y: 1 }, { t: 'bed', x: 16, y: 1 },
    { t: 'crate', x: 4, y: 4 }, { t: 'crate', x: 9, y: 3 }, { t: 'barrel', x: 3, y: 5 },
    { t: 'torch', x: 5, y: 6 }, { t: 'torch', x: 10, y: 6 }, { t: 'torch', x: 15, y: 6 }, { t: 'torch', x: 20, y: 6 },
    { t: 'torch', x: 1, y: 12 }, { t: 'torch', x: 24, y: 12 },
    { t: 'table', x: 12, y: 12 }, { t: 'crate', x: 14, y: 12 }, { t: 'barrel', x: 14, y: 13 },
    { t: 'stairs', x: 21, y: 13 }, { t: 'rubble', x: 8, y: 15 }, { t: 'rubble', x: 18, y: 14 },
    { t: 'banner', x: 1, y: 8 }, { t: 'banner', x: 24, y: 8 },
  ],
  npcs: [
    { id: 'garrick', sprite: 'garrick', x: 8, y: 4, dir: 'down', name: 'Garrick', talk: 'garrick_cell', when: (g) => !g.flags.garrickFree },
  ],
  portals: [{ x: 22, y: 15, w: 1, h: 1, to: 'mountain', tx: 13, ty: 17, dir: 'up', when: (g) => g.flags.prisonEscape }],
  chests: [
    { id: 'p_chest1', x: 18, y: 3, item: 'potion2', n: 2, when: (g) => g.flags.cellOpen },
    { id: 'p_chest2', x: 3, y: 15, item: 'ether', n: 2 },
  ],
  triggers: [
    { id: 'guards', x: 7, y: 8, w: 5, h: 3, script: 'prison_guards', once: true, when: (g) => g.flags.cellOpen },
    { id: 'jailer', x: 14, y: 8, w: 6, h: 5, script: 'prison_jailer', once: true, when: (g) => g.flags.prisonGuardsDown },
    { id: 'escape', x: 21, y: 14, w: 3, h: 2, script: 'prison_escape', once: true, when: (g) => g.flags.jailerDown },
  ],
  onEnter: 'prison_wake',
};

// ---------------------------------------------------------------- TEMPLE
const templeRows = fill(20, 14, '#');
setRect(templeRows, 2, 1, 16, 11, '=');
setRect(templeRows, 9, 3, 2, 9, 'c');
setRect(templeRows, 7, 2, 6, 1, 'c');
setRect(templeRows, 8, 11, 4, 2, '=');

export const TEMPLE = {
  id: 'temple', name: 'Santuário da Aurora', theme: 'temple', bgm: 'temple', ambient: 'dust',
  w: 20, h: 14, ground: strings(templeRows), spawn: { x: 9, y: 12, dir: 'up' },
  props: [
    { t: 'altar', x: 8, y: 2 }, { t: 'pillar', x: 4, y: 4 }, { t: 'pillar', x: 15, y: 4 },
    { t: 'pillar', x: 4, y: 8 }, { t: 'pillar', x: 15, y: 8 },
    { t: 'banner', x: 2, y: 1 }, { t: 'banner', x: 17, y: 1 },
    { t: 'statue', x: 2, y: 10 }, { t: 'statue', x: 16, y: 10 },
    { t: 'crystal', x: 6, y: 6 }, { t: 'crystal', x: 13, y: 6 },
    { t: 'portal', x: 9, y: 0 },
  ],
  npcs: [
    { id: 'mira', sprite: 'mira', x: 11, y: 9, dir: 'up', name: 'Mira', talk: 'mira_temple', when: (g) => !g.flags.blessed },
  ],
  portals: [{ x: 9, y: 1, w: 2, h: 1, to: 'village_night', tx: 14, ty: 18, dir: 'up', when: (g) => g.flags.blessed }],
  chests: [{ id: 't_chest1', x: 3, y: 11, item: 'elixir', n: 1, when: (g) => g.flags.blessed }],
  triggers: [],
  onEnter: 'temple_blessing',
};
