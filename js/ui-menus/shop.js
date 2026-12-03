// ui-menus/shop.js — item and weapon shops
import { Input } from '../util.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';
import { ITEMS, WEAPONS, weaponBonusText, equipWeapon } from '../data.js';

export async function shopMenu(game, stock, title = 'Mercador') {
  const content = document.createElement('div');
  content.className = 'screen';
  const render = () => {
    content.innerHTML = `
      <div class="screen-head">
        <div class="screen-title">${title}</div>
        <div style="display:flex;gap:14px;align-items:center">
          <span style="font-size:19px;color:var(--gold)">${game.devGold ? '◈ ∞' : `◈ ${game.gold}`}</span>
          <button class="screen-close">Sair</button>
        </div>
      </div>
      <div class="screen-body">
        <p style="font-size:17px;color:var(--muted);margin:0 0 12px">"Leve o que precisar. O amanhecer não espera ninguém."</p>
        <div class="item-list" id="shop-list">
          ${stock.map((id, i) => {
            const it = ITEMS[id];
            const own = game.inventory[id] || 0;
            const can = game.devGold || game.gold >= it.price;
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
    if (!game.devGold && game.gold < it.price) { ui.toast('Ouro insuficiente.', 'red', '◈'); audio.sfx('cancel'); return; }
    if (!game.devGold) game.gold -= it.price;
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
  const ids = stock.filter((id) => {
    const w = WEAPONS[id];
    return w && game.party.some((m) => m.id === w.user);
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
  const ownerOf = (w) => game.party.find((m) => m.id === w.user);
  const isOwned = (id) => !!game.weapons?.[id];
  const isEquipped = (id) => ownerOf(WEAPONS[id])?.weapon === id;

  const render = () => {
    content.innerHTML = `
      <div class="screen-head">
        <div class="screen-title">${title}</div>
        <div style="display:flex;gap:14px;align-items:center">
          <span style="font-size:19px;color:var(--gold)">${game.devGold ? '◈ ∞' : `◈ ${game.gold}`}</span>
          <button class="screen-close">Sair</button>
        </div>
      </div>
      <div class="screen-body">
        <p style="font-size:17px;color:var(--muted);margin:0 0 12px">"Aço bom não faz o herói. Mas evita que ele morra antes de virar um."</p>
        <div class="item-list" id="weapon-list">
          ${ids.length ? ids.map((id, i) => {
            const w = WEAPONS[id];
            const owner = ownerOf(w);
            const owned = isOwned(id);
            const equipped = isEquipped(id);
            const affordable = game.devGold || game.gold >= w.price;
            const status = equipped ? 'Equipado' : owned ? 'Equipar' : affordable ? 'Comprar' : 'Sem ouro';
            const price = equipped ? 'EM USO' : owned ? 'NA MOCHILA' : `◈ ${w.price}`;
            return `<div class="item-row clickable weapon-row ${i === sel ? 'sel' : ''} ${!owned && !affordable ? 'locked' : ''}" data-shop="${id}" data-i="${i}">
              <div class="item-ico">${w.icon}</div>
              <div class="item-name">${w.name}<small>${w.desc}</small><span class="weapon-stat">${owner?.name || w.user} · ${weaponBonusText(w)}</span></div>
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
    const owner = ownerOf(w);
    if (!owner) { ui.toast('Esse aliado ainda não está no grupo.', 'red', '✦'); return; }
    if (isOwned(id)) {
      if (isEquipped(id)) { audio.sfx('cancel'); return; }
      equipWeapon(owner, id);
      audio.sfx('confirm');
      ui.toast(`${owner.name} equipou ${w.name}.`, 'gold', w.icon);
      ui.updateHUD(game);
      render();
      scrollSelected();
      return;
    }
    if (!game.devGold && game.gold < w.price) {
      audio.sfx('cancel');
      ui.toast('Ouro insuficiente.', 'red', '◈');
      return;
    }
    if (!game.devGold) game.gold -= w.price;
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
