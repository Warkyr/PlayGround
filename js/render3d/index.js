// render3d/index.js — WebGL renderer bootstrap and per-mode entry points
// The gameplay modules keep their existing contracts; this layer only replaces
// how the world, battles and title are presented.
import * as THREE from '../vendor/three.module.js';
import { renderWorld3D, resizeWorld, worldDebug } from './world.js';
import { renderBattle3D, resizeBattle, clearBattle3D } from './battle.js';
import { renderTitle3D, resizeTitle } from './title.js';

let renderer = null;
let ready = false;
let failed = false;

export function init3D() {
  if (ready || failed) return ready;
  const canvas = document.getElementById('game3d');
  if (!canvas) { failed = true; return false; }
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.domElement.style.imageRendering = 'auto';
    ready = true;
    resize3D();
    return true;
  } catch (err) {
    console.warn('3D renderer unavailable, falling back to canvas 2D.', err);
    failed = true;
    return false;
  }
}

export function resize3D() {
  if (!ready) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.setSize(w, h, false);
  resizeWorld(w, h);
  resizeBattle(w, h);
  resizeTitle(w, h);
}

export function is3DReady() { return ready; }

export function debug3D() {
  const base = worldDebug();
  return {
    ...(base || {}),
    info: renderer ? {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      pixelRatio: renderer.getPixelRatio(),
    } : null,
  };
}

export function renderTitleFrame(dt = 0.016) {
  if (!ready) return false;
  renderTitle3D(renderer, dt);
  return true;
}

export function renderWorldFrame(st) {
  if (!ready || !st?.currentMap) return false;
  renderWorld3D(renderer, st);
  return true;
}

export function renderBattleFrame3D(st, dt = 0.016) {
  if (!ready || !st) return false;
  renderBattle3D(renderer, st, dt);
  return true;
}

export function onBattleEnded() {
  if (ready) clearBattle3D();
}
