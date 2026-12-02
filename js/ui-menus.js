// ui-menus.js — pause menu, inventory, shop
import { Input, clamp } from './util.js';
import { audio } from './audio.js';
import { ui } from './ui.js';
import {
  CHAPTERS, ITEMS, SKILLS, STATUS_INFO, WEAPONS, CLASSES, STAT_KEYS, STAT_LABELS, POINT_VALUE,
  weaponBonusText, weaponRequirementText, equipWeapon, canEquip, skillListFor,
  allocateStat, respecMember, maxOutMember,
  getMap, getQuestTarget,
} from './data.js';
import { drawMinimap } from './minimap.js';
import { drawWorldMap, WORLD_RATIO } from './worldmap.js';

// Keeps the chart fitted while the window (or a phone) changes orientation
// with the pause menu open. One observer at a time.
let worldFitObserver = null;

const bar = (cls, pct) => `<div class="bar ${cls}"><i style="width:${clamp(pct, 0, 1) * 100}%"></i></div>`;

function statusHTML(game) {
  return `<div class="stat-grid">${game.party.map((m, mi) => {
    const wpn = WEAPONS[m.weapon];
    const cls = CLASSES[m.classId] || CLASSES.warrior;
    const points = m.points || 0;
    const canAlloc = points > 0;
    const spent = STAT_KEYS.reduce((n, k) => n + (m.alloc?.[k] || 0), 0);
    const attr = (stat) => {
      const bonus = m.alloc?.[stat] || 0;
      const value = stat === 'hp' ? m.maxHp : stat === 'mp' ? m.maxMp : m[stat];
      return `<div class="stat-attr${canAlloc ? ' stat-alloc' : ''}" data-alloc data-mi="${mi}" data-stat="${stat}" title="${canAlloc ? `Investir 1 ponto: +${POINT_VALUE[stat]} ${STAT_LABELS[stat]}` : STAT_LABELS[stat]}">
        ${STAT_LABELS[stat]}<b>${value}${bonus ? `<span class="alloc-bonus">+${bonus}</span>` : ''}</b>${canAlloc ? '<i class="stat-plus">+</i>' : ''}
      </div>`;
    };
    const skillTags = skillListFor(m).map(([sid, lv]) => {
      const unlocked = m.level >= lv || m.skills.includes(sid);
      return `<span class="skill-tag ${unlocked ? '' : 'locked'}" title="Desbloqueia no nível ${lv}">${SKILLS[sid]?.name || sid}${unlocked ? '' : ` · Nv ${lv}`}</span>`;
    }).join('');
    return `<div class="stat-card">
      <div class="sc-head">
        <div>
          <div class="sc-name">${m.name}</div>
          <div class="sc-role"><span class="sc-class" style="--cls:${cls.color}">${cls.icon} ${cls.name}</span> · ${m.role}</div>
        </div>
        <div class="sc-lvl">Nv ${m.level}</div>
      </div>
      <div class="sc-points ${canAlloc ? 'has' : ''}">
        ${canAlloc ? `<b>${points}</b> ponto${points > 1 ? 's' : ''} para distribuir` : 'Pontos distribuídos'}
      </div>
      <div class="stat-bars">
        <div class="stat-line"><span>HP</span>${bar('hp', m.hp / m.maxHp)}<b>${m.hp}/${m.maxHp}</b></div>
        <div class="stat-line"><span>MP</span>${bar('mp', m.mp / m.maxMp)}<b>${m.mp}/${m.maxMp}</b></div>
      </div>
      <div class="stat-attrs">${STAT_KEYS.map(attr).join('')}</div>
      <div class="sc-weapon">
        <span>${wpn ? `${wpn.icon} ${wpn.name}` : 'Sem arma'}</span>
        <b>${weaponBonusText(wpn)}</b>
      </div>
      ${wpn ? `<div class="sc-weapon-req">${weaponRequirementText(wpn)}</div>` : ''}
      <div class="sc-skills">${skillTags}</div>
      ${spent ? `<div class="respec-row clickable" data-respec="${mi}">↺ Redistribuir ${spent} ponto${spent > 1 ? 's' : ''}</div>` : ''}
    </div>`;
  }).join('')}</div>`;
}

function itemsHTML(game) {
  const consumables = Object.keys(game.inventory).filter((id) => ITEMS[id] && !ITEMS[id].key && game.inventory[id] > 0);
  const keys = Object.keys(game.inventory).filter((id) => ITEMS[id]?.key && game.inventory[id] > 0);
  if (!consumables.length && !keys.length) return '<div class="key-note">A mochila está vazia. O vento também estava.</div>';
  let html = '<div class="item-list">';
  for (const id of consumables) {
    const it = ITEMS[id];
    html += `<div class="item-row clickable" data-item="${id}">
      <div class="item-ico">${it.icon || '◈'}</div>
      <div class="item-name">${it.name}<small>${it.desc}</small></div>
      <div class="item-qty">x${game.inventory[id]}</div>
      <div class="item-use">Usar</div>
    </div>`;
  }
  if (keys.length) {
    html += `<div style="margin:14px 0 6px;font-family:var(--pixel);font-size:7px;color:var(--gold);letter-spacing:1px">ITENS DE HISTÓRIA</div>`;
    for (const id of keys) {
      const it = ITEMS[id];
      html += `<div class="item-row">
        <div class="item-ico">${it.icon || '✦'}</div>
        <div class="item-name">${it.name}<small>${it.desc}</small></div>
        <div class="item-qty">—</div>
      </div>`;
    }
  }
  html += '</div>';
  return html;
}

function journalHTML(game) {
  const missions = Array.isArray(game.journal)
    ? game.journal.filter((mission) => mission && typeof mission.text === 'string').map((mission) => ({ ...mission, active: false }))
    : [];
  const currentText = game.quest || '';
  let currentIndex = -1;
  for (let i = missions.length - 1; i >= 0; i--) {
    if (missions[i].text === currentText) { currentIndex = i; break; }
  }
  if (currentText && currentIndex < 0) {
    missions.push({ chapter: CHAPTERS[game.chapter]?.n || 'I', text: currentText, active: true });
    currentIndex = missions.length - 1;
  }
  if (currentIndex >= 0) missions[currentIndex].active = true;

  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const renderMission = (mission) => `
    <div class="journal-item ${mission.active ? 'active' : ''}">
      <span class="j-ch">${escapeHTML(mission.chapter)}${mission.active ? ' · EM ANDAMENTO' : ' · CONCLUÍDO'}</span>
      ${escapeHTML(mission.text)}
    </div>`;
  const active = missions.filter((mission) => mission.active);
  const completed = missions.filter((mission) => !mission.active);
  return `<section class="journal-section">
      <h4>Em andamento</h4>
      <div class="journal-list">${active.length ? active.map(renderMission).join('') : '<div class="key-note">Nenhuma missão em andamento.</div>'}</div>
    </section>
    <section class="journal-section">
      <h4>Concluídas</h4>
      <div class="journal-list">${completed.length ? completed.map(renderMission).join('') : '<div class="key-note">Nenhuma missão concluída ainda.</div>'}</div>
    </section>`;
}

function mapHTML(game) {
  const map = getMap(game.mapId);
  const target = getQuestTarget(game.quest);
  const targetHere = target && target.map === map.id;
  const destination = target ? getMap(target.map) : null;
  const hint = !target
    ? 'Sem destino marcado. Explore a área para encontrar o próximo passo.'
    : targetHere
      ? `Objetivo nesta área: ${target.label}.`
      : `Siga para ${destination?.name || target.map}. O marcador dourado no mapa-múndi aponta o caminho.`;
  return `
    <div class="worldmap-layout">
      <div class="worldmap-wrap">
        <canvas id="world-map" aria-label="Mapa-múndi de Valdoria"></canvas>
      </div>
      <aside class="worldmap-side">
        <div class="quest-banner">
          <span class="qb-kicker">Missão principal</span>
          <b>${game.quest}</b>
        </div>
        <div class="areamap">
          <span class="areamap-label">Área atual</span>
          <canvas id="pause-minimap" aria-label="Minimapa de ${map.name}"></canvas>
          <span class="areamap-name">${map.name}</span>
        </div>
        <div class="minimap-legend world-legend">
          <span><i class="mm-you"></i>Você</span>
          <span><i class="mm-goal"></i>Objetivo</span>
          <span><i class="mm-route"></i>Rota</span>
          <span><i class="mm-exit"></i>Saída</span>
        </div>
        <p class="minimap-hint">${hint}</p>
      </aside>
    </div>`;
}

export async function pauseMenu(game, actions = {}) {
  const content = document.createElement('div');
  content.className = 'screen pause-screen';
  const chapter = CHAPTERS[game.chapter] || CHAPTERS[0];
  const chapterTitle = `Capítulo ${chapter.n} · ${chapter.title}`;
  content.innerHTML = `
    <div class="screen-head">
      <div class="screen-head-main">
        <div class="screen-title">Diário de Jornada</div>
        <div class="screen-chapter">${chapterTitle}</div>
      </div>
      <div style="display:flex;align-items:center;gap:12px">
        <span style="font-size:16px;color:var(--muted)">${game.playTimeLabel || ''}</span>
        <button class="screen-close">Fechar</button>
      </div>
    </div>
    <div class="pause-layout">
      <nav class="pause-nav">
        <button class="pnav-btn" data-tab="status"><span class="ico">◈</span>Status</button>
        <button class="pnav-btn" data-tab="map"><span class="ico">◉</span>Mundo</button>
        <button class="pnav-btn" data-tab="items"><span class="ico">✦</span>Itens</button>
        <button class="pnav-btn" data-tab="journal"><span class="ico">✧</span>Diário</button>
        <button class="pnav-btn" data-tab="save"><span class="ico">⚿</span>Salvar</button>
        <button class="pnav-btn" data-tab="system"><span class="ico">⚙</span>Sistema</button>
      </nav>
      <div class="pause-content" id="pause-content"></div>
    </div>
    <div style="padding:8px 16px 12px;font-size:14px;color:var(--muted);border-top:1px solid rgba(231,199,123,.12)">
      ↑↓ navegar · ←→ trocar aba · Enter selecionar · Esc voltar
    </div>`;
  ui.openScreen(content, { dim: true });
  audio.sfx('confirm');

  const tabs = ['status', 'map', 'items', 'journal', 'save', 'system'];
  let tabIndex = 0;
  let navIndex = 0;
  let contentIndex = 0;
  let focus = 'nav';
  const navBtns = [...content.querySelectorAll('.pnav-btn')];
  const contentEl = content.querySelector('#pause-content');
  let contentActions = [];

  const renderNav = () => {
    navBtns.forEach((b, i) => {
      b.classList.toggle('sel', i === navIndex && focus === 'nav');
      b.style.outline = (i === navIndex && focus === 'content') ? '1px solid rgba(231,199,123,.28)' : '';
    });
  };

  // Repaint selection in place. Rebuilding the list on mouseenter detached the
  // row under the pointer and could swallow the click that followed.
  const focusableRows = () => [...contentEl.querySelectorAll('.item-row.clickable, .stat-attr.stat-alloc, .respec-row.clickable')];
  const paintContentSelection = () => {
    const rows = focusableRows();
    rows.forEach((row, i) => row.classList.toggle('sel', focus === 'content' && i === contentIndex));
    renderNav();
  };

  // Keep the keyboard selection on screen when the panel is scrollable (short
  // landscape phones, small windows).
  const scrollContentSelection = () => {
    focusableRows()[contentIndex]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const useItem = async (id) => {
    const it = ITEMS[id];
    if (!it || it.key) { ui.toast('Um item de história. Não pode ser usado aqui.', '', '✦'); return; }
    if (!game.inventory[id]) return;
    // Bombs and smoke bombs only have a battle effect. Consuming them from the
    // pause menu used to silently waste the item, so explain and keep it.
    if (!it.heal && !it.mp && !it.cure && !it.full) {
      ui.toast('Este item só pode ser usado em batalha.', '', it.icon || '◈');
      return;
    }
    let target = null;
    if (it.target === 'ally') {
      const options = game.party.map((m) => ({ label: `${m.name}  (${m.hp}/${m.maxHp} HP)`, value: m.id }));
      const pick = await ui.choice('Usar em quem?', options);
      if (pick == null) return;
      target = game.party.find((m) => m.id === pick);
    }
    if (!target) return;
    if (it.heal) {
      if (target.hp >= target.maxHp) { ui.toast(`${target.name} já está com HP cheio.`, '', '♥'); return; }
      target.hp = Math.min(target.maxHp, target.hp + it.heal);
      ui.toast(`${target.name} recuperou ${it.heal} de HP.`, 'gold', '♥');
    }
    if (it.mp) {
      if (target.mp >= target.maxMp) { ui.toast(`${target.name} já está com MP cheio.`, '', '✦'); return; }
      target.mp = Math.min(target.maxMp, target.mp + it.mp);
      ui.toast(`${target.name} recuperou ${it.mp} de MP.`, 'gold', '✦');
    }
    if (it.cure) {
      if (!Object.keys(target.status || {}).length) { ui.toast(`${target.name} não precisa de antídoto.`, '', '✚'); return; }
      target.status = {};
      ui.toast(`${target.name} foi curado.`, 'gold', '✚');
    }
    if (it.full) {
      target.hp = target.maxHp; target.mp = target.maxMp; target.status = {};
      ui.toast(`${target.name} foi completamente restaurado.`, 'gold', '◈');
    }
    game.inventory[id]--;
    if (game.inventory[id] <= 0) delete game.inventory[id];
    audio.sfx('heal');
    ui.updateHUD(game);
    contentIndex = 0;
    renderContent();
  };

  const renderContent = () => {
    if (worldFitObserver) { worldFitObserver.disconnect(); worldFitObserver = null; }
    contentActions = [];
    const tab = tabs[tabIndex];
    contentEl.classList.toggle('map-tab', tab === 'map');
    navBtns.forEach((b, i) => b.classList.toggle('sel', i === tabIndex && focus === 'nav'));
    if (tab === 'status') {
      contentEl.innerHTML = statusHTML(game);
      const doAlloc = (mi, stat) => {
        const m = game.party[mi];
        if (!m || (m.points || 0) <= 0) return;
        if (!allocateStat(m, stat)) return;
        audio.sfx('confirm');
        ui.updateHUD(game);
        contentIndex = 0;
        renderContent();
      };
      const doRespec = (mi) => {
        const m = game.party[mi];
        if (!m) return;
        const n = respecMember(m);
        if (!n) return;
        audio.sfx('confirm');
        ui.toast(`${m.name}: ${n} ponto${n > 1 ? 's' : ''} devolvido${n > 1 ? 's' : ''}.`, 'gold', '↺');
        ui.updateHUD(game);
        contentIndex = 0;
        renderContent();
      };
      // Point allocation is click/tap driven, but the chips are also part of
      // the content focus order so keyboard/controller players can spend
      // points without a mouse.
      contentEl.querySelectorAll('.stat-attr.stat-alloc[data-alloc], [data-respec]').forEach((el) => {
        if (el.hasAttribute('data-alloc')) {
          const mi = Number(el.dataset.mi);
          const stat = el.dataset.stat;
          el.addEventListener('click', () => doAlloc(mi, stat));
          contentActions.push({ type: 'alloc', mi, stat });
        } else {
          const mi = Number(el.dataset.respec);
          el.addEventListener('click', () => doRespec(mi));
          contentActions.push({ type: 'respec', mi });
        }
      });
      const rows = focusableRows();
      rows.forEach((row, i) => row.classList.toggle('sel', focus === 'content' && i === contentIndex));
    } else if (tab === 'map') {
      contentEl.innerHTML = mapHTML(game);
      const map = getMap(game.mapId);
      const target = getQuestTarget(game.quest);
      const livePlayer = typeof actions.player === 'function' ? actions.player() : actions.player;
      drawMinimap(contentEl.querySelector('#pause-minimap'), map, {
        game,
        player: livePlayer,
        target,
      });
      const world = contentEl.querySelector('#world-map');
      drawWorldMap(world, { game, target });
      // Fit the chart into the space left by the side panel, preserving the
      // 800x360 ratio. Reading the wrap after innerHTML forces layout, so
      // clientWidth/Height are already final.
      const wrap = contentEl.querySelector('.worldmap-wrap');
      if (wrap && world) {
        const fit = () => {
          const availW = Math.max(160, wrap.clientWidth - 12);
          const availH = Math.max(120, wrap.clientHeight - 12);
          const w = Math.min(availW, availH * WORLD_RATIO);
          world.style.width = `${Math.floor(w)}px`;
          world.style.height = `${Math.floor(w / WORLD_RATIO)}px`;
        };
        fit();
        if (typeof ResizeObserver !== 'undefined') {
          worldFitObserver = new ResizeObserver(fit);
          worldFitObserver.observe(wrap);
        }
      }
    } else if (tab === 'items') {
      contentEl.innerHTML = itemsHTML(game);
      const rows = [...contentEl.querySelectorAll('.item-row.clickable')];
      rows.forEach((row, i) => {
        row.classList.toggle('sel', focus === 'content' && i === contentIndex);
        row.addEventListener('mousemove', () => {
          if (focus === 'content' && contentIndex === i) return;
          contentIndex = i; focus = 'content'; paintContentSelection();
        });
        row.addEventListener('click', () => { contentIndex = i; focus = 'content'; useItem(row.dataset.item); });
        contentActions.push({ type: 'item', id: row.dataset.item });
      });
      if (focus === 'content' && !rows.length) focus = 'nav';
    } else if (tab === 'journal') {
      contentEl.innerHTML = `<h3>Diário</h3>${journalHTML(game)}`;
    } else if (tab === 'save') {
      contentEl.innerHTML = `<h3>Salvar progresso</h3>
        <p style="font-size:18px;color:var(--muted);line-height:1.2">Grave sua jornada no capítulo atual. O progresso fica guardado neste navegador.</p>
        <div class="item-row clickable" id="save-row" style="margin-top:14px">
          <div class="item-ico">⚿</div>
          <div class="item-name">Salvar agora<small>${game.mapName || ''} · ${game.playTimeLabel || ''}</small></div>
          <div class="item-qty">${game.gold} ◈</div>
          <div class="item-use">Gravar</div>
        </div>`;
      const row = contentEl.querySelector('#save-row');
      row.classList.toggle('sel', focus === 'content');
      row.addEventListener('mousemove', () => {
        if (focus === 'content') return;
        focus = 'content'; contentIndex = 0; paintContentSelection();
      });
      row.addEventListener('click', doSave);
      contentActions.push({ type: 'save' });
    } else if (tab === 'system') {
      const infGold = !!game.dev?.infiniteGold;
      contentEl.innerHTML = `<h3>Sistema</h3>
        <div class="item-list">
          <div class="item-row clickable" data-sys="mute"><div class="item-ico">♪</div><div class="item-name">Som<small>${audio.muted ? 'Desligado' : 'Ligado'}</small></div><div class="item-use">Alternar</div></div>
          <div class="item-row clickable" data-sys="controls"><div class="item-ico">⌨</div><div class="item-name">Controles<small>WASD/setas mover · Espaço interagir · Esc menu</small></div><div class="item-use">Ver</div></div>
          <div class="sys-divider">FERRAMENTAS DE TESTE</div>
          <div class="item-row clickable" data-sys="gold"><div class="item-ico">◈</div><div class="item-name">Dinheiro infinito<small>${infGold ? 'Ativo · ouro sempre cheio' : 'Inativo'}</small></div><div class="item-use">${infGold ? 'Desligar' : 'Ligar'}</div></div>
          <div class="item-row clickable" data-sys="maxstats"><div class="item-ico">✧</div><div class="item-name">Status ao máximo<small>Nível 60, atributos e pontos no teto para todo o grupo.</small></div><div class="item-use">Aplicar</div></div>
          <div class="item-row clickable" data-sys="title"><div class="item-ico">✕</div><div class="item-name">Voltar ao título<small>O progresso não salvo será perdido.</small></div><div class="item-use">Sair</div></div>
        </div>`;
      const rows = [...contentEl.querySelectorAll('[data-sys]')];
      rows.forEach((row, i) => {
        row.classList.toggle('sel', focus === 'content' && i === contentIndex);
        row.addEventListener('mousemove', () => {
          if (focus === 'content' && contentIndex === i) return;
          contentIndex = i; focus = 'content'; paintContentSelection();
        });
        row.addEventListener('click', () => sysAction(row.dataset.sys));
        contentActions.push({ type: 'sys', id: row.dataset.sys });
      });
      if (focus === 'content' && !rows.length) focus = 'nav';
    }
    renderNav();
  };

  const doSave = async () => {
    const ok = actions.save ? actions.save() : false;
    if (ok) { ui.toast('Progresso salvo.', 'gold', '⚿'); audio.sfx('save'); }
    else ui.toast('Não foi possível salvar agora.', 'red', '✕');
  };

  const sysAction = async (id) => {
    if (id === 'mute') { const m = audio.toggleMuted(); ui.updateMuteIcon(m); renderContent(); }
    if (id === 'gold') {
      game.dev = game.dev || {};
      game.dev.infiniteGold = !game.dev.infiniteGold;
      if (game.dev.infiniteGold) game.gold = Math.max(game.gold, 999999);
      audio.sfx('confirm');
      ui.toast(game.dev.infiniteGold ? 'Dinheiro infinito ativado.' : 'Dinheiro infinito desativado.', 'gold', '◈');
      ui.updateHUD(game);
      renderContent();
    }
    if (id === 'maxstats') {
      game.dev = game.dev || {};
      game.dev.maxStats = true;
      for (const m of game.party) maxOutMember(m);
      audio.sfx('levelup');
      ui.toast('Status do grupo elevados ao máximo.', 'gold', '✧');
      ui.updateHUD(game);
      renderContent();
    }
    if (id === 'controls') {
      await ui.modal({
        kicker: 'Controles', title: 'Como jogar',
        body: `<p style="font-size:19px;line-height:1.3">Mova com <b>WASD</b> ou setas. Interaja com <b>Espaço</b>, <b>Enter</b> ou <b>Z</b>. Abra o menu com <b>Esc</b> ou <b>X</b>.<br><br>Em batalhas, escolha ações com as setas e confirme com Enter. No celular, use o direcional e os botões A/B.</p>`,
        actions: [{ label: 'Entendi', value: 'ok', primary: true }],
      });
      renderContent();
    }
    if (id === 'title') {
      const v = await ui.modal({
        kicker: 'Sair', title: 'Voltar ao título?', sub: 'O progresso não salvo será perdido.',
        actions: [{ label: 'Cancelar', value: 'cancel', cancel: true }, { label: 'Voltar ao título', value: 'title', primary: true }],
      });
      if (v === 'title') finish('title');
    }
  };

  const finish = (result) => {
    if (worldFitObserver) { worldFitObserver.disconnect(); worldFitObserver = null; }
    Input.pop(handler);
    ui.closeScreen();
    audio.sfx('cancel');
    resolve(result);
  };

  let resolve;
  const done = new Promise((r) => { resolve = r; });

  const switchTab = (i) => {
    tabIndex = (i + tabs.length) % tabs.length;
    navIndex = tabIndex;
    contentIndex = 0;
    focus = 'nav';
    audio.sfx('cursor');
    renderContent();
  };

  const handler = (a) => {
    if (focus === 'nav') {
      if (a === 'up') { navIndex = (navIndex - 1 + tabs.length) % tabs.length; switchTab(navIndex); return true; }
      if (a === 'down') { navIndex = (navIndex + 1) % tabs.length; switchTab(navIndex); return true; }
      if (a === 'left') { switchTab(tabIndex - 1); return true; }
      if (a === 'right') { switchTab(tabIndex + 1); return true; }
      if (a === 'confirm') {
        const tab = tabs[tabIndex];
        if (tab === 'save') { focus = 'content'; contentIndex = 0; renderContent(); return true; }
        if (tab === 'items' || tab === 'system' || tab === 'status') {
          if (tab === 'status' && !contentActions.length) return true;
          focus = 'content'; contentIndex = 0; renderContent(); return true;
        }
        if (tab === 'journal' || tab === 'map') return true;
      }
      if (a === 'cancel') { finish('close'); return true; }
      return true;
    }
    // content focus
    if (a === 'up' || a === 'down') {
      if (!contentActions.length) return true;
      contentIndex = a === 'up'
        ? Math.max(0, contentIndex - 1)
        : Math.min(contentActions.length - 1, contentIndex + 1);
      // Only repaint: rebuilding would let a stationary pointer's mouseenter
      // snap the selection back to the row under the cursor.
      paintContentSelection();
      scrollContentSelection();
      return true;
    }
    if (a === 'cancel' || a === 'left') { focus = 'nav'; renderContent(); return true; }
    if (a === 'confirm') {
      const act = contentActions[contentIndex];
      if (!act) return true;
      if (act.type === 'item') useItem(act.id);
      if (act.type === 'save') doSave();
      if (act.type === 'sys') sysAction(act.id);
      if (act.type === 'alloc') {
        const m = game.party[act.mi];
        if (m && (m.points || 0) > 0) {
          allocateStat(m, act.stat);
          audio.sfx('confirm');
          ui.updateHUD(game);
          contentIndex = 0;
          renderContent();
        }
      }
      if (act.type === 'respec') {
        const m = game.party[act.mi];
        if (m) {
          const n = respecMember(m);
          if (n) {
            audio.sfx('confirm');
            ui.toast(`${m.name}: ${n} ponto${n > 1 ? 's' : ''} devolvido${n > 1 ? 's' : ''}.`, 'gold', '↺');
            ui.updateHUD(game);
          }
          contentIndex = 0;
          renderContent();
        }
      }
      return true;
    }
    return true;
  };

  navBtns.forEach((b, i) => {
    b.addEventListener('mouseenter', () => { navIndex = i; if (focus === 'nav') renderContent(); });
    b.addEventListener('click', () => { navIndex = i; switchTab(i); });
  });
  content.querySelector('.screen-close').addEventListener('click', () => finish('close'));
  Input.push(handler);
  renderContent();
  return done;
}

export async function shopMenu(game, stock, title = 'Mercador') {
  const content = document.createElement('div');
  content.className = 'screen';
  const render = () => {
    content.innerHTML = `
      <div class="screen-head">
        <div class="screen-title">${title}</div>
        <div style="display:flex;gap:14px;align-items:center">
          <span style="font-size:19px;color:var(--gold)">◈ ${game.gold}</span>
          <button class="screen-close">Sair</button>
        </div>
      </div>
      <div class="screen-body">
        <p style="font-size:17px;color:var(--muted);margin:0 0 12px">"Leve o que precisar. O amanhecer não espera ninguém."</p>
        <div class="item-list" id="shop-list">
          ${stock.map((id, i) => {
            const it = ITEMS[id];
            const own = game.inventory[id] || 0;
            const can = game.gold >= it.price;
            return `<div class="item-row clickable ${can ? '' : 'disabled'}" data-shop="${id}" data-i="${i}" style="${can ? '' : 'opacity:.42'}">
              <div class="item-ico">${it.icon || '◈'}</div>
              <div class="item-name">${it.name}<small>${it.desc}</small></div>
              <div class="item-qty">x${own}</div>
              <div class="item-use">◈ ${it.price}</div>
            </div>`;
          }).join('')}
        </div>
        <div style="margin-top:14px;font-size:15px;color:var(--muted)">↑↓ escolher · Enter comprar · Esc sair</div>
      </div>`;
    content.querySelector('.screen-close').addEventListener('click', () => finish());
    const rows = [...content.querySelectorAll('[data-shop]')];
    rows.forEach((row, i) => {
      row.classList.toggle('sel', i === sel);
      row.addEventListener('mousemove', () => {
        if (sel === i) return;
        sel = i;
        paint();
        audio.sfx('cursor');
      });
      row.addEventListener('click', () => buy(row.dataset.shop));
    });
  };
  const paint = () => {
    content.querySelectorAll('[data-shop]').forEach((row, i) => row.classList.toggle('sel', i === sel));
  };
  const scrollSelected = () => {
    content.querySelectorAll('[data-shop]')[sel]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  let sel = 0;
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  const finish = () => { Input.pop(handler); ui.closeScreen(); audio.sfx('cancel'); resolve(); };
  const buy = (id) => {
    const it = ITEMS[id];
    if (game.gold < it.price) { ui.toast('Ouro insuficiente.', 'red', '◈'); audio.sfx('cancel'); return; }
    game.gold -= it.price;
    game.inventory[id] = (game.inventory[id] || 0) + 1;
    audio.sfx('chest');
    ui.toast(`Comprou ${it.name}.`, 'gold', it.icon || '◈');
    ui.updateHUD(game);
    render();
    scrollSelected();
  };
  const handler = (a) => {
    if (a === 'up') { sel = Math.max(0, sel - 1); paint(); scrollSelected(); audio.sfx('cursor'); return true; }
    if (a === 'down') { sel = Math.min(stock.length - 1, sel + 1); paint(); scrollSelected(); audio.sfx('cursor'); return true; }
    if (a === 'confirm') { buy(stock[sel]); return true; }
    if (a === 'cancel') { finish(); return true; }
    return true;
  };
  ui.openScreen(content, { dim: true });
  Input.push(handler);
  render();
  return done;
}

// Dedicated smith screen. Buying a weapon equips it immediately, so the
// player always sees the new ATQ/MAG on the status tab without a second
// equipment menu. Hover only repaints selection (never rebuilds the list),
// avoiding the mouseenter loop that a full render-on-hover can cause.
export async function weaponShopMenu(game, stock, title = 'Ferreiro') {
  const content = document.createElement('div');
  content.className = 'screen weapon-shop';
  // Weapons belong to a class now, and the same class may have more than one
  // member (Kael and Garrick are both warriors). The shop offers anything at
  // least one party member of that class can eventually wield; equipping picks
  // the hero first, then the highest-level eligible member.
  const classMembers = (cls) => game.party.filter((m) => (m.classId || 'warrior') === cls);
  const candidatesFor = (w) => classMembers(w.class).filter((m) => (m.level || 1) >= (w.level || 1));
  const bestOwnerFor = (w) => {
    const cands = candidatesFor(w);
    if (!cands.length) return null;
    // The smith hands a weapon to the ally it was forged for when possible
    // (Garrick's greatswords, Mira's staves), so sharing a class does not mean
    // the hero hoards every upgrade.
    if (w.prefer) {
      const preferred = cands.find((m) => m.id === w.prefer);
      if (preferred) return preferred;
    }
    return cands.slice().sort((a, b) => {
      if (a.id === 'kael') return -1;
      if (b.id === 'kael') return 1;
      return (b.level || 1) - (a.level || 1);
    })[0];
  };
  const equippedBy = (id) => game.party.find((m) => m.weapon === id);
  const ids = stock.filter((id) => {
    const w = WEAPONS[id];
    return w && classMembers(w.class).length > 0;
  });
  let sel = 0;
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  const finish = () => {
    Input.pop(handler);
    ui.closeScreen();
    audio.sfx('cancel');
    resolve();
  };
  const isOwned = (id) => !!game.weapons?.[id];

  const render = () => {
    content.innerHTML = `
      <div class="screen-head">
        <div class="screen-title">${title}</div>
        <div style="display:flex;gap:14px;align-items:center">
          <span style="font-size:19px;color:var(--gold)">◈ ${game.gold}</span>
          <button class="screen-close">Sair</button>
        </div>
      </div>
      <div class="screen-body">
        <p style="font-size:17px;color:var(--muted);margin:0 0 12px">"Aço bom não faz o herói. Mas evita que ele morra antes de virar um."</p>
        <div class="item-list" id="weapon-list">
          ${ids.length ? ids.map((id, i) => {
            const w = WEAPONS[id];
            const owner = bestOwnerFor(w);
            const equippedByMember = equippedBy(id);
            const owned = isOwned(id);
            const equipped = !!equippedByMember;
            const belowLevel = !owner;
            const affordable = game.gold >= w.price;
            const status = equipped ? 'Equipado'
              : belowLevel ? `Nv ${w.level}`
              : owned ? 'Equipar'
              : affordable ? 'Comprar' : 'Sem ouro';
            const price = equipped ? 'EM USO' : owned ? 'NA MOCHILA' : `◈ ${w.price}`;
            const holder = equippedByMember?.name || owner?.name || CLASSES[w.class]?.name || '';
            return `<div class="item-row clickable weapon-row ${i === sel ? 'sel' : ''} ${belowLevel || (!owned && !affordable) ? 'locked' : ''}" data-shop="${id}" data-i="${i}">
              <div class="item-ico">${w.icon}</div>
              <div class="item-name">${w.name}<small>${w.desc}</small><span class="weapon-stat">${holder} · ${weaponBonusText(w)} · ${weaponRequirementText(w)}</span></div>
              <div class="item-qty">${price}</div>
              <div class="item-use">${status}</div>
            </div>`;
          }).join('') : '<div class="key-note">Nenhuma arma disponível para o seu grupo.</div>'}
        </div>
        <div style="margin-top:14px;font-size:15px;color:var(--muted)">↑↓ escolher · Enter comprar/equipar · Esc sair</div>
      </div>`;
    content.querySelector('.screen-close').addEventListener('click', finish);
    content.querySelectorAll('[data-shop]').forEach((row, i) => {
      row.addEventListener('mousemove', () => {
        if (sel === i) return;
        sel = i;
        paint();
        audio.sfx('cursor');
      });
      row.addEventListener('click', () => choose(row.dataset.shop));
    });
  };

  const paint = () => {
    content.querySelectorAll('[data-shop]').forEach((row, i) => row.classList.toggle('sel', i === sel));
  };

  const scrollSelected = () => {
    content.querySelectorAll('[data-shop]')[sel]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const choose = (id) => {
    const w = WEAPONS[id];
    if (!w) return;
    const owner = bestOwnerFor(w);
    if (!owner) {
      audio.sfx('cancel');
      ui.toast(`Requer ${CLASSES[w.class]?.name || 'classe'} no nível ${w.level}.`, 'red', '✦');
      return;
    }
    if (isOwned(id)) {
      if (equippedBy(id) === owner) { audio.sfx('cancel'); return; }
      equipWeapon(owner, id);
      audio.sfx('confirm');
      ui.toast(`${owner.name} equipou ${w.name}.`, 'gold', w.icon);
      ui.updateHUD(game);
      render();
      scrollSelected();
      return;
    }
    if (game.gold < w.price) {
      audio.sfx('cancel');
      ui.toast('Ouro insuficiente.', 'red', '◈');
      return;
    }
    game.gold -= w.price;
    if (!game.weapons) game.weapons = {};
    game.weapons[id] = true;
    equipWeapon(owner, id);
    audio.sfx('chest');
    ui.toast(`${owner.name} equipou ${w.name}.`, 'gold', w.icon);
    ui.updateHUD(game);
    render();
    scrollSelected();
  };

  const handler = (a) => {
    if (a === 'up') { sel = (sel - 1 + Math.max(1, ids.length)) % Math.max(1, ids.length); paint(); scrollSelected(); audio.sfx('cursor'); return true; }
    if (a === 'down') { sel = (sel + 1) % Math.max(1, ids.length); paint(); scrollSelected(); audio.sfx('cursor'); return true; }
    if (a === 'confirm') { if (ids[sel]) choose(ids[sel]); return true; }
    if (a === 'cancel') { finish(); return true; }
    return true;
  };

  ui.openScreen(content, { dim: true });
  Input.push(handler);
  render();
  return done;
}
