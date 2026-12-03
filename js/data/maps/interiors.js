// data/maps/interiors.js — small timber interiors sharing one shell
import { interiorRows, setRect, strings } from './shared.js';

// ---------------------------------------------------------------- VILLAGE INTERIORS
// Every interior shares the same 24x14 shell: a two-tile door at the bottom
// centre and a carpet runner leading into the room. Keeping the shell identical
// makes the doors easy to line up and avoids collision surprises.

const kaelHomeRows = interiorRows(24, 14);
setRect(kaelHomeRows, 11, 8, 2, 5, 'c');

export const HOUSE_KAEL = {
  id: 'house_kael', name: 'Casa de Kael', theme: 'interior', bgm: 'home', ambient: 'dust',
  w: 24, h: 14, ground: strings(kaelHomeRows), spawn: { x: 11, y: 12, dir: 'up' },
  props: [
    { t: 'bed', x: 2, y: 2 },
    { t: 'table', x: 8, y: 4 },
    { t: 'shelf', x: 19, y: 1 },
    { t: 'crate', x: 20, y: 9 }, { t: 'barrel', x: 21, y: 10 },
    { t: 'plant', x: 3, y: 9 }, { t: 'plant', x: 20, y: 6 },
    { t: 'torch', x: 2, y: 10 }, { t: 'torch', x: 21, y: 2 },
    { t: 'door', x: 11, y: 13 }, { t: 'door', x: 12, y: 13 },
  ],
  npcs: [
    { id: 'sena', sprite: 'sena', x: 13, y: 5, dir: 'down', name: 'Sena', talk: 'sena_home' },
  ],
  portals: [{ x: 11, y: 13, w: 2, h: 1, to: 'village', tx: 5, ty: 18, dir: 'down' }],
  chests: [{ id: 'h_kael_chest', x: 20, y: 3, item: 'potion', n: 1 }],
  triggers: [],
};

const elderHomeRows = interiorRows(24, 14);
setRect(elderHomeRows, 11, 8, 2, 5, 'c');

export const HOUSE_ELDER = {
  id: 'house_elder', name: 'Casa da Anciã', theme: 'interior', bgm: 'home', ambient: 'dust',
  w: 24, h: 14, ground: strings(elderHomeRows), spawn: { x: 11, y: 12, dir: 'up' },
  props: [
    { t: 'bed', x: 2, y: 2 },
    { t: 'table', x: 8, y: 4 },
    { t: 'shelf', x: 19, y: 1 },
    { t: 'crystal', x: 20, y: 9 },
    { t: 'plant', x: 3, y: 9 },
    { t: 'torch', x: 2, y: 10 }, { t: 'torch', x: 21, y: 2 },
    { t: 'door', x: 11, y: 13 }, { t: 'door', x: 12, y: 13 },
  ],
  npcs: [
    { id: 'nina', sprite: 'nina', x: 13, y: 5, dir: 'down', name: 'Nina', talk: 'nina_home' },
  ],
  portals: [{ x: 11, y: 13, w: 2, h: 1, to: 'village', tx: 5, ty: 6, dir: 'down' }],
  chests: [{ id: 'h_elder_chest', x: 20, y: 3, item: 'ether', n: 1 }],
  triggers: [],
};

const smithyRows = interiorRows(24, 14);
setRect(smithyRows, 11, 8, 2, 5, 'c');

export const SMITHY = {
  id: 'smithy', name: 'Ferraria de Haldor', theme: 'interior', bgm: 'smithy', ambient: 'embers',
  w: 24, h: 14, ground: strings(smithyRows), spawn: { x: 11, y: 12, dir: 'up' },
  props: [
    { t: 'forge', x: 3, y: 2 },
    { t: 'anvil', x: 7, y: 5 },
    { t: 'counter', x: 15, y: 6 },
    { t: 'shelf', x: 19, y: 1 },
    { t: 'crate', x: 20, y: 10 }, { t: 'barrel', x: 21, y: 10 }, { t: 'barrel', x: 21, y: 11 },
    { t: 'torch', x: 10, y: 1 }, { t: 'torch', x: 2, y: 10 },
    { t: 'door', x: 11, y: 13 }, { t: 'door', x: 12, y: 13 },
  ],
  npcs: [
    { id: 'haldor', sprite: 'villager1', x: 16, y: 5, dir: 'down', name: 'Haldor', talk: 'blacksmith_village' },
  ],
  portals: [{ x: 11, y: 13, w: 2, h: 1, to: 'village', tx: 23, ty: 6, dir: 'down' }],
  chests: [],
  triggers: [],
};

const shopRows = interiorRows(24, 14);
setRect(shopRows, 11, 8, 2, 5, 'c');

export const SHOP = {
  id: 'shop', name: 'Empório de Tolan', theme: 'interior', bgm: 'shop', ambient: 'dust',
  w: 24, h: 14, ground: strings(shopRows), spawn: { x: 11, y: 12, dir: 'up' },
  props: [
    { t: 'shelf', x: 3, y: 1 }, { t: 'shelf', x: 7, y: 1 },
    { t: 'shelf', x: 11, y: 1 }, { t: 'shelf', x: 15, y: 1 },
    { t: 'counter', x: 10, y: 6 },
    { t: 'table', x: 2, y: 9 },
    { t: 'plant', x: 2, y: 2 },
    { t: 'crate', x: 20, y: 2 }, { t: 'barrel', x: 21, y: 10 },
    { t: 'torch', x: 2, y: 12 }, { t: 'torch', x: 21, y: 12 },
    { t: 'door', x: 11, y: 13 }, { t: 'door', x: 12, y: 13 },
  ],
  npcs: [
    { id: 'tolan', sprite: 'merchant', x: 11, y: 5, dir: 'down', name: 'Tolan', talk: 'merchant_village' },
  ],
  portals: [{ x: 11, y: 13, w: 2, h: 1, to: 'village', tx: 23, ty: 18, dir: 'down' }],
  chests: [],
  triggers: [],
};
