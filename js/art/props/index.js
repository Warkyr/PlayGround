// art/props/index.js — stable prop dispatcher and world chests
import { THEMES } from '../tiles.js';
import {
  PROP_DEFS, propSize, propBaseY, propSolidRect, propDoorTile,
  rect, poly, shadow, outlineRect,
} from './core.js';
import {
  drawHouse, drawTower, drawWell, drawStall, drawFountain, drawStatue,
  drawPillar, drawThrone, drawAltar, drawBanner, drawTent, drawGate,
  drawStairs, drawRubble,
} from './buildings.js';
import {
  drawTree, drawPine, drawRock, drawBush, drawFence, drawLamp,
  drawCampfire, drawCrystal,
} from './nature.js';
import {
  drawDummy, drawTorch, drawCounter, drawPlant, drawAnvil, drawForge,
  drawTable, drawBed, drawShelf, drawBars, drawDoor, drawPortal,
} from './interiors.js';

export { PROP_DEFS, propSize, propBaseY, propSolidRect, propDoorTile };

export function drawProp(g, p, themeName, time = 0, opts = {}) {
  const th = THEMES[themeName] || THEMES.village;
  const snowy = themeName === 'snow';
  switch (p.t) {
    case 'house': drawHouse(g, p, th, time, opts); break;
    case 'hut': drawHouse(g, p, th, time, opts); break;
    case 'tower': {
      const x = p.x * 16, y = p.y * 16;
      shadow(g, x + 32, y + 76, 24, 5, 0.35);
      g.fillStyle = th.stone2; g.fillRect(x + 8, y + 20, 48, 58);
      g.fillStyle = th.stone; g.fillRect(x + 10, y + 22, 44, 54);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 12, y + 24, 6, 48);
      poly(g, th.roof, [[x + 2, y + 22], [x + 32, y - 16], [x + 62, y + 22]]);
      poly(g, th.roof2, [[x + 2, y + 22], [x + 32, y - 16], [x + 32, y + 8]]);
      g.fillStyle = '#ffcf7a'; g.fillRect(x + 28, y + 40, 8, 12);
      g.fillStyle = '#3a2a1e'; g.fillRect(x + 32, y + 40, 1, 12);
      g.fillStyle = '#c9a44c'; g.fillRect(x + 31, y - 20, 2, 8);
      break;
    }
    case 'tree': drawTree(g, p, th, time, false); break;
    case 'pine': drawPine(g, p, th, time, false); break;
    case 'treeSnow': drawTree(g, p, th, time, true); break;
    case 'pineSnow': drawPine(g, p, th, time, true); break;
    case 'deadtree': {
      const x = p.x * 16, y = p.y * 16;
      shadow(g, x + 8, y + 14, 6, 2, 0.3);
      g.fillStyle = '#3a3028'; g.fillRect(x + 6, y + 4, 3, 11);
      g.fillRect(x + 3, y + 2, 3, 2); g.fillRect(x + 9, y + 5, 3, 2); g.fillRect(x + 2, y + 1, 2, 2);
      g.fillRect(x + 8, y + 9, 4, 1);
      break;
    }
    case 'rock': drawRock(g, p, th, time, snowy); break;
    case 'bush': drawBush(g, p, th); break;
    case 'fence': drawFence(g, p, th); break;
    case 'lamp': drawLamp(g, p, th, time); break;
    case 'well': drawWell(g, p, th); break;
    case 'stall': drawStall(g, p, th); break;
    case 'crate': {
      const x = p.x * 16, y = p.y * 16;
      g.fillStyle = '#5c4028'; g.fillRect(x + 2, y + 3, 12, 12);
      outlineRect(g, x + 2, y + 3, 12, 12);
      g.fillStyle = '#9a6c40'; g.fillRect(x + 3, y + 4, 10, 10);
      g.fillStyle = '#4a3220'; g.fillRect(x + 3, y + 4, 10, 1); g.fillRect(x + 3, y + 13, 10, 1);
      g.fillRect(x + 7, y + 4, 1, 10); g.fillRect(x + 3, y + 8, 10, 1);
      g.fillStyle = 'rgba(255,220,150,.18)'; g.fillRect(x + 3, y + 4, 4, 1);
      break;
    }
    case 'barrel': {
      const x = p.x * 16, y = p.y * 16;
      g.fillStyle = '#4a3220'; g.fillRect(x + 3, y + 2, 10, 13);
      outlineRect(g, x + 3, y + 2, 10, 13);
      g.fillStyle = '#8a5c34'; g.fillRect(x + 4, y + 3, 8, 11);
      g.fillStyle = '#5a5a60'; g.fillRect(x + 3, y + 5, 10, 2); g.fillRect(x + 3, y + 11, 10, 2);
      g.fillStyle = '#b07a44'; g.fillRect(x + 5, y + 3, 2, 11);
      break;
    }
    case 'sign': {
      const x = p.x * 16, y = p.y * 16;
      g.fillStyle = '#5c4028'; g.fillRect(x + 7, y + 6, 2, 10);
      outlineRect(g, x + 7, y + 6, 2, 10);
      g.fillStyle = '#8a6a3a'; g.fillRect(x + 2, y, 12, 8);
      outlineRect(g, x + 2, y, 12, 8);
      g.fillStyle = '#c89a60'; g.fillRect(x + 3, y + 1, 10, 6);
      g.fillStyle = '#4a3220'; g.fillRect(x + 5, y + 3, 6, 1); g.fillRect(x + 5, y + 5, 4, 1);
      break;
    }
    case 'grave': {
      const x = p.x * 16, y = p.y * 16;
      shadow(g, x + 8, y + 15, 6, 2, 0.3);
      g.fillStyle = '#5e6670'; g.fillRect(x + 3, y + 4, 10, 11);
      g.fillStyle = '#767e88'; g.fillRect(x + 4, y + 5, 8, 9);
      g.fillStyle = '#4a525c'; g.fillRect(x + 7, y + 7, 2, 5); g.fillRect(x + 5, y + 9, 6, 2);
      break;
    }
    case 'statue': drawStatue(g, p, th, time); break;
    case 'pillar': drawPillar(g, p, th); break;
    case 'throne': drawThrone(g, p, th); break;
    case 'altar': drawAltar(g, p, th, time); break;
    case 'campfire': drawCampfire(g, p, th, time); break;
    case 'banner': drawBanner(g, p, th); break;
    case 'fountain': drawFountain(g, p, th, time); break;
    case 'dummy': drawDummy(g, p, th); break;
    case 'tent': drawTent(g, p, th); break;
    case 'gate': drawGate(g, p, th, opts); break;
    case 'stairs': drawStairs(g, p, th); break;
    case 'rubble': drawRubble(g, p, th); break;
    case 'crystal': drawCrystal(g, p, th, time); break;
    case 'torch': drawTorch(g, p, th, time); break;
    case 'table': drawTable(g, p, th); break;
    case 'counter': drawCounter(g, p, th); break;
    case 'bed': drawBed(g, p, th); break;
    case 'shelf': drawShelf(g, p, th); break;
    case 'anvil': drawAnvil(g, p, th); break;
    case 'forge': drawForge(g, p, th, time); break;
    case 'plant': drawPlant(g, p, th); break;
    case 'door': drawDoor(g, p, th); break;
    case 'bars': drawBars(g, p, th, opts); break;
    case 'portal': drawPortal(g, p, th, time); break;
    default: break;
  }
}

export function drawChest(g, x, y, open, time = 0) {
  const px = x * 16, py = y * 16;
  shadow(g, px + 8, py + 14, 7, 2, 0.3);
  g.fillStyle = '#3a2416'; g.fillRect(px + 2, py + 6, 12, 8);
  outlineRect(g, px + 2, py + 6, 12, 8);
  g.fillStyle = '#a87040'; g.fillRect(px + 3, py + 7, 10, 6);
  g.fillStyle = '#ffd27a'; g.fillRect(px + 3, py + 7, 10, 1); g.fillRect(px + 7, py + 7, 2, 6);
  if (open) {
    g.fillStyle = '#5c4028'; g.fillRect(px + 2, py + 1, 12, 4);
    outlineRect(g, px + 2, py + 1, 12, 4);
    g.fillStyle = '#ffe6a0'; g.fillRect(px + 4, py + 6, 8, 2);
  } else {
    g.fillStyle = '#6e4728'; g.fillRect(px + 2, py + 3, 12, 5);
    outlineRect(g, px + 2, py + 3, 12, 5);
    g.fillStyle = '#a87040'; g.fillRect(px + 3, py + 4, 10, 3);
    g.fillStyle = '#ffe6a0'; g.fillRect(px + 7, py + 7, 2, 3);
  }
}
