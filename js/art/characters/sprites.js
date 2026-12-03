// art/characters/sprites.js — sprite cache, mirroring and world drawing
import { makeCanvas } from '../../util.js';
import { ART_W, ART_H, SPRITE_W, SPRITE_H, HUMANS } from './palette.js';
import { drawHuman } from './human.js';
import { drawRightPose, drawBlink } from './poses.js';

const cache = new Map();
const silhouetteCache = new Map();

export function poseForAnim(anim) {
  if (!anim) return null;
  if (anim.kind === 'cast') return 'cast';
  const t = anim.t / anim.dur;
  if (t < 0.3) return 'windup';
  if (t < 0.68) return 'strike';
  return 'recover';
}

// Deterministic blink so each character keeps its own rhythm.
export function isBlinking(time, seed = 0) {
  return ((time + seed * 1.37) % 3.8) < 0.12;
}

function flipCanvas(src) {
  const { c, g } = makeCanvas(src.width, src.height);
  g.translate(src.width, 0); g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

export function getCharSprite(id, facing = 'down', frame = 0, pose = null, blink = false) {
  const def = HUMANS[id];
  if (!def) return getCharSprite('villager1', facing, frame, pose, blink);
  const key = `${id}|${facing}|${frame}|${pose || ''}|${blink ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  const { c, g } = makeCanvas(SPRITE_W, SPRITE_H);
  g.imageSmoothingEnabled = false;
  const paint = (ctx, face) => {
    if (pose && face === 'right') drawRightPose(ctx, def, pose);
    else if (pose) drawHuman(ctx, def, face, 0);
    else drawHuman(ctx, def, face, frame);
    if (blink) drawBlink(ctx, def, face);
  };
  if (facing === 'left') {
    const { c: rc, g: rg } = makeCanvas(SPRITE_W, SPRITE_H);
    paint(rg, 'right');
    const flipped = flipCanvas(rc);
    g.drawImage(flipped, 0, 0);
  } else {
    paint(g, facing);
  }
  cache.set(key, c);
  return c;
}

function getSilhouette(id, facing, frame, pose = null, blink = false) {
  const key = `${id}|${facing}|${frame}|${pose || ''}|${blink ? 1 : 0}`;
  if (silhouetteCache.has(key)) return silhouetteCache.get(key);
  const src = getCharSprite(id, facing, frame, pose, blink);
  const { c, g } = makeCanvas(SPRITE_W, SPRITE_H);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, SPRITE_W, SPRITE_H);
  silhouetteCache.set(key, c);
  return c;
}

// Draw character with feet anchored at (x,y). Optional pose/blink select
// battle-specific sheets; scaleX/scaleY/rot squash the sprite around its feet.
export function drawCharacter(g, id, x, y, facing = 'down', frame = 0, scale = 3, opts = {}) {
  const spr = opts.flash
    ? getSilhouette(id, facing, frame, opts.pose, opts.blink)
    : getCharSprite(id, facing, frame, opts.pose, opts.blink);
  const w = ART_W * scale, h = ART_H * scale;
  const dx = Math.round(x - w / 2), dy = Math.round(y - h);
  const transformed = opts.scaleX != null || opts.scaleY != null || opts.rot;
  if (transformed) {
    g.save();
    g.translate(x, y);
    if (opts.rot) g.rotate(opts.rot);
    g.scale(opts.scaleX ?? 1, opts.scaleY ?? 1);
    g.translate(-x, -y);
  }
  if (opts.alpha != null) g.globalAlpha = opts.alpha;
  g.drawImage(spr, dx, dy, w, h);
  if (opts.flash) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = (opts.alpha ?? 1) * 0.6;
    g.drawImage(spr, dx, dy, w, h);
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = 1;
  if (transformed) g.restore();
}

