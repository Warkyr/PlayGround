// game/render.js — world, ambient, lighting and title rendering
import { clamp, lerp, hash2 } from '../util.js';
import {
  drawCharacter, drawProp, drawChest, propBaseY, drawWaterShimmer,
  drawTitleBG, THEMES, isBlinking,
} from '../art.js';
import {
  state, g, computeZoom, playerPixel, npcPresent, chestPresent,
} from './core.js';

export function drawWorld() {
  const { currentMap: map, game, groundCanvas, player, dust, cam } = state;
  if (!map || !groundCanvas) return;
  const { dpr, VW, VH, time, frameDt } = state;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, VW, VH);

  const zoom = computeZoom(map);
  const vw = VW / zoom;
  const vh = VH / zoom;
  const pp = playerPixel();
  const mw = map.w * 16;
  const mh = map.h * 16;
  let camX = pp.x - vw / 2;
  let camY = pp.y - vh / 2;
  camX = mw <= vw ? (mw - vw) / 2 : clamp(camX, 0, mw - vw);
  camY = mh <= vh ? (mh - vh) / 2 : clamp(camY, 0, mh - vh);
  // Smooth follow; snap on map changes or large teleports.
  if (cam.x == null || Math.abs(camX - cam.x) > vw * 1.2 || Math.abs(camY - cam.y) > vh * 1.2) {
    cam.x = camX; cam.y = camY;
  } else {
    const k = Math.min(1, frameDt * 9);
    cam.x = lerp(cam.x, camX, k);
    cam.y = lerp(cam.y, camY, k);
  }
  camX = cam.x; camY = cam.y;

  g.save();
  g.translate(-camX * zoom, -camY * zoom);
  g.scale(zoom, zoom);
  g.imageSmoothingEnabled = false;
  g.drawImage(groundCanvas, 0, 0);

  const drawables = [];

  for (const p of map.props) {
    if (p.hidden) continue;
    const open = p.openFlag ? !!game.flags[p.openFlag] : false;
    drawables.push({
      y: propBaseY(p),
      draw: () => drawProp(g, p, map.theme, time, { open }),
    });
  }
  for (const c of map.chests) {
    if (!chestPresent(c)) continue;
    drawables.push({
      y: (c.y + 1) * 16,
      draw: () => drawChest(g, c.x, c.y, !!game.chests[c.id], time),
    });
  }
  for (const n of map.npcs) {
    if (!npcPresent(n)) continue;
    drawables.push({
      y: (n.y + 1) * 16,
      draw: () => {
        const bob = Math.sin(time * 1.6 + n.x * 0.7) * 0.6;
        const blink = isBlinking(time, n.x * 0.37 + n.y * 0.11);
        drawCharacter(g, n.sprite, n.x * 16 + 8, n.y * 16 + 16 + bob, n.dir || 'down', 0, 1, { blink });
      },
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
    draw: () => drawCharacter(g, 'kael', pp2.x, pp2.y, player.dir, walkingFrame, 1, { alpha: 1, blink: playerBlink, scaleY: breathe }),
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Footstep dust, drawn in world space so it sits on the ground.
  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i];
    d.life += frameDt;
    if (d.life >= d.max) { dust.splice(i, 1); continue; }
    d.x += d.vx * frameDt;
    d.y += d.vy * frameDt;
    d.vy += 12 * frameDt;
    g.globalAlpha = 0.5 * (1 - d.life / d.max);
    g.fillStyle = d.color;
    g.fillRect(Math.round(d.x), Math.round(d.y), Math.max(1, Math.round(d.size)), Math.max(1, Math.round(d.size)));
  }
  g.globalAlpha = 1;

  g.restore();

  drawWaterShimmer(g, map, { x: camX, y: camY, w: vw, h: vh }, time, zoom);
  drawAmbient();
  drawLighting(camX, camY, zoom);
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

function drawLighting(camX, camY, zoom) {
  const { currentMap, VW, VH } = state;
  const th = THEMES[currentMap.theme];
  if (!th?.dark) return;
  const pp = playerPixel();
  const px = (pp.x - camX) * zoom;
  const py = (pp.y - camY) * zoom;
  g.save();
  for (const p of currentMap.props) {
    if (!['torch', 'campfire', 'forge', 'crystal', 'lamp', 'altar', 'portal'].includes(p.t)) continue;
    const wx = (p.x * 16 + 8 - camX) * zoom;
    const wy = (p.y * 16 + 8 - camY) * zoom;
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
