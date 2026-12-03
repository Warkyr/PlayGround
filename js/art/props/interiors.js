// art/props/interiors.js — furniture, smithy, prison and portals
import { shadow, outlineRect, propSize } from './core.js';

function drawDummy(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 8, y + 15, 6, 2, 0.3);
  g.fillStyle = '#5c4028'; g.fillRect(x + 7, y + 6, 2, 9);
  g.fillStyle = '#8a6a3a'; g.fillRect(x + 3, y + 3, 10, 8);
  g.fillStyle = '#a88a5a'; g.fillRect(x + 4, y + 4, 8, 6);
  g.fillStyle = '#c9a44c'; g.fillRect(x + 7, y + 5, 2, 2);
  g.fillStyle = '#5c4028'; g.fillRect(x + 1, y + 6, 14, 2);
  g.fillStyle = '#c94a4a'; g.fillRect(x + 10, y + 9, 2, 2);
}


function drawTorch(g, p, th, time) {
  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = '#3a2a1e'; g.fillRect(x + 6, y + 6, 4, 9);
  outlineRect(g, x + 6, y + 6, 4, 9);
  g.fillStyle = '#6a4a2c'; g.fillRect(x + 5, y + 13, 6, 2);
  outlineRect(g, x + 5, y + 13, 6, 2);
  const f = Math.sin(time * 10 + p.x) * 1.5;
  g.save(); g.globalCompositeOperation = 'lighter';
  const grd = g.createRadialGradient(x + 8, y + 4, 1, x + 8, y + 4, 18);
  grd.addColorStop(0, 'rgba(255,200,100,.4)');
  grd.addColorStop(1, 'rgba(255,140,40,0)');
  g.fillStyle = grd; g.fillRect(x - 12, y - 16, 40, 40);
  g.restore();
  g.fillStyle = '#e86a2a'; g.fillRect(x + 6, y + 1 + f, 4, 6);
  g.fillStyle = '#ffd27a'; g.fillRect(x + 7, y + 2 + f, 2, 4);
}

function drawCounter(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  const w = propSize(p).w * 16;
  shadow(g, x + w / 2, y + 15, w * 0.46, 3, 0.3);
  g.fillStyle = '#3a2416'; g.fillRect(x + 1, y + 5, w - 2, 11);
  g.fillStyle = '#8a5c34'; g.fillRect(x + 2, y + 4, w - 4, 9);
  outlineRect(g, x + 2, y + 4, w - 4, 9);
  g.fillStyle = '#b07a44'; g.fillRect(x + 2, y + 3, w - 4, 3);
  g.fillStyle = 'rgba(255,240,200,.2)'; g.fillRect(x + 4, y + 3, w - 12, 1);
  // goods on top
  g.fillStyle = '#c9a44c'; g.fillRect(x + 6, y + 1, 3, 3);
  g.fillStyle = '#8a3040'; g.fillRect(x + w - 12, y, 3, 4);
  g.fillStyle = '#5a8a4a'; g.fillRect(x + w - 18, y + 1, 3, 3);
}

function drawPlant(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 8, y + 15, 5, 2, 0.28);
  g.fillStyle = '#7a4a2e'; g.fillRect(x + 4, y + 10, 8, 6);
  outlineRect(g, x + 4, y + 10, 8, 6);
  g.fillStyle = '#b07a44'; g.fillRect(x + 5, y + 10, 6, 2);
  g.fillStyle = '#2a4a28'; g.fillRect(x + 7, y + 4, 2, 7);
  g.fillStyle = '#4a8a3e';
  g.fillRect(x + 3, y + 5, 4, 2); g.fillRect(x + 9, y + 3, 4, 2);
  g.fillRect(x + 5, y + 1, 3, 3); g.fillRect(x + 8, y + 6, 3, 2);
  g.fillStyle = '#7ab85a';
  g.fillRect(x + 4, y + 4, 2, 1); g.fillRect(x + 10, y + 2, 2, 1);
  g.fillStyle = 'rgba(255,240,180,.3)'; g.fillRect(x + 5, y + 1, 1, 1);
}

function drawAnvil(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 8, y + 15, 7, 2, 0.32);
  g.fillStyle = '#2e3038'; g.fillRect(x + 3, y + 11, 10, 4);
  g.fillStyle = '#4a4e58'; g.fillRect(x + 5, y + 7, 6, 5);
  g.fillStyle = '#5e6470'; g.fillRect(x + 2, y + 5, 12, 3);
  g.fillStyle = '#7a828e'; g.fillRect(x + 3, y + 5, 9, 1);
  g.fillStyle = '#3a3e48'; g.fillRect(x + 3, y + 8, 1, 3);
  g.fillStyle = '#e8b155'; g.fillRect(x + 11, y + 4, 2, 1);
}

function drawForge(g, p, th, time = 0) {
  const x = p.x * 16, y = p.y * 16;
  const w = propSize(p).w * 16;
  shadow(g, x + w / 2, y + 31, w * 0.48, 4, 0.34);
  // stone body
  g.fillStyle = '#3e3a34'; g.fillRect(x + 2, y + 12, w - 4, 20);
  g.fillStyle = '#5a544a'; g.fillRect(x + 3, y + 13, w - 6, 18);
  g.fillStyle = '#6e6658';
  for (let i = 0; i < 4; i++) g.fillRect(x + 4 + i * 7, y + 15 + (i % 2) * 6, 6, 4);
  // hood / chimney
  g.fillStyle = '#4a443a'; g.fillRect(x + w / 2 - 4, y - 10, 8, 24);
  g.fillStyle = '#5e564a'; g.fillRect(x + w / 2 - 2, y - 9, 4, 22);
  g.fillStyle = '#2a2620'; g.fillRect(x + w / 2 - 5, y - 12, 10, 3);
  // fire mouth
  const f = Math.sin(time * 8 + p.x) * 1.5;
  g.fillStyle = '#2a1a12'; g.fillRect(x + 6, y + 18, w - 12, 9);
  g.save(); g.globalCompositeOperation = 'lighter';
  const grd = g.createRadialGradient(x + w / 2, y + 22, 1, x + w / 2, y + 22, 24);
  grd.addColorStop(0, 'rgba(255,200,100,.5)');
  grd.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = grd; g.fillRect(x - 12, y - 4, w + 24, 44);
  g.restore();
  g.fillStyle = '#e86a2a'; g.fillRect(x + 8, y + 20 + f, w - 16, 5);
  g.fillStyle = '#ffd27a'; g.fillRect(x + 10, y + 21 + f, w - 20, 2);
}

function drawTable(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = '#5c4028'; g.fillRect(x + 2, y + 4, 28, 8);
  outlineRect(g, x + 2, y + 4, 28, 8);
  g.fillStyle = '#a87040'; g.fillRect(x + 2, y + 3, 28, 3);
  g.fillStyle = '#5c4028'; g.fillRect(x + 4, y + 11, 3, 4); g.fillRect(x + 25, y + 11, 3, 4);
  outlineRect(g, x + 4, y + 11, 3, 4); outlineRect(g, x + 25, y + 11, 3, 4);
  g.fillStyle = '#ffd27a'; g.fillRect(x + 9, y + 4, 3, 2);
}

function drawBed(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = '#5c4028'; g.fillRect(x + 1, y + 4, 30, 26);
  outlineRect(g, x + 1, y + 4, 30, 26);
  g.fillStyle = '#f4ead2'; g.fillRect(x + 3, y + 6, 26, 10);
  g.fillStyle = '#b33a4a'; g.fillRect(x + 3, y + 16, 26, 12);
  g.fillStyle = '#d85a64'; g.fillRect(x + 3, y + 16, 26, 3);
  g.fillStyle = '#fff'; g.fillRect(x + 6, y + 8, 8, 4);
  g.fillStyle = 'rgba(255,220,150,.2)'; g.fillRect(x + 3, y + 6, 26, 1);
}

function drawShelf(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = '#4a3220'; g.fillRect(x + 1, y - 4, 30, 20);
  outlineRect(g, x + 1, y - 4, 30, 20);
  g.fillStyle = '#8a5c34'; g.fillRect(x + 2, y - 3, 28, 18);
  g.fillStyle = '#3a2416';
  g.fillRect(x + 2, y + 2, 28, 1); g.fillRect(x + 2, y + 8, 28, 1); g.fillRect(x + 2, y + 13, 28, 1);
  const cols = ['#8a3040', '#3a5a8a', '#5a8a4a', '#8a6a3a', '#6a4a8a'];
  for (let i = 0; i < 8; i++) {
    g.fillStyle = cols[i % cols.length];
    g.fillRect(x + 4 + i * 3, y - 1 + (i % 2) * 6, 2, 5);
  }
}

function drawBars(g, p, th, opts) {
  const x = p.x * 16, y = p.y * 16;
  const w = propSize(p).w * 16;
  if (opts.open) {
    g.fillStyle = 'rgba(140,200,220,.12)';
    g.fillRect(x, y + 2, w, 12);
    g.fillStyle = '#3a3a42';
    g.fillRect(x, y, 2, 16); g.fillRect(x + w - 2, y, 2, 16);
    return;
  }
  g.fillStyle = '#2a2a30';
  for (let i = 0; i < Math.floor(w / 6); i++) g.fillRect(x + 3 + i * 6, y - 2, 2, 16);
  g.fillStyle = '#4a4a52';
  g.fillRect(x, y + 3, w, 2); g.fillRect(x, y + 11, w, 2);
  g.fillStyle = '#c9a44c'; g.fillRect(x + w / 2 - 2, y + 6, 4, 3);
}

function drawDoor(g, p, th) {  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = '#2a1e14'; g.fillRect(x + 1, y - 4, 14, 20);
  g.fillStyle = '#6a4428'; g.fillRect(x + 2, y - 3, 12, 18);
  outlineRect(g, x + 2, y - 3, 12, 18);
  g.fillStyle = '#9a6438'; g.fillRect(x + 3, y - 2, 10, 16);
  g.fillStyle = '#e7c77b'; g.fillRect(x + 10, y + 7, 2, 2);
  g.fillStyle = '#3a2416'; g.fillRect(x + 3, y + 3, 10, 1); g.fillRect(x + 3, y + 10, 10, 1);
}

function drawPortal(g, p, th, time) {
  const x = p.x * 16, y = p.y * 16;
  const pulse = 0.65 + Math.sin(time * 2.2) * 0.2;
  g.save(); g.globalCompositeOperation = 'lighter';
  const grd = g.createRadialGradient(x + 16, y + 16, 2, x + 16, y + 16, 30);
  grd.addColorStop(0, `rgba(140,230,255,${0.32 * pulse})`);
  grd.addColorStop(1, 'rgba(90,140,255,0)');
  g.fillStyle = grd; g.fillRect(x - 14, y - 14, 60, 60);
  g.restore();
  g.strokeStyle = '#8ad0e0'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(x + 16, y + 18, 13, 16, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = `rgba(200,240,255,${pulse})`; g.lineWidth = 1;
  g.beginPath(); g.ellipse(x + 16, y + 18, 9, 12, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(120,200,230,.15)';
  g.beginPath(); g.ellipse(x + 16, y + 18, 9, 12, 0, 0, Math.PI * 2); g.fill();
}

export {
  drawDummy, drawTorch, drawCounter, drawPlant, drawAnvil, drawForge,
  drawTable, drawBed, drawShelf, drawBars, drawDoor, drawPortal,
};
