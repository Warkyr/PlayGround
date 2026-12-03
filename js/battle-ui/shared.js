// battle-ui/shared.js — DOM helpers shared by battle menus and HUD
import { Input } from '../util.js';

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

export { el, ic, clearCommand, finishMenu };
