// art/props/buildings/town.js — wells, stalls, statues, gates and ruins
import {
  poly, shadow, outlineRect, outlineEllipse, outlinePoly,
} from '../core.js';

function drawWell(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 16, y + 30, 15, 4, 0.3);
  g.fillStyle = '#5e5444';
  g.beginPath(); g.ellipse(x + 16, y + 22, 15, 8, 0, 0, Math.PI * 2); g.fill();
  outlineEllipse(g, x + 16, y + 22, 15, 8);
  g.fillStyle = '#9a8a70';
  g.beginPath(); g.ellipse(x + 16, y + 20, 13, 6, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3a7a96';
  g.beginPath(); g.ellipse(x + 16, y + 20, 10, 4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#8ad0e8'; g.fillRect(x + 9, y + 18, 7, 1);
  // posts + roof
  g.fillStyle = '#5c4028'; g.fillRect(x + 4, y + 2, 3, 18); g.fillRect(x + 25, y + 2, 3, 18);
  outlineRect(g, x + 4, y + 2, 3, 18); outlineRect(g, x + 25, y + 2, 3, 18);
  const roofPts = [[x + 1, y + 4], [x + 16, y - 8], [x + 31, y + 4]];
  poly(g, th.roof, roofPts);
  outlinePoly(g, roofPts);
  poly(g, th.roof2, [[x + 1, y + 4], [x + 16, y - 8], [x + 16, y - 4]]);
  g.fillStyle = 'rgba(255,220,150,.2)'; g.fillRect(x + 8, y - 1, 8, 1);
  g.fillStyle = '#c9a44c'; g.fillRect(x + 15, y + 6, 2, 6);
  g.fillStyle = '#6e4728'; g.fillRect(x + 12, y + 12, 8, 6);
  outlineRect(g, x + 12, y + 12, 8, 6);
}

function drawStall(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 24, y + 30, 22, 4, 0.3);
  g.fillStyle = '#5c4028'; g.fillRect(x + 2, y + 10, 3, 22); g.fillRect(x + 43, y + 10, 3, 22);
  outlineRect(g, x + 2, y + 10, 3, 22); outlineRect(g, x + 43, y + 10, 3, 22);
  // awning
  const awn = [[x - 2, y + 12], [x + 6, y + 1], [x + 42, y + 1], [x + 50, y + 12]];
  poly(g, '#a83a4a', awn);
  outlinePoly(g, awn);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#f4e4bc' : '#a83a4a';
    g.fillRect(x + 1 + i * 8, y + 2 + Math.abs(2 - i) * 2, 7, 9);
  }
  g.fillStyle = '#6a202c'; g.fillRect(x, y + 11, 50, 2);
  // counter
  g.fillStyle = '#6e4728'; g.fillRect(x + 3, y + 22, 42, 4);
  outlineRect(g, x + 3, y + 22, 42, 4);
  g.fillStyle = '#a87040'; g.fillRect(x + 3, y + 22, 42, 2);
  // goods
  g.fillStyle = '#c94a5a'; g.fillRect(x + 8, y + 18, 4, 4);
  g.fillStyle = '#e0a040'; g.fillRect(x + 15, y + 19, 4, 3);
  g.fillStyle = '#5a8a4a'; g.fillRect(x + 22, y + 18, 3, 4);
  g.fillStyle = '#8a6ac9'; g.fillRect(x + 29, y + 19, 4, 3);
  g.fillStyle = '#c9a44c'; g.fillRect(x + 37, y + 18, 3, 4);
  // bottles
  g.fillStyle = '#7ac0d0'; g.fillRect(x + 12, y + 16, 2, 2); g.fillRect(x + 26, y + 15, 2, 3);
}

function drawFountain(g, p, th, time) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 24, y + 42, 22, 5, 0.3);
  g.fillStyle = '#6a5c4c';
  g.beginPath(); g.ellipse(x + 24, y + 34, 22, 11, 0, 0, Math.PI * 2); g.fill();
  outlineEllipse(g, x + 24, y + 34, 22, 11);
  g.fillStyle = '#b0a088';
  g.beginPath(); g.ellipse(x + 24, y + 32, 20, 9, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2f7a92';
  g.beginPath(); g.ellipse(x + 24, y + 32, 16, 7, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#62b8cc';
  g.beginPath(); g.ellipse(x + 24, y + 31, 14, 5, 0, 0, Math.PI * 2); g.fill();
  // ripples
  g.strokeStyle = 'rgba(180,230,240,.5)'; g.lineWidth = 1;
  for (let i = 0; i < 2; i++) {
    const r = 4 + ((time * 6 + i * 8) % 12);
    g.beginPath(); g.ellipse(x + 24, y + 31, r, r * 0.4, 0, 0, Math.PI * 2); g.stroke();
  }
  // statue
  g.fillStyle = '#8a929c'; g.fillRect(x + 20, y + 12, 8, 14);
  g.fillStyle = '#a8b0ba'; g.fillRect(x + 21, y + 13, 5, 12);
  g.fillStyle = '#8a929c'; g.fillRect(x + 22, y + 6, 4, 7);
  g.fillStyle = '#c8d0d8'; g.fillRect(x + 23, y + 7, 2, 2);
  g.fillStyle = '#a8b0ba'; g.fillRect(x + 27, y + 10, 2, 10); // sword
  g.fillStyle = '#c9a44c'; g.fillRect(x + 26, y + 18, 4, 2);
  // water jet
  g.fillStyle = 'rgba(160,220,240,.6)';
  const jet = Math.sin(time * 3) * 2;
  g.fillRect(x + 23, y + 10 + jet, 2, 5);
  g.fillRect(x + 19 + jet, y + 16, 2, 4);
  g.fillRect(x + 28 - jet, y + 16, 2, 4);
}

function drawStatue(g, p, th, time) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 16, y + 30, 14, 4, 0.3);
  g.fillStyle = '#6a5c4c'; g.fillRect(x + 4, y + 22, 24, 8);
  outlineRect(g, x + 4, y + 22, 24, 8);
  g.fillStyle = '#a89878'; g.fillRect(x + 4, y + 22, 24, 2);
  // knight
  g.fillStyle = '#8a94a0'; g.fillRect(x + 10, y + 6, 12, 17);
  outlineRect(g, x + 10, y + 6, 12, 17);
  g.fillStyle = '#b8c0c8'; g.fillRect(x + 11, y + 7, 8, 15);
  g.fillStyle = '#8a94a0'; g.fillRect(x + 12, y + 1, 8, 6);
  outlineRect(g, x + 12, y + 1, 8, 6);
  g.fillStyle = '#3a4450'; g.fillRect(x + 13, y + 3, 6, 2);
  g.fillStyle = '#d8e0e8'; g.fillRect(x + 24, y + 2, 2, 22); // sword
  outlineRect(g, x + 24, y + 2, 2, 22);
  g.fillStyle = '#e7c77b'; g.fillRect(x + 22, y + 15, 6, 2);
  g.fillStyle = '#7a8490'; g.fillRect(x + 7, y + 10, 3, 12); // shield
  outlineRect(g, x + 7, y + 10, 3, 12);
  g.fillStyle = '#ffd27a'; g.fillRect(x + 8, y + 14, 1, 4);
}

function drawPillar(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 8, y + 30, 8, 3, 0.3);
  g.fillStyle = th.stone2; g.fillRect(x + 1, y + 26, 14, 4);
  outlineRect(g, x + 1, y + 26, 14, 4);
  g.fillStyle = th.stone; g.fillRect(x + 2, y + 2, 12, 25);
  outlineRect(g, x + 2, y + 2, 12, 25);
  g.fillStyle = 'rgba(255,240,200,.18)'; g.fillRect(x + 3, y + 3, 3, 23);
  g.fillStyle = th.stone2; g.fillRect(x + 1, y, 14, 4);
  outlineRect(g, x + 1, y, 14, 4);
  g.fillStyle = th.accent; g.fillRect(x + 4, y + 8, 2, 2); g.fillRect(x + 10, y + 16, 2, 2);
}

function drawThrone(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 24, y + 44, 22, 5, 0.35);
  // dais
  g.fillStyle = '#3a3040'; g.fillRect(x + 2, y + 34, 44, 10);
  outlineRect(g, x + 2, y + 34, 44, 10);
  g.fillStyle = '#5a4a5a'; g.fillRect(x + 4, y + 32, 40, 8);
  g.fillStyle = '#7a6a78'; g.fillRect(x + 8, y + 29, 32, 6);
  // back
  g.fillStyle = '#2a2230'; g.fillRect(x + 14, y + 2, 20, 28);
  outlineRect(g, x + 14, y + 2, 20, 28);
  g.fillStyle = '#4a3a50'; g.fillRect(x + 16, y + 4, 16, 24);
  g.fillStyle = '#7a2034'; g.fillRect(x + 19, y + 6, 10, 20);
  g.fillStyle = '#a83a4a'; g.fillRect(x + 20, y + 7, 8, 16);
  // arms
  g.fillStyle = '#2a2230'; g.fillRect(x + 8, y + 22, 6, 12); g.fillRect(x + 34, y + 22, 6, 12);
  outlineRect(g, x + 8, y + 22, 6, 12); outlineRect(g, x + 34, y + 22, 6, 12);
  g.fillStyle = '#e7c77b'; g.fillRect(x + 8, y + 22, 6, 2); g.fillRect(x + 34, y + 22, 6, 2);
  // top spikes
  g.fillStyle = '#c9a44c'; g.fillRect(x + 22, y - 2, 4, 4); g.fillRect(x + 15, y + 2, 2, 3); g.fillRect(x + 31, y + 2, 2, 3);
}

function drawAltar(g, p, th, time) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 24, y + 30, 22, 4, 0.32);
  g.fillStyle = th.stone2; g.fillRect(x + 4, y + 18, 40, 12);
  outlineRect(g, x + 4, y + 18, 40, 12);
  g.fillStyle = th.stone; g.fillRect(x + 6, y + 16, 36, 10);
  outlineRect(g, x + 6, y + 16, 36, 10);
  g.fillStyle = th.stone3 || '#c8b898'; g.fillRect(x + 6, y + 16, 36, 2);
  g.fillStyle = th.accent; g.fillRect(x + 10, y + 20, 2, 2); g.fillRect(x + 36, y + 20, 2, 2);
  // ember
  const pulse = 1 + Math.sin(time * 3) * 0.12;
  g.save(); g.globalCompositeOperation = 'lighter';
  const grd = g.createRadialGradient(x + 24, y + 10, 1, x + 24, y + 10, 22 * pulse);
  grd.addColorStop(0, 'rgba(255,220,140,.55)');
  grd.addColorStop(0.4, 'rgba(255,150,60,.22)');
  grd.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = grd; g.fillRect(x, y - 16, 48, 48);
  g.restore();
  g.fillStyle = '#ffb84a'; g.fillRect(x + 22, y + 6, 4, 6);
  g.fillStyle = '#ffe6a0'; g.fillRect(x + 23, y + 5, 2, 4);
}


function drawBanner(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = '#4a3a2a'; g.fillRect(x + 1, y + 1, 14, 2);
  g.fillStyle = th.dark ? '#6a2030' : '#7a2a3a';
  poly(g, th.dark ? '#6a2030' : '#7a2a3a', [[x + 3, y + 3], [x + 13, y + 3], [x + 13, y + 26], [x + 8, y + 22], [x + 3, y + 26]]);
  g.fillStyle = '#c9a44c'; g.fillRect(x + 7, y + 8, 2, 8); g.fillRect(x + 5, y + 11, 6, 2);
  g.fillStyle = '#e7c77b'; g.fillRect(x + 7, y + 6, 2, 2);
}


function drawTent(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 24, y + 30, 22, 4, 0.3);
  const t1 = [[x + 2, y + 30], [x + 24, y - 2], [x + 46, y + 30]];
  poly(g, '#5a4a34', t1);
  outlinePoly(g, t1);
  poly(g, '#8a7048', [[x + 5, y + 30], [x + 24, y + 1], [x + 43, y + 30]]);
  poly(g, '#4a3c2a', [[x + 20, y + 30], [x + 24, y + 10], [x + 28, y + 30]]);
  outlinePoly(g, [[x + 20, y + 30], [x + 24, y + 10], [x + 28, y + 30]]);
  g.fillStyle = '#3a2e20'; g.fillRect(x + 2, y + 29, 44, 2);
  g.fillStyle = '#ffd27a'; g.fillRect(x + 23, y - 4, 2, 6);
}

function drawGate(g, p, th, opts) {
  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = '#4a4640'; g.fillRect(x + 2, y + 4, 10, 28); g.fillRect(x + 52, y + 4, 10, 28);
  outlineRect(g, x + 2, y + 4, 10, 28); outlineRect(g, x + 52, y + 4, 10, 28);
  g.fillStyle = '#7a7468'; g.fillRect(x + 3, y + 5, 8, 26); g.fillRect(x + 53, y + 5, 8, 26);
  g.fillStyle = '#3a3632'; g.fillRect(x, y, 64, 6);
  outlineRect(g, x, y, 64, 6);
  if (!opts.open) {
    g.fillStyle = '#2a2a30';
    for (let i = 0; i < 6; i++) g.fillRect(x + 13 + i * 7, y + 6, 2, 26);
    g.fillStyle = '#5a5a62';
    g.fillRect(x + 12, y + 14, 40, 2); g.fillRect(x + 12, y + 24, 40, 2);
    g.fillStyle = '#e7c77b'; g.fillRect(x + 29, y + 16, 6, 4);
  } else {
    g.fillStyle = 'rgba(255,210,130,.25)';
    g.fillRect(x + 13, y + 6, 38, 26);
  }
}

function drawStairs(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? th.stone2 : th.stone;
    g.fillRect(x + i * 2, y + 4 + i * 6, 32 - i * 4, 6);
    g.fillStyle = 'rgba(255,255,255,.08)';
    g.fillRect(x + i * 2, y + 4 + i * 6, 32 - i * 4, 1);
  }
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + 26, 32, 2);
}

function drawRubble(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = th.stone2; g.fillRect(x + 2, y + 8, 6, 6); g.fillRect(x + 9, y + 10, 5, 4); g.fillRect(x + 5, y + 4, 4, 5);
  g.fillStyle = th.stone; g.fillRect(x + 3, y + 8, 4, 2); g.fillRect(x + 9, y + 10, 3, 1);
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + 2, y + 14, 12, 2);
}


// Tall stone tower kept out of the dispatcher so its silhouette stays legible.

export {
  drawWell, drawStall, drawFountain, drawStatue, drawPillar, drawThrone,
  drawAltar, drawBanner, drawTent, drawGate, drawStairs, drawRubble,
};
