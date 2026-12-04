// game/render.js — world, ambient, lighting and title rendering
import { clamp, lerp, hash2 } from '../util.js';
import {
  drawCharacter, drawProp, drawChest, propBaseY, drawWaterShimmer,
  drawTitleBG, THEMES, isBlinking,
} from '../art.js';
import {
  state, g, computeZoom, playerPixel, npcPresent, chestPresent,
} from './core.js';

// 2.5D camera: the ground plane is foreshortened vertically while sprites and
// props stay upright. Together with depth scaling and atmospheric haze this
// reads as a tilted 3D tabletop without touching tile logic or collisions.
const PITCH = 0.82;
const DEPTH_SCALE_MIN = 0.92;
const DEPTH_SCALE_MAX = 1.06;

export function drawWorld() {
  const { currentMap: map, game, groundCanvas, player, dust, cam } = state;
  if (!map || !groundCanvas) return;
  const { dpr, VW, VH, time, frameDt } = state;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, VW, VH);

  const zoom = computeZoom(map);
  const vw = VW / zoom;
  const vh = VH / zoom;
  const mw = map.w * 16;
  const mh = map.h * 16;
  // Use the strongest tilt that still fills the screen with the map; if the map
  // is too short even unsquashed, keep the rows at 1:1 instead of adding bands.
  const pitch = clamp(VH / (mh * zoom), PITCH, 1);
  // The camera has to see extra depth to fill the same screen height after the
  // ground is foreshortened; otherwise small rooms show empty bands.
  const worldVh = vh / pitch;
  const pp = playerPixel();
  let camX = pp.x - vw / 2;
  let camY = pp.y - worldVh / 2;
  camX = mw <= vw ? (mw - vw) / 2 : clamp(camX, 0, mw - vw);
  camY = mh <= worldVh ? (mh - worldVh) / 2 : clamp(camY, 0, mh - worldVh);
  // Smooth follow; snap on map changes or large teleports.
  if (cam.x == null || Math.abs(camX - cam.x) > vw * 1.2 || Math.abs(camY - cam.y) > worldVh * 1.2) {
    cam.x = camX; cam.y = camY;
  } else {
    const k = Math.min(1, frameDt * 9);
    cam.x = lerp(cam.x, camX, k);
    cam.y = lerp(cam.y, camY, k);
  }
  camX = cam.x; camY = cam.y;

  const projectX = (wx) => (wx - camX) * zoom;
  const projectY = (wy) => (wy - camY) * zoom * pitch;
  const depthScale = (wy) => {
    const t = clamp((wy - camY) / worldVh, 0, 1);
    return DEPTH_SCALE_MIN + (DEPTH_SCALE_MAX - DEPTH_SCALE_MIN) * t;
  };

  // Neutral backdrop for rooms smaller than the viewport; keeps the letterbox
  // dark and intentional instead of transparent.
  const voidG = g.createLinearGradient(0, 0, 0, VH);
  voidG.addColorStop(0, '#080c14');
  voidG.addColorStop(0.55, '#0a0e14');
  voidG.addColorStop(1, '#04060a');
  g.fillStyle = voidG;
  g.fillRect(0, 0, VW, VH);

  // Ground plane: vertical foreshortening gives the top-down chart a tilted
  // camera angle while every tile, door and collision stays on the same grid.
  g.save();
  g.translate(-camX * zoom, -camY * zoom * pitch);
  g.scale(zoom, zoom * pitch);
  g.imageSmoothingEnabled = false;
  g.drawImage(groundCanvas, 0, 0);
  g.restore();

  const drawables = [];
  // Props are billboards anchored at their footprint base: the base follows the
  // foreshortened floor, but the structure keeps its full upright height.
  const pushBillboard = (worldX, baseY, draw) => {
    drawables.push({
      y: baseY,
      draw: () => {
        const s = zoom * depthScale(baseY);
        g.save();
        g.translate(projectX(worldX), projectY(baseY));
        g.scale(s, s);
        g.translate(-worldX, -baseY);
        draw();
        g.restore();
      },
    });
  };

  for (const p of map.props) {
    if (p.hidden) continue;
    const open = p.openFlag ? !!game.flags[p.openFlag] : false;
    pushBillboard(p.x * 16, propBaseY(p), () => drawProp(g, p, map.theme, time, { open }));
  }
  for (const c of map.chests) {
    if (!chestPresent(c)) continue;
    const base = (c.y + 1) * 16;
    pushBillboard(c.x * 16, base, () => drawChest(g, c.x, c.y, !!game.chests[c.id], time));
  }
  for (const n of map.npcs) {
    if (!npcPresent(n)) continue;
    const base = (n.y + 1) * 16;
    pushBillboard(n.x * 16 + 8, base, () => {
      const bob = Math.sin(time * 1.6 + n.x * 0.7) * 0.6;
      const blink = isBlinking(time, n.x * 0.37 + n.y * 0.11);
      drawCharacter(g, n.sprite, n.x * 16 + 8, base + bob, n.dir || 'down', 0, 1, { blink });
    });
  }

  const pp2 = playerPixel();
  // Two-frame walk cycle. The pose is held for the whole tile slide and swaps
  // on the next step, which keeps the sprite crisp and the cadence readable
  // (left foot, right foot, left foot…). `walkHold` smooths the tiny gap
  // between tiles; idle returns to the neutral pose once it expires.
  const walking = player.moving || player.walkHold > 0;
  const walkingFrame = walking ? player.walkFoot : 0;
  const playerBlink = !walking && isBlinking(time, 2.3);
  // Keep the sprite footprint fixed while walking; only the idle pose may breathe.
  const breathe = walking ? 1 : 1 + Math.sin(time * 2.1) * 0.012;
  drawables.push({
    y: pp2.y,
    draw: () => drawCharacter(g, 'kael', projectX(pp2.x), projectY(pp2.y), player.dir, walkingFrame,
      zoom * depthScale(pp2.y), { alpha: 1, blink: playerBlink, scaleY: breathe }),
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Footstep dust, projected onto the same ground plane as everything else.
  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i];
    d.life += frameDt;
    if (d.life >= d.max) { dust.splice(i, 1); continue; }
    d.x += d.vx * frameDt;
    d.y += d.vy * frameDt;
    d.vy += 12 * frameDt;
    const s = Math.max(1, Math.round(d.size * zoom * depthScale(d.y)));
    g.globalAlpha = 0.5 * (1 - d.life / d.max);
    g.fillStyle = d.color;
    g.fillRect(Math.round(projectX(d.x)), Math.round(projectY(d.y)), s, s);
  }
  g.globalAlpha = 1;

  drawDepthHaze(map);
  drawWaterShimmer(g, map, { x: camX, y: camY, w: vw, h: worldVh }, time, zoom, pitch);
  drawAmbient();
  drawLighting(camX, camY, zoom, pitch);
}

// Atmospheric perspective: distant rows fade toward the arena's cool tone and
// a soft vignette lifts the play area off the background.
function drawDepthHaze(map) {
  const { VW, VH } = state;
  const th = THEMES[map.theme];
  const base = th?.dark ? 'rgba(4,6,12,' : 'rgba(22,32,44,';
  const hz = g.createLinearGradient(0, 0, 0, VH * 0.55);
  hz.addColorStop(0, `${base}0.28)`);
  hz.addColorStop(0.55, `${base}0.09)`);
  hz.addColorStop(1, `${base}0)`);
  g.fillStyle = hz;
  g.fillRect(0, 0, VW, VH * 0.55);

  const vg = g.createRadialGradient(VW / 2, VH * 0.56, VH * 0.26, VW / 2, VH * 0.56, VH * 0.92);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.14)');
  g.fillStyle = vg;
  g.fillRect(0, 0, VW, VH);
}

function drawAmbient() {
  const { ambientType: type, time, VW, VH } = state;
  g.save();
  if (type === 'snow') {
    for (let i = 0; i < 90; i++) {
      const x = ((hash2(i, 1) * VW + Math.sin(time * 0.5 + i) * 26) % VW + VW) % VW;
      const y = ((hash2(i, 2) * VH + time * (22 + (i % 5) * 9)) % VH + VH) % VH;
      g.globalAlpha = 0.35 + (i % 4) * 0.12;
      g.fillStyle = '#eaf6ff';
      const s = i % 7 === 0 ? 2 : 1;
      g.fillRect(x, y, s, s);
    }
  } else if (type === 'embers') {
    for (let i = 0; i < 38; i++) {
      const x = ((hash2(i, 3) * VW + Math.sin(time * 0.8 + i * 1.7) * 20) % VW + VW) % VW;
      const y = ((hash2(i, 4) * VH - time * (14 + (i % 6) * 7)) % VH + VH) % VH;
      g.globalAlpha = 0.22 + Math.sin(time * 2 + i) * 0.16;
      g.fillStyle = i % 3 === 0 ? '#ffd27a' : '#ff8a4a';
      g.fillRect(x, y, 2, 2);
    }
  } else if (type === 'fireflies') {
    for (let i = 0; i < 26; i++) {
      const x = ((hash2(i, 5) * VW + Math.sin(time * 0.6 + i) * 45) % VW + VW) % VW;
      const y = ((hash2(i, 6) * VH + Math.cos(time * 0.5 + i * 1.3) * 30) % VH + VH) % VH;
      g.globalAlpha = 0.3 + Math.sin(time * 2.4 + i * 1.9) * 0.28;
      g.fillStyle = '#c8ffb0';
      g.fillRect(x, y, 2, 2);
    }
  } else if (type === 'leaves') {
    for (let i = 0; i < 24; i++) {
      const x = ((hash2(i, 7) * VW + time * (12 + (i % 4) * 8)) % (VW + 40)) - 20;
      const y = ((hash2(i, 8) * VH + Math.sin(time * 0.9 + i) * 20) % VH + VH) % VH;
      g.globalAlpha = 0.28 + (i % 3) * 0.12;
      g.fillStyle = i % 2 ? '#a8c47a' : '#d8b46a';
      g.fillRect(x, y, 3, 2);
    }
  } else {
    for (let i = 0; i < 34; i++) {
      const x = ((hash2(i, 9) * VW + Math.sin(time * 0.3 + i) * 14) % VW + VW) % VW;
      const y = ((hash2(i, 10) * VH + Math.cos(time * 0.22 + i) * 16) % VH + VH) % VH;
      g.globalAlpha = 0.12 + (i % 4) * 0.05;
      g.fillStyle = '#d8d0b8';
      g.fillRect(x, y, 1, 1);
    }
  }
  g.restore();
}

function drawLighting(camX, camY, zoom, pitch = 1) {
  const { currentMap, VW, VH } = state;
  const th = THEMES[currentMap.theme];
  if (!th?.dark) return;
  const pp = playerPixel();
  const px = (pp.x - camX) * zoom;
  const py = (pp.y - camY) * zoom * pitch;
  g.save();
  for (const p of currentMap.props) {
    if (!['torch', 'campfire', 'forge', 'crystal', 'lamp', 'altar', 'portal'].includes(p.t)) continue;
    const wx = (p.x * 16 + 8 - camX) * zoom;
    const wy = (p.y * 16 + 8 - camY) * zoom * pitch;
    const radius = (p.t === 'campfire' || p.t === 'forge' ? 110 : p.t === 'lamp' ? 70 : 60) * zoom;
    const grd = g.createRadialGradient(wx, wy, 2, wx, wy, radius);
    grd.addColorStop(0, 'rgba(255,200,120,.22)');
    grd.addColorStop(1, 'rgba(255,180,90,0)');
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = grd;
    g.fillRect(wx - radius, wy - radius, radius * 2, radius * 2);
  }
  g.restore();

  const grd = g.createRadialGradient(px, py, 60, px, py, Math.max(VW, VH) * 0.78);
  grd.addColorStop(0, 'rgba(2,4,10,0)');
  grd.addColorStop(0.55, 'rgba(2,4,10,.16)');
  grd.addColorStop(1, 'rgba(2,4,10,.6)');
  g.fillStyle = grd;
  g.fillRect(0, 0, VW, VH);
}

export function drawTitle() {
  const { dpr, VW, VH, time, game } = state;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, VW, VH);
  drawTitleBG(g, VW, VH, time, game?.completed ? 'ending' : 'title');
}
