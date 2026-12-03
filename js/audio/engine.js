// audio/engine.js — WebAudio graph, music scheduler and synth voices
import { TRACKS, SEMI, CHORDS, midiToFreq } from './tracks.js';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.delay = null;
    this.track = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.muted = false;
    this.unlocked = false;
    this.noiseBuf = null;
    this.volume = 0.8;
  }

  unlock() {
    if (this.unlocked) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.34;
      this.musicBus.connect(this.master);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.5;
      this.sfxBus.connect(this.master);

      // dreamy feedback delay for arps
      this.delay = this.ctx.createDelay(1.0);
      this.delay.delayTime.value = 0.32;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.26;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.16;
      this.delay.connect(fb); fb.connect(this.delay);
      this.delay.connect(wet); wet.connect(this.musicBus);

      this.noiseBuf = this.makeNoise();
      this.unlocked = true;
      if (this.pendingTrack) {
        const t = this.pendingTrack; this.pendingTrack = null;
        this.playMusic(t);
      }
    } catch (e) { console.warn('Audio unavailable', e); }
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 1.2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(m ? 0 : this.volume, this.ctx.currentTime + 0.12);
    }
  }

  toggleMuted() { this.setMuted(!this.muted); return this.muted; }

  playMusic(name, opts = {}) {
    if (!name) return;
    if (!this.unlocked) { this.pendingTrack = name; return; }
    if (this.track === name && !opts.restart) return;
    this.stopMusic(0.18);
    const tr = TRACKS[name];
    if (!tr) return;
    this.track = name;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicBus.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.musicBus.gain.linearRampToValueAtTime(0.34, this.ctx.currentTime + 0.5);
    clearInterval(this.timer);
    this.timer = setInterval(() => this.schedule(), 45);
    this.schedule();
  }

  stopMusic(fade = 0.4) {
    if (!this.ctx) return;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.musicBus) {
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicBus.gain.setValueAtTime(this.musicBus.gain.value || 0.0001, this.ctx.currentTime);
      this.musicBus.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + fade);
    }
    this.track = null;
  }

  schedule() {
    if (!this.ctx || !this.track) return;
    const tr = TRACKS[this.track];
    if (!tr) return;
    const stepDur = 60 / tr.bpm / 2; // eighth notes
    const total = tr.prog.length * 8;
    while (this.nextTime < this.ctx.currentTime + 0.2) {
      this.playStep(tr, this.step % total, this.nextTime, stepDur);
      this.step++;
      this.nextTime += stepDur;
      if (!tr.loop && this.step >= total) {
        this.stopMusic(1.4);
        break;
      }
    }
  }

  playStep(tr, step, t, dur) {
    const bar = Math.floor(step / 8);
    const beat = step % 8;
    const [rootName, quality] = tr.prog[bar % tr.prog.length];
    const root = 48 + SEMI[rootName];
    const tones = CHORDS[quality] || CHORDS.maj;
    const g = tr.gain || 0.7;

    // bass
    if (tr.bassDrive) {
      if (beat === 0 || beat === 2 || beat === 4 || beat === 6) {
        this.tone(midiToFreq(root - 24), t, dur * 0.8, 'triangle', 0.075 * g, 0.004, 0.05, this.musicBus);
      }
    } else if (beat === 0 || beat === 4 || (tr.sparse && beat === 3)) {
      this.tone(midiToFreq(root - 24), t, dur * 1.6, 'triangle', 0.06 * g, 0.01, 0.18, this.musicBus);
    }

    // pad
    if (tr.pad && beat === 0) {
      const padGain = tr.sparse ? 0.022 : 0.028;
      tones.forEach((iv, i) => {
        this.tone(midiToFreq(root + 12 + iv), t, dur * 8.2, 'sine', padGain * g, 0.5, 0.9, this.musicBus, 700 + i * 120);
      });
    }

    // arpeggio
    if (tr.arp) {
      const idx = tr.arp[beat];
      if (idx !== null) {
        const tone = tones[idx % tones.length] + (idx >= tones.length ? 12 : 0);
        const type = tr.arpType || 'triangle';
        const bus = this.delay;
        const gain = (tr.sparse ? 0.014 : 0.022) * g;
        this.tone(midiToFreq(root + (tr.arpOct || 12) + tone), t, dur * 0.85, type, gain, 0.006, 0.08, bus);
      }
    }

    // lead
    if (tr.lead && tr.lead[beat] !== null && tr.lead[beat] !== undefined) {
      const iv = tr.lead[beat];
      const type = tr.leadType || 'square';
      this.tone(midiToFreq(root + 24 + iv), t, dur * 1.05, type, 0.032 * g, 0.008, 0.1, this.musicBus, 2600);
    }

    // drums
    if (tr.drums && tr.drums !== false) {
      if (tr.drums === 'full' || tr.drums === 'heavy') {
        if (beat === 0 || beat === 3 || beat === 4) this.kick(t, tr.drums === 'heavy' ? 0.12 : 0.09);
        if (beat === 2 || beat === 6) this.snare(t, tr.drums === 'heavy' ? 0.05 : 0.038);
      }
      if (beat % 2 === 1) this.hat(t, tr.drums === 'full' ? 0.022 : 0.013);
    }
  }

  tone(freq, time, dur, type, gain, attack, release, dest, filterFreq) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gain, time + attack);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain * 0.55), time + Math.max(attack + 0.01, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur + release);
    let node = o;
    if (filterFreq) {
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = filterFreq; f.Q.value = 0.4;
      node.connect(f); node = f;
    }
    node.connect(g);
    g.connect(dest || this.master);
    o.start(time);
    o.stop(time + dur + release + 0.05);
  }

  noise(time, dur, gain, filterType, filterFreq, dest) {
    if (!this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType || 'highpass'; f.frequency.value = filterFreq || 3000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.sfxBus);
    src.start(time, Math.random() * 0.4);
    src.stop(time + dur + 0.02);
  }

  kick(t, gain = 0.1) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    o.connect(g); g.connect(this.musicBus);
    o.start(t); o.stop(t + 0.2);
  }
  snare(t, gain = 0.04) {
    this.noise(t, 0.12, gain, 'bandpass', 1800, this.musicBus);
    this.tone(190, t, 0.05, 'triangle', gain * 0.6, 0.002, 0.03, this.musicBus);
  }
  hat(t, gain = 0.015) {
    this.noise(t, 0.035, gain, 'highpass', 7000, this.musicBus);
  }
}
