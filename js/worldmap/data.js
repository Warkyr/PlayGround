// worldmap/data.js — chart dimensions, stops, roads and palette
const W = 800, H = 360;
export const WORLD_RATIO = W / H;

// Main stops of the journey plus the four interiors around Brumalva. `maps`
// points at real map ids; the occupied village reuses the same chart marker.
const NODES = {
  village: {
    name: 'Brumalva', x: 168, y: 238, kind: 'town', labelDy: 30,
    maps: ['village', 'village_night'],
  },
  house_kael: { name: 'Casa de Kael', x: 104, y: 298, kind: 'site', labelDy: 28, maps: ['house_kael'] },
  house_elder: { name: 'Casa da Anciã', x: 100, y: 190, kind: 'site', labelDy: -24, maps: ['house_elder'] },
  smithy: { name: 'Ferraria', x: 284, y: 300, kind: 'site', labelDy: 28, maps: ['smithy'] },
  shop: { name: 'Empório', x: 290, y: 186, kind: 'site', labelDy: -24, maps: ['shop'] },
  forest: { name: 'Bosque dos Sussurros', x: 204, y: 146, kind: 'wild', labelDy: -26, maps: ['forest'] },
  shrine: { name: 'S. da Brasa', x: 232, y: 78, kind: 'holy', labelDy: -26, maps: ['shrine'] },
  prison: { name: 'Forte Abissal', x: 372, y: 62, kind: 'dark', labelDy: 30, maps: ['prison'] },
  mountain: { name: 'Pico do Amanhecer', x: 520, y: 146, kind: 'snow', labelDy: 30, maps: ['mountain'] },
  temple: { name: 'Santuário da Aurora', x: 676, y: 62, kind: 'holy', labelDy: -26, maps: ['temple'] },
  castle: { name: 'Castelo de Valdoria', x: 648, y: 290, kind: 'dark', labelDy: -26, maps: ['castle'] },
};

const LINKS = [
  ['village', 'house_kael'], ['village', 'house_elder'],
  ['village', 'smithy'], ['village', 'shop'],
  ['village', 'forest'], ['forest', 'shrine'],
  ['shrine', 'prison'], ['prison', 'mountain'],
  ['mountain', 'temple'], ['temple', 'village'],
  ['village', 'castle'],
];

const NODE_OF_MAP = {};
for (const [id, node] of Object.entries(NODES)) {
  for (const mapId of node.maps) NODE_OF_MAP[mapId] = id;
}

const COL = {
  sea: '#09111f',
  seaInk: '#0d1929',
  wave: 'rgba(126,176,200,.12)',
  land: '#27311f',
  landHi: '#323d27',
  landShade: '#1c2418',
  coast: 'rgba(231,199,123,.26)',
  road: 'rgba(231,199,123,.30)',
  roadHot: 'rgba(255,222,150,.72)',
  gold: '#e7c77b',
  goldHi: '#fff0c2',
  goal: '#ffd27a',
  ink: '#100c07',
  visited: '#d8c79c',
  unknown: '#93a08e',
  label: '#e2d8bf',
  labelDim: '#aab4a6',
};

function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + ((((pb >> 16) & 255) - ((pa >> 16) & 255)) * t));
  const g = Math.round(((pa >> 8) & 255) + ((((pb >> 8) & 255) - ((pa >> 8) & 255)) * t));
  const bl = Math.round((pa & 255) + (((pb & 255) - (pa & 255)) * t));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

export { W, H, NODES, LINKS, NODE_OF_MAP, COL, mix };
