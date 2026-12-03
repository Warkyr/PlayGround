// worldmap/roads.js — dashed roads between chart stops
import { NODES, LINKS, COL } from './data.js';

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


export { drawRoads };
