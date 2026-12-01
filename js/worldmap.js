// worldmap.js — hand-drawn chart of Valdoria for the pause menu.
//
// The exploration HUD already answers "where am I in this room?", so this map
// works at the opposite scale: regions, roads between them and the next story
// objective. It is drawn once per menu render on a fixed logical canvas and
// scaled down by the menu, which keeps every label sharp without re-laying out
// the world on each resize.
import { hash2 } from './util.js';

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

// ---------------------------------------------------------------- terrain
function drawSea(g) {
  g.fillStyle = COL.sea;
  g.fillRect(0, 0, W, H);
  // Deterministic wave dashes, denser near the coasts.
  for (let y = 10; y < H; y += 16) {
    for (let x = 10; x < W; x += 26) {
      const n = hash2(x >> 2, y >> 2);
      if (n < 0.55) continue;
      g.fillStyle = COL.wave;
      const len = n > 0.82 ? 6 : 3;
      g.fillRect(x + (y % 32 === 10 ? 7 : 0), y, len, 1);
      if (n > 0.9) g.fillRect(x + 2, y + 2, 2, 1);
    }
  }
}

function landPath(g) {
  g.beginPath();
  g.moveTo(30, 330);
  g.quadraticCurveTo(14, 232, 58, 154);
  g.quadraticCurveTo(88, 88, 160, 68);
  g.quadraticCurveTo(232, 50, 304, 46);
  g.quadraticCurveTo(388, 26, 456, 54);
  g.quadraticCurveTo(526, 76, 604, 48);
  g.quadraticCurveTo(704, 22, 762, 92);
  g.quadraticCurveTo(802, 162, 770, 232);
  g.quadraticCurveTo(738, 302, 656, 332);
  g.quadraticCurveTo(556, 356, 448, 340);
  g.quadraticCurveTo(318, 324, 218, 344);
  g.quadraticCurveTo(100, 360, 30, 330);
  g.closePath();
}

function drawLand(g) {
  landPath(g);
  g.fillStyle = COL.land;
  g.fill();
  g.strokeStyle = COL.coast;
  g.lineWidth = 2;
  g.stroke();

  // Blocky moss/texture patches, kept inside the coastline.
  g.save();
  landPath(g);
  g.clip();
  for (let y = 24; y < H; y += 8) {
    for (let x = 16; x < W; x += 8) {
      const n = hash2((x >> 3) * 7 + 3, (y >> 3) * 11 + 5);
      if (n < 0.78) continue;
      g.fillStyle = COL.landHi;
      g.globalAlpha = 0.28 + (n - 0.78) * 1.6;
      g.fillRect(x, y, 4, 3);
    }
  }
  // A few deep-green clearings under the woods and peaks.
  const glades = [[190, 150, 70], [500, 145, 82], [100, 70, 48], [640, 280, 56]];
  for (const [cx, cy, r] of glades) {
    g.fillStyle = COL.landShade;
    g.globalAlpha = 0.36;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  g.globalAlpha = 1;
}

function drawScenery(g) {
  // Pines around the forest.
  for (let i = 0; i < 22; i++) {
    const a = hash2(i, 21) * Math.PI * 2;
    const rr = 24 + hash2(i, 22) * 58;
    const x = 204 + Math.cos(a) * rr * 1.5;
    const y = 146 + Math.sin(a) * rr * 0.7;
    if (x < 80 || x > 330 || y < 100 || y > 210) continue;
    drawPine(g, x, y, 4 + Math.round(hash2(i, 23) * 3), '#2f3d27');
  }
  // White peaks behind the mountain marker.
  for (let i = 0; i < 8; i++) {
    const x = 458 + hash2(i, 31) * 140;
    const y = 118 + hash2(i, 32) * 46;
    drawPeak(g, x, y, 8 + Math.round(hash2(i, 33) * 8));
  }
  // Dead trees near the abyssal fort.
  for (let i = 0; i < 7; i++) {
    const x = 320 + hash2(i, 41) * 110;
    const y = 92 + hash2(i, 42) * 36;
    drawDeadTree(g, x, y, 5 + Math.round(hash2(i, 43) * 4));
  }
  // Small islets give the sea some rhythm.
  for (const [x, y, r] of [[736, 320, 9], [60, 90, 6], [420, 350, 7]]) {
    g.fillStyle = COL.landShade;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = COL.coast;
    g.lineWidth = 1;
    g.stroke();
  }
}

function drawPine(g, x, y, s, color) {
  g.fillStyle = color;
  g.fillRect(x - 1, y, 2, s + 2);
  for (let i = 0; i < 3; i++) {
    const w = s - i * 1.4;
    g.beginPath();
    g.moveTo(x, y - s - i * (s * 0.55));
    g.lineTo(x + w, y - i * (s * 0.42));
    g.lineTo(x - w, y - i * (s * 0.42));
    g.closePath();
    g.fill();
  }
}

function drawPeak(g, x, y, s) {
  g.fillStyle = '#7c8b96';
  g.beginPath();
  g.moveTo(x, y - s);
  g.lineTo(x + s * 0.9, y + s * 0.4);
  g.lineTo(x - s * 0.9, y + s * 0.4);
  g.closePath();
  g.fill();
  g.fillStyle = '#dce8f0';
  g.beginPath();
  g.moveTo(x, y - s);
  g.lineTo(x + s * 0.34, y - s * 0.24);
  g.lineTo(x - s * 0.34, y - s * 0.24);
  g.closePath();
  g.fill();
}

function drawDeadTree(g, x, y, s) {
  g.fillStyle = '#3b3a31';
  g.fillRect(x - 1, y - s, 2, s + 2);
  g.fillRect(x - s * 0.6, y - s * 0.7, s * 0.6, 1);
  g.fillRect(x + 1, y - s * 0.45, s * 0.55, 1);
  g.fillRect(x - s * 0.4, y - s * 1.05, 1, s * 0.5);
}

// ---------------------------------------------------------------- roads
function drawRoads(g, state) {
  g.save();
  g.lineCap = 'round';
  for (const [a, b] of LINKS) {
    const na = NODES[a], nb = NODES[b];
    const lit = state.visited(na) && state.visited(nb);
    g.strokeStyle = lit ? COL.roadHot : COL.road;
    g.lineWidth = lit ? 2 : 1.5;
    g.setLineDash(lit ? [7, 5] : [3, 6]);
    g.beginPath();
    g.moveTo(na.x, na.y);
    const mx = (na.x + nb.x) / 2;
    const my = (na.y + nb.y) / 2 - Math.min(26, Math.abs(nb.x - na.x) * 0.08);
    g.quadraticCurveTo(mx, my, nb.x, nb.y);
    g.stroke();
  }
  g.restore();
}

// ---------------------------------------------------------------- markers
function drawHouse(g, x, y, s, color, ink) {
  g.fillStyle = ink;
  g.fillRect(x - s - 1, y - s - 1, s * 2 + 2, s + 2);
  g.beginPath();
  g.moveTo(x - s - 2, y - s);
  g.lineTo(x, y - s * 2.1);
  g.lineTo(x + s + 2, y - s);
  g.closePath();
  g.fill();
  g.fillStyle = color;
  g.fillRect(x - s, y - s, s * 2, s);
  g.beginPath();
  g.moveTo(x - s - 1, y - s);
  g.lineTo(x, y - s * 1.9);
  g.lineTo(x + s + 1, y - s);
  g.closePath();
  g.fill();
  g.fillStyle = ink;
  g.fillRect(x - 1, y - 2, 2, 2);
}

function drawTown(g, x, y, color, ink) {
  drawHouse(g, x + 5, y + 3, 5, color, ink);
  drawHouse(g, x - 4, y + 2, 4, mix(color, '#ffffff', 0.12), ink);
}

function drawShrine(g, x, y, color, ink) {
  g.fillStyle = ink;
  g.fillRect(x - 7, y - 10, 14, 3);
  g.fillRect(x - 6, y - 7, 3, 12);
  g.fillRect(x + 3, y - 7, 3, 12);
  g.fillRect(x - 8, y + 4, 16, 3);
  g.fillStyle = color;
  g.fillRect(x - 5, y - 9, 10, 1);
  g.fillRect(x - 5, y - 6, 1, 9);
  g.fillRect(x + 4, y - 6, 1, 9);
  g.fillRect(x - 7, y + 4, 14, 1);
  g.fillStyle = mix(color, '#ffffff', 0.45);
  g.fillRect(x - 1, y - 2, 2, 2);
}

function drawTower(g, x, y, color, ink, flag = false) {
  g.fillStyle = ink;
  g.fillRect(x - 7, y - 9, 14, 14);
  g.fillRect(x - 8, y - 12, 4, 4);
  g.fillRect(x - 2, y - 13, 4, 5);
  g.fillRect(x + 4, y - 12, 4, 4);
  g.fillStyle = color;
  g.fillRect(x - 6, y - 8, 12, 12);
  g.fillRect(x - 7, y - 11, 2, 3);
  g.fillRect(x - 1, y - 12, 2, 4);
  g.fillRect(x + 5, y - 11, 2, 3);
  g.fillStyle = ink;
  g.fillRect(x - 2, y - 2, 4, 6);
  g.fillRect(x - 4, y - 6, 2, 2);
  g.fillRect(x + 2, y - 6, 2, 2);
  if (flag) {
    g.fillStyle = '#b24a54';
    g.fillRect(x + 7, y - 15, 1, 8);
    g.fillRect(x + 8, y - 15, 5, 3);
  }
}

function drawPeaks(g, x, y, color, ink) {
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(x - 12, y + 6);
  g.lineTo(x - 4, y - 8);
  g.lineTo(x + 2, y + 6);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(x - 1, y + 6);
  g.lineTo(x + 7, y - 11);
  g.lineTo(x + 14, y + 6);
  g.closePath();
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - 10, y + 5);
  g.lineTo(x - 4, y - 6);
  g.lineTo(x + 0, y + 5);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(x + 1, y + 5);
  g.lineTo(x + 7, y - 9);
  g.lineTo(x + 12, y + 5);
  g.closePath();
  g.fill();
  g.fillStyle = mix(color, '#ffffff', 0.55);
  g.beginPath();
  g.moveTo(x + 7, y - 9);
  g.lineTo(x + 4, y - 2);
  g.lineTo(x + 10, y - 2);
  g.closePath();
  g.fill();
  g.fillRect(x - 4, y - 6, 3, 2);
}

function drawPineGlyph(g, x, y, color, ink) {
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(x, y - 13);
  g.lineTo(x + 8, y + 6);
  g.lineTo(x - 8, y + 6);
  g.closePath();
  g.fill();
  g.fillRect(x - 1, y + 5, 2, 4);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - 11);
  g.lineTo(x + 5, y + 4);
  g.lineTo(x - 5, y + 4);
  g.closePath();
  g.fill();
  g.fillStyle = mix(color, '#ffffff', 0.24);
  g.beginPath();
  g.moveTo(x, y - 11);
  g.lineTo(x + 1, y - 3);
  g.lineTo(x - 3, y - 3);
  g.closePath();
  g.fill();
}

function drawNode(g, node, state) {
  const { x, y } = node;
  const current = state.current === node.id;
  const goal = state.target === node.id;
  const seen = state.visited(node);

  // Ground disc keeps the glyph readable over roads and terrain.
  g.fillStyle = 'rgba(9,13,20,.78)';
  g.beginPath();
  g.arc(x, y, 17, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = current ? COL.goldHi : goal ? COL.goal : seen ? 'rgba(231,199,123,.4)' : 'rgba(180,196,178,.32)';
  g.lineWidth = current ? 3 : 1.5;
  g.stroke();

  if (current || goal) {
    g.strokeStyle = current ? 'rgba(255,240,194,.32)' : 'rgba(255,210,122,.28)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(x, y, 22, 0, Math.PI * 2);
    g.stroke();
  }

  const color = current ? COL.goldHi : goal ? COL.goal : seen ? COL.visited : COL.unknown;
  const ink = COL.ink;
  switch (node.kind) {
    case 'town': drawTown(g, x, y, color, ink); break;
    case 'site': drawHouse(g, x, y, 6, color, ink); break;
    case 'wild': drawPineGlyph(g, x, y, color, ink); break;
    case 'holy': drawShrine(g, x, y, color, ink); break;
    case 'dark': drawTower(g, x, y, color, ink, node.id === 'castle'); break;
    case 'snow': drawPeaks(g, x, y, color, ink); break;
    default: drawHouse(g, x, y, 6, color, ink);
  }

  // Objective badge sits clear of the label, above it when the label is up.
  if (goal) {
    const gy = node.labelDy < 0 ? y + node.labelDy - 16 : y - 28;
    g.fillStyle = COL.goal;
    g.strokeStyle = COL.ink;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, gy - 5);
    g.lineTo(x + 5, gy);
    g.lineTo(x, gy + 5);
    g.lineTo(x - 5, gy);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = COL.goldHi;
    g.fillRect(x - 1, gy - 1, 2, 2);
  }

  // Label with a hard shadow so it survives the textured land.
  const labelColor = current ? COL.goldHi : goal ? COL.goal : seen ? COL.label : COL.labelDim;
  g.font = '400 26px "VT323", "Courier New", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(5,8,13,.9)';
  g.strokeText(node.name, x, y + node.labelDy);
  g.fillStyle = labelColor;
  g.fillText(node.name, x, y + node.labelDy);
}

function drawTitle(g) {
  g.font = '400 10px "Press Start 2P", monospace';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(231,199,123,.7)';
  g.fillText('MAPA-MÚNDI', 28, 28);
  g.font = '400 30px "VT323", monospace';
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(6,9,14,.85)';
  g.strokeText('VALDORIA', 27, 50);
  g.fillStyle = COL.goldHi;
  g.fillText('VALDORIA', 27, 50);
}

// ---------------------------------------------------------------- API
export function drawWorldMap(canvas, opts = {}) {
  if (!canvas) return;
  const { game, target } = opts;
  canvas.width = W;
  canvas.height = H;
  canvas.style.aspectRatio = `${W} / ${H}`;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.clearRect(0, 0, W, H);

  const currentMapId = game?.mapId;
  const currentNode = NODE_OF_MAP[currentMapId] || null;
  const targetNode = target?.map ? NODE_OF_MAP[target.map] || null : null;

  const visited = (node) => {
    if (!node) return false;
    if (node.id === currentNode) return true;
    const seen = game?.visited || {};
    return node.maps.some((id) => !!seen[id]);
  };
  const state = { current: currentNode, target: targetNode, visited };

  drawSea(g);
  drawLand(g);
  drawScenery(g);
  drawRoads(g, state);
  drawTitle(g);

  // Roads to unvisited stops stay dim, so the chart doubles as a progress log.
  for (const node of Object.values(NODES)) drawNode(g, node, state);

  // Sea label, deliberately low contrast.
  g.font = '400 16px "VT323", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(126,176,200,.24)';
  g.fillText('MAR DE CINZAS', 462, 344);
}

export function worldNodeName(mapId) {
  const id = NODE_OF_MAP[mapId];
  return id ? NODES[id].name : null;
}
