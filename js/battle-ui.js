// battle-ui.js — battle DOM menus, HUD and canvas rendering
import { Input, wait, clamp, rand, randInt, chance } from './util.js';
import { audio } from './audio.js';
import { ui } from './ui.js';
import { drawBattleBG, drawEnemy, drawCharacter, getPortrait, getEnemyThumb, FX, enemySpriteMetrics, poseForAnim, isBlinking, hexA } from './art.js';
import { SKILLS, ITEMS, STATUS_INFO, ELEMENTS } from './data.js';

const el = (sel) => document.querySelector(sel);
// Crisp 16px line icons. The pixel font has no reliable glyphs for swords and
// flasks, so battle commands draw their own icons instead of relying on emoji.
const ICONS = {
  attack: '<path d="M8 1.4 9.5 3.5v4.1h-3V3.5z"/><path d="M4.6 7.6h6.8"/><path d="M8 7.8v4.6"/><path d="M6.6 13.6h2.8"/>',
  skill: '<path d="M8 1.8l1.5 4.1 4.1 1.5-4.1 1.5L8 13l-1.5-4.1L2.4 7.4l4.1-1.5z"/>',
  item: '<path d="M6 2.2h4M6.8 2.2v3.1L4 10.1a2.5 2.5 0 0 0 2.2 3.7h3.6a2.5 2.5 0 0 0 2.2-3.7L9.2 5.3V2.2"/><path d="M5.1 9.6h5.8"/>',
  defend: '<path d="M8 1.9l5 2v4c0 3-2.2 5.3-5 6.2-2.8-.9-5-3.2-5-6.2v-4z"/><path d="M8 5.4v5"/>',
  flee: '<path d="M9 3H3.6v10H9"/><path d="M6.8 8h7"/><path d="m10.8 5 3 3-3 3"/>',
  sword: '<path d="M8 1.4 9.5 3.5v4.1h-3V3.5z"/><path d="M4.6 7.6h6.8"/><path d="M8 7.8v4.6"/><path d="M6.6 13.6h2.8"/>',
  buff: '<path d="M8 13V3"/><path d="m3.6 7.4 4.4-4.4 4.4 4.4"/>',
};
const ic = (name) => `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true">${ICONS[name] || ICONS.skill}</svg>`;
const elem = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
// Empty the command panel as soon as an action is locked in, so the spell
// animation and its aura are not hidden behind a stale menu.
function clearCommand(state) {
  const root = state.ui.command;
  if (!root) return;
  root.classList.remove('with-party');
  root.innerHTML = '';
}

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

// ---------------- Menus ----------------
function finishMenu(handler, resolve, value) {
  // Resolve only once and always remove this menu's keyboard handler.
  // In nested menus (item -> ally target), stale handlers could advance
  // or cancel the wrong action on the next key press.
  if (handler.__battleMenuFinished) return;
  handler.__battleMenuFinished = true;
  Input.pop(handler);
  resolve(value);
}

export function commandMenu(state, actor) {
  return new Promise((resolve) => {
    const root = state.ui.command;
    // FireRed-style command strip: four big actions in a 2x2 grid plus a
    // full-width escape row. Each action has its own colour and icon so the
    // choice is readable at a glance, without number keys or a confirmation
    // button repeating the click.
    const items = [
      { label: 'Atacar', icon: 'attack', sub: 'Golpe com a arma', value: 'attack', cls: 'attack' },
      { label: 'Habilidade', icon: 'skill', sub: 'Técnica especial', value: 'skill', cls: 'skill' },
      { label: 'Item', icon: 'item', sub: 'Usar da mochila', value: 'item', cls: 'item' },
      { label: 'Defender', icon: 'defend', sub: 'Reduzir o dano', value: 'defend', cls: 'defend' },
      { label: 'Fugir', icon: 'flee', sub: state.canFlee ? 'Escapar da batalha' : 'Fuga bloqueada', value: 'flee', cls: 'flee', disabled: !state.canFlee },
    ];
    root.classList.add('with-party');
    root.innerHTML = `<div class="cmd-head">
        <span class="cmd-who">${actor.name.toUpperCase()}<em>Nv ${actor.level}</em></span>
        <span class="cmd-prompt">Escolha a ação</span>
      </div>
      <div class="cmd-grid" id="cmd-grid"></div>`;
    const grid = el('#cmd-grid');
    let sel = 0;
    // Only toggle classes; rebuilding on hover would destroy the hovered node.
    const paint = () => {
      grid.querySelectorAll('.cmd-btn').forEach((b, i) => b.classList.toggle('sel', i === sel));
    };
    grid.innerHTML = items.map((it, i) => `<button class="cmd-btn cmd-${it.cls} ${i === sel ? 'sel' : ''}" data-i="${i}" ${it.disabled ? 'disabled' : ''}>
        <span class="cmd-icon">${ic(it.icon)}</span>
        <span class="cmd-text"><b>${it.label}</b><small>${it.sub}</small></span>
      </button>`).join('');
    const choose = (i) => {
      if (!items[i] || items[i].disabled) return;
      audio.sfx('confirm');
      root.classList.remove('with-party');
      root.innerHTML = '';
      finishMenu(handler, resolve, items[i].value);
    };
    grid.querySelectorAll('.cmd-btn').forEach((b, i) => {
      b.addEventListener('mouseenter', () => {
        if (items[i].disabled || sel === i) return;
        sel = i; paint(); audio.sfx('cursor');
      });
      b.addEventListener('click', () => choose(i));
    });
    const canFlee = !items[4].disabled;
    // Real 2x2 navigation: left/right stay on the row, down reaches the escape
    // row, up climbs back, and the escape row wraps up to the first action.
    const move = (a) => {
      const before = sel;
      if (a === 'left') { if (sel < 4 && sel % 2 === 1) sel -= 1; }
      else if (a === 'right') { if (sel < 4 && sel % 2 === 0) sel += 1; }
      else if (a === 'up') { if (sel === 4) sel = 2; else if (sel >= 2 && sel < 4) sel -= 2; }
      else if (a === 'down') {
        if (sel < 2) sel += 2;
        else if (sel < 4) sel = canFlee ? 4 : sel - 2;
        else sel = 0;
      }
      if (sel !== before) { paint(); audio.sfx('cursor'); }
    };
    const handler = (a) => {
      if (a === 'left' || a === 'right' || a === 'up' || a === 'down') { move(a); return true; }
      if (a === 'confirm') { choose(sel); return true; }
      if (a === 'cancel') { return true; }
      return true;
    };
    Input.push(handler);
    paint();
  });
}

export function skillMenu(state, actor) {
  return new Promise((resolve) => {
    const root = state.ui.command;
    const skills = actor.skills.map((sid) => ({ sid, sk: SKILLS[sid] })).filter((s) => s.sk);
    root.innerHTML = `<div class="cmd-head">
        <span class="cmd-who">${actor.name.toUpperCase()}<em>Nv ${actor.level}</em></span>
        <span class="cmd-mp">MP <b>${actor.mp}</b>/${actor.maxMp}</span>
      </div>
      <div class="skill-list" id="skill-list"></div>
      <div class="cmd-desc" id="cmd-desc"></div>
      <div class="cmd-footer"><button class="cmd-back" id="cmd-back">↩ Voltar</button></div>`;
    const list = el('#skill-list');
    const desc = el('#cmd-desc');
    let sel = 0;
    const paint = () => {
      list.querySelectorAll('.skill-row').forEach((row, i) => row.classList.toggle('sel', i === sel));
      const cur = skills[sel];
      desc.innerHTML = cur ? `<b>${cur.sk.name}</b> — ${cur.sk.desc}` : 'Retornar às ações.';
    };
    const elemColor = (el) => (ELEMENTS[el] && ELEMENTS[el].color) || '#e8e0cc';
    list.innerHTML = skills.map((s, i) => {
      const affordable = actor.mp >= s.sk.cost;
      return `<div class="skill-row ${i === sel ? 'sel' : ''} ${affordable ? '' : 'disabled'}" data-i="${i}" style="--c:${elemColor(s.sk.element)}">
        <span class="skill-icon">${ic(s.sk.kind === 'mag' ? 'skill' : s.sk.kind === 'buff' ? 'buff' : 'sword')}</span>
        <span class="skill-name">${s.sk.name}</span>
        <span class="cost">${s.sk.cost} MP</span>
      </div>`;
    }).join('');
    const back = () => { audio.sfx('cancel'); finishMenu(handler, resolve, null); };
    const choose = (i) => {
      if (i >= skills.length) { back(); return; }
      if (actor.mp < skills[i].sk.cost) { audio.sfx('cancel'); ui.toast('MP insuficiente.', 'red', '✦'); return; }
      audio.sfx('confirm');
      clearCommand(state);
      finishMenu(handler, resolve, skills[i].sid);
    };
    list.querySelectorAll('.skill-row').forEach((row, i) => {
      row.addEventListener('mouseenter', () => {
        if (sel === i) return;
        sel = i; paint(); audio.sfx('cursor');
      });
      row.addEventListener('click', () => choose(i));
    });
    el('#cmd-back').addEventListener('click', back);
    const handler = (a) => {
      if (a === 'up') { sel = (sel - 1 + skills.length) % skills.length; paint(); audio.sfx('cursor'); return true; }
      if (a === 'down') { sel = (sel + 1) % skills.length; paint(); audio.sfx('cursor'); return true; }
      if (a === 'confirm') { choose(sel); return true; }
      if (a === 'cancel') { back(); return true; }
      return true;
    };
    Input.push(handler);
    paint();
  });
}

export function itemMenu(state, game) {
  return new Promise((resolve) => {
    const root = state.ui.command;
    const ids = Object.keys(game.inventory).filter((id) => ITEMS[id] && !ITEMS[id].key && game.inventory[id] > 0);
    root.innerHTML = `<div class="cmd-head">
        <span class="cmd-who">MOCHILA</span>
        <span class="cmd-prompt">${ids.length} ${ids.length === 1 ? 'item' : 'itens'}</span>
      </div>
      <div class="skill-list" id="item-list"></div>
      <div class="cmd-desc" id="cmd-desc"></div>
      <div class="cmd-footer"><button class="cmd-back" id="cmd-back">↩ Voltar</button></div>`;
    const list = el('#item-list');
    const desc = el('#cmd-desc');
    let sel = 0;
    const paint = () => {
      list.querySelectorAll('.skill-row').forEach((row, i) => row.classList.toggle('sel', i === sel));
      const cur = ids[sel];
      desc.innerHTML = cur ? `<b>${ITEMS[cur].name}</b> — ${ITEMS[cur].desc}` : 'Retornar às ações.';
    };
    const back = () => { audio.sfx('cancel'); finishMenu(handler, resolve, null); };
    list.innerHTML = ids.length
      ? ids.map((id, i) => `<div class="skill-row ${i === sel ? 'sel' : ''}" data-i="${i}">
          <span class="skill-icon">${ITEMS[id].icon || '◈'}</span>
          <span class="skill-name">${ITEMS[id].name}</span>
          <span class="cost">x${game.inventory[id]}</span>
        </div>`).join('')
      : `<div class="skill-row disabled"><span class="skill-icon">◈</span><span class="skill-name">Mochila vazia</span></div>`;
    const choose = (i) => {
      if (!ids.length || i >= ids.length) return;
      audio.sfx('confirm');
      clearCommand(state);
      finishMenu(handler, resolve, ids[i]);
    };
    list.querySelectorAll('.skill-row').forEach((row, i) => {
      row.addEventListener('mouseenter', () => {
        if (sel === i) return;
        sel = i; paint(); audio.sfx('cursor');
      });
      row.addEventListener('click', () => choose(i));
    });
    el('#cmd-back').addEventListener('click', back);
    const handler = (a) => {
      if (!ids.length) { if (a === 'cancel' || a === 'confirm') back(); return true; }
      if (a === 'up') { sel = (sel - 1 + ids.length) % ids.length; paint(); audio.sfx('cursor'); return true; }
      if (a === 'down') { sel = (sel + 1) % ids.length; paint(); audio.sfx('cursor'); return true; }
      if (a === 'confirm') { choose(sel); return true; }
      if (a === 'cancel') { back(); return true; }
      return true;
    };
    Input.push(handler);
    paint();
  });
}

export function targetMenu(state, opts = {}) {
  const side = opts.side || 'enemy';
  const pool = side === 'enemy' ? state.enemies : state.allies;
  const list = pool.filter((a) => opts.onlyDead ? a.hp <= 0 : opts.allowDead ? true : a.hp > 0);
  return new Promise((resolve) => {
    const layer = state.ui.target;
    if (!list.length) { resolve(null); return; }
    let sel = 0;
    const cleanup = () => { state.hoverTarget = null; layer.innerHTML = ''; };
    layer.innerHTML = `<div class="target-layer">
      <div class="target-head">
        <span class="target-title">${side === 'enemy' ? 'Escolha um alvo' : 'Escolha um aliado'}</span>
        <button class="target-back" id="target-back">↩ Voltar</button>
      </div>
      <div class="target-cards">${list.map((a, i) => `
        <button class="target-card ${i === sel ? 'sel' : ''}" data-i="${i}">
          <div class="tc-name">${a.name}</div>
          <div class="tc-sub">${side === 'enemy' ? (a.hp > 0 ? 'Vivo' : 'Caído') : `${a.hp}/${a.maxHp} HP`}</div>
          ${side === 'enemy' ? `<div class="bar hp"><i style="width:${clamp(a.hp / a.maxHp, 0, 1) * 100}%"></i></div>` : ''}
        </button>`).join('')}</div>
    </div>`;
    const cards = layer.querySelectorAll('.target-card');
    const paint = () => {
      cards.forEach((b, i) => b.classList.toggle('sel', i === sel));
      state.hoverTarget = list[sel] || null;
    };
    const choose = (i) => {
      if (!list[i]) return;
      if (side === 'enemy' && list[i].hp <= 0) { audio.sfx('cancel'); return; }
      audio.sfx('confirm');
      cleanup();
      finishMenu(handler, resolve, list[i]);
    };
    const back = () => { audio.sfx('cancel'); cleanup(); finishMenu(handler, resolve, null); };
    cards.forEach((b, i) => {
      b.addEventListener('mouseenter', () => {
        if (sel === i) return;
        sel = i; paint(); audio.sfx('cursor');
      });
      b.addEventListener('click', () => choose(i));
    });
    el('#target-back').addEventListener('click', back);
    const handler = (a) => {
      if (a === 'left' || a === 'up') { sel = (sel - 1 + list.length) % list.length; paint(); audio.sfx('cursor'); return true; }
      if (a === 'right' || a === 'down') { sel = (sel + 1) % list.length; paint(); audio.sfx('cursor'); return true; }
      if (a === 'confirm') { choose(sel); return true; }
      if (a === 'cancel') { back(); return true; }
      return true;
    };
    Input.push(handler);
    paint();
  });
}

// ---------------- Rendering ----------------
// Element-coloured casting aura: soft body glow, a spreading rune ring at the
// feet and six sparks orbiting the circle.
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
