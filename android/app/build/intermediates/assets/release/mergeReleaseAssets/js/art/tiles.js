// art/tiles.js — terrain themes and ground pre-rendering
import { makeCanvas, hash2 } from '../util.js';

// Warm, saturated 16-bit palettes: sunlit greens, honeyed timber and
// terracotta roofs. Even the darker maps keep amber torchlight in the mix so
// the world still feels cosy rather than cold and blue.
export const THEMES = {
  village: {
    grass:'#67a84d', grass2:'#7abc5a', grassDark:'#4c853d', blade:'#97d46a', flower:'#ffe9a0', flower2:'#f2a8c8',
    path:'#c8a76a', path2:'#b8945a', pathDark:'#8f6f46', pebble:'#e6cfa0',
    water:'#3d8fbd', water2:'#55a8d2', waterLight:'#c2f0ff',
    stone:'#a99e8a', stone2:'#857a68', wood:'#9a6438', wood2:'#72482a',
    wall:'#b49c78', wall2:'#8a7458', roof:'#b34a3e', roof2:'#7c2f2a', plaster:'#f2ddb4', accent:'#ffd27a',
    sky:'#8ecae6',
  },
  forest: {
    grass:'#4f8a43', grass2:'#5f9e4f', grassDark:'#376b31', blade:'#83c063', flower:'#dcecac', flower2:'#9cc8ec',
    path:'#9a7a54', path2:'#856742', pathDark:'#675034', pebble:'#be9f76',
    water:'#327a9a', water2:'#4294b4', waterLight:'#a8e0f0',
    stone:'#7c8088', stone2:'#62666e', wood:'#7c5434', wood2:'#5c3c24',
    wall:'#6e5a44', wall2:'#544434', roof:'#7c3a30', roof2:'#562622', plaster:'#a89470', accent:'#c8dc8a',
    sky:'#5a8a6a',
  },
  night: {
    grass:'#3c5a48', grass2:'#466a54', grassDark:'#2c4436', blade:'#5c8466', flower:'#e8d8a0', flower2:'#c8a0d8',
    path:'#6a6258', path2:'#5a534a', pathDark:'#463f38', pebble:'#8a7f70',
    water:'#2e5570', water2:'#3a6a8a', waterLight:'#8ac0d8',
    stone:'#5e6068', stone2:'#4a4c54', wood:'#5e4430', wood2:'#463022',
    wall:'#5e5048', wall2:'#463a34', roof:'#5a3038', roof2:'#3c2028', plaster:'#8a7a64', accent:'#ffd27a',
    sky:'#1a2438', dark:true,
  },
  snow: {
    grass:'#e8e2d4', grass2:'#f2ece0', grassDark:'#c8c4b8', blade:'#ffffff', flower:'#ffffff', flower2:'#b8d8ec',
    path:'#b8b0a0', path2:'#a89f8e', pathDark:'#8e8576', pebble:'#d8d0c0',
    water:'#4a86a8', water2:'#5a9abc', waterLight:'#d8f4ff',
    stone:'#8a8a86', stone2:'#6e6e6a', wood:'#7a5a40', wood2:'#5c4230',
    wall:'#9a9488', wall2:'#7a7468', roof:'#6a5a6a', roof2:'#4c3e4e', plaster:'#c8c0b0', accent:'#b8e0f8',
    sky:'#d8ecf8',
  },
  prison: {
    grass:'#4a4238', grass2:'#564c40', grassDark:'#3a342c', blade:'#5e5446', flower:'#8a7a5a', flower2:'#6a5e4a',
    path:'#5a5248', path2:'#4c453c', pathDark:'#3a352e', pebble:'#6e6454',
    water:'#3a4a52', water2:'#465a64', waterLight:'#7aa0ac',
    stone:'#5e5a54', stone2:'#4a4642', wood:'#6a4e34', wood2:'#4c3826',
    wall:'#564c42', wall2:'#3e3630', roof:'#4a3a34', roof2:'#332824', plaster:'#6a5e50', accent:'#d8a060',
    sky:'#1c1814', dark:true,
  },
  shrine: {
    grass:'#3e4e4a', grass2:'#485a54', grassDark:'#2e3c38', blade:'#58706a', flower:'#a8d8c8', flower2:'#88b8b0',
    path:'#5e5a54', path2:'#504c46', pathDark:'#3e3a36', pebble:'#7a746a',
    water:'#2e5a64', water2:'#3a6e7a', waterLight:'#a0e0e0',
    stone:'#66625c', stone2:'#504c48', wood:'#6a4e38', wood2:'#4c3828',
    wall:'#56504a', wall2:'#3e3a36', roof:'#4a4440', roof2:'#332f2c', plaster:'#7a7268', accent:'#8ae8d8',
    sky:'#142028', dark:true,
  },
  temple: {
    grass:'#a89a7c', grass2:'#b8aa8c', grassDark:'#8e8068', blade:'#c8ba9c', flower:'#ffe0a0', flower2:'#e8c088',
    path:'#d8c4a0', path2:'#c8b490', pathDark:'#a89474', pebble:'#e8d8b8',
    water:'#4a7a8a', water2:'#5a8e9e', waterLight:'#c8f0f0',
    stone:'#c0b298', stone2:'#a2947c', wood:'#8a6440', wood2:'#68482e',
    wall:'#b0a080', wall2:'#8e7e62', roof:'#9a7450', roof2:'#745438', plaster:'#e0cfa8', accent:'#ffd27a',
    sky:'#f0d8a8',
  },
  castle: {
    grass:'#4a3e42', grass2:'#56484c', grassDark:'#3a3034', blade:'#5e5054', flower:'#a87a88', flower2:'#8a6a7a',
    path:'#564a50', path2:'#4a3e44', pathDark:'#3a3036', pebble:'#6a5a60',
    water:'#343444', water2:'#404054', waterLight:'#8a7aa8',
    stone:'#5a4c58', stone2:'#463a44', wood:'#6a4242', wood2:'#4c2e30',
    wall:'#544450', wall2:'#3e323c', roof:'#5a2434', roof2:'#3e1824', plaster:'#6a5866', accent:'#ff8a7a',
    sky:'#20101c', dark:true,
  },
  // Warm timber-and-plaster interiors used by the enterable village houses.
  interior: {
    grass:'#6a543c', grass2:'#7a6246', grassDark:'#54422e', blade:'#8a7050', flower:'#e0b85a', flower2:'#c89a60',
    path:'#a87848', path2:'#96683c', pathDark:'#74502e', pebble:'#c89a68',
    water:'#4a6a7a', water2:'#5a7a8a', waterLight:'#b8d8e0',
    stone:'#a89880', stone2:'#84745e', wood:'#9a6c3e', wood2:'#6a4828',
    wall:'#6a4a32', wall2:'#4a3222', roof:'#8a5440', roof2:'#663c2c', plaster:'#e0cfa8', accent:'#ffd27a',
    sky:'#241a12',
  },
};

const WALK = new Set(['.', ',', '"', 'p', 's', 'w', 'W', 'b', 'S', 'i', 'c', '=', 'u', 'd', 'f', 'g']);
export function tileWalkable(ch) { return WALK.has(ch); }
export function tileIsWater(ch) { return ch === '~'; }
export function tileIsEncounter(ch) { return ch === '"'; }

function baseRect(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }

function drawGrass(g, th, x, y, hash, tall = false) {
  baseRect(g, tall ? th.grassDark : th.grass, x, y, 16, 16);
  const h2 = hash2(x + 11, y + 3);
  // Irregular sunlit patches, never full-width bands: the meadow should flow
  // across tile seams instead of showing a grid.
  if (hash > 0.42) baseRect(g, th.grass2, x + 1, y + 3, 6, 4);
  if (hash > 0.7) baseRect(g, th.grass2, x + 9, y + 1, 5, 3);
  if (h2 > 0.52) baseRect(g, th.grassDark, x + 8, y + 8, 6, 4);
  if (h2 > 0.78) baseRect(g, th.grassDark, x + 2, y + 12, 5, 2);
  // Clustered blades rather than a uniform speckle.
  const n = tall ? 8 : 4;
  for (let i = 0; i < n; i++) {
    const bx = x + 1 + Math.floor(hash2(x + i * 3, y + i) * 14);
    const by = y + 3 + Math.floor(hash2(x + i, y + i * 5) * 11);
    const lean = i % 2 ? 1 : 0;
    g.fillStyle = i % 3 === 0 ? th.blade : th.grassDark;
    g.fillRect(bx, by, 1, 2 + (i % 2));
    g.fillRect(bx + lean, by + 1, 1, 1);
    if (i % 4 === 0) g.fillRect(bx - 1, by + 1, 1, 1);
  }
  if (tall) {
    for (let i = 0; i < 5; i++) {
      const bx = x + 1 + Math.floor(hash2(x + i * 7, y + 3) * 14);
      g.fillStyle = i % 2 ? th.blade : th.grass2;
      g.fillRect(bx, y + 4 + (i % 4), 1, 5);
      g.fillRect(bx + 1, y + 6 + (i % 3), 1, 2);
    }
  }
  // Tiny wildflowers with a warm centre.
  if (hash > 0.86) {
    const fx = x + 4 + Math.floor(hash2(x + 9, y + 2) * 8);
    const fy = y + 6 + Math.floor(hash2(x + 2, y + 9) * 7);
    g.fillStyle = th.flower;
    g.fillRect(fx, fy, 3, 3);
    g.fillStyle = '#fff8dc'; g.fillRect(fx + 1, fy + 1, 1, 1);
    if (h2 > 0.7) {
      g.fillStyle = th.flower2;
      g.fillRect(fx + 5, fy + 3, 2, 2);
    }
  }
}

function drawFlowers(g, th, x, y, hash) {
  drawGrass(g, th, x, y, hash);
  const clusters = hash > 0.5
    ? [[4, 5, th.flower], [10, 9, th.flower2], [7, 12, th.flower]]
    : [[5, 7, th.flower2], [11, 4, th.flower], [3, 12, th.flower2]];
  clusters.forEach(([fx, fy, c], i) => {
    // little stem and leaf
    g.fillStyle = th.grassDark; g.fillRect(x + fx + 1, y + fy + 2, 1, 3);
    g.fillStyle = th.blade; g.fillRect(x + fx, y + fy + 3, 1, 1);
    g.fillStyle = c; g.fillRect(x + fx, y + fy, 3, 2); g.fillRect(x + fx + 1, y + fy - 1, 1, 4);
    g.fillStyle = '#fff8dc'; g.fillRect(x + fx + 1, y + fy, 1, 1);
    if (i === 1) { g.fillStyle = c; g.fillRect(x + fx + 4, y + fy + 4, 2, 2); }
  });
}

function drawPath(g, th, x, y, hash) {
  baseRect(g, th.path, x, y, 16, 16);
  // Irregular worn patches, pebbles and ruts. No per-tile border: the dark
  // edge is painted only where the road meets grass in renderGround().
  const h2 = hash2(x + 4, y + 9);
  if (hash > 0.38) baseRect(g, th.path2, x + 1, y + 3, 10, 5);
  if (h2 > 0.5) baseRect(g, th.path2, x + 5, y + 9, 9, 4);
  g.globalAlpha = 0.28;
  g.fillStyle = th.pathDark;
  if (hash > 0.5) g.fillRect(x + 2, y + 7, 7, 1);
  if (h2 > 0.65) g.fillRect(x + 9, y + 12, 5, 1);
  g.globalAlpha = 1;
  if (hash > 0.42) {
    g.fillStyle = th.pebble;
    g.fillRect(x + 2 + Math.floor(hash * 11), y + 2 + Math.floor(h2 * 11), 2, 1);
  }
  if (hash > 0.78) { g.fillStyle = th.pathDark; g.fillRect(x + 3, y + 11, 3, 1); g.fillRect(x + 11, y + 5, 2, 1); }
}

function drawStoneFloor(g, th, x, y, hash, dark = false) {
  const base = dark ? th.stone2 : th.stone;
  const line = th.stone2;
  baseRect(g, base, x, y, 16, 16);
  g.fillStyle = line;
  g.fillRect(x, y + 15, 16, 1); g.fillRect(x + 15, y, 1, 16);
  g.fillRect(x, y + 7, 16, 1); g.fillRect(x + 7, y, 1, 7); g.fillRect(x + 11, y + 8, 1, 7);
  g.fillStyle = 'rgba(255,255,255,.06)';
  g.fillRect(x + 1, y + 1, 6, 1); g.fillRect(x + 12, y + 9, 3, 1);
  if (hash > 0.8) { g.fillStyle = line; g.fillRect(x + 3, y + 10, 4, 1); }
}

function drawWood(g, th, x, y, hash) {
  baseRect(g, th.wood, x, y, 16, 16);
  g.fillStyle = th.wood2;
  g.fillRect(x, y + 3, 16, 1); g.fillRect(x, y + 7, 16, 1); g.fillRect(x, y + 11, 16, 1); g.fillRect(x, y + 15, 16, 1);
  g.fillStyle = 'rgba(255,255,255,.07)';
  g.fillRect(x + 2, y + 1, 5, 1); g.fillRect(x + 9, y + 5, 5, 1);
  g.fillStyle = th.wood2;
  g.fillRect(x + 4, y + 4, 1, 3); g.fillRect(x + 11, y + 8, 1, 3); g.fillRect(x + 7, y + 12, 1, 3);
}

function drawPlank(g, th, x, y, hash) {
  baseRect(g, th.wood, x, y, 16, 16);
  // Two broad boards per tile. Long horizontal seams and grain read as timber;
  // vertical joints are deliberately rare so the floor does not look like brick.
  g.fillStyle = th.wood2;
  g.fillRect(x, y + 7, 16, 1);
  g.fillRect(x, y + 15, 16, 1);
  g.fillStyle = 'rgba(0,0,0,.12)';
  g.fillRect(x + 3, y + 3, 7, 1);
  g.fillRect(x + 6, y + 11, 6, 1);
  g.fillStyle = 'rgba(255,255,255,.09)';
  g.fillRect(x + 2, y + 1, 5, 1);
  g.fillRect(x + 9, y + 9, 4, 1);
  if (hash > 0.82) {
    g.fillStyle = th.wood2;
    g.fillRect(x + 4, y + 5, 3, 1);
    g.fillRect(x + 5, y + 4, 1, 3);
  }
  if (hash > 0.92) {
    g.fillStyle = 'rgba(0,0,0,.10)';
    g.fillRect(x, y, 1, 7);
    g.fillRect(x + 15, y + 8, 1, 7);
  }
}

function drawWater(g, th, x, y, hash, time = 0) {
  baseRect(g, th.water, x, y, 16, 16);
  baseRect(g, th.water2, x, y + 3, 16, 10);
  baseRect(g, th.water, x, y + 13, 16, 3);
  g.fillStyle = th.waterLight;
  const w1 = 3 + Math.floor(hash * 5);
  g.globalAlpha = 0.3;
  g.fillRect(x + 2, y + 3, w1, 1);
  g.fillRect(x + 9, y + 8, 4, 1);
  g.fillRect(x + 4, y + 12, 5, 1);
  g.globalAlpha = 0.5;
  if (hash > 0.55) g.fillRect(x + 7, y + 6, 2, 1);
  g.globalAlpha = 1;
}

function drawBridge(g, th, x, y, hash) {
  baseRect(g, th.wood, x, y, 16, 16);
  g.fillStyle = th.wood2;
  for (let i = 0; i < 4; i++) g.fillRect(x + 1, y + i * 4 + 3, 14, 1);
  g.fillStyle = '#3a3a3a';
  g.fillRect(x, y, 2, 16); g.fillRect(x + 14, y, 2, 16);
  g.fillStyle = '#6a6a6a';
  g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x + 1, y + 13, 1, 1);
}

function drawSnow(g, th, x, y, hash) {
  baseRect(g, th.grass, x, y, 16, 16);
  baseRect(g, th.grass2, x + (hash > 0.5 ? 0 : 8), y, 8, 16);
  g.fillStyle = th.grassDark;
  g.globalAlpha = 0.25;
  g.fillRect(x + 1, y + 12, 6, 1); g.fillRect(x + 9, y + 5, 4, 1);
  g.globalAlpha = 1;
  if (hash > 0.9) { g.fillStyle = '#ffffff'; g.fillRect(x + 4, y + 6, 2, 2); g.fillRect(x + 11, y + 11, 1, 1); }
  g.fillStyle = 'rgba(160,200,230,.18)';
  g.fillRect(x + 2, y + 2, 2, 2);
}

function drawIce(g, th, x, y, hash) {
  baseRect(g, '#b8d8e8', x, y, 16, 16);
  baseRect(g, '#c8e4f2', x, y + 6, 16, 10);
  g.fillStyle = '#8ab8d0';
  g.fillRect(x + 3, y + 4, 1, 5); g.fillRect(x + 4, y + 8, 4, 1);
  g.fillRect(x + 10, y + 2, 1, 6); g.fillRect(x + 8, y + 7, 3, 1);
  g.fillStyle = '#eefaff';
  g.fillRect(x + 6, y + 10, 3, 1);
}

function drawCarpet(g, th, x, y, hash) {
  baseRect(g, '#5a1e2a', x, y, 16, 16);
  baseRect(g, '#6e2634', x + 2, y, 12, 16);
  g.fillStyle = '#c9a44c';
  g.fillRect(x, y, 2, 16); g.fillRect(x + 14, y, 2, 16);
  g.fillStyle = '#8a3040';
  g.fillRect(x + 5, y + 4, 6, 1); g.fillRect(x + 5, y + 11, 6, 1);
  g.fillStyle = '#e0c070';
  if ((x / 16 + y / 16) % 2 === 0) { g.fillRect(x + 7, y + 7, 2, 2); }
}

function drawWall(g, th, x, y, hash) {
  baseRect(g, th.wall2, x, y, 16, 16);
  // brick courses
  g.fillStyle = th.wall;
  for (let row = 0; row < 4; row++) {
    const off = (row % 2) * 4;
    for (let col = -1; col < 3; col++) {
      const bx = x + col * 8 + off;
      const by = y + row * 4;
      g.fillRect(Math.max(x, bx + 1), by + 1, Math.min(7, x + 16 - Math.max(x, bx + 1)), 3);
    }
  }
  g.fillStyle = 'rgba(255,255,255,.06)';
  g.fillRect(x + 1, y + 1, 6, 1);
  if (hash > 0.75) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 9, y + 9, 5, 2); }
}

function drawDungeon(g, th, x, y, hash) {
  baseRect(g, '#3a3a40', x, y, 16, 16);
  baseRect(g, '#34343a', x, y + 8, 16, 8);
  g.fillStyle = '#2a2a30';
  g.fillRect(x, y + 15, 16, 1); g.fillRect(x + 15, y, 1, 16); g.fillRect(x + 7, y, 1, 8);
  if (hash > 0.7) { g.fillStyle = '#4a4a50'; g.fillRect(x + 3, y + 4, 4, 1); }
  if (hash > 0.9) { g.fillStyle = '#4a5a3a'; g.fillRect(x + 10, y + 11, 3, 2); }
}

function drawDirt(g, th, x, y, hash) {
  baseRect(g, th.path2, x, y, 16, 16);
  g.fillStyle = th.pathDark;
  g.fillRect(x + 2, y + 6, 3, 1); g.fillRect(x + 10, y + 12, 4, 1);
  g.fillStyle = th.pebble;
  if (hash > 0.6) g.fillRect(x + 6, y + 3, 1, 1);
}

function drawVoid(g, x, y) { baseRect(g, '#140e0c', x, y, 16, 16); }

const GRASSY = new Set(['.', ',', '"', 'f', 'S']);
const PATHY = new Set(['p', 'd']);

// Hand-placed edge fringe is what makes the maps read like painted 16-bit
// tiles instead of a grid: dirt paths get an ink lip and grass spilling over
// it, while water gets a dark bank and a bright foam line.
function drawGroundTransitions(g, th, map) {
  const at = (x, y) => (map.ground[y] && map.ground[y][x]) || '#';
  const blade = (px, py, c) => {
    g.fillStyle = c;
    g.fillRect(px, py, 1, 2);
    g.fillRect(px + 1, py + 1, 1, 1);
  };

  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const ch = at(x, y);
      const px = x * 16, py = y * 16;
      if (PATHY.has(ch)) {
        const up = GRASSY.has(at(x, y - 1));
        const down = GRASSY.has(at(x, y + 1));
        const left = GRASSY.has(at(x - 1, y));
        const right = GRASSY.has(at(x + 1, y));
        g.fillStyle = th.pathDark;
        if (up) g.fillRect(px, py, 16, 1);
        if (down) g.fillRect(px, py + 15, 16, 1);
        if (left) g.fillRect(px, py, 1, 16);
        if (right) g.fillRect(px + 15, py, 1, 16);
        // Grass tufts leaning into the road.
        if (up) { blade(px + 3, py + 1, th.grass); blade(px + 11, py + 1, th.blade); blade(px + 8, py + 2, th.grassDark); }
        if (down) { blade(px + 4, py + 13, th.blade); blade(px + 12, py + 13, th.grass); }
        if (left) { blade(px + 1, py + 4, th.grass); blade(px + 1, py + 11, th.blade); }
        if (right) { blade(px + 13, py + 3, th.grass); blade(px + 13, py + 10, th.blade); }
        if (up && left) { g.fillStyle = th.grassDark; g.fillRect(px, py, 2, 2); }
        if (up && right) { g.fillStyle = th.grassDark; g.fillRect(px + 14, py, 2, 2); }
        if (down && left) { g.fillStyle = th.grassDark; g.fillRect(px, py + 14, 2, 2); }
        if (down && right) { g.fillStyle = th.grassDark; g.fillRect(px + 14, py + 14, 2, 2); }
      }

      if (ch === '~') {
        const up = at(x, y - 1) !== '~' && at(x, y - 1) !== 'X';
        const down = at(x, y + 1) !== '~' && at(x, y + 1) !== 'X';
        const left = at(x - 1, y) !== '~' && at(x - 1, y) !== 'X';
        const right = at(x + 1, y) !== '~' && at(x + 1, y) !== 'X';
        g.fillStyle = 'rgba(18,42,52,.5)';
        if (up) g.fillRect(px, py, 16, 1);
        if (down) g.fillRect(px, py + 15, 16, 1);
        if (left) g.fillRect(px, py, 1, 16);
        if (right) g.fillRect(px + 15, py, 1, 16);
        g.fillStyle = 'rgba(205,245,255,.55)';
        if (up) { g.fillRect(px + 2, py + 1, 5, 1); g.fillRect(px + 10, py + 1, 4, 1); }
        if (down) { g.fillRect(px + 4, py + 14, 6, 1); }
        if (left) { g.fillRect(px + 1, py + 4, 1, 5); g.fillRect(px + 1, py + 11, 1, 3); }
        if (right) { g.fillRect(px + 14, py + 5, 1, 5); }
      }

      if (GRASSY.has(ch)) {
        // A darker bank on the land side keeps the shoreline from floating.
        if (at(x, y + 1) === '~') { g.fillStyle = 'rgba(22,48,30,.32)'; g.fillRect(px, py + 14, 16, 2); }
        if (at(x, y - 1) === '~') { g.fillStyle = 'rgba(22,48,30,.22)'; g.fillRect(px, py, 16, 1); }
        if (at(x - 1, y) === '~') { g.fillStyle = 'rgba(22,48,30,.28)'; g.fillRect(px, py, 1, 16); }
        if (at(x + 1, y) === '~') { g.fillStyle = 'rgba(22,48,30,.28)'; g.fillRect(px + 15, py, 1, 16); }
      }
    }
  }
}

export function renderGround(map) {
  const th = THEMES[map.theme] || THEMES.village;
  const { c, g } = makeCanvas(map.w * 16, map.h * 16);
  g.imageSmoothingEnabled = false;
  for (let y = 0; y < map.h; y++) {
    const row = map.ground[y] || '';
    for (let x = 0; x < map.w; x++) {
      const ch = row[x] || '#';
      const px = x * 16, py = y * 16;
      const hash = hash2(x * 3 + 1, y * 5 + 2);
      switch (ch) {
        case '.': drawGrass(g, th, px, py, hash); break;
        case ',': drawFlowers(g, th, px, py, hash); break;
        case '"': drawGrass(g, th, px, py, hash, true); break;
        case 'p': drawPath(g, th, px, py, hash); break;
        case 's': drawStoneFloor(g, th, px, py, hash, false); break;
        case '=': drawStoneFloor(g, th, px, py, hash, true); break;
        case 'w': drawWood(g, th, px, py, hash); break;
        case 'W': drawPlank(g, th, px, py, hash); break;
        case '~': drawWater(g, th, px, py, hash); break;
        case 'b': drawBridge(g, th, px, py, hash); break;
        case 'S': drawSnow(g, th, px, py, hash); break;
        case 'i': drawIce(g, th, px, py, hash); break;
        case 'c': drawCarpet(g, th, px, py, hash); break;
        case '#': drawWall(g, th, px, py, hash); break;
        case 'u': drawDungeon(g, th, px, py, hash); break;
        case 'd': drawDirt(g, th, px, py, hash); break;
        case 'f': drawGrass(g, th, px, py, hash, true); break;
        case 'X': drawVoid(g, px, py); break;
        default: drawGrass(g, th, px, py, hash);
      }
    }
  }
  drawGroundTransitions(g, th, map);
  // Soft ambient overlays: warm light in the village, dappled shade in the
  // woods, and a gentler amber-tinted dusk on the dark maps.
  if (th.dark) {
    g.fillStyle = 'rgba(18,12,18,.16)';
    g.fillRect(0, 0, c.width, c.height);
  } else if (map.theme === 'forest') {
    g.fillStyle = 'rgba(58,92,44,.08)';
    g.fillRect(0, 0, c.width, c.height);
  } else if (map.theme === 'village') {
    g.fillStyle = 'rgba(255,206,120,.035)';
    g.fillRect(0, 0, c.width, c.height);
  }
  return c;
}

export function drawWaterShimmer(g, map, cam, time, zoom) {
  const th = THEMES[map.theme] || THEMES.village;
  const x0 = Math.max(0, Math.floor(cam.x / 16));
  const y0 = Math.max(0, Math.floor(cam.y / 16));
  const x1 = Math.min(map.w - 1, Math.ceil((cam.x + cam.w) / 16));
  const y1 = Math.min(map.h - 1, Math.ceil((cam.y + cam.h) / 16));
  g.save();
  g.globalAlpha = 0.35;
  g.fillStyle = th.waterLight;
  for (let y = y0; y <= y1; y++) {
    const row = map.ground[y] || '';
    for (let x = x0; x <= x1; x++) {
      if (row[x] !== '~') continue;
      const phase = hash2(x, y) * 6.28;
      const off = Math.sin(time * 1.8 + phase) * 3;
      const wx = (x * 16 + 3 + off) * zoom - cam.x * zoom;
      const wy = (y * 16 + 6 + Math.cos(time * 1.2 + phase) * 2) * zoom - cam.y * zoom;
      g.fillRect(Math.round(wx), Math.round(wy), 5 * zoom, Math.max(1, Math.round(zoom * 0.7)));
    }
  }
  g.restore();
}
