// ui-menus/shared.js — pure HTML renderers for the pause-menu tabs
import { clamp } from '../util.js';
import {
  CHAPTERS, ITEMS, SKILLS, WEAPONS, weaponBonusText,
  getMap, getQuestTarget,
} from '../data.js';

const bar = (cls, pct) => `<div class="bar ${cls}"><i style="width:${clamp(pct, 0, 1) * 100}%"></i></div>`;

function statusHTML(game) {
  return `<div class="stat-grid">${game.party.map((m) => {
    const wpn = WEAPONS[m.weapon];
    return `<div class="stat-card">
      <div class="sc-head">
        <div><div class="sc-name">${m.name}</div><div class="sc-role">${m.role}</div></div>
        <div class="sc-lvl">Nv ${m.level}</div>
      </div>
      <div class="stat-bars">
        <div class="stat-line"><span>HP</span>${bar('hp', m.hp / m.maxHp)}<b>${m.hp}/${m.maxHp}</b></div>
        <div class="stat-line"><span>MP</span>${bar('mp', m.mp / m.maxMp)}<b>${m.mp}/${m.maxMp}</b></div>
      </div>
      <div class="stat-attrs">
        <div class="stat-attr">ATQ<b>${m.atk}</b></div>
        <div class="stat-attr">DEF<b>${m.def}</b></div>
        <div class="stat-attr">MAG<b>${m.mag}</b></div>
        <div class="stat-attr">RES<b>${m.res}</b></div>
        <div class="stat-attr">VEL<b>${m.spd}</b></div>
        <div class="stat-attr">SOR<b>${m.lck}</b></div>
      </div>
      <div class="sc-weapon">
        <span>${wpn ? `${wpn.icon} ${wpn.name}` : 'Sem arma'}</span>
        <b>${weaponBonusText(wpn)}</b>
      </div>
      <div class="sc-skills">${m.skills.map((sid) => `<span class="skill-tag">${SKILLS[sid]?.name || sid}</span>`).join('')}</div>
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

export { bar, statusHTML, itemsHTML, journalHTML, mapHTML };
