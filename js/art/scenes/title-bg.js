// art/scenes/title-bg.js — title / ending storybook backdrop
import { hash2, makeCanvas } from '../../util.js';

// ---------------- Title / ending backdrop ----------------
// A warm, storybook sunrise: rolling fields, a little village and a lone
// swordsman. Drawn at low resolution and upscaled without smoothing so the
// whole backdrop keeps the same chunky 16-bit pixels as the world.
let titleBuf = null;
export function drawTitleBG(g, w, h, time, mode = 'title') {
  const dawn = mode === 'ending';
  const scale = 3;
  const bw = Math.max(1, Math.ceil(w / scale));
  const bh = Math.max(1, Math.ceil(h / scale));
  if (!titleBuf || titleBuf.c.width !== bw || titleBuf.c.height !== bh) {
    titleBuf = makeCanvas(bw, bh);
  }
  const b = titleBuf.g;
  b.imageSmoothingEnabled = false;
  const W = bw, H = bh;
  const px = (v) => Math.round(v);

  // ---------------- sky
  const sky = b.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, dawn ? '#3a4f86' : '#2f5a8a');
  sky.addColorStop(0.42, dawn ? '#8a7aa8' : '#7a9ac0');
  sky.addColorStop(0.7, dawn ? '#e8a078' : '#f2b06a');
  sky.addColorStop(1, dawn ? '#ffd8a0' : '#ffd88a');
  b.fillStyle = sky; b.fillRect(0, 0, W, H);

  // ---------------- sun and glow
  const sx = W * 0.70, sy = H * 0.30, sr = Math.max(7, Math.min(W, H) * 0.085);
  b.save(); b.globalCompositeOperation = 'lighter';
  const sg = b.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 5.5);
  sg.addColorStop(0, 'rgba(255,240,180,.55)');
  sg.addColorStop(0.35, 'rgba(255,205,120,.24)');
  sg.addColorStop(1, 'rgba(255,170,80,0)');
  b.fillStyle = sg; b.fillRect(sx - sr * 6, sy - sr * 6, sr * 12, sr * 12);
  b.restore();
  b.fillStyle = '#fff0b8';
  b.beginPath(); b.arc(px(sx), px(sy), sr, 0, Math.PI * 2); b.fill();
  b.fillStyle = '#ffe08a';
  b.beginPath(); b.arc(px(sx + sr * 0.25), px(sy + sr * 0.3), sr * 0.72, 0, Math.PI * 2); b.fill();

  // ---------------- soft clouds
  for (let i = 0; i < 5; i++) {
    const cw = 34 + i * 9;
    const cx = ((time * (2.2 + i * 1.1) + i * 95) % (W + cw * 3)) - cw * 1.5;
    const cy = H * (0.12 + i * 0.065);
    b.globalAlpha = 0.16 + (i % 2) * 0.05;
    b.fillStyle = i % 2 ? '#ffe8c0' : '#ffd8b0';
    b.beginPath();
    b.ellipse(px(cx), px(cy), cw, 4 + i, 0, 0, Math.PI * 2);
    b.ellipse(px(cx + cw * 0.55), px(cy + 2), cw * 0.62, 3 + i * 0.6, 0, 0, Math.PI * 2);
    b.ellipse(px(cx - cw * 0.5), px(cy + 1), cw * 0.45, 3, 0, 0, Math.PI * 2);
    b.fill();
  }
  b.globalAlpha = 1;

  // ---------------- far mountains
  const ridge = (offset, color, baseY, height, step) => {
    b.fillStyle = color; b.beginPath(); b.moveTo(-10, H);
    for (let x = -10; x <= W + 10; x += step) {
      const n = hash2(Math.floor(x / step) + offset, offset);
      b.lineTo(x, baseY - n * height);
    }
    b.lineTo(W + 10, H); b.closePath(); b.fill();
  };
  ridge(3, dawn ? 'rgba(96,82,112,.6)' : 'rgba(92,116,132,.55)', H * 0.64, H * 0.24, 26);
  ridge(11, dawn ? 'rgba(74,64,86,.7)' : 'rgba(66,92,96,.7)', H * 0.7, H * 0.18, 34);

  // ---------------- rolling hills
  const hill = (baseY, color, amp, phase) => {
    b.fillStyle = color; b.beginPath(); b.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) {
      const y = baseY + Math.sin(x * 0.022 + phase) * amp + Math.sin(x * 0.007 + phase * 2) * amp * 0.6;
      b.lineTo(x, y);
    }
    b.lineTo(W, H); b.closePath(); b.fill();
  };
  hill(H * 0.70, dawn ? '#6f8a58' : '#7aa85a', 5, 0.4);
  hill(H * 0.77, dawn ? '#5a7446' : '#5f8a44', 6, 2.1);
  hill(H * 0.86, dawn ? '#48603a' : '#4a7338', 5, 4.2);

  // ---------------- village on the right hill
  const vx = W * 0.40, vy = H * 0.74;
  const house = (x, y, hw, hh, roofC) => {
    const wallC = '#f2ddb4';
    b.fillStyle = '#2a1a14';
    b.fillRect(px(x - 1), px(y - 1), hw + 2, hh + 2);
    b.fillStyle = wallC; b.fillRect(px(x), px(y), hw, hh);
    b.fillStyle = '#d8b888'; b.fillRect(px(x), px(y + hh - 2), hw, 2);
    // roof
    b.fillStyle = '#2a1a14';
    b.beginPath();
    b.moveTo(px(x - 3), px(y));
    b.lineTo(px(x + hw / 2), px(y - hh * 0.75));
    b.lineTo(px(x + hw + 3), px(y));
    b.closePath(); b.fill();
    b.fillStyle = roofC;
    b.beginPath();
    b.moveTo(px(x - 1), px(y - 1));
    b.lineTo(px(x + hw / 2), px(y - hh * 0.68));
    b.lineTo(px(x + hw + 1), px(y - 1));
    b.closePath(); b.fill();
    // roof highlight
    b.fillStyle = 'rgba(255,220,150,.25)';
    b.fillRect(px(x + hw * 0.2), px(y - hh * 0.5), Math.max(2, hw * 0.35), 1);
    // chimney
    b.fillStyle = '#2a1a14'; b.fillRect(px(x + hw * 0.68), px(y - hh * 0.62), 3, 5);
    b.fillStyle = '#8a6c58'; b.fillRect(px(x + hw * 0.68), px(y - hh * 0.62), 2, 4);
    // door and warm windows
    b.fillStyle = '#6a4028'; b.fillRect(px(x + hw * 0.42), px(y + hh - 4), 3, 4);
    b.fillStyle = '#ffd27a'; b.fillRect(px(x + hw * 0.7), px(y + 2), 2, 2);
    b.fillStyle = '#fff2c0'; b.fillRect(px(x + hw * 0.7), px(y + 2), 1, 1);
    if (hw > 14) { b.fillStyle = '#ffd27a'; b.fillRect(px(x + hw * 0.18), px(y + 2), 2, 2); }
  };
  house(vx - 16, vy - 2, 14, 9, '#b34a3e');
  house(vx + 2, vy - 1, 17, 11, '#a84238');
  house(vx + 23, vy - 3, 12, 8, '#c05a42');
  house(vx + 38, vy, 14, 9, '#9a3a34');

  // village trees: clustered canopies, dark ink outline
  const tree = (x, y, r, c1, c2) => {
    b.fillStyle = '#2a1a14';
    b.fillRect(px(x - 1), px(y), 3, r + 2);
    const lobes = [[0, 0, r + 1.5], [-r * 0.55, r * 0.15, r * 0.75], [r * 0.55, r * 0.1, r * 0.72], [0, -r * 0.5, r * 0.7]];
    lobes.forEach(([ox, oy, rr]) => { b.beginPath(); b.arc(px(x + ox), px(y - 1 + oy), rr, 0, Math.PI * 2); b.fill(); });
    b.fillStyle = c1;
    lobes.forEach(([ox, oy, rr]) => { b.beginPath(); b.arc(px(x + ox), px(y - 1 + oy), rr - 1.4, 0, Math.PI * 2); b.fill(); });
    b.fillStyle = c2;
    b.beginPath(); b.arc(px(x - r * 0.35), px(y - 1 - r * 0.4), r * 0.48, 0, Math.PI * 2); b.fill();
    b.fillStyle = 'rgba(255,240,190,.4)';
    b.fillRect(px(x - r * 0.5), px(y - r * 0.8), 2, 2);
  };
    tree(vx + 56, vy + 2, 9, '#3f7a38', '#6aa84f');
  tree(vx + 72, vy + 4, 7, '#4a8a3e', '#7ab85a');

  // red barn on the left hillside
  const bx = W * 0.135, by = H * 0.76, bw2 = 26, bh2 = 14;
  b.fillStyle = '#2a1a14'; b.fillRect(px(bx - 1), px(by - 1), bw2 + 2, bh2 + 2);
  b.fillStyle = '#b8483a'; b.fillRect(px(bx), px(by), bw2, bh2);
  b.fillStyle = '#8e3328'; b.fillRect(px(bx), px(by + bh2 - 3), bw2, 3);
  b.fillStyle = 'rgba(255,210,150,.18)'; b.fillRect(px(bx), px(by), bw2, 1);
  // gambrel roof
  b.fillStyle = '#2a1a14';
  b.beginPath();
  b.moveTo(px(bx - 3), px(by));
  b.lineTo(px(bx + 4), px(by - 7));
  b.lineTo(px(bx + bw2 - 4), px(by - 7));
  b.lineTo(px(bx + bw2 + 3), px(by));
  b.closePath(); b.fill();
  b.fillStyle = '#8a3a34';
  b.beginPath();
  b.moveTo(px(bx - 1), px(by - 1));
  b.lineTo(px(bx + 5), px(by - 6));
  b.lineTo(px(bx + bw2 - 5), px(by - 6));
  b.lineTo(px(bx + bw2 + 1), px(by - 1));
  b.closePath(); b.fill();
  b.fillStyle = 'rgba(255,220,150,.22)';
  b.fillRect(px(bx + 4), px(by - 6), bw2 - 8, 1);
  // hayloft window and white-trimmed double door
  b.fillStyle = '#2a1a14'; b.fillRect(px(bx + bw2 / 2 - 3), px(by - 5), 6, 5);
  b.fillStyle = '#ffd27a'; b.fillRect(px(bx + bw2 / 2 - 2), px(by - 4), 4, 3);
  b.fillStyle = '#f0e0bc'; b.fillRect(px(bx + bw2 / 2 - 5), px(by + 3), 10, 11);
  b.fillStyle = '#6a4028'; b.fillRect(px(bx + bw2 / 2 - 4), px(by + 4), 8, 10);
  b.strokeStyle = '#f0e0bc'; b.lineWidth = 1;
  b.beginPath();
  b.moveTo(px(bx + bw2 / 2 - 4), px(by + 4)); b.lineTo(px(bx + bw2 / 2 + 4), px(by + 14));
  b.moveTo(px(bx + bw2 / 2 + 4), px(by + 4)); b.lineTo(px(bx + bw2 / 2 - 4), px(by + 14));
  b.stroke();
  // hay bale beside the door
  b.fillStyle = '#2a1a14'; b.fillRect(px(bx + 2), px(by + 9), 6, 5);
  b.fillStyle = '#e0b85a'; b.fillRect(px(bx + 3), px(by + 10), 4, 3);
  b.fillStyle = '#f2d27a'; b.fillRect(px(bx + 3), px(by + 10), 2, 1);

  // Wheat rows in the foreground, drawn before the path so the road stays clear.
  for (let row = 0; row < 3; row++) {
    const ry = H * 0.87 + row * 6;
    for (let i = 0; i < 16; i++) {
      const cx = (i / 16) * W + (row % 2) * 6;
      b.fillStyle = '#3e6a2e';
      b.fillRect(px(cx), px(ry), 1, 3);
      b.fillStyle = '#d8b85a';
      b.fillRect(px(cx), px(ry - 2), 2, 2);
      b.fillStyle = '#f2d27a';
      b.fillRect(px(cx), px(ry - 2), 1, 1);
    }
  }

  // ---------------- winding path and fields
  b.fillStyle = '#2a1a14';
  b.beginPath();
  b.moveTo(px(vx + 6), px(vy + 12));
  b.lineTo(px(vx + 10), px(vy + 12));
  b.lineTo(px(vx + 30), px(H));
  b.lineTo(px(vx - 6), px(H));
  b.closePath(); b.fill();
  b.fillStyle = '#d8b878';
  b.beginPath();
  b.moveTo(px(vx + 7), px(vy + 12));
  b.lineTo(px(vx + 9), px(vy + 12));
  b.lineTo(px(vx + 27), px(H));
  b.lineTo(px(vx - 3), px(H));
  b.closePath(); b.fill();
  b.fillStyle = 'rgba(255,240,190,.35)';
  for (let i = 0; i < 8; i++) {
    const t = i / 8;
    b.fillRect(px(vx + 7 + t * 17), px(vy + 14 + t * (H - vy - 14)), 2, 1);
  }

  // fence along the lower field, with a gap where the road passes through
  const gapL = px(vx - 9), gapR = px(vx + 33);
  b.fillStyle = '#2a1a14';
  for (let i = 0; i < 18; i++) {
    const fx = (i / 18) * W;
    if (fx > gapL - 4 && fx < gapR) continue;
    b.fillRect(px(fx), px(H * 0.905), 2, 8);
    b.fillStyle = '#6a4a2c';
    b.fillRect(px(fx), px(H * 0.905), 1, 8);
    b.fillStyle = '#2a1a14';
  }
  b.fillRect(0, px(H * 0.915), Math.max(0, gapL), 2);
  b.fillRect(gapR, px(H * 0.915), W - gapR, 2);
  b.fillRect(0, px(H * 0.94), Math.max(0, gapL), 2);
  b.fillRect(gapR, px(H * 0.94), W - gapR, 2);
  b.fillStyle = '#8a6440';
  b.fillRect(0, px(H * 0.915), Math.max(0, gapL), 1);
  b.fillRect(gapR, px(H * 0.915), W - gapR, 1);

  // ---------------- lone swordsman on the hill, watching the sunrise
  const hx = W * 0.30, hy = H * 0.975;
  const s = Math.max(0.44, Math.min(W, H) / 210);
  b.save();
  b.translate(px(hx), px(hy));
  b.scale(s, s);
  const cape = Math.sin(time * 1.4) * 2;
  // ground shadow
  b.fillStyle = 'rgba(16,10,8,.35)';
  b.beginPath(); b.ellipse(0, 0, 8, 2.2, 0, 0, Math.PI * 2); b.fill();
  // Kael's colours, with a dark ink silhouette so he reads at a glance.
  b.fillStyle = '#241a18';
  b.beginPath();
  b.moveTo(-4, -31);
  b.lineTo(-13 - cape, -8);
  b.lineTo(-2, -14);
  b.lineTo(4, -31);
  b.closePath(); b.fill();
  b.fillStyle = '#7e2f3e';
  b.beginPath();
  b.moveTo(-4, -30);
  b.lineTo(-11 - cape, -10);
  b.lineTo(-3, -15);
  b.lineTo(3, -30);
  b.closePath(); b.fill();
  b.fillStyle = '#5a2130';
  b.beginPath();
  b.moveTo(-4, -30);
  b.lineTo(-9 - cape, -13);
  b.lineTo(-3, -15);
  b.closePath(); b.fill();
  // body, belt and head
  b.fillStyle = '#241a18';
  b.fillRect(-5, -31, 10, 15);
  b.fillStyle = '#3d5f8a';
  b.fillRect(-4, -30, 8, 13);
  b.fillStyle = '#4f76a8';
  b.fillRect(-4, -30, 3, 10);
  b.fillStyle = '#e0b45e';
  b.fillRect(-4, -22, 8, 2);
  b.fillStyle = '#2a1a14';
  b.fillRect(-4, -39, 8, 8);
  b.fillStyle = '#f0c090';
  b.fillRect(-3, -38, 6, 6);
  b.fillStyle = '#5a3520';
  b.fillRect(-4, -39, 8, 3);
  b.fillRect(-4, -37, 1, 2);
  // legs
  b.fillStyle = '#241a18';
  b.fillRect(-5, -18, 4, 18);
  b.fillRect(2, -18, 4, 18);
  b.fillStyle = '#33313d';
  b.fillRect(-4, -18, 3, 14);
  b.fillRect(2, -18, 3, 14);
  b.fillStyle = '#1c1b24';
  b.fillRect(-5, -4, 4, 4);
  b.fillRect(2, -4, 4, 4);
  // arms
  b.fillStyle = '#3d5f8a';
  b.fillRect(-6, -31, 3, 10);
  b.fillRect(3, -32, 3, 9);
  // sword resting on the shoulder, catching the first light
  b.save();
  b.translate(4, -31);
  b.rotate(-0.62);
  b.fillStyle = '#241a18';
  b.fillRect(-2, -23, 4, 24);
  b.fillStyle = '#e8e4d8';
  b.fillRect(-1, -22, 2, 21);
  b.fillStyle = '#ffffff';
  b.fillRect(0, -22, 1, 20);
  b.fillStyle = '#e7c77b';
  b.fillRect(-4, -2, 8, 2);
  b.fillStyle = '#7a4a2e';
  b.fillRect(-1, 0, 2, 3);
  b.restore();
  // warm rim light from the right
  b.fillStyle = 'rgba(255,196,110,.55)';
  b.fillRect(3, -38, 1, 5);
  b.fillRect(4, -30, 1, 9);
  b.fillRect(5, -18, 1, 12);
  b.fillRect(-2, -33, 1, 3);
  b.fillRect(1, -14, 1, 2);
  b.restore();

  // ---------------- birds
  b.strokeStyle = 'rgba(48,36,44,.65)';
  b.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const bx = ((time * (5 + i) + i * 60) % (W + 40)) - 20;
    const by = H * (0.2 + i * 0.04) + Math.sin(time + i) * 2;
    b.beginPath();
    b.moveTo(px(bx - 4), px(by));
    b.lineTo(px(bx), px(by - 2));
    b.lineTo(px(bx + 4), px(by));
    b.stroke();
  }

  // ---------------- fireflies / warm motes
  b.save(); b.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const seed = i * 5.7;
    const fx = (hash2(i, 4) * W + Math.sin(time * 0.5 + seed) * 12);
    const fy = H * 0.55 + ((time * (5 + (i % 5) * 3) + hash2(i, 6) * H) % (H * 0.5));
    const a = 0.3 + Math.sin(time * 2.4 + seed) * 0.25;
    b.globalAlpha = Math.max(0.08, a);
    b.fillStyle = i % 3 === 0 ? '#ffe6a0' : '#ffb45a';
    const sz = i % 6 === 0 ? 2 : 1;
    b.fillRect(px(fx), px(fy), sz, sz);
  }
  b.restore();
  b.globalAlpha = 1;

  // ---------------- warm horizon haze + vignette
  b.save(); b.globalCompositeOperation = 'lighter';
  const hg = b.createRadialGradient(W * 0.58, H * 0.62, 6, W * 0.58, H * 0.62, W * 0.55);
  hg.addColorStop(0, 'rgba(255,200,120,.12)');
  hg.addColorStop(1, 'rgba(255,160,70,0)');
  b.fillStyle = hg; b.fillRect(0, 0, W, H);
  b.restore();

  const vg = b.createRadialGradient(W * 0.5, H * 0.48, H * 0.38, W * 0.5, H * 0.5, H * 1.05);
  vg.addColorStop(0, 'rgba(20,10,10,0)');
  vg.addColorStop(1, 'rgba(20,10,10,.52)');
  b.fillStyle = vg; b.fillRect(0, 0, W, H);

  // Slight darkening on the left keeps the gold logo readable over the sky.
  const left = b.createLinearGradient(0, 0, W * 0.54, 0);
  left.addColorStop(0, 'rgba(12,8,16,.40)');
  left.addColorStop(1, 'rgba(12,8,16,0)');
  b.fillStyle = left; b.fillRect(0, 0, W, H);

  g.imageSmoothingEnabled = false;
  g.drawImage(titleBuf.c, 0, 0, w, h);
}

export function drawVictoryGlow(g, w, h, time) {
  g.save(); g.globalCompositeOperation = 'lighter';
  const grd = g.createRadialGradient(w / 2, h * 0.5, 10, w / 2, h * 0.5, h * 0.7);
  grd.addColorStop(0, `rgba(255,220,140,${0.12 + Math.sin(time * 2) * 0.03})`);
  grd.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.restore();
}
