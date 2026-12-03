// battle-ui/menus.js — command, skill, item and target menus
import { Input, clamp } from '../util.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';
import { SKILLS, ITEMS, ELEMENTS } from '../data.js';
import { el, ic, clearCommand, finishMenu } from './shared.js';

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
