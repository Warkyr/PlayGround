// art/enemies/cache.js — sprite caches, humanoid fallback and drawing
import { makeCanvas } from '../../util.js';
import { drawCharacter, getCharSprite } from '../characters.js';
import { W, H, CUSTOM } from './sprites.js';
import { HUMANOID_ENEMIES } from './meta.js';

const cache = new Map();
const silCache = new Map();

export function getEnemySprite(id) {
  if (cache.has(id)) return cache.get(id);
  const { c, g } = makeCanvas(W, H);
  g.imageSmoothingEnabled = false;
  const fn = CUSTOM[id];
  if (fn) fn(g);
  else {
    // humanoid enemies use their character sprite scaled 2x
    const charId = id;
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(getCharSpriteForEnemy(charId), 4, 0, 40, 56);
    g.restore();
  }
  cache.set(id, c);
  return c;
}

function getCharSpriteForEnemy(id) {
  const map = { bandit:'bandit', guard:'guard', jailer:'jailer', champion:'champion', darkknight:'darkknight', dorian:'dorian' };
  return getCharSprite(map[id] || 'bandit', 'right', 0);
}

function getSil(id) {
  if (silCache.has(id)) return silCache.get(id);
  const src = getEnemySprite(id);
  const { c, g } = makeCanvas(W, H);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, H);
  silCache.set(id, c);
  return c;
}

// x,y = feet center. Humanoid ids are drawn from character sheets for crispness.
export function drawEnemy(g, id, x, y, scale = 6, time = 0, opts = {}) {
  const bob = opts.bob === false ? 0 : Math.sin(time * 2 + (opts.phase || 0)) * scale * 0.35;
  if (HUMANOID_ENEMIES.has(id)) {
    const map = { bandit:'bandit', guard:'guard', jailer:'jailer', champion:'champion', darkknight:'darkknight', dorian:'dorian' };
    const cs = Math.round(scale * 1.35);
    // Enemies stand on the right and face the party on the left.
    drawCharacter(g, map[id], x, y + bob, 'left', 0, cs, opts);
    return;
  }
  const spr = opts.flash ? getSil(id) : getEnemySprite(id);
  const w = W * scale, h = H * scale;
  const dy = Math.round(y - h + bob);
  const transformed = opts.scaleX != null || opts.scaleY != null || opts.rot;
  g.save();
  g.translate(x, y);
  if (opts.rot) g.rotate(opts.rot);
  g.scale(opts.scaleX ?? 1, opts.scaleY ?? 1);
  g.translate(-x, -y);
  // Mirror the sprite around its anchor so wolves and beasts also face the party.
  g.translate(x, 0);
  g.scale(-1, 1);
  if (opts.alpha != null) g.globalAlpha = opts.alpha;
  g.drawImage(spr, -w / 2, dy, w, h);
  if (opts.flash) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = (opts.alpha ?? 1) * 0.7;
    g.drawImage(spr, -w / 2, dy, w, h);
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
  g.globalAlpha = 1;
}

export function getEnemyThumb(id, size = 24) {
  const spr = getEnemySprite(id);
  const { c, g } = makeCanvas(size, size);
  g.imageSmoothingEnabled = false;
  g.drawImage(spr, 0, 0, size, size);
  return c;
}
