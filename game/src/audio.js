// Every sound is synthesised with WebAudio: soft plucked notes, birdsong,
// a bicycle bell, quest chimes. Nothing is loaded from anywhere.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.melodyTimer = 0;
    this.noteIndex = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur = 0.25, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  pluck(freq, delay = 0, gain = 0.10) {
    this.tone(freq, 0.9, 'triangle', gain, null, delay);
    this.tone(freq * 2, 0.35, 'sine', gain * 0.35, null, delay);
  }

  // A slow wandering folk tune in D major, one note every couple of beats.
  update(dt, playing) {
    if (!this.ctx || this.muted || !playing) return;
    this.melodyTimer -= dt;
    if (this.melodyTimer > 0) return;
    this.melodyTimer = 1.28;
    const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 493.88, 440,
      369.99, 329.63, 293.66, 246.94, 293.66, 369.99, 440, 369.99];
    const freq = scale[this.noteIndex % scale.length];
    this.noteIndex++;
    if (this.noteIndex % 4 !== 3) this.pluck(freq, 0, 0.055);
    if (this.noteIndex % 8 === 0) this.pluck(146.83, 0, 0.07);
    if (Math.random() < 0.16) this.bird();
  }

  bird() {
    const base = 2400 + Math.random() * 900;
    this.tone(base, 0.12, 'sine', 0.035, base * 1.35);
    this.tone(base * 1.2, 0.10, 'sine', 0.03, base * 0.9, 0.14);
  }

  step(onBike) {
    if (onBike) this.tone(180 + Math.random() * 40, 0.05, 'triangle', 0.015);
    else this.tone(95 + Math.random() * 30, 0.07, 'sine', 0.03, 60);
  }

  bell() {
    this.tone(1567, 0.7, 'sine', 0.12);
    this.tone(2093, 0.5, 'sine', 0.07, null, 0.02);
    this.tone(1567, 0.7, 'sine', 0.10, null, 0.22);
  }

  pickup() {
    this.pluck(880, 0, 0.12);
    this.pluck(1318, 0.09, 0.12);
  }

  stamp() {
    [587.33, 739.99, 880].forEach((f, i) => this.pluck(f, i * 0.1, 0.11));
  }

  questDone() {
    [440, 554.37, 659.25, 880].forEach((f, i) => this.pluck(f, i * 0.13, 0.13));
  }

  fanfare() {
    [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      this.pluck(f, i * 0.16, 0.15);
      this.tone(f / 2, 1.4, 'triangle', 0.06, null, i * 0.16);
    });
  }

  page() { this.tone(620, 0.16, 'triangle', 0.05, 940); }
  talk() { this.tone(520, 0.09, 'sine', 0.06, 660); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
