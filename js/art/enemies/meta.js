// art/enemies/meta.js — enemy accents and on-screen size helpers
import { W, H } from './sprites.js';

export const ENEMY_META = {
  wolf: { accent:'#9a9aa8' },
  icewolf: { accent:'#a8d8f0' },
  hound: { accent:'#a06a7a' },
  golem: { accent:'#c9a44c' },
  wraith: { accent:'#b795e8' },
  emberwraith: { accent:'#ff8a4a' },
  sentinel: { accent:'#7fe0d0' },
  arauto: { accent:'#ff7a3a' },
  slime: { accent:'#7ddba0' },
};

// Humanoid enemies are drawn from 20x28 character sprites at 1.35x, while the
// monster sheets are 48x48. Layout code needs these intrinsic sizes to keep
// sprites and their HP bars proportional on screen.
export const HUMANOID_ENEMIES = new Set(['bandit', 'guard', 'jailer', 'champion', 'darkknight', 'dorian']);

export function enemySpriteMetrics(id) {
  if (HUMANOID_ENEMIES.has(id)) return { w: 20 * 1.35, h: 28 * 1.35 };
  return { w: W, h: H };
}

export function enemyDrawnHeight(id, scale) {
  if (HUMANOID_ENEMIES.has(id)) return 28 * Math.round(scale * 1.35);
  return H * scale;
}

export function enemyDrawnWidth(id, scale) {
  if (HUMANOID_ENEMIES.has(id)) return 20 * Math.round(scale * 1.35);
  return W * scale;
}
