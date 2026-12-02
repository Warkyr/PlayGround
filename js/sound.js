// Tiny procedural sound engine. No external audio assets.
/* ---------------- SOUND ---------------- */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }
  ensure() {
    if (this.muted) return false;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.42;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    } catch (e) { return false; }
  }
  tone(freq, dur = 0.12, type = 'sine', gain = 0.16, delay = 0, slideTo = null) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }
  noise(dur = 0.12, gain = 0.08, delay = 0, freq = 900) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0 + dur);
  }
  click() { this.tone(620, 0.055, 'triangle', 0.08); }
  hover() { this.tone(980, 0.03, 'sine', 0.025); }
  cash() {
    this.tone(880, 0.1, 'triangle', 0.11, 0);
    this.tone(1174, 0.12, 'triangle', 0.1, 0.075);
    this.tone(1568, 0.18, 'sine', 0.09, 0.15);
    this.noise(0.07, 0.035, 0.02, 2400);
  }
  ding() {
    this.tone(1046, 0.22, 'sine', 0.12);
    this.tone(1568, 0.32, 'sine', 0.075, 0.07);
  }
  serve() {
    this.tone(740, 0.08, 'triangle', 0.08);
    this.tone(988, 0.1, 'triangle', 0.07, 0.06);
  }
  build() {
    this.tone(150, 0.14, 'square', 0.10, 0, 90);
    this.noise(0.15, 0.07, 0.02, 500);
    this.tone(520, 0.09, 'triangle', 0.06, 0.12);
  }
  error() {
    this.tone(220, 0.12, 'sawtooth', 0.07);
    this.tone(170, 0.18, 'sawtooth', 0.06, 0.08);
  }
  clean() { this.noise(0.22, 0.05, 0, 1600); this.tone(880, 0.07, 'sine', 0.04, 0.08); }
  hire() { this.tone(523, 0.1, 'triangle', 0.08); this.tone(659, 0.1, 'triangle', 0.08, 0.08); this.tone(784, 0.18, 'sine', 0.08, 0.16); }
  angry() { this.tone(320, 0.14, 'sawtooth', 0.06, 0, 200); }
  day() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.26, 'sine', 0.085, i * 0.12));
  }
}
const sfx = new SoundEngine();
export { SoundEngine, sfx };
