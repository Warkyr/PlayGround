// game/core.js — DOM handles, shared runtime state and grid helpers
// This module owns the mutable values that every subsystem needs. Keeping them
// in one explicit object makes save/world/render/session modules independent of
// import order and avoids hidden module-level globals.
import { clamp, lerp } from '../util.js';

export const SAVE_KEY = 'lamina-do-amanhecer-v1';
export const STEP_TIME = 0.145;
export const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export const HUD_MAP_NAMES = {
  village: 'Brumalva', village_night: 'Brumalva',
  house_kael: 'Casa de Kael', house_elder: 'Casa da Anciã',
  smithy: 'Ferraria', shop: 'Empório', forest: 'Bosque',
  shrine: 'S. da Brasa', prison: 'Forte Abissal',
  mountain: 'Pico', temple: 'S. da Aurora', castle: 'Castelo',
};

export const canvas = document.getElementById('game');
export const g = canvas.getContext('2d');
export const hudMinimap = document.getElementById('hud-minimap-canvas');
export const hudMinimapName = document.getElementById('hud-minimap-name');

export const state = {
  dpr: 1,
  VW: 0,
  VH: 0,
  mode: 'title',
  game: null,
  currentMap: null,
  groundCanvas: null,
  player: null,
  ambientType: 'dust',
  blockers: new Set(),
  transitioning: false,
  sessionResolve: null,
  sessionEnded: false,
  lastFrame: 0,
  time: 0,
  hudTimer: 0,
  encounterSteps: 0,
  stepSound: 0,
  frameDt: 0.016,
  cam: { x: null, y: null },
  dust: [],
  dustTimer: 0,
};

export function block(key) { state.blockers.add(key); }
export function unblock(key) { state.blockers.delete(key); }
export function isBusy() { return state.blockers.size > 0; }

// Touch controls are only useful on coarse pointers or narrow screens. This is
// reused after battle because hiding them there must not make them reappear on
// a desktop keyboard/mouse session.
export function wantsTouchControls() {
  return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
}

export function resize() {
  state.dpr = Math.min(2, window.devicePixelRatio || 1);
  state.VW = window.innerWidth;
  state.VH = window.innerHeight;
  canvas.width = Math.max(1, Math.round(state.VW * state.dpr));
  canvas.height = Math.max(1, Math.round(state.VH * state.dpr));
  canvas.style.width = `${state.VW}px`;
  canvas.style.height = `${state.VH}px`;
  g.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  g.imageSmoothingEnabled = false;
}

export function computeZoom(map) {
  const base = Math.min(state.VW / (map.w * 16), state.VH / (map.h * 16)) * 1.06;
  return clamp(base, 2, 3.25);
}

export function playerPixel() {
  // Uniform grid-to-grid motion prevents the character from seeming to leap
  // or rubber-band toward the destination. Ease curves belong in UI motion,
  // not in collision-oriented tile movement.
  const player = state.player;
  const t = player.moving ? clamp(player.t, 0, 1) : 1;
  const x = lerp(player.fromX, player.x, t);
  const y = lerp(player.fromY, player.y, t);
  return { x: x * 16 + 8, y: y * 16 + 16 };
}

export function inRect(x, y, r) {
  return x >= r.x && x < r.x + (r.w || 1) && y >= r.y && y < r.y + (r.h || 1);
}

export function npcPresent(n) { return !n.when || n.when(state.game); }
export function chestPresent(c) { return !c.when || c.when(state.game); }
