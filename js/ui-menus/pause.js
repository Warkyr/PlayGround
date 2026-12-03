// ui-menus/pause.js — the journey diary / pause screen
import { Input } from '../util.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';
import { CHAPTERS, ITEMS, levelUpMember, getMap, getQuestTarget } from '../data.js';
import { drawMinimap } from '../minimap.js';
import { drawWorldMap, WORLD_RATIO } from '../worldmap.js';
import { statusHTML, itemsHTML, journalHTML, mapHTML } from './shared.js';

// Keeps the chart fitted while the window (or a phone) changes orientation
// with the pause menu open. One observer at a time.
let worldFitObserver = null;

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
        <button class="pnav-btn" data-tab="test"><span class="ico">✱</span>Testes</button>
        <button class="pnav-btn" data-tab="system"><span class="ico">⚙</span>Sistema</button>
      </nav>
      <div class="pause-content" id="pause-content"></div>
    </div>
    <div style="padding:8px 16px 12px;font-size:14px;color:var(--muted);border-top:1px solid rgba(231,199,123,.12)">
      ↑↓ navegar · ←→ trocar aba · Enter selecionar · Esc voltar
    </div>`;
  ui.openScreen(content, { dim: true });
  audio.sfx('confirm');

  const tabs = ['status', 'map', 'items', 'journal', 'save', 'test', 'system'];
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
  const paintContentSelection = () => {
    const rows = [...contentEl.querySelectorAll('.item-row.clickable')];
    rows.forEach((row, i) => row.classList.toggle('sel', focus === 'content' && i === contentIndex));
    renderNav();
  };

  // Keep the keyboard selection on screen when the panel is scrollable (short
  // landscape phones, small windows).
  const scrollContentSelection = () => {
    const rows = [...contentEl.querySelectorAll('.item-row.clickable')];
    rows[contentIndex]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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

  // QA shortcuts. They only touch the in-memory session (the infinite-gold
  // flag is never serialised), so a test run cannot silently corrupt a save.
  const testAction = (id) => {
    if (id === 'gold') {
      if (!game.devGold) {
        game.goldBeforeTest = game.gold;
        game.devGold = true;
        game.gold = 999999;
        ui.toast('Dinheiro infinito ligado.', 'gold', '◈');
      } else {
        game.devGold = false;
        if (Number.isFinite(game.goldBeforeTest)) game.gold = game.goldBeforeTest;
        delete game.goldBeforeTest;
        ui.toast('Dinheiro infinito desligado.', '', '◈');
      }
      audio.sfx('confirm');
      ui.updateHUD(game);
      renderContent();
      return;
    }
    if (id === 'max') {
      for (const m of game.party) {
        if (m.level < 99) levelUpMember(m, 99 - m.level);
        m.hp = m.maxHp;
        m.mp = m.maxMp;
        m.status = {};
        m.buffs = [];
        m.defending = false;
      }
      audio.sfx('levelup');
      ui.updateHUD(game);
      renderContent();
      ui.toast('Equipe no nível 99, com tudo liberado.', 'gold', '▲');
      return;
    }
    if (id === 'heal') {
      for (const m of game.party) {
        m.hp = m.maxHp;
        m.mp = m.maxMp;
        m.status = {};
        m.buffs = [];
        m.defending = false;
      }
      audio.sfx('heal');
      ui.updateHUD(game);
      renderContent();
      ui.toast('Equipe restaurada.', 'gold', '♥');
    }
  };

  const renderContent = () => {
    if (worldFitObserver) { worldFitObserver.disconnect(); worldFitObserver = null; }
    contentActions = [];
    const tab = tabs[tabIndex];
    contentEl.classList.toggle('map-tab', tab === 'map');
    navBtns.forEach((b, i) => b.classList.toggle('sel', i === tabIndex && focus === 'nav'));
    if (tab === 'status') {
      contentEl.innerHTML = statusHTML(game);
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
    } else if (tab === 'test') {
      const allSame = game.party.every((m) => m.level === game.party[0].level);
      const levels = allSame ? `Nv ${game.party[0].level}` : game.party.map((m) => `Nv ${m.level}`).join(' · ');
      contentEl.innerHTML = `<h3>Testes</h3>
        <p class="test-note">Atalhos de QA para esta sessão. O dinheiro infinito também vale nas lojas e não é gravado no save.</p>
        <div class="item-list">
          <div class="item-row clickable test-row" data-test="gold">
            <div class="item-ico">◈</div>
            <div class="item-name">Dinheiro infinito<small>${game.devGold ? 'Ligado — compras não descontam ouro.' : 'Enche o ouro e zera o custo das compras.'}</small></div>
            <div class="item-qty">${game.devGold ? '∞' : game.gold}</div>
            <div class="item-use">${game.devGold ? 'Desligar' : 'Ligar'}</div>
          </div>
          <div class="item-row clickable test-row" data-test="max">
            <div class="item-ico">▲</div>
            <div class="item-name">Status no máximo<small>Nível 99, atributos máximos, HP/MP cheios e todas as habilidades.</small></div>
            <div class="item-qty">${levels}</div>
            <div class="item-use">Aplicar</div>
          </div>
          <div class="item-row clickable test-row" data-test="heal">
            <div class="item-ico">♥</div>
            <div class="item-name">Restaurar equipe<small>Cura HP, MP e efeitos negativos de todos.</small></div>
            <div class="item-use">Curar</div>
          </div>
        </div>`;
      const rows = [...contentEl.querySelectorAll('[data-test]')];
      rows.forEach((row, i) => {
        row.classList.toggle('sel', focus === 'content' && i === contentIndex);
        row.addEventListener('mousemove', () => {
          if (focus === 'content' && contentIndex === i) return;
          contentIndex = i; focus = 'content'; paintContentSelection();
        });
        row.addEventListener('click', () => { contentIndex = i; focus = 'content'; testAction(row.dataset.test); });
        contentActions.push({ type: 'test', id: row.dataset.test });
      });
      if (focus === 'content' && !rows.length) focus = 'nav';
    } else if (tab === 'system') {
      contentEl.innerHTML = `<h3>Sistema</h3>
        <div class="item-list">
          <div class="item-row clickable" data-sys="mute"><div class="item-ico">♪</div><div class="item-name">Som<small>${audio.muted ? 'Desligado' : 'Ligado'}</small></div><div class="item-use">Alternar</div></div>
          <div class="item-row clickable" data-sys="controls"><div class="item-ico">⌨</div><div class="item-name">Controles<small>WASD/setas mover · Espaço interagir · Esc menu</small></div><div class="item-use">Ver</div></div>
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
        if (tab === 'items' || tab === 'test' || tab === 'system') { focus = 'content'; contentIndex = 0; renderContent(); return true; }
        if (tab === 'status' || tab === 'journal' || tab === 'map') return true;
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
      if (act.type === 'test') testAction(act.id);
      if (act.type === 'sys') sysAction(act.id);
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
