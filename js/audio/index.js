// audio/index.js — composed audio singleton
import { AudioWithSfx } from './sfx.js';

export { AudioEngine } from './engine.js';
export { AudioWithSfx } from './sfx.js';
export const audio = new AudioWithSfx();
