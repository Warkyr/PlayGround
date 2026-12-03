// worldmap/terrain.js — sea, coastline, land and scenery
import { hash2 } from '../util.js';
import { W, H, COL } from './data.js';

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


export { drawSea, drawLand, drawScenery };
