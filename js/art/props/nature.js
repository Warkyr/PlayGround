// art/props/nature.js — trees, rocks, plants and outdoor atmosphere
import { hash2 } from '../../util.js';
import { rect, poly, shadow, outlineRect, outlinePoly, propSize } from './core.js';

function drawTree(g, p, th, time, snowy) {
  const s = propSize(p);
  const cx = p.x * 16 + s.w * 8, base = (p.y + s.h) * 16;
  const phase = hash2(p.x, p.y) * 6.28;
  const sway = Math.round(Math.sin(time * 0.8 + phase) * 1);
  shadow(g, cx, base - 1, 12, 4, 0.3);
  // trunk
  rect(g, '#4a3220', cx - 3, base - 18, 6, 18);
  rect(g, '#6a4a2c', cx - 2, base - 17, 3, 15);
  outlineRect(g, cx - 3, base - 18, 6, 18);
  g.fillStyle = 'rgba(255,220,150,.16)'; g.fillRect(cx - 2, base - 16, 1, 11);
  const g1 = snowy ? '#d8e8f0' : th.grassDark;
  const g2 = snowy ? '#e8f4fa' : th.grass2;
  const g3 = snowy ? '#ffffff' : th.blade;
  const cy = base - 32;
  const blobs = [[-9, 2, 10], [9, 2, 10], [0, -7, 12], [-3, 9, 11], [4, 8, 10]];
  // One dark canopy silhouette behind every lobe keeps the tree readable
  // against grass of a similar hue.
  g.fillStyle = snowy ? '#4a5a68' : '#24361f';
  blobs.forEach(([bx, by, r]) => { g.beginPath(); g.arc(cx + bx + sway, cy + by, r + 1.5, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = g1;
  blobs.forEach(([bx, by, r]) => { g.beginPath(); g.arc(cx + bx + sway, cy + by, r, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = g2;
  blobs.forEach(([bx, by, r]) => { g.beginPath(); g.arc(cx + bx + sway - 1, cy + by - 2, r - 3, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = g3;
  g.beginPath(); g.arc(cx - 4 + sway, cy - 6, 5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(cx + 7 + sway, cy + 4, 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,240,190,.22)';
  g.beginPath(); g.arc(cx - 6 + sway, cy - 8, 2, 0, Math.PI * 2); g.fill();
  if (snowy) {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(cx - 7 + sway, cy - 3, 4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + 8 + sway, cy + 1, 3, 0, Math.PI * 2); g.fill();
  }
}

function drawPine(g, p, th, time, snowy) {
  const s = propSize(p);
  const cx = p.x * 16 + s.w * 8, base = (p.y + s.h) * 16;
  const phase = hash2(p.x, p.y) * 6.28;
  const sway = Math.round(Math.sin(time * 0.7 + phase) * 1);
  shadow(g, cx, base - 1, 11, 4, 0.3);
  rect(g, '#4a3220', cx - 2, base - 14, 4, 14);
  rect(g, '#6a4a2c', cx - 1, base - 13, 2, 11);
  outlineRect(g, cx - 2, base - 14, 4, 14);
  const c1 = snowy ? '#4a6a6a' : th.grassDark;
  const c2 = snowy ? '#6a8a8a' : th.grass2;
  const c3 = snowy ? '#ffffff' : th.blade;
  for (let i = 0; i < 4; i++) {
    const yy = base - 16 - i * 10;
    const w = 20 - i * 4;
    const pts = [[cx - w, yy], [cx + w, yy], [cx + sway, yy - 18]];
    poly(g, c1, pts);
    outlinePoly(g, pts);
    poly(g, c2, [[cx - w + 4, yy - 1], [cx + w - 4, yy - 1], [cx + sway, yy - 15]]);
    if (snowy) poly(g, c3, [[cx - w + 5, yy - 2], [cx + w - 5, yy - 2], [cx + sway, yy - 12]]);
    else {
      g.fillStyle = c3; g.fillRect(cx - 3 + sway, yy - 12, 2, 3);
      g.fillStyle = 'rgba(255,240,190,.25)'; g.fillRect(cx + 3 + sway, yy - 8, 2, 2);
    }
  }
}

function drawRock(g, p, th, time, snowy) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 8, y + 14, 7, 3, 0.3);
  const base = snowy ? '#b8c4cc' : '#8a7e6a';
  const hi = snowy ? '#e8f0f6' : '#b0a084';
  const dk = snowy ? '#8a98a4' : '#5e5444';
  const pts = [[x + 1, y + 14], [x + 3, y + 6], [x + 7, y + 2], [x + 13, y + 5], [x + 15, y + 12], [x + 12, y + 15], [x + 4, y + 15]];
  poly(g, dk, pts);
  outlinePoly(g, pts);
  poly(g, base, [[x + 3, y + 12], [x + 5, y + 6], [x + 9, y + 4], [x + 13, y + 7], [x + 13, y + 12], [x + 9, y + 13]]);
  g.fillStyle = hi; g.fillRect(x + 6, y + 5, 4, 2); g.fillRect(x + 9, y + 7, 2, 1);
  if (snowy) { g.fillStyle = '#fff'; g.fillRect(x + 6, y + 3, 5, 2); }
}

function drawBush(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 8, y + 14, 6, 2, 0.25);
  g.fillStyle = '#2a3a22';
  g.beginPath(); g.arc(x + 8, y + 10, 8.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = th.grassDark;
  g.beginPath(); g.arc(x + 8, y + 10, 7, 0, Math.PI * 2); g.fill();
  g.fillStyle = th.grass2;
  g.beginPath(); g.arc(x + 7, y + 9, 5, 0, Math.PI * 2); g.fill();
  g.fillStyle = th.blade;
  g.fillRect(x + 4, y + 6, 2, 2);
  g.fillStyle = 'rgba(255,240,190,.25)'; g.fillRect(x + 6, y + 6, 2, 1);
  if (hash2(p.x, p.y) > 0.5) {
    g.fillStyle = '#e05a64'; g.fillRect(x + 10, y + 8, 2, 2); g.fillRect(x + 6, y + 11, 2, 2);
    g.fillStyle = '#ffd27a'; g.fillRect(x + 10, y + 8, 1, 1);
  }
}

function drawFence(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = '#3a2416';
  g.fillRect(x + 1, y + 6, 3, 10); g.fillRect(x + 11, y + 6, 3, 10);
  g.fillRect(x, y + 8, 16, 2); g.fillRect(x, y + 12, 16, 2);
  g.fillStyle = '#8a6440';
  g.fillRect(x + 2, y + 7, 1, 8); g.fillRect(x + 12, y + 7, 1, 8);
  g.fillStyle = '#c89a60'; g.fillRect(x + 1, y + 6, 3, 1); g.fillRect(x + 11, y + 6, 3, 1);
  g.fillStyle = '#6a4a2c'; g.fillRect(x, y + 8, 16, 1); g.fillRect(x, y + 12, 16, 1);
}

function drawLamp(g, p, th, time) {
  const x = p.x * 16, y = p.y * 16;
  const lit = th.dark;
  if (lit) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const grd = g.createRadialGradient(x + 8, y + 2, 1, x + 8, y + 2, 34);
    grd.addColorStop(0, 'rgba(255,190,90,.30)');
    grd.addColorStop(1, 'rgba(255,150,50,0)');
    g.fillStyle = grd; g.fillRect(x - 26, y - 32, 68, 68);
    g.restore();
  }
  g.fillStyle = '#3a2a1e'; g.fillRect(x + 7, y + 6, 3, 11);
  outlineRect(g, x + 7, y + 6, 3, 11);
  g.fillStyle = '#6a4a2c'; g.fillRect(x + 5, y + 15, 7, 2);
  outlineRect(g, x + 5, y + 15, 7, 2);
  g.fillStyle = '#3a322c'; g.fillRect(x + 4, y - 3, 9, 2); g.fillRect(x + 4, y + 6, 9, 2);
  g.fillStyle = lit ? '#ffd27a' : '#d8b878'; g.fillRect(x + 5, y, 7, 6);
  outlineRect(g, x + 5, y, 7, 6);
  g.fillStyle = lit ? '#fff0b8' : '#f0dca0'; g.fillRect(x + 7, y + 1, 3, 4);
  g.fillStyle = '#1a1614'; g.fillRect(x + 6, y - 2, 6, 2);
  g.fillStyle = '#c9a44c'; g.fillRect(x + 4, y - 3, 9, 1);
}


function drawCampfire(g, p, th, time) {
  const x = p.x * 16, y = p.y * 16;
  shadow(g, x + 16, y + 27, 14, 4, 0.35);
  // stones
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.fillStyle = i % 2 ? '#8a7a62' : '#6a5c4a';
    const sx = x + 16 + Math.cos(a) * 11 - 2, sy = y + 22 + Math.sin(a) * 5 - 1;
    g.fillRect(sx, sy, 4, 3);
    outlineRect(g, sx, sy, 4, 3);
  }
  g.fillStyle = '#4a2e1a'; g.fillRect(x + 8, y + 18, 16, 3);
  outlineRect(g, x + 8, y + 18, 16, 3);
  g.fillStyle = '#8a5c34'; g.fillRect(x + 9, y + 17, 14, 2);
  // flame
  const f = Math.sin(time * 9) * 2;
  g.save(); g.globalCompositeOperation = 'lighter';
  const grd = g.createRadialGradient(x + 16, y + 14, 1, x + 16, y + 14, 24);
  grd.addColorStop(0, 'rgba(255,190,80,.5)');
  grd.addColorStop(1, 'rgba(255,120,30,0)');
  g.fillStyle = grd; g.fillRect(x - 10, y - 12, 52, 52);
  g.restore();
  g.fillStyle = '#e85a2a'; g.fillRect(x + 12, y + 8 + f, 8, 10);
  g.fillStyle = '#ffb84a'; g.fillRect(x + 14, y + 6 + f, 4, 10);
  g.fillStyle = '#fff0b8'; g.fillRect(x + 15, y + 9 + f, 2, 5);
  g.fillStyle = 'rgba(255,180,80,.8)'; g.fillRect(x + 18, y + 1 + f, 2, 2);
}


function drawCrystal(g, p, th, time) {
  const x = p.x * 16, y = p.y * 16;
  const pulse = 0.7 + Math.sin(time * 2.4 + p.x) * 0.2;
  g.save(); g.globalCompositeOperation = 'lighter';
  const grd = g.createRadialGradient(x + 8, y + 8, 1, x + 8, y + 8, 20);
  grd.addColorStop(0, `rgba(140,230,240,${0.3 * pulse})`);
  grd.addColorStop(1, 'rgba(80,160,200,0)');
  g.fillStyle = grd; g.fillRect(x - 12, y - 12, 40, 40);
  g.restore();
  g.fillStyle = '#5a8a9a'; g.fillRect(x + 5, y + 4, 5, 10);
  g.fillStyle = '#8ad0e0'; g.fillRect(x + 6, y + 5, 3, 8);
  g.fillStyle = '#c8f0f8'; g.fillRect(x + 6, y + 5, 1, 4);
  g.fillStyle = '#4a7a8a'; g.fillRect(x + 2, y + 8, 3, 6); g.fillRect(x + 11, y + 7, 3, 7);
}


export {
  drawTree, drawPine, drawRock, drawBush, drawFence, drawLamp,
  drawCampfire, drawCrystal,
};
