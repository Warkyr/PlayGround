// art/scenes.js — title backdrop, battle arenas, particles
import { rand, randInt, hash2, clamp, makeCanvas } from '../util.js';
import { hexA } from './characters.js';

// ---------------- Effects ----------------
export class FX {
  constructor() {
    this.particles = [];
    this.numbers = [];
    this.slashes = [];
    this.strikes = [];
    this.projectiles = [];
    this.rings = [];
    this.flash = null;
    this.shakeT = 0;
    this.shakeDur = 1;
    this.shakeMag = 0;
  }
  clear() {
    this.particles.length = 0; this.numbers.length = 0; this.slashes.length = 0;
    this.strikes.length = 0; this.projectiles.length = 0; this.rings.length = 0;
    this.flash = null; this.shakeT = 0;
  }

  burst(x, y, opts = {}) {
    const n = opts.count ?? 16;
    const colors = opts.colors || [opts.color || '#ffcf7a'];
    for (let i = 0; i < n; i++) {
      const a = opts.angle != null ? opts.angle + rand(-opts.spread ?? -0.8, opts.spread ?? 0.8) : rand(0, Math.PI * 2);
      const sp = rand(opts.speedMin ?? 30, opts.speedMax ?? 140);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opts.lift || 0),
        life: 0, max: rand(opts.lifeMin ?? 0.3, opts.lifeMax ?? 0.8),
        size: rand(opts.sizeMin ?? 2, opts.sizeMax ?? 5),
        color: colors[randInt(0, colors.length - 1)],
        gravity: opts.gravity ?? 90,
        glow: opts.glow ?? true,
        drag: opts.drag ?? 0.9,
        angle: a,
        streak: !!opts.streak,
        len: rand(opts.lenMin ?? 6, opts.lenMax ?? 16),
      });
    }
  }

  // Layered shockwave + radial sparks for a landed blow.
  impact(x, y, opts = {}) {
    const color = opts.color || '#ffe6a0';
    const crit = !!opts.crit;
    this.shock(x, y, { r0: 4, r1: crit ? 118 : 82, color, width: crit ? 5 : 3, max: 0.42 });
    this.burst(x, y, {
      count: crit ? 26 : 15,
      colors: [color, '#ffffff'],
      speedMin: 70,
      speedMax: crit ? 280 : 190,
      gravity: 60,
      glow: true,
      streak: true,
      lenMin: 8,
      lenMax: crit ? 26 : 18,
    });
  }

  // Concentric expanding rings.
  shock(x, y, opts = {}) {
    const color = opts.color || '#fff3cf';
    const base = opts.r1 ?? 80;
    for (let i = 0; i < 3; i++) {
      this.rings.push({
        x, y,
        r0: opts.r0 ?? 4,
        r1: base * (1 - i * 0.2),
        life: 0,
        max: (opts.max ?? 0.5) + i * 0.05,
        color: i === 0 ? '#ffffff' : color,
        width: Math.max(1, (opts.width ?? 3) - i),
      });
    }
  }

  number(x, y, text, opts = {}) {
    this.numbers.push({
      x, y, text, life: 0, max: opts.life ?? 0.95,
      color: opts.color || '#fff3cf', size: opts.size || 26,
      vy: opts.vy ?? -54, crit: !!opts.crit, sub: opts.sub || null,
    });
  }

  slash(x, y, angle, opts = {}) {
    this.slashes.push({
      x, y, angle, len: opts.len || 90, life: 0, max: opts.max || 0.32,
      color: opts.color || '#fff6d8', width: opts.width || 4,
    });
  }

  // A multi-arc weapon strike: a bright core arc plus a coloured bloom.
  strike(x, y, opts = {}) {
    this.strikes.push({
      x, y, angle: opts.angle || 0, len: opts.len || 120,
      color: opts.color || '#fff6d8', life: 0, max: opts.max || 0.38,
    });
  }

  // A magic bolt that travels from caster to target with a fading trail.
  projectile(x0, y0, x1, y1, opts = {}) {
    this.projectiles.push({
      x0, y0, x1, y1, life: 0, max: opts.max || 0.24,
      color: opts.color || '#8ad8ff', size: opts.size || 7, arc: opts.arc ?? 22,
      kind: opts.kind || null,
    });
  }

  ring(x, y, opts = {}) {
    this.rings.push({
      x, y, r0: opts.r0 ?? 6, r1: opts.r1 ?? 70, life: 0, max: opts.max ?? 0.5,
      color: opts.color || '#ffcf7a', width: opts.width || 3,
    });
  }

  flashScreen(color = '#fff', alpha = 0.6, dur = 0.25) {
    this.flash = { color, alpha, life: 0, max: dur };
  }

  shake(mag = 8, dur = 0.35) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeT = Math.max(this.shakeT, dur);
    this.shakeDur = Math.max(this.shakeDur, dur);
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.max) { this.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      n.life += dt;
      n.y += n.vy * dt;
      n.vy *= Math.pow(0.94, dt * 60);
      if (n.life >= n.max) this.numbers.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i]; s.life += dt;
      if (s.life >= s.max) this.slashes.splice(i, 1);
    }
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i]; s.life += dt;
      if (s.life >= s.max) this.strikes.splice(i, 1);
    }
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]; p.life += dt;
      if (p.life >= p.max) this.projectiles.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.life += dt;
      if (r.life >= r.max) this.rings.splice(i, 1);
    }
    if (this.flash) { this.flash.life += dt; if (this.flash.life >= this.flash.max) this.flash = null; }
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
  }

  offset() {
    if (this.shakeT <= 0) return { x: 0, y: 0 };
    const k = this.shakeT / this.shakeDur;
    const m = this.shakeMag * k;
    return { x: rand(-m, m), y: rand(-m, m) };
  }

  draw(g) {
    g.save();
    for (const p of this.particles) {
      const t = 1 - p.life / p.max;
      g.globalAlpha = Math.min(1, t * 1.5);
      if (p.glow) g.globalCompositeOperation = 'lighter';
      const s = Math.max(1, p.size * (0.4 + t * 0.6));
      if (p.streak) {
        const l = (p.len || 10) * (0.4 + t * 0.6);
        g.strokeStyle = p.color;
        g.lineWidth = Math.max(1, s * 0.7);
        g.beginPath();
        g.moveTo(p.x - Math.cos(p.angle || 0) * l, p.y - Math.sin(p.angle || 0) * l);
        g.lineTo(p.x, p.y);
        g.stroke();
      }
      g.fillStyle = p.color;
      g.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      if (p.glow) g.globalCompositeOperation = 'source-over';
    }
    for (const s of this.slashes) {
      const t = s.life / s.max;
      const a = Math.sin(t * Math.PI);
      g.save();
      g.translate(s.x, s.y); g.rotate(s.angle);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = a;
      g.strokeStyle = s.color; g.lineWidth = s.width;
      g.beginPath(); g.arc(0, 0, s.len * 0.5, -0.9, 0.9); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1, s.width * 0.35);
      g.beginPath(); g.arc(0, 0, s.len * 0.5, -0.8, 0.8); g.stroke();
      g.restore();
    }
    // Weapon strikes: three crossing arcs that swell and fade together.
    for (const s of this.strikes) {
      const t = clamp(s.life / s.max, 0, 1);
      const a = Math.sin(t * Math.PI);
      g.save();
      g.translate(s.x, s.y);
      g.globalCompositeOperation = 'lighter';
      const arcs = [[-0.62, 1], [0.62, -1], [0, 1]];
      for (const [ang, dir] of arcs) {
        g.save();
        g.rotate(s.angle + ang);
        g.strokeStyle = s.color;
        g.lineWidth = 10 * (1 - t * 0.5);
        g.globalAlpha = a * 0.3;
        g.beginPath(); g.arc(0, 0, s.len * 0.44, -1.05 * dir, 1.05 * dir, dir < 0); g.stroke();
        g.strokeStyle = '#ffffff';
        g.lineWidth = 4.5 * (1 - t * 0.5);
        g.globalAlpha = a;
        g.beginPath(); g.arc(0, 0, s.len * 0.44, -1.0 * dir, 1.0 * dir, dir < 0); g.stroke();
        g.restore();
      }
      g.restore();
    }
    // Magic bolts with a short comet trail and element-specific silhouettes.
    for (const p of this.projectiles) {
      const t = clamp(p.life / p.max, 0, 1);
      const x = p.x0 + (p.x1 - p.x0) * t;
      const y = p.y0 + (p.y1 - p.y0) * t - Math.sin(t * Math.PI) * p.arc;
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let k = 1; k <= 5; k++) {
        const tt = Math.max(0, t - k * 0.04);
        const tx = p.x0 + (p.x1 - p.x0) * tt;
        const ty = p.y0 + (p.y1 - p.y0) * tt - Math.sin(tt * Math.PI) * p.arc;
        g.globalAlpha = (1 - k / 6) * 0.45;
        g.fillStyle = p.color;
        g.beginPath(); g.arc(tx, ty, p.size * (1 - k / 7), 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      if (p.kind === 'ice') {
        g.translate(x, y); g.rotate(t * 7);
        g.fillStyle = p.color;
        g.beginPath(); g.moveTo(0, -p.size * 1.5); g.lineTo(p.size * 0.7, 0); g.lineTo(0, p.size * 1.5); g.lineTo(-p.size * 0.7, 0); g.closePath(); g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.moveTo(0, -p.size * 0.8); g.lineTo(p.size * 0.35, 0); g.lineTo(0, p.size * 0.8); g.lineTo(-p.size * 0.35, 0); g.closePath(); g.fill();
      } else if (p.kind === 'fire') {
        const flick = 1 + Math.sin(t * 46) * 0.12;
        g.fillStyle = p.color;
        g.beginPath(); g.arc(x, y, p.size * 1.15 * flick, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffd27a';
        g.beginPath(); g.arc(x, y, p.size * 0.7 * flick, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(x, y, p.size * 0.34, 0, Math.PI * 2); g.fill();
      } else if (p.kind === 'holy') {
        g.strokeStyle = '#fff8e0'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, y - p.size * 2.2); g.lineTo(x, y + p.size * 2.2); g.stroke();
        g.beginPath(); g.moveTo(x - p.size * 1.3, y); g.lineTo(x + p.size * 1.3, y); g.stroke();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(x, y, p.size * 0.8, 0, Math.PI * 2); g.fill();
      } else if (p.kind === 'dark') {
        g.fillStyle = '#2a1840';
        g.beginPath(); g.arc(x, y, p.size * 1.25, 0, Math.PI * 2); g.fill();
        g.strokeStyle = p.color; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, p.size * 1.5, t * 9, t * 9 + 2.1); g.stroke();
        g.fillStyle = p.color;
        g.beginPath(); g.arc(x, y, p.size * 0.55, 0, Math.PI * 2); g.fill();
      } else {
        g.fillStyle = p.color;
        g.beginPath(); g.arc(x, y, p.size, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(x, y, p.size * 0.45, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    for (const r of this.rings) {
      const t = r.life / r.max;
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - t) * 0.85;
      g.strokeStyle = r.color; g.lineWidth = r.width * (1 - t * 0.6);
      g.beginPath(); g.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * t, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
    for (const n of this.numbers) {
      const t = n.life / n.max;
      const pop = t < 0.18 ? 0.6 + (t / 0.18) * 0.55 : 1.1 - (t - 0.18) * 0.12;
      g.save();
      g.globalAlpha = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
      g.translate(n.x, n.y);
      g.scale(pop, pop);
      g.font = `700 ${n.size}px "VT323", monospace`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.strokeStyle = 'rgba(8,8,14,.85)';
      g.strokeText(n.text, 0, 0);
      g.fillStyle = n.color; g.fillText(n.text, 0, 0);
      if (n.crit) {
        g.font = `700 ${Math.max(10, n.size * 0.45)}px "Press Start 2P", monospace`;
        g.fillStyle = '#ffb84a'; g.strokeStyle = 'rgba(8,8,14,.8)'; g.lineWidth = 4;
        g.strokeText('CRÍTICO', 0, -n.size * 0.95);
        g.fillText('CRÍTICO', 0, -n.size * 0.95);
      }
      g.restore();
    }
    if (this.flash) {
      const t = this.flash.life / this.flash.max;
      g.save(); g.globalAlpha = this.flash.alpha * (1 - t);
      g.fillStyle = this.flash.color; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
      g.restore();
    }
    g.restore();
  }
}

// ---------------- Battle backgrounds ----------------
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
  const gy = h * 0.68;
  const gg = g.createLinearGradient(0, gy, 0, h);
  gg.addColorStop(0, a.ground);
  gg.addColorStop(1, shade(a.ground, -0.4));
  g.fillStyle = gg; g.fillRect(0, gy, w, h - gy);
  // Sunlit lip where the meadow meets the treeline.
  g.fillStyle = hexA(a.glow, 0.14);
  g.fillRect(0, gy, w, 2);
  g.fillStyle = 'rgba(20,30,16,.25)';
  g.fillRect(0, gy + 2, w, 1);
  // arena ellipse
  g.fillStyle = 'rgba(0,0,0,.18)';
  g.beginPath(); g.ellipse(w * 0.52, gy + 14, w * 0.42, 22, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = hexA(a.glow, 0.12); g.lineWidth = 1;
  g.beginPath(); g.ellipse(w * 0.52, gy + 12, w * 0.38, 16, 0, 0, Math.PI * 2); g.stroke();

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
