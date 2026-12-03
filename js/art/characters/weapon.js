// art/characters/weapon.js — weapons drawn on the exploration sprite
import { px, lighten, hexA } from './palette.js';

function drawWeapon(g, d, facing) {
  const w = d.weapon;
  if (!w || w === 'none') return;
  const orb = d.orb || d.accent || '#e7c77b';
  if (w === 'staff') {
    g.fillStyle = hexA(orb, 0.16);
    g.fillRect(12, -2, 9, 9);
    px(g, '#2a1c12', 16, 3, 2, 20);
    px(g, '#6a4a2a', 15, 4, 1, 18);
    px(g, '#8a6a3a', 17, 5, 1, 16);
    px(g, '#c9a44c', 15, 5, 3, 1);
    px(g, '#c9a44c', 15, 19, 3, 1);
    px(g, orb, 14, 0, 5, 5);
    px(g, lighten(orb, 0.4), 15, 1, 2, 2);
    px(g, '#ffffff', 15, 1, 1, 1);
    px(g, '#8a6a3a', 14, 5, 5, 1);
    return;
  }
  if (w === 'spear') {
    px(g, '#5a3a22', 16, 1, 2, 24);
    px(g, '#8a6a3a', 17, 2, 1, 22);
    px(g, '#c8d0d8', 15, -1, 4, 4);
    px(g, '#f0f4f8', 16, -2, 2, 3);
    px(g, '#c9a44c', 15, 3, 4, 1);
    px(g, '#c05a4a', 17, 4, 2, 4);
    return;
  }
  if (w === 'axe') {
    px(g, '#5a3a22', 15, 5, 2, 18);
    px(g, '#8a6a3a', 15, 5, 1, 16);
    px(g, '#9aa2ac', 12, 3, 7, 5);
    px(g, '#c8d0d8', 12, 3, 6, 2);
    px(g, '#6a727c', 12, 7, 7, 1);
    px(g, '#c9a44c', 15, 8, 2, 1);
    return;
  }
  if (w === 'club') {
    px(g, '#5a3a22', 16, 8, 3, 15);
    px(g, '#7a5a3a', 14, 4, 5, 6);
    px(g, '#9a7a5a', 15, 5, 2, 3);
    px(g, '#c9a44c', 15, 8, 4, 1);
    px(g, '#3a2416', 16, 15, 3, 1);
    return;
  }
  // Sword sheathed on the back, with a worn leather scabbard and gold chape.
  px(g, '#2a1a12', 4, 18, 12, 4);
  px(g, '#4a2e1c', 5, 17, 10, 2);
  px(g, '#6a4a2a', 5, 17, 10, 1);
  px(g, '#c9a44c', 3, 18, 3, 4);
  px(g, '#e7c77b', 2, 20, 2, 2);
  px(g, '#c8d0d8', 13, 15, 2, 4);
  px(g, '#f0f4f8', 13, 15, 1, 2);
  px(g, '#8a6a3a', 15, 18, 2, 2);
}

export { drawWeapon };
