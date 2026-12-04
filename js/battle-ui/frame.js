// battle-ui/frame.js — canvas battle frame, sprites, auras and effects
import { clamp, rand, chance } from '../util.js';
import { ui } from '../ui.js';
import {
  drawBattleBG, drawEnemy, drawCharacter, FX,
  poseForAnim, isBlinking, hexA,
} from '../art.js';
import { layoutBattle } from './setup.js';

function drawCastAura(g, state, x, y, col, p, ringW) {
  const r = ringW + p * 26;
  g.save();
  g.globalCompositeOperation = 'lighter';
  const ag = g.createRadialGradient(x, y - 14, 2, x, y - 14, r);
  ag.addColorStop(0, hexA(col, 0.42 * p));
  ag.addColorStop(1, hexA(col, 0));
  g.fillStyle = ag;
  g.beginPath(); g.arc(x, y - 14, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = hexA(col, 0.55 * p); g.lineWidth = 2;
  g.beginPath(); g.ellipse(x, y, ringW + p * 14, ringW * 0.3 + p * 5, 0, 0, Math.PI * 2); g.stroke();
  const ang0 = state.time * 5;
  for (let k = 0; k < 6; k++) {
    const a = ang0 + k * (Math.PI / 3);
    const sx = x + Math.cos(a) * (ringW + 6 + p * 8);
    const sy = y + Math.sin(a) * (ringW * 0.32 + p * 3);
    g.fillStyle = hexA(col, 0.85 * p);
    g.fillRect(sx - 1.5, sy - 1.5, 3, 3);
  }
  g.restore();
}

function drawContactShadow(g, x, y, rx, alpha = 0.28) {
  g.save();
  g.fillStyle = `rgba(0,0,0,${alpha})`;
  g.beginPath();
  g.ellipse(x, y + 1, rx, rx * 0.24, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export function drawBattleFrame(state, now) {
  let dt = state.lastTime ? Math.min(0.05, (now - state.lastTime) / 1000) : 0.016;
  state.lastTime = now;
  const realDt = dt;
  // Hit-stop freezes the world for a few frames on impact, then resumes.
  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    dt = 0;
  }
  state.time += dt;
  if (state.introT > 0) state.introT = Math.max(0, state.introT - realDt);
  const g = state.ctx;
  const w = state.w = window.innerWidth;
  const h = state.h = window.innerHeight;
  if (!state.fx) state.fx = new FX();
  state.fx.update(dt);
  if (state.zoom > 0) state.zoom = Math.max(0, state.zoom - dt * 3.4);
  if (state.hurtT > 0) state.hurtT = Math.max(0, state.hurtT - dt);
  if (state.victoryT > 0) state.victoryT = Math.max(0, state.victoryT - realDt);
  const battleRoot = document.getElementById('battle-ui');
  if (battleRoot) battleRoot.classList.toggle('victory', state.victoryT > 0);
  layoutBattle(state);

  // ambient particles
  state.ambientTimer = (state.ambientTimer || 0) + dt;
  const rate = state.ambient === 'snow' ? 0.05 : state.ambient === 'embers' ? 0.08 : 0.18;
  while (state.ambientTimer > rate) {
    state.ambientTimer -= rate;
    if (state.ambient === 'snow') {
      state.fx.particles.push({ x: rand(0, w), y: -10, vx: rand(-12, 12), vy: rand(30, 70), life: 0, max: rand(4, 8), size: rand(1, 3), color: '#e8f4ff', gravity: 4, glow: false, drag: 1 });
    } else if (state.ambient === 'embers') {
      state.fx.particles.push({ x: rand(0, w), y: h * 0.9, vx: rand(-10, 10), vy: rand(-50, -20), life: 0, max: rand(1.5, 3.5), size: rand(1, 3), color: chance(0.5) ? '#ff9a4a' : '#ffd27a', gravity: -6, glow: true, drag: 0.99 });
    } else {
      state.fx.particles.push({ x: rand(0, w), y: rand(0, h), vx: rand(-6, 6), vy: rand(-6, 6), life: 0, max: rand(2, 5), size: rand(1, 2), color: '#c8d0e0', gravity: 0, glow: false, drag: 1 });
    }
  }

  // update actor animations
  const all = [...state.enemies, ...state.allies];
  for (const a of all) {
    if (a.flashT > 0) a.flashT = Math.max(0, a.flashT - dt);
    if (a.anim) {
      a.anim.t += dt;
      if (a.anim.t >= a.anim.dur) a.anim = null;
    }
    if (a.recoil) {
      a.recoil.t += dt;
      if (a.recoil.t >= a.recoil.dur) a.recoil = null;
    }
  }

  const shake = state.fx.offset();
  g.save();
  const zoom = 1 + (state.zoom || 0) * 0.035;
  if (zoom !== 1) {
    g.translate(w / 2, h * 0.56);
    g.scale(zoom, zoom);
    g.translate(-w / 2, -h * 0.56);
  }
  g.translate(shake.x, shake.y);
  drawBattleBG(g, w, h, state.bg, state.time);

  // party sprites
  const alive = state.allies.filter((m) => m.hp > 0);
  for (const m of alive) {
    let dx = 0, dy = 0, sx = 1, sy = 1, rot = 0;
    if (m.anim) {
      const p = Math.sin(clamp(m.anim.t / m.anim.dur, 0, 1) * Math.PI);
      dx = (m.anim.dx || 34) * p;
      dy = -6 * p;
      sx = 1 + 0.07 * p;
      sy = 1 - 0.06 * p;
      rot = ((m.anim.dx || 34) > 0 ? 1 : -1) * 0.025 * p;
    }
    let rx = 0;
    if (m.recoil) {
      const p = Math.sin(clamp(m.recoil.t / m.recoil.dur, 0, 1) * Math.PI);
      rx = m.recoil.dir * m.recoil.mag * p;
      sy = 1 + 0.05 * p;
      sx = 1 - 0.04 * p;
    }
    const bob = Math.sin(state.time * 2 + (m.id.length)) * 1.2;
    const pose = m.anim ? poseForAnim(m.anim) : null;
    const blink = !m.anim && isBlinking(state.time, m.id.length + 1);
    // Casting aura: element-coloured glow and a rune ring spreading at the feet.
    if (m.anim && m.anim.kind === 'cast') {
      const p = Math.sin(clamp(m.anim.t / m.anim.dur, 0, 1) * Math.PI);
      const col = m.anim.color || '#8ad8ff';
      drawCastAura(g, state, m.bx, m.by, col, p, 24);
      if (chance(0.55)) {
        state.fx.burst(m.bx + rand(-11, 11), m.by - 6, {
          count: 1, colors: [col, '#ffffff'], speedMin: 10, speedMax: 34,
          gravity: -46, glow: true, sizeMin: 1, sizeMax: 2.4, lifeMin: 0.25, lifeMax: 0.6,
        });
      }
    }
    // Victory hop: each member jumps on its own beat, squashing as it lands.
    if (state.victoryT > 0 && m.celebrate != null) {
      const t = 1.0 - state.victoryT;
      const hop = Math.max(0, Math.sin(t * 7 + m.celebrate * 7));
      dy -= hop * 16;
      sy += hop * 0.07;
      sx -= hop * 0.03;
    }
    // Dash afterimages sell the lunge toward the enemy.
    if (m.anim) {
      const base = m.anim.t / m.anim.dur;
      for (let k = 3; k >= 1; k--) {
        const pk = base - k * 0.05;
        if (pk < 0) continue;
        const pp = Math.sin(clamp(pk, 0, 1) * Math.PI);
        drawCharacter(g, m.sprite, m.bx + (m.anim.dx || 34) * pp, m.by + bob, 'right', 0, m.bs, { alpha: 0.08 * (4 - k), pose });
      }
      // Dust kicked up at the feet during the dash.
      if (chance(0.4)) {
        state.fx.burst(m.bx - 6, m.by, { count: 1, colors: ['#c9b98a', '#8a7a5a'], speedMin: 8, speedMax: 38, gravity: -8, sizeMin: 1, sizeMax: 2.4, lifeMin: 0.2, lifeMax: 0.45, glow: false });
      }
    }
    drawContactShadow(g, m.bx, m.by, m.bs * 6);
    drawCharacter(g, m.sprite, m.bx + dx + rx, m.by + bob + dy, 'right', 0, m.bs, { flash: m.flashT > 0, pose, blink, scaleX: sx, scaleY: sy, rot });
    if (state.current === m && state.phase === 'command') {
      g.fillStyle = 'rgba(231,199,123,.85)';
      const ay = m.by - 28 * m.bs - 18 + Math.sin(state.time * 4) * 3;
      g.beginPath(); g.moveTo(m.bx, ay); g.lineTo(m.bx - 7, ay - 9); g.lineTo(m.bx + 7, ay - 9); g.closePath(); g.fill();
    }
  }
  // dead allies
  for (const m of state.allies.filter((x) => x.hp <= 0)) {
    g.save(); g.globalAlpha = 0.28; g.translate(0, 10);
    drawCharacter(g, m.sprite, m.bx, m.by, 'right', 0, m.bs, { alpha: 0.7 });
    g.restore();
  }

  // enemies
  for (const e of state.enemies) {
    if (e.hp <= 0 && !e.deadDrawn) continue;
    let dx = 0, sx = 1, sy = 1, rot = 0;
    if (e.anim) {
      const p = Math.sin(clamp(e.anim.t / e.anim.dur, 0, 1) * Math.PI);
      dx = (e.anim.dx || -34) * p;
      sx = 1 + 0.06 * p;
      sy = 1 - 0.05 * p;
      rot = ((e.anim.dx || -34) < 0 ? -1 : 1) * 0.022 * p;
    }
    let rx = 0;
    if (e.recoil) {
      const p = Math.sin(clamp(e.recoil.t / e.recoil.dur, 0, 1) * Math.PI);
      rx = e.recoil.dir * e.recoil.mag * p;
      sy = 1 + 0.05 * p;
      sx = 1 - 0.04 * p;
    }
    const epose = e.anim ? poseForAnim(e.anim) : null;
    const eblink = !e.anim && isBlinking(state.time, (e.bobPhase || 0) + 2);
    // Subtle breathing when idle, so beasts never look frozen.
    if (!e.anim && e.hp > 0) sy *= 1 + Math.sin(state.time * 1.9 + (e.bobPhase || 0)) * 0.016;
    // Enemy spellcasters get the same elemental aura as the party.
    if (e.anim && e.anim.kind === 'cast' && e.hp > 0) {
      const p = Math.sin(clamp(e.anim.t / e.anim.dur, 0, 1) * Math.PI);
      drawCastAura(g, state, e.x, e.y, e.anim.color || '#b795e8', p, 30);
    }
    if (e.hp <= 0) {
      g.save(); g.globalAlpha = Math.max(0, 0.35 - (e.deadT || 0) * 0.1);
      drawEnemy(g, e.id, e.x, e.y + 8, e.scale, state.time, { alpha: 0.35, bob: false });
      g.restore();
      e.deadT = (e.deadT || 0) + dt;
      continue;
    }
    if (e.anim) {
      const base = e.anim.t / e.anim.dur;
      for (let k = 3; k >= 1; k--) {
        const pk = base - k * 0.05;
        if (pk < 0) continue;
        const pp = Math.sin(clamp(pk, 0, 1) * Math.PI);
        drawEnemy(g, e.id, e.x + (e.anim.dx || -34) * pp, e.y, e.scale, state.time, { alpha: 0.08 * (4 - k), bob: false, pose: epose });
      }
    }
    drawContactShadow(g, e.x, e.y, clamp(e.drawW * 0.3, 24, 96), 0.3);
    drawEnemy(g, e.id, e.x + dx + rx, e.y, e.scale, state.time, { flash: e.flashT > 0, phase: e.bobPhase, pose: epose, blink: eblink, scaleX: sx, scaleY: sy, rot });
    // HP bar — anchored to the sprite's real drawn height so it never floats.
    // Bosses already have the top strip, so skip the duplicate world-space bar.
    const bw = clamp((e.drawW || e.scale * 30) * 0.92, 50, 190);
    const bx = e.x - bw / 2, by = e.y - (e.drawH || e.scale * 48) - 18 - (e.labelLift || 0);
    if (!e.boss) {
      g.fillStyle = 'rgba(4,7,14,.8)';
      g.fillRect(bx - 2, by - 2, bw + 4, 14);
      g.fillStyle = '#3a1520'; g.fillRect(bx, by, bw, 6);
      const pct = clamp(e.hp / e.maxHp, 0, 1);
      const grd = g.createLinearGradient(bx, by, bx + bw, by);
      grd.addColorStop(0, '#8e2737'); grd.addColorStop(0.6, '#e35f72'); grd.addColorStop(1, '#ff9aa7');
      g.fillStyle = grd; g.fillRect(bx, by, bw * pct, 6);
      g.strokeStyle = 'rgba(231,199,123,.35)'; g.lineWidth = 1; g.strokeRect(bx + 0.5, by + 0.5, bw - 1, 5);
      g.font = '700 13px "VT323", monospace';
      g.textAlign = 'center'; g.textBaseline = 'bottom';
      g.fillStyle = 'rgba(8,8,14,.8)'; g.fillText(e.name, e.x + 1, by - 4);
      g.fillStyle = '#e8e0cc'; g.fillText(e.name, e.x, by - 5);
    }
    // target marker
    if (state.hoverTarget === e) {
      g.fillStyle = '#ffe6a3';
      const ay = by - 20 + Math.sin(state.time * 6) * 3;
      g.beginPath(); g.moveTo(e.x, ay + 10); g.lineTo(e.x - 8, ay); g.lineTo(e.x + 8, ay); g.closePath(); g.fill();
    }
  }
  // ally target marker
  if (state.hoverTarget && !state.hoverTarget.isEnemy) {
    const m = state.hoverTarget;
    g.strokeStyle = 'rgba(255,230,163,.9)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(m.bx, m.by, 30, 8, 0, 0, Math.PI * 2); g.stroke();
  }

  state.fx.draw(g);
  // Red edge pulse when a party member is struck.
  if (state.hurtT > 0) {
    const a = (state.hurtT / 0.4) * 0.5;
    const vg = g.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, h * 0.9);
    vg.addColorStop(0, 'rgba(150,20,34,0)');
    vg.addColorStop(1, `rgba(150,20,34,${a})`);
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
  }
  g.restore();

  // Victory banner: slides up and settles, then fades with the celebration.
  if (state.victoryT > 0) {
    const t = 1.0 - state.victoryT;
    const inT = clamp(t / 0.24, 0, 1);
    const outT = clamp((state.victoryT - 0.2) / 0.35, 0, 1);
    const a = Math.min(inT, outT);
    const ease = 1 - Math.pow(1 - inT, 3);
    g.save();
    g.globalAlpha = a;
    g.translate(w / 2, h * 0.26 - (1 - ease) * 26);
    const scale = 0.9 + ease * 0.1;
    g.scale(scale, scale);
    // Backing plate keeps the banner legible over any arena.
    const pw = Math.min(w * 0.78, 390), ph = 78;
    g.fillStyle = 'rgba(6,10,18,.74)';
    g.beginPath();
    if (g.roundRect) g.roundRect(-pw / 2, -ph / 2, pw, ph, 8); else g.rect(-pw / 2, -ph / 2, pw, ph);
    g.fill();
    g.strokeStyle = 'rgba(231,199,123,.45)'; g.lineWidth = 1;
    g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 42px "Press Start 2P", monospace';
    g.shadowColor = 'rgba(255,220,140,.6)'; g.shadowBlur = 16;
    g.lineWidth = 7; g.strokeStyle = 'rgba(8,10,18,.95)';
    g.strokeText('VITÓRIA', 0, 0);
    const bg = g.createLinearGradient(0, -22, 0, 22);
    bg.addColorStop(0, '#fffbe8'); bg.addColorStop(0.5, '#f0d48a'); bg.addColorStop(1, '#c99a48');
    g.fillStyle = bg; g.fillText('VITÓRIA', 0, 0);
    g.shadowBlur = 0;
    // Soft light sweep across the letters.
    const sweep = ((t * 0.9) % 1) * 2 - 0.5;
    const sx2 = sweep * w * 0.5;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a * 0.45;
    const lg = g.createLinearGradient(sx2 - 46, 0, sx2 + 46, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg;
    g.fillRect(sx2 - 46, -34, 92, 68);
    g.restore();
    g.restore();
  }

  // Cinematic battle intro: a dark wipe with a thin gold light sweep.
  if (state.introT > 0) {
    const t = clamp(state.introT / 0.6, 0, 1);
    g.fillStyle = `rgba(4,8,16,${t * 0.92})`;
    g.fillRect(0, 0, w, h);
    const sx = w * (1 - t);
    g.fillStyle = `rgba(231,199,123,${t * 0.5})`;
    g.fillRect(sx - 1, 0, 2, h);
  }
}
