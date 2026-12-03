// audio/sfx.js — short sound effects layered on the audio engine
import { AudioEngine } from './engine.js';

export class AudioWithSfx extends AudioEngine {
  sfx(name) {
    if (!this.unlocked || this.muted) return;
    const now = this.ctx.currentTime + 0.005;
    const B = this.sfxBus;
    switch (name) {
      case 'cursor':
        this.tone(880, now, 0.035, 'square', 0.03, 0.002, 0.02, B, 5000); break;
      case 'confirm':
        this.tone(660, now, 0.05, 'square', 0.04, 0.002, 0.03, B, 5000);
        this.tone(990, now + 0.045, 0.08, 'square', 0.035, 0.002, 0.05, B, 5000); break;
      case 'cancel':
        this.tone(520, now, 0.05, 'square', 0.035, 0.002, 0.03, B, 4000);
        this.tone(340, now + 0.045, 0.09, 'square', 0.03, 0.002, 0.05, B, 4000); break;
      case 'text':
        this.tone(1250 + Math.random() * 220, now, 0.012, 'square', 0.008, 0.001, 0.008, B, 6000); break;
      case 'hit':
        this.noise(now, 0.13, 0.16, 'bandpass', 900, B);
        this.tone(150, now, 0.12, 'sawtooth', 0.07, 0.002, 0.08, B, 800); break;
      case 'crit':
        this.noise(now, 0.2, 0.2, 'bandpass', 1400, B);
        this.tone(240, now, 0.16, 'square', 0.08, 0.002, 0.1, B, 1200);
        this.tone(120, now + 0.03, 0.2, 'sawtooth', 0.06, 0.002, 0.1, B, 500); break;
      case 'miss':
        this.tone(300, now, 0.07, 'sine', 0.03, 0.002, 0.05, B, 2000); break;
      case 'fire':
        this.noise(now, 0.35, 0.14, 'lowpass', 900, B);
        this.tone(220, now, 0.28, 'sawtooth', 0.05, 0.005, 0.2, B, 600); break;
      case 'ice':
        [1800, 2200, 2700].forEach((f, i) => this.tone(f, now + i * 0.04, 0.2, 'sine', 0.028, 0.002, 0.15, B));
        this.noise(now, 0.25, 0.05, 'highpass', 5000, B); break;
      case 'holy':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, now + i * 0.06, 0.5, 'triangle', 0.035, 0.01, 0.3, B));
        break;
      case 'dark':
        this.tone(110, now, 0.5, 'sawtooth', 0.05, 0.01, 0.35, B, 420);
        this.tone(116, now, 0.5, 'sawtooth', 0.04, 0.01, 0.35, B, 420); break;
      case 'heal':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, now + i * 0.05, 0.25, 'sine', 0.03, 0.003, 0.15, B));
        break;
      case 'buff':
        [392, 523, 659].forEach((f, i) => this.tone(f, now + i * 0.05, 0.3, 'triangle', 0.035, 0.004, 0.2, B));
        break;
      case 'debuff':
        [523, 440, 349].forEach((f, i) => this.tone(f, now + i * 0.06, 0.3, 'triangle', 0.035, 0.004, 0.2, B));
        break;
      case 'chest':
        this.tone(784, now, 0.08, 'square', 0.03, 0.002, 0.05, B);
        this.tone(1046, now + 0.08, 0.1, 'square', 0.03, 0.002, 0.06, B);
        this.tone(1318, now + 0.17, 0.22, 'square', 0.025, 0.002, 0.15, B); break;
      case 'door':
        this.noise(now, 0.3, 0.06, 'lowpass', 500, B);
        this.tone(90, now, 0.25, 'sine', 0.04, 0.01, 0.15, B); break;
      case 'levelup':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, now + i * 0.075, 0.35, 'square', 0.035, 0.003, 0.2, B, 6000));
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, now + i * 0.09, 0.4, 'square', 0.035, 0.004, 0.25, B, 6000));
        break;
      case 'defeat':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, now + i * 0.18, 0.5, 'triangle', 0.045, 0.01, 0.35, B));
        break;
      case 'save':
        this.tone(660, now, 0.06, 'sine', 0.03, 0.003, 0.04, B);
        this.tone(880, now + 0.08, 0.12, 'sine', 0.03, 0.003, 0.08, B); break;
      case 'step':
        this.noise(now, 0.03, 0.02, 'lowpass', 700, B); break;
      case 'guard':
        this.tone(300, now, 0.06, 'square', 0.03, 0.002, 0.04, B, 2000);
        this.noise(now, 0.06, 0.04, 'bandpass', 2500, B); break;
      case 'flee':
        this.noise(now, 0.2, 0.04, 'highpass', 2000, B); break;
      case 'transform':
        this.tone(80, now, 1.2, 'sawtooth', 0.08, 0.1, 0.8, B, 300);
        this.tone(84, now + 0.1, 1.1, 'sawtooth', 0.06, 0.1, 0.8, B, 300);
        this.noise(now, 1.0, 0.08, 'lowpass', 800, B); break;
      default: break;
    }
  }
}
