// story/index.js — chapter registry and public story API
import { TITLE_EXIT } from './shared.js';
import { ch1 } from './ch1.js';
import { ch2 } from './ch2.js';
import { ch3 } from './ch3.js';
import { ch4 } from './ch4.js';
import { ch5 } from './ch5.js';
import { ch6 } from './ch6.js';

export { TITLE_EXIT };

const SCRIPTS = { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6 };

export async function runScript(name, game, ctx) {
  const fn = SCRIPTS[name];
  if (!fn) return false;
  const result = await fn(game, ctx);
  return result === 'title' ? 'title' : true;
}

export function hasScript(name) {
  return !!SCRIPTS[name];
}
