// art/props.js — town buildings, nature, furniture and dungeon decor
import { THEMES } from './tiles.js';
import { hash2 } from '../util.js';

export const PROP_DEFS = {
  house:   { w: 6, h: 4, solid: true, tall: true },
  hut:     { w: 4, h: 3, solid: true, tall: true },
  tower:   { w: 4, h: 5, solid: true, tall: true },
  tree:    { w: 2, h: 2, solid: true, baseOnly: true, tall: true },
  pine:    { w: 2, h: 2, solid: true, baseOnly: true, tall: true },
  deadtree:{ w: 1, h: 1, solid: true, tall: true },
  rock:    { w: 1, h: 1, solid: true },
  bush:    { w: 1, h: 1, solid: false },
  fence:   { w: 1, h: 1, solid: true },
  lamp:    { w: 1, h: 1, solid: true, tall: true },
  well:    { w: 2, h: 2, solid: true, tall: true },
  stall:   { w: 3, h: 2, solid: true, tall: true },
  crate:   { w: 1, h: 1, solid: true },
  barrel:  { w: 1, h: 1, solid: true },
  sign:    { w: 1, h: 1, solid: true, tall: true },
  grave:   { w: 1, h: 1, solid: true, tall: true },
  statue:  { w: 2, h: 2, solid: true, tall: true },
  pillar:  { w: 1, h: 2, solid: true, tall: true },
  throne:  { w: 3, h: 3, solid: true, tall: true },
  altar:   { w: 3, h: 2, solid: true, tall: true },
  campfire:{ w: 2, h: 2, solid: true, tall: true },
  banner:  { w: 1, h: 2, solid: true, tall: true },
  fountain:{ w: 3, h: 3, solid: true, tall: true },
  dummy:   { w: 1, h: 1, solid: true, tall: true },
  tent:    { w: 3, h: 2, solid: true, tall: true },
  gate:    { w: 4, h: 2, solid: true, tall: true },
  stairs:  { w: 2, h: 2, solid: false, tall: true },
  rubble:  { w: 1, h: 1, solid: true },
  crystal: { w: 1, h: 1, solid: true, tall: true },
  torch:   { w: 1, h: 1, solid: true, tall: true },
  table:   { w: 2, h: 1, solid: true },
  counter: { w: 3, h: 1, solid: true },
  bed:     { w: 2, h: 2, solid: true },
  shelf:   { w: 2, h: 1, solid: true, tall: true },
  anvil:   { w: 1, h: 1, solid: true, tall: true },
  forge:   { w: 2, h: 2, solid: true, tall: true },
  plant:   { w: 1, h: 1, solid: true, tall: true },
  door:    { w: 1, h: 1, solid: false, tall: true },
  portal:  { w: 2, h: 2, solid: false, tall: true },
  bars:    { w: 3, h: 1, solid: true, tall: true },
  treeSnow:{ w: 2, h: 2, solid: true, baseOnly: true, tall: true },
  pineSnow:{ w: 2, h: 2, solid: true, baseOnly: true, tall: true },
};

export function propSize(p) {
  const d = PROP_DEFS[p.t] || { w: 1, h: 1 };
  return { w: p.w ?? d.w, h: p.h ?? d.h };
}

export function propBaseY(p) {
  const s = propSize(p);
  return (p.y + s.h) * 16;
}

export function propSolidRect(p) {
  const s = propSize(p);
  const d = PROP_DEFS[p.t] || {};
  if (d.solid === false) return null;
  if (d.baseOnly) return { x: p.x, y: p.y + s.h - 1, w: s.w, h: 1 };
  return { x: p.x, y: p.y, w: s.w, h: s.h };
}

// Enterable buildings carve a two-tile doorway out of their solid footprint.
// Keeping the maths in one place means collision and portals always agree.
export function propDoorTile(p) {
  if (!p.enterable) return null;
  const s = propSize(p);
  return { x: p.x + Math.floor(s.w / 2) - 1, y: p.y + s.h - 1, w: 2, h: 1 };
}

function rect(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function poly(g, c, pts) {
  g.fillStyle = c; g.beginPath();
  pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath(); g.fill();
}
function shadow(g, x, y, rx, ry, a = 0.32) {
  g.fillStyle = `rgba(0,0,0,${a})`;
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
}

// Dark, warm ink used on every silhouette. Stardew's readability comes from
// these crisp outlines as much as from the palette.
const INK = '#2a1a14';
function outlineRect(g, x, y, w, h, c = INK) {
  g.fillStyle = c;
  g.fillRect(x, y, w, 1); g.fillRect(x, y + h - 1, w, 1);
  g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h);
}
function outlineEllipse(g, cx, cy, rx, ry, c = INK, lw = 1) {
  g.strokeStyle = c; g.lineWidth = lw;
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke();
}
function outlinePoly(g, pts, c = INK, lw = 1) {
  g.strokeStyle = c; g.lineWidth = lw; g.beginPath();
  pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath(); g.stroke();
}

// Colour helpers for the shaded, volumetric look. Stardew buildings read as
// solid objects because every surface carries a light and a dark tone instead
// of one flat fill.
function mixC(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 255, ag = (pa >> 8) & 255, ab = pa & 255;
  const br = (pb >> 16) & 255, bg = (pb >> 8) & 255, bb = pb & 255;
  const r = Math.round(ar + (br - ar) * t);
  const gg = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((1 << 24) | (r << 16) | (gg << 8) | bl).toString(16).slice(1)}`;
}
const lighterC = (c, t = 0.15) => mixC(c, '#ffffff', t);
const darkerC = (c, t = 0.2) => mixC(c, '#000000', t);
const lerpN = (a, b, t) => a + (b - a) * t;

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

function drawBanner(g, p, th) {
  const x = p.x * 16, y = p.y * 16;
  g.fillStyle = '#4a3a2a'; g.fillRect(x + 1, y + 1, 14, 2);
  g.fillStyle = th.dark ? '#6a2030' : '#7a2a3a';
  poly(g, th.dark ? '#6a2030' : '#7a2a3a', [[x + 3, y + 3], [x + 13, y + 3], [x + 13, y + 26], [x + 8, y + 22], [x + 3, y + 26]]);
  g.fillStyle = '#c9a44c'; g.fillRect(x + 7, y + 8, 2, 8); g.fillRect(x + 5, y + 11, 6, 2);
  g.fillStyle = '#e7c77b'; g.fillRect(x + 7, y + 6, 2, 2);
}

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
