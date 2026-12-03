// art/scenes/fx.js — battle particles, slashes, numbers and screen shake
import { rand, randInt, hash2, clamp, makeCanvas } from '../../util.js';
import { hexA } from '../characters.js';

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
