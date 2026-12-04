// art/scenes/battle-bg.js — painted battle arenas per theme
import { hash2 } from '../../util.js';
import { hexA } from '../characters.js';

const ARENA = {
  village: { top:'#4a6a8a', mid:'#b88a62', low:'#e8c88a', ground:'#6a8a44', glow:'#ffd27a', kind:'trees', sky:'dawn' },
  forest: { top:'#3a6a5a', mid:'#5a8a4a', low:'#9ac070', ground:'#3e6a32', glow:'#c8f0a0', kind:'trees', sky:'dawn' },
  night: { top:'#26344e', mid:'#42506a', low:'#7a6a68', ground:'#34402e', glow:'#ffd27a', kind:'town', sky:'night' },
  snow: { top:'#5a7a9a', mid:'#a8c0d0', low:'#f0e8d8', ground:'#e0dccc', glow:'#fff2c0', kind:'mountains', sky:'snow' },
  prison: { top:'#2e2420', mid:'#4e382a', low:'#7a5236', ground:'#3e3026', glow:'#ff9a4a', kind:'arches', sky:'dark' },
  shrine: { top:'#24423e', mid:'#3a5e4e', low:'#7a8a5a', ground:'#324c3a', glow:'#a8f0d0', kind:'pillars', sky:'dawn' },
  temple: { top:'#5a4a6a', mid:'#b88a5a', low:'#e8d0a0', ground:'#8a7a54', glow:'#ffd27a', kind:'pillars', sky:'dawn' },
  castle: { top:'#341a26', mid:'#5e2a36', low:'#9a5244', ground:'#40282e', glow:'#ff8a5a', kind:'arches', sky:'dark' },
};

export function drawBattleBG(g, w, h, theme, time) {
  const a = ARENA[theme] || ARENA.forest;
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, a.top);
  grd.addColorStop(0.55, a.mid);
  grd.addColorStop(1, a.low);
  g.fillStyle = grd; g.fillRect(0, 0, w, h);

  // Twinkling starfield for night / dark arenas.
  if (a.sky === 'night' || a.sky === 'dark') {
    for (let i = 0; i < 48; i++) {
      const sx = hash2(i, 11) * w;
      const sy = hash2(i, 12) * h * 0.46;
      const tw = 0.22 + 0.58 * Math.abs(Math.sin(time * 1.1 + i * 1.7));
      g.globalAlpha = tw * 0.85;
      g.fillStyle = i % 9 === 0 ? '#ffe6b0' : '#cfe0ff';
      const s = i % 13 === 0 ? 2 : 1;
      g.fillRect(sx, sy, s, s);
    }
    g.globalAlpha = 1;
  }

  // moon / glow
  if (a.sky === 'night' || a.sky === 'dark') {
    const mx = w * 0.76, my = h * 0.2;
    g.save(); g.globalCompositeOperation = 'lighter';
    const mg = g.createRadialGradient(mx, my, 4, mx, my, 120);
    mg.addColorStop(0, 'rgba(200,220,255,.25)');
    mg.addColorStop(1, 'rgba(150,180,255,0)');
    g.fillStyle = mg; g.fillRect(mx - 130, my - 130, 260, 260);
    g.restore();
    g.fillStyle = 'rgba(220,232,255,.7)';
    g.beginPath(); g.arc(mx, my, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = a.top;
    g.beginPath(); g.arc(mx + 9, my - 5, 24, 0, Math.PI * 2); g.fill();
  }
  if (a.sky === 'dawn' || a.sky === 'snow') {
    g.save(); g.globalCompositeOperation = 'lighter';
    const sx = w * 0.2, sy = h * 0.1;
    const sg = g.createRadialGradient(sx, sy, 5, sx, sy, 280);
    sg.addColorStop(0, 'rgba(255,230,160,.22)');
    sg.addColorStop(1, 'rgba(255,180,100,0)');
    g.fillStyle = sg; g.fillRect(0, 0, w, h * 0.8);
    // Drifting god rays fanning down from the light source.
    const len = Math.hypot(w, h) * 1.1;
    for (let i = 0; i < 6; i++) {
      const ang = -0.85 + i * 0.16 + Math.sin(time * 0.18 + i) * 0.02;
      g.globalAlpha = 0.025 + 0.012 * (0.5 + 0.5 * Math.sin(time * 0.6 + i));
      g.fillStyle = hexA(a.glow, 0.9);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      g.lineTo(sx + Math.cos(ang + 0.055) * len, sy + Math.sin(ang + 0.055) * len);
      g.closePath(); g.fill();
    }
    g.restore();
  }

  // far silhouettes
  if (a.kind === 'mountains') {
    g.fillStyle = 'rgba(30,50,70,.55)';
    for (let i = 0; i < 5; i++) {
      const bx = (i / 5) * w - 60;
      g.beginPath(); g.moveTo(bx, h * 0.62); g.lineTo(bx + w * 0.14, h * 0.28); g.lineTo(bx + w * 0.3, h * 0.62); g.closePath(); g.fill();
    }
    g.fillStyle = 'rgba(210,230,245,.35)';
    for (let i = 0; i < 5; i++) {
      const bx = (i / 5) * w - 60;
      g.beginPath(); g.moveTo(bx + w * 0.1, h * 0.4); g.lineTo(bx + w * 0.14, h * 0.28); g.lineTo(bx + w * 0.19, h * 0.42); g.closePath(); g.fill();
    }
  }
  if (a.kind === 'trees') {
    // Layered forest: a soft far treeline, then a handful of bigger trunks
    // framing the arena. Clustered canopies with a warm rim read as painted
    // 16-bit foliage instead of flat circles.
    const canopy = (cx, cy, r, alpha, sway) => {
      g.fillStyle = `rgba(16,30,20,${alpha})`;
      const lobes = [[0, 0, r], [-r * 0.72, r * 0.18, r * 0.7], [r * 0.72, r * 0.14, r * 0.68], [0, -r * 0.62, r * 0.74], [-r * 0.35, -r * 0.3, r * 0.6], [r * 0.4, -r * 0.2, r * 0.58]];
      lobes.forEach(([ox, oy, rr]) => {
        g.beginPath(); g.arc(cx + ox + sway, cy + oy, rr, 0, Math.PI * 2); g.fill();
      });
      g.fillStyle = hexA(a.glow, alpha * 0.16);
      g.beginPath(); g.arc(cx - r * 0.45 + sway, cy - r * 0.5, r * 0.46, 0, Math.PI * 2); g.fill();
      g.fillStyle = hexA(a.glow, alpha * 0.09);
      g.beginPath(); g.arc(cx + r * 0.3 + sway, cy - r * 0.15, r * 0.3, 0, Math.PI * 2); g.fill();
    };
    const tree = (bx, baseY, trunkH, r, alpha) => {
      const sway = Math.sin(time * 0.45 + bx * 0.05) * 2.2;
      g.fillStyle = `rgba(18,24,16,${alpha + 0.08})`;
      g.fillRect(bx - 3, baseY - trunkH, 7, trunkH + 8);
      g.fillStyle = `rgba(255,210,150,${alpha * 0.10})`;
      g.fillRect(bx - 2, baseY - trunkH, 1, trunkH + 6);
      canopy(bx, baseY - trunkH - r * 0.35, r, alpha, sway);
    };
    for (let i = 0; i < 11; i++) {
      const bx = (i / 10) * (w + 80) - 40 + (i % 2) * 14;
      const bh = 54 + (i % 4) * 18;
      tree(bx, h * 0.56, bh, 26 + (i % 3) * 8, 0.34);
    }
    // Big framing trunks, deliberately pushed to the edges.
    tree(-12, h * 0.62, 118, 54, 0.6);
    tree(24, h * 0.60, 96, 44, 0.5);
    tree(w + 16, h * 0.62, 126, 58, 0.6);
    tree(w - 26, h * 0.60, 92, 42, 0.5);
  }
  if (a.kind === 'arches') {
    g.strokeStyle = 'rgba(255,255,255,.055)'; g.lineWidth = 18;
    for (let i = 0; i < 4; i++) {
      const bx = w * 0.12 + i * w * 0.26;
      g.beginPath(); g.arc(bx, h * 0.5, 70, Math.PI, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.04)';
      g.fillRect(bx - 80, h * 0.5, 18, h * 0.3);
      g.fillRect(bx + 62, h * 0.5, 18, h * 0.3);
    }
  }
  if (a.kind === 'pillars' || a.kind === 'town') {
    for (let i = 0; i < 5; i++) {
      const bx = w * 0.06 + i * w * 0.21;
      g.fillStyle = 'rgba(255,255,255,.045)';
      g.fillRect(bx, h * 0.18, w * 0.045, h * 0.5);
      g.fillStyle = 'rgba(255,255,255,.07)';
      g.fillRect(bx - 6, h * 0.18, w * 0.045 + 12, 10);
    }
  }

  // ground
  // Horizon sits behind the enemy line on every aspect ratio, so every actor
  // stands on the floor plane instead of floating in front of the treeline.
  const portrait = h > w * 1.15;
  const compact = w < 780;
  const gy = h * (portrait ? 0.3 : compact ? 0.4 : 0.46);
  const gg = g.createLinearGradient(0, gy, 0, h);
  gg.addColorStop(0, a.ground);
  gg.addColorStop(1, shade(a.ground, -0.4));
  g.fillStyle = gg; g.fillRect(0, gy, w, h - gy);
  // Sunlit lip where the meadow meets the treeline.
  g.fillStyle = hexA(a.glow, 0.14);
  g.fillRect(0, gy, w, 2);
  g.fillStyle = 'rgba(20,30,16,.25)';
  g.fillRect(0, gy + 2, w, 1);

  // Perspective floor grid: rows compress toward the horizon and columns
  // converge on a central vanishing point, so the arena reads as a real floor
  // receding into the background instead of a flat colour band.
  const floorH = h - gy;
  g.save();
  g.strokeStyle = hexA(a.glow, 0.1);
  g.lineWidth = 1;
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    const y = gy + floorH * Math.pow(t, 2);
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
  }
  const vpx = w * 0.5;
  for (let i = -8; i <= 8; i++) {
    const bx = vpx + i * (w * 0.075);
    g.beginPath(); g.moveTo(vpx, gy); g.lineTo(bx, h); g.stroke();
  }
  // Distance fade keeps the grid from cutting through the foreground.
  const fade = g.createLinearGradient(0, gy, 0, h);
  fade.addColorStop(0, 'rgba(0,0,0,.22)');
  fade.addColorStop(0.5, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,.12)');
  g.fillStyle = fade; g.fillRect(0, gy, w, floorH);
  g.restore();

  // Raised arena ring around the combatants.
  const arenaY = gy + floorH * (compact ? 0.22 : 0.34);
  g.fillStyle = 'rgba(0,0,0,.16)';
  g.beginPath(); g.ellipse(w * 0.5, arenaY, w * 0.44, floorH * 0.16, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = hexA(a.glow, 0.14); g.lineWidth = 1;
  g.beginPath(); g.ellipse(w * 0.5, arenaY, w * 0.4, floorH * 0.13, 0, 0, Math.PI * 2); g.stroke();

  // Ground scatter: pebbles, grass tufts and a few meadow flowers.
  for (let i = 0; i < 30; i++) {
    const gx = hash2(i, 21) * w;
    const t = hash2(i, 22);
    const gy2 = gy + 6 + t * (h - gy - 10);
    const depth = (gy2 - gy) / (h - gy);
    g.globalAlpha = 0.1 + depth * 0.18;
    g.fillStyle = i % 3 === 0 ? hexA(a.glow, 0.6) : 'rgba(0,0,0,.55)';
    g.fillRect(gx, gy2, 1 + depth * 2, 1);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 26; i++) {
    const gx = hash2(i, 41) * w;
    const t = hash2(i, 42);
    const gy2 = gy + 8 + t * (h - gy - 14);
    const depth = (gy2 - gy) / (h - gy);
    const hgt = 2 + Math.round(depth * 4);
    const dark = i % 3 === 0;
    g.fillStyle = dark ? 'rgba(28,46,24,.55)' : 'rgba(52,78,36,.5)';
    g.fillRect(gx, gy2 - hgt, 1, hgt);
    g.fillRect(gx + 1, gy2 - hgt + 1, 1, hgt - 1);
    g.fillStyle = hexA(a.glow, 0.22);
    g.fillRect(gx, gy2 - hgt, 1, 1);
    if (i % 7 === 0) {
      g.fillStyle = i % 2 ? '#ffe6a0' : '#ffb0c8';
      g.fillRect(gx + 2, gy2 - hgt, 2, 1);
      g.fillRect(gx + 2, gy2 - hgt - 1, 1, 1);
      g.fillStyle = '#fff8dc'; g.fillRect(gx + 2, gy2 - hgt, 1, 1);
    }
  }

  // fog
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const fx = ((time * (8 + i * 5) + i * 300) % (w + 400)) - 200;
    const fg = g.createRadialGradient(fx, gy + 30 + i * 14, 10, fx, gy + 30 + i * 14, 260);
    fg.addColorStop(0, hexA(a.glow, 0.035));
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fg; g.fillRect(fx - 260, gy - 80, 520, 260);
  }
  g.restore();

  // Foreground grass fringe adds a final layer of depth.
  g.fillStyle = 'rgba(0,0,0,.5)';
  for (let i = 0; i < 46; i++) {
    const gx = (i / 46) * w + Math.sin(time * 0.7 + i) * 2;
    const gh = 5 + hash2(i, 31) * 12;
    g.beginPath(); g.moveTo(gx, h); g.lineTo(gx + 2, h - gh); g.lineTo(gx + 4, h); g.closePath(); g.fill();
  }

  // vignette
  const vg = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.9);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
}

function shade(hex, amt) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r * (1 + amt))));
  g = Math.max(0, Math.min(255, Math.round(g * (1 + amt))));
  b = Math.max(0, Math.min(255, Math.round(b * (1 + amt))));
  return `rgb(${r},${g},${b})`;
}
