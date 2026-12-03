// worldmap/markers.js — town, shrine, peak and marker glyphs
import { COL, mix } from './data.js';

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


export { drawNode };
