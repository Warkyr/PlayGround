// battle-ui/setup.js — battle DOM shell, layout, HUD and actor helpers
import { clamp } from '../util.js';
import { ui } from '../ui.js';
import { getPortrait, getEnemyThumb, enemySpriteMetrics } from '../art.js';
import { STATUS_INFO, ELEMENTS } from '../data.js';
import { el } from './shared.js';

export function setupBattleUI(state) {
  const root = el('#battle-ui');
  root.classList.remove('hidden');
  root.innerHTML = `
    <div class="battle-log" id="battle-log"></div>
    <div class="turn-order" id="turn-order"></div>
    <div class="boss-hud hidden" id="boss-hud">
      <div class="bh-top"><span id="boss-name"></span><span id="boss-hp"></span></div>
      <div class="bar boss"><i id="boss-fill"></i></div>
    </div>
    <div class="battle-party" id="battle-party"></div>
    <div class="battle-left" id="battle-left">
      <div class="battle-cast" id="battle-cast"></div>
      <div class="battle-command" id="battle-command"></div>
    </div>
    <div id="battle-target-layer"></div>`;
  state.ui = {
    root,
    log: el('#battle-log'),
    order: el('#turn-order'),
    party: el('#battle-party'),
    cast: el('#battle-cast'),
    command: el('#battle-command'),
    target: el('#battle-target-layer'),
    boss: el('#boss-hud'),
    bossName: el('#boss-name'),
    bossHp: el('#boss-hp'),
    bossFill: el('#boss-fill'),
  };
  ui.showHUD(false);
  ui.setTouchVisible(false);
  ui.hideDialogue();
  state.log = [];
  state.logMsgs = [];
  syncHUD(state);
}

export function teardownBattleUI() {
  const root = el('#battle-ui');
  root.classList.add('hidden');
  root.innerHTML = '';
  ui.showHUD(true);
}

export function logMsg(state, text) {
  state.logMsgs.push(text);
  if (state.logMsgs.length > 3) state.logMsgs.shift();
  const box = state.ui.log;
  box.innerHTML = state.logMsgs.map((m, i) => `<p${i === state.logMsgs.length - 1 ? ' class="last"' : ''}>${m}</p>`).join('');
}

export function layoutBattle(state) {
  const w = state.w || window.innerWidth;
  const h = state.h || window.innerHeight;
  const compact = w < 780;
  const portrait = h > w * 1.15;
  const n = state.enemies.length;
  // Enemy ground line sits farther back than the party, but never so high that
  // sprites collide with the battle log / turn order.
  const groundY = portrait ? h * 0.36 : compact ? h * 0.48 : h * 0.56;
  const topLimit = portrait ? 112 : compact ? 88 : 108;
  const x0 = portrait ? w * 0.36 : compact ? w * 0.54 : w * 0.52;
  const x1 = portrait ? w * 0.96 : w * 0.92;

  // 1) Choose a target height in screen terms (bosses slightly larger).
  // 2) Fit the whole group into the available width, shrinking if necessary.
  // 3) Anchor every enemy at a shared ground line so they feel grounded.
  const metrics = state.enemies.map((e) => enemySpriteMetrics(e.id));
  const gap = n > 1 ? Math.min(26, (x1 - x0) * 0.045) : 0;
  state.enemies.forEach((e, i) => {
    const boss = !!e.boss;
    const targetH = clamp(
      h * (boss ? (portrait ? 0.24 : 0.28) : (portrait ? 0.17 : 0.24)),
      compact ? 56 : 80,
      boss ? 250 : 185,
    );
    const maxH = groundY - topLimit;
    const height = Math.max(40, Math.min(targetH, maxH));
    e.scale = height / metrics[i].h;
  });
  let totalW = 0;
  state.enemies.forEach((e, i) => {
    e.drawW = metrics[i].w * e.scale;
    e.drawH = metrics[i].h * e.scale;
    totalW += e.drawW + (i ? gap : 0);
  });
  const availW = x1 - x0;
  if (totalW > availW && totalW > 0) {
    const shrink = availW / totalW;
    state.enemies.forEach((e, i) => {
      e.scale *= shrink;
      e.drawW *= shrink;
      e.drawH *= shrink;
    });
    totalW = availW;
  }
  let cursor = (x0 + x1) / 2 - totalW / 2;
  state.enemies.forEach((e, i) => {
    e.x = cursor + e.drawW / 2;
    cursor += e.drawW + gap;
    e.y = groundY + (n > 1 && !portrait ? (i % 2) * h * 0.012 : 0);
    // Alternate the HP/name plate height in groups so long names do not
    // overlap when several enemies share the same ground line.
    e.labelLift = n > 1 ? (i % 2) * (compact ? 13 : 17) : 0;
  });

  // Position the whole roster, including fallen allies: revive effects and
  // floating numbers need a valid anchor before syncHUD repaints the living.
  const px0 = compact ? w * 0.13 : w * 0.2;
  const px1 = compact ? w * 0.43 : w * 0.43;
  const py = compact ? h * 0.52 : h * 0.67;
  const roster = state.allies;
  roster.forEach((m, i) => {
    m.bx = roster.length === 1 ? (px0 + px1) / 2 : px0 + (px1 - px0) * (i / (roster.length - 1));
    m.by = py + (i % 2) * (compact ? 8 : 14);
    m.bs = compact ? 4.2 : 5.4;
  });
}

// Pixel-art busts of the main characters, shown in the bottom-left above the
// command text. The member whose turn it is gets a gold frame.
function renderCast(state) {
  const cast = state.ui.cast;
  if (!cast) return;
  cast.innerHTML = state.allies.map((m) => `
    <div class="cast-member ${state.current === m ? 'active' : ''} ${m.hp <= 0 ? 'dead' : ''}" title="${m.name}">
      <canvas width="48" height="48" data-castface="${m.id}"></canvas>
      <span>${m.name}</span>
    </div>`).join('');
  state.allies.forEach((m) => {
    const cv = cast.querySelector(`[data-castface="${m.id}"]`);
    if (cv) { const cg = cv.getContext('2d'); cg.imageSmoothingEnabled = false; cg.drawImage(getPortrait(m.sprite, 48), 0, 0); }
  });
}

export function syncHUD(state) {
  if (!state.ui) return;
  layoutBattle(state);
  renderCast(state);
  const party = state.ui.party;
  party.innerHTML = state.allies.map((m) => `
    <div class="battle-unit ${state.current === m ? 'active' : ''} ${m.hp <= 0 ? 'dead' : ''}" data-ally="${m.id}">
      <div class="bu-face"><canvas width="48" height="48" data-face="${m.id}"></canvas></div>
      <div>
        <div class="bu-name">${m.name}<span>Nv ${m.level}</span></div>
        <div class="bu-bars">
          <div class="bar hp ${m.hp / m.maxHp <= 0.25 ? 'low' : m.hp / m.maxHp <= 0.5 ? 'warn' : ''}"><i style="width:${clamp(m.hp / m.maxHp, 0, 1) * 100}%"></i></div>
          <div class="bar mp"><i style="width:${clamp(m.mp / m.maxMp, 0, 1) * 100}%"></i></div>
        </div>
        <div class="bu-status">${statusPips(m)}</div>
      </div>
    </div>`).join('');
  state.allies.forEach((m) => {
    const cv = party.querySelector(`[data-face="${m.id}"]`);
    if (cv) { const cg = cv.getContext('2d'); cg.imageSmoothingEnabled = false; cg.drawImage(getPortrait(m.sprite, 48), 0, 0); }
  });
  // turn order
  const order = state.order || [];
  const start = state.turnIndex || 0;
  const upcoming = [];
  for (let i = 0; i < order.length && upcoming.length < 6; i++) {
    const a = order[(start + i) % order.length];
    if (a.hp > 0) upcoming.push(a);
  }
  state.ui.order.innerHTML = upcoming.map((a, i) => {
    const isEnemy = a.isEnemy;
    return `<div class="turn-chip ${isEnemy ? 'enemy' : ''} ${i === 0 ? 'now' : ''}" title="${a.name}">
      <canvas width="32" height="32" data-turn="${i}"></canvas><span>${(a.name || '?').split(' ')[0].slice(0, 5)}</span>
    </div>`;
  }).join('');
  upcoming.forEach((a, i) => {
    const cv = state.ui.order.querySelector(`[data-turn="${i}"]`);
    if (!cv) return;
    const g = cv.getContext('2d');
    if (a.isEnemy) g.drawImage(getEnemyThumb(a.id, 32), 0, 0);
    else { g.imageSmoothingEnabled = false; g.drawImage(getPortrait(a.sprite, 32), 0, 0); }
  });
  // boss bar
  const boss = state.enemies.find((e) => e.boss && e.hp > 0);
  if (boss) {
    state.ui.boss.classList.remove('hidden');
    state.ui.bossName.textContent = boss.name;
    state.ui.bossHp.textContent = `${Math.max(0, boss.hp)} / ${boss.maxHp}`;
    state.ui.bossFill.style.width = `${clamp(boss.hp / boss.maxHp, 0, 1) * 100}%`;
  } else {
    state.ui.boss.classList.add('hidden');
  }
}

export function statusPips(actor) {
  const pips = [];
  for (const [id, st] of Object.entries(actor.status || {})) {
    if (st.turns > 0) {
      const inf = STATUS_INFO[id];
      if (inf) pips.push(`<span class="status-pip" title="${inf.name}">${inf.icon}</span>`);
    }
  }
  for (const b of actor.buffs || []) {
    if (b.turns > 0) {
      const key = b.stat === 'atk' ? (b.mult >= 1 ? 'atkUp' : 'atkDown')
        : b.stat === 'regen' ? 'regen' : 'defUp';
      const inf = STATUS_INFO[key];
      pips.push(`<span class="status-pip" title="${inf.name}">${inf.icon}</span>`);
    }
  }
  return pips.join('');
}

export function battleActorPos(actor) {
  if (actor.isEnemy) {
    const h = actor.drawH || actor.scale * 48;
    return { x: actor.x, y: actor.y - h * 0.55, h };
  }
  return { x: actor.bx, y: actor.by - actor.bs * 14, h: actor.bs * 28 };
}

export function elementColor(element) {
  return ELEMENTS[element]?.color || '#fff3cf';
}
