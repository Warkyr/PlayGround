// worldmap/index.js — chart composition and public lookup helpers
import { W, H, WORLD_RATIO, NODES, NODE_OF_MAP, COL } from './data.js';
import { drawSea, drawLand, drawScenery } from './terrain.js';
import { drawRoads } from './roads.js';
import { drawNode } from './markers.js';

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

export { WORLD_RATIO };
