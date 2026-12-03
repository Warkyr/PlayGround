// art/props/buildings/house.js — enterable houses and the tall tower
import {
  rect, poly, shadow, outlineRect, outlinePoly,
  mixC, lighterC, darkerC, lerpN, propSize,
} from '../core.js';

function drawHouse(g, p, th, time, o) {
  const s = propSize(p);
  const W = s.w * 16, H = s.h * 16, x = p.x * 16, y = p.y * 16;
  const roofC = p.v === 'blue' ? '#4a6a8a' : p.v === 'thatch' ? '#c8a050' : th.roof;
  const roofD = p.v === 'blue' ? '#324a62' : p.v === 'thatch' ? '#96702e' : th.roof2;
  const roofHi = lighterC(roofC, 0.26);
  const roofLo = darkerC(roofD, 0.3);
  const wallHi = lighterC(th.plaster, 0.14);
  const wallLo = darkerC(th.plaster, 0.17);
  const beam = th.wood2, beamHi = lighterC(th.wood2, 0.32), beamLo = darkerC(th.wood2, 0.32);
  const stone = th.stone, stoneLo = th.stone2;

  const over = Math.max(5, Math.round(W * 0.075));
  const inset = Math.round(W * 0.12);
  const eaveY = y + Math.round(H * 0.42);
  const roofTop = y - Math.round(H * 0.16);
  const ridgeY = roofTop + Math.max(5, Math.round(H * 0.10));
  const leftTop = x + inset, rightTop = x + W - inset;
  const leftEave = x - over, rightEave = x + W + over;
  const ridgeL = leftTop + Math.round(inset * 0.3), ridgeR = rightTop - Math.round(inset * 0.3);

  // contact shadow
  shadow(g, x + W / 2, y + H - 2, W * 0.54, 6, 0.38);

  // ---------------------------------------------------------------- wall
  const wallX = x + 5, wallW = W - 10;
  const wallTop = eaveY;
  const wallBot = y + H - 2;
  for (let i = 0; i < wallBot - wallTop; i++) {
    const t = i / Math.max(1, wallBot - wallTop - 1);
    g.fillStyle = mixC(wallHi, wallLo, t);
    g.fillRect(wallX, wallTop + i, wallW, 1);
  }
  outlineRect(g, wallX, wallTop, wallW, wallBot - wallTop);
  // right side of the facade sits in shade, which sells the corner
  g.fillStyle = 'rgba(0,0,0,.14)';
  g.fillRect(wallX + wallW - 3, wallTop + 1, 3, wallBot - wallTop - 2);
  g.fillStyle = 'rgba(255,255,255,.10)';
  g.fillRect(wallX + 1, wallTop + 1, 2, wallBot - wallTop - 2);

  // stone foundation
  const foundTop = y + H - 8;
  rect(g, stoneLo, wallX, foundTop, wallW, wallBot - foundTop);
  for (let i = 0; i < wallW; i += 8) {
    g.fillStyle = stone;
    g.fillRect(wallX + i, foundTop + 1, 7, 3);
    g.fillRect(wallX + i + 3, foundTop + 5, 7, 2);
  }
  g.fillStyle = 'rgba(0,0,0,.18)';
  g.fillRect(wallX, foundTop, wallW, 1);

  // timber frame: corner posts, a cross beam and diagonal braces
  g.fillStyle = beam;
  g.fillRect(wallX + 2, wallTop + 2, 2, wallBot - wallTop - 2);
  g.fillRect(wallX + wallW - 4, wallTop + 2, 2, wallBot - wallTop - 2);
  g.fillRect(wallX, wallTop + 11, wallW, 2);
  g.fillStyle = beamHi;
  g.fillRect(wallX + 2, wallTop + 2, 1, wallBot - wallTop - 2);
  g.fillRect(wallX, wallTop + 11, wallW, 1);
  g.fillStyle = beamLo;
  g.fillRect(wallX + 3, wallTop + 12, 1, wallBot - wallTop - 12);
  // braces under the cross beam
  g.fillStyle = beam;
  for (let i = 0; i < 4; i++) {
    g.fillRect(wallX + 4 + i, wallTop + 4 + i, 1, 1);
    g.fillRect(wallX + wallW - 5 - i, wallTop + 4 + i, 1, 1);
  }

  // ---------------------------------------------------------------- windows
  const winW = Math.max(9, Math.round(W * 0.15));
  const winH = Math.max(8, Math.round(H * 0.19));
  const winY = wallTop + 4;
  const glowC = th.dark ? '#ffcf7a' : '#b8dce4';
  const wxs = [x + Math.round(W * 0.15), x + W - Math.round(W * 0.15) - winW];
  wxs.forEach((wx) => {
    // recessed frame
    rect(g, beamLo, wx - 2, winY - 2, winW + 4, winH + 4);
    rect(g, beam, wx - 1, winY - 1, winW + 2, winH + 2);
    rect(g, darkerC(glowC, 0.55), wx, winY, winW, winH);
    // warm interior light with a vertical falloff
    for (let i = 0; i < winH; i++) {
      const t = i / Math.max(1, winH - 1);
      g.fillStyle = mixC(lighterC(glowC, 0.2), darkerC(glowC, 0.22), t);
      g.fillRect(wx + 1, winY + i, winW - 2, 1);
    }
    // muntins and a highlight on the glass
    g.fillStyle = beamLo;
    g.fillRect(wx + Math.floor(winW / 2), winY, 1, winH);
    g.fillRect(wx, winY + Math.floor(winH / 2), winW, 1);
    g.fillStyle = 'rgba(255,255,255,.4)';
    g.fillRect(wx + 1, winY + 1, Math.max(2, Math.floor(winW / 3)), 1);
    // sill
    g.fillStyle = beam;
    g.fillRect(wx - 3, winY + winH + 2, winW + 6, 2);
    g.fillStyle = beamHi;
    g.fillRect(wx - 3, winY + winH + 2, winW + 6, 1);
    // flower box
    if (!th.dark) {
      g.fillStyle = darkerC(th.wood2, 0.2);
      g.fillRect(wx, winY + winH + 4, winW, 2);
      g.fillStyle = th.flower;
      g.fillRect(wx + 2, winY + winH + 3, 2, 2);
      g.fillRect(wx + winW - 4, winY + winH + 3, 2, 2);
      g.fillStyle = th.flower2 || th.flower;
      g.fillRect(wx + Math.floor(winW / 2) - 1, winY + winH + 3, 2, 2);
    }
    if (th.dark) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.1;
      g.fillStyle = '#ffb860'; g.beginPath(); g.arc(wx + winW / 2, winY + winH / 2, 16, 0, Math.PI * 2); g.fill(); g.restore();
    }
  });

  // ---------------------------------------------------------------- door
  // Enterable houses use a wide double door that matches their two-tile
  // portal, so the player is always framed by the doorway when stepping in.
  const doorW = p.enterable ? Math.min(30, Math.round(W * 0.34)) : Math.round(W * 0.2);
  const doorH = p.enterable ? Math.round(H * 0.34) : Math.round(H * 0.32);
  const dx = x + W / 2 - doorW / 2;
  const doorBottom = y + H - 9;
  const doorTop = doorBottom - doorH;
  // frame + recess
  rect(g, beamLo, dx - 3, doorTop - 3, doorW + 6, doorH + 3);
  rect(g, beam, dx - 2, doorTop - 2, doorW + 4, doorH + 2);
  rect(g, '#2a1a12', dx, doorTop, doorW, doorH);
  rect(g, '#8a5c34', dx + 1, doorTop + 1, doorW - 2, doorH - 1);
  // vertical planks
  g.fillStyle = '#7a4e2c';
  for (let i = 3; i < doorW - 2; i += 4) g.fillRect(dx + i, doorTop + 1, 1, doorH - 2);
  g.fillStyle = 'rgba(255,230,180,.16)';
  g.fillRect(dx + 1, doorTop + 1, 1, doorH - 2);
  g.fillStyle = 'rgba(0,0,0,.2)';
  g.fillRect(dx + doorW - 2, doorTop + 1, 1, doorH - 2);
  // center seam for the double door + handles
  g.fillStyle = '#4a2e1a';
  g.fillRect(dx + Math.floor(doorW / 2), doorTop + 1, 1, doorH - 1);
  g.fillStyle = '#e7c77b';
  g.fillRect(dx + Math.floor(doorW / 2) - 5, doorTop + doorH - 8, 2, 2);
  g.fillRect(dx + Math.floor(doorW / 2) + 4, doorTop + doorH - 8, 2, 2);
  // lintel shadow
  g.fillStyle = 'rgba(0,0,0,.28)';
  g.fillRect(dx + 1, doorTop + 1, doorW - 2, 2);

  // ---------------------------------------------------------------- roof
  // A hipped roof built from four planes. The far slope is a narrow dark strip
  // above the ridge, the two hip ends turn the corners away from the camera and
  // the big front slope catches the key light. Filling every plane (instead of
  // tinting the background) keeps the silhouette solid and gives the building
  // the read of a volume seen from slightly above.
  const hipL = [[leftTop, roofTop], [ridgeL, ridgeY], [leftEave, eaveY]];
  const hipR = [[rightTop, roofTop], [ridgeR, ridgeY], [rightEave, eaveY]];
  const hipC = mixC(roofC, roofD, 0.42);
  const hipHi = lighterC(hipC, 0.2);

  poly(g, roofLo, [[leftTop, roofTop], [rightTop, roofTop], [ridgeR, ridgeY], [ridgeL, ridgeY]]);
  // left hip faces the light, right hip turns into shadow
  poly(g, hipC, hipL);
  poly(g, darkerC(hipC, 0.3), hipR);

  // front slope: vertical ramp from the lit ridge down to the shaded eave
  const rows = Math.max(4, Math.round(H / 8));
  for (let yy = ridgeY; yy <= eaveY; yy++) {
    const t = (yy - ridgeY) / Math.max(1, eaveY - ridgeY);
    const lx = Math.round(lerpN(ridgeL, leftEave, t));
    const rx = Math.round(lerpN(ridgeR, rightEave, t));
    if (rx <= lx) continue;
    g.fillStyle = mixC(roofHi, roofC, Math.min(1, t * 1.05));
    g.fillRect(lx, yy, rx - lx, 1);
  }
  // staggered shingle courses
  for (let i = 1; i < rows; i++) {
    const t = i / rows;
    const yy = Math.round(lerpN(ridgeY, eaveY, t));
    const lx = Math.round(lerpN(ridgeL, leftEave, t)) + 1;
    const rx = Math.round(lerpN(ridgeR, rightEave, t)) - 1;
    if (rx <= lx) continue;
    g.fillStyle = 'rgba(0,0,0,.24)';
    g.fillRect(lx, yy, rx - lx, 1);
    g.fillStyle = 'rgba(255,244,214,.12)';
    g.fillRect(lx, yy + 1, rx - lx, 1);
    // short vertical notches stagger the courses like real tiles
    g.fillStyle = 'rgba(0,0,0,.16)';
    const step = 7 + (i % 2) * 3;
    for (let xx = lx + step; xx < rx - 2; xx += step) g.fillRect(xx, yy + 1, 1, 2);
  }
  // hip-end tile lines follow the slope away from the ridge
  g.fillStyle = 'rgba(0,0,0,.18)';
  for (let i = 1; i < 4; i++) {
    const t = i / 4;
    const ax = Math.round(lerpN(leftTop, leftEave, t));
    const ay = Math.round(lerpN(roofTop, eaveY, t));
    g.fillRect(ax, ay, Math.max(1, Math.round(lerpN(ridgeL, leftEave, t)) - ax), 1);
    const bx = Math.round(lerpN(rightTop, rightEave, t));
    const by = Math.round(lerpN(roofTop, eaveY, t));
    g.fillRect(Math.round(lerpN(ridgeR, rightEave, t)), by, Math.max(1, bx - Math.round(lerpN(ridgeR, rightEave, t))), 1);
  }
  // ridge cap, hip ridges and the bright left arris
  g.fillStyle = roofLo;
  g.fillRect(ridgeL, ridgeY, Math.max(0, ridgeR - ridgeL), 2);
  g.fillStyle = roofHi;
  g.fillRect(ridgeL, ridgeY, Math.max(0, ridgeR - ridgeL), 1);
  g.fillStyle = hipHi;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    g.fillRect(Math.round(lerpN(leftTop, ridgeL, t)), Math.round(lerpN(roofTop, ridgeY, t)), 1, 1);
  }
  g.fillStyle = 'rgba(255,246,220,.16)';
  g.fillRect(leftTop + 1, roofTop + 1, Math.max(1, Math.round((ridgeL - leftTop) * 0.6)), 1);
  // eave board (roof thickness) + a bright lip
  g.fillStyle = beamLo;
  g.fillRect(leftEave, eaveY, rightEave - leftEave, 2);
  g.fillStyle = beam;
  g.fillRect(leftEave, eaveY, rightEave - leftEave, 1);
  g.fillStyle = roofHi;
  g.fillRect(leftEave + 1, eaveY - 1, rightEave - leftEave - 2, 1);
  outlinePoly(g, [[leftEave, eaveY], [leftTop, roofTop], [rightTop, roofTop], [rightEave, eaveY]]);
  // eave shadow falling on the wall
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.fillRect(wallX, eaveY + 2, wallW, 4);
  g.fillStyle = 'rgba(0,0,0,.10)';
  g.fillRect(wallX, eaveY + 6, wallW, 2);

  // ---------------------------------------------------------------- chimney
  const chW = Math.max(7, Math.round(W * 0.1));
  const chx = x + W - Math.round(W * 0.27);
  const chTop = roofTop - Math.round(H * 0.22);
  const chBot = ridgeY + Math.round(H * 0.05);
  // cast shadow on the roof plane
  poly(g, 'rgba(0,0,0,.2)', [[chx + chW, chTop + 8], [chx + chW + 7, chTop + 12], [chx + chW + 9, chBot + 4], [chx + chW, chBot + 4]]);
  rect(g, darkerC(stone, 0.12), chx, chTop, chW, chBot - chTop);
  g.fillStyle = 'rgba(255,255,255,.12)';
  g.fillRect(chx + 1, chTop, 1, chBot - chTop);
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.fillRect(chx + chW - 2, chTop, 2, chBot - chTop);
  // brick courses
  g.fillStyle = 'rgba(0,0,0,.14)';
  for (let yy = chTop + 4; yy < chBot; yy += 5) g.fillRect(chx + 1, yy, chW - 2, 1);
  outlineRect(g, chx, chTop, chW, chBot - chTop);
  // cap
  rect(g, stoneLo, chx - 1, chTop - 3, chW + 2, 3);
  g.fillStyle = lighterC(stoneLo, 0.25);
  g.fillRect(chx - 1, chTop - 3, chW + 2, 1);
  outlineRect(g, chx - 1, chTop - 3, chW + 2, 3);
  g.fillStyle = '#2a201c';
  g.fillRect(chx + 2, chTop - 4, chW - 4, 1);
  if (time != null) {
    g.globalAlpha = 0.16;
    for (let i = 0; i < 4; i++) {
      const t = (time * 0.35 + i * 0.25 + (p.x * 0.13)) % 1;
      g.fillStyle = '#c8c8d0';
      g.beginPath();
      g.arc(chx + chW / 2 + Math.sin(t * 5 + p.x) * 5, chTop - 8 - t * 34, 3 + t * 5, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- doorstep
  // A lit doorstep tells the player this building can be entered.
  if (p.enterable) {
    g.fillStyle = stone; g.fillRect(dx - 4, doorBottom + 1, doorW + 8, 3);
    g.fillStyle = lighterC(stone, 0.2); g.fillRect(dx - 3, doorBottom + 1, doorW + 6, 1);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(dx - 4, doorBottom + 4, doorW + 8, 1);
    g.save();
    g.globalCompositeOperation = 'lighter';
    const glow = g.createRadialGradient(x + W / 2, doorTop + 4, 1, x + W / 2, doorTop + 4, 28);
    glow.addColorStop(0, 'rgba(255,205,120,.3)');
    glow.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = glow; g.fillRect(x + W / 2 - 28, doorTop - 22, 56, 50);
    g.restore();
    // hanging lantern beside the frame
    g.fillStyle = '#3a2a1e'; g.fillRect(dx + doorW + 6, doorTop - 6, 2, 5);
    g.fillStyle = '#ffd27a'; g.fillRect(dx + doorW + 4, doorTop - 2, 6, 5);
    g.fillStyle = '#c9a44c'; g.fillRect(dx + doorW + 5, doorTop - 3, 4, 1);
  }
  // flowers by the door
  g.fillStyle = th.flower;
  g.fillRect(dx - 7, y + H - 4, 2, 2); g.fillRect(dx + doorW + 5, y + H - 5, 2, 2);
}



// Tall stone tower kept out of the dispatcher so its silhouette stays legible.
function drawTower(g, p, th) {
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
}

export { drawHouse, drawTower };
