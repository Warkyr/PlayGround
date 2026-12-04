// battle-ui/overlay.js — 2D HUD, numbers and effects drawn over the 3D arena
// Keeping this layer in canvas means HP plates and hit numbers stay razor sharp
// while the fight itself is rendered by WebGL underneath.
import { clamp } from '../util.js';
import { FX } from '../art/scenes/fx.js';
import { layoutBattle } from './setup.js';

export function drawBattleOverlay(state, now) {
  let dt = state.lastTime ? Math.min(0.05, (now - state.lastTime) / 1000) : 0.016;
  state.lastTime = now;
  const realDt = dt;
  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - dt);
    dt = 0;
  }
  state.time += dt;
  if (state.introT > 0) state.introT = Math.max(0, state.introT - realDt);
  if (state.zoom > 0) state.zoom = Math.max(0, state.zoom - dt * 3.4);
  if (state.hurtT > 0) state.hurtT = Math.max(0, state.hurtT - dt);
  if (state.victoryT > 0) state.victoryT = Math.max(0, state.victoryT - realDt);

  const w = state.w = window.innerWidth;
  const h = state.h = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const g = state.ctx;
  if (!g) return realDt;
  if (!state.fx) state.fx = new FX();
  state.fx.update(dt);
  const battleRoot = document.getElementById('battle-ui');
  if (battleRoot) battleRoot.classList.toggle('victory', state.victoryT > 0);

  layoutBattle(state);

  // Keep actor presentation timers advancing even though their bodies are 3D.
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

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);

  const shake = state.fx.offset();
  g.save();
  g.translate(shake.x, shake.y);

  // Enemy HP plates and names.
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const bw = clamp((e.drawW || e.scale * 30) * 0.92, 50, 190);
    const cx = Number.isFinite(e.screenCenterX) ? e.screenCenterX : e.x;
    const anchorY = Number.isFinite(e.screenTopY) ? e.screenTopY : e.y - (e.drawH || e.scale * 48) - 18;
    const bx = cx - bw / 2;
    const by = anchorY - (e.labelLift || 0);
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
      g.fillStyle = 'rgba(8,8,14,.8)'; g.fillText(e.name, cx + 1, by - 4);
      g.fillStyle = '#e8e0cc'; g.fillText(e.name, cx, by - 5);
    }
    if (state.hoverTarget === e) {
      g.fillStyle = '#ffe6a3';
      const ay = by - 20 + Math.sin(state.time * 6) * 3;
      g.beginPath(); g.moveTo(cx, ay + 10); g.lineTo(cx - 8, ay); g.lineTo(cx + 8, ay); g.closePath(); g.fill();
    }
  }

  if (state.hoverTarget && !state.hoverTarget.isEnemy) {
    const m = state.hoverTarget;
    g.strokeStyle = 'rgba(255,230,163,.9)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(m.bx, m.by, 30, 8, 0, 0, Math.PI * 2); g.stroke();
  }

  state.fx.draw(g);
  g.restore();

  if (state.hurtT > 0) {
    const a = (state.hurtT / 0.4) * 0.5;
    const vg = g.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, h * 0.9);
    vg.addColorStop(0, 'rgba(150,20,34,0)');
    vg.addColorStop(1, `rgba(150,20,34,${a})`);
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
  }

  drawVictory(g, state, w, h);

  if (state.introT > 0) {
    const t = clamp(state.introT / 0.6, 0, 1);
    g.fillStyle = `rgba(4,8,16,${t * 0.92})`;
    g.fillRect(0, 0, w, h);
    const sx = w * (1 - t);
    g.fillStyle = `rgba(231,199,123,${t * 0.5})`;
    g.fillRect(sx - 1, 0, 2, h);
  }

  return realDt;
}

function drawVictory(g, state, w, h) {
  if (!(state.victoryT > 0)) return;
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
