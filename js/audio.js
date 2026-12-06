// Procedural Web Audio API sound engine for Pigment Shift – The Chromatic Jungle
// Zero external audio files required; lightweight and responsive.

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.ambienceNodes = null;
    this.rollGain = null;
    this.rollFilter = null;
    this.lastTickTime = 0;
    this.lastWarnTime = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.05);
    }
    if (this.muted) {
      this.setMarbleRollSpeed(0);
    }
  }

  startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambienceNodes) return;

    // Gentle bioluminescent jungle pad (two detuned low-pass sine/triangle oscillators)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const padGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc1.type = 'sine';
    osc1.frequency.value = 110; // A2
    osc2.type = 'triangle';
    osc2.frequency.value = 164.81; // E3

    filter.type = 'lowpass';
    filter.frequency.value = 340;

    lfo.type = 'sine';
    lfo.frequency.value = 0.18;
    lfoGain.gain.value = 120;

    padGain.gain.value = 0.045;

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(padGain);
    padGain.connect(this.masterGain);

    osc1.start();
    osc2.start();
    lfo.start();

    // Continuous subtle marble roll noise loop (modulated dynamically by speed)
    const bufferSize = ctx.sampleRate * 1.5;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    this.rollFilter = ctx.createBiquadFilter();
    this.rollFilter.type = 'bandpass';
    this.rollFilter.frequency.value = 220;
    this.rollFilter.Q.value = 3.2;

    this.rollGain = ctx.createGain();
    this.rollGain.gain.value = 0;

    noiseSrc.connect(this.rollFilter);
    this.rollFilter.connect(this.rollGain);
    this.rollGain.connect(this.masterGain);
    noiseSrc.start();

    this.ambienceNodes = { osc1, osc2, lfo, noiseSrc, padGain };
  }

  setMarbleRollSpeed(speed) {
    if (!this.ctx || !this.rollGain || !this.rollFilter) return;
    if (this.muted) {
      this.rollGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      return;
    }
    const norm = Math.min(1, Math.max(0, speed / 340));
    this.rollGain.gain.setTargetAtTime(norm * 0.075, this.ctx.currentTime, 0.05);
    this.rollFilter.frequency.setTargetAtTime(160 + norm * 380, this.ctx.currentTime, 0.05);
  }

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(920, t + 0.055);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.075);
  }

  playDialTick(pitchBoost = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = performance.now();
    if (now - this.lastTickTime < 45) return;
    this.lastTickTime = now;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320 + pitchBoost * 160, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.03);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  playBridgeActivate() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [440, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.045);
      g.gain.setValueAtTime(0.11, t + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.22);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + i * 0.045);
      osc.stop(t + i * 0.045 + 0.24);
    });
  }

  playBounce(intensity = 0.5) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 + intensity * 120, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.07);
    g.gain.setValueAtTime(Math.min(0.15, 0.04 + intensity * 0.1), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.085);
  }

  playWarning() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = performance.now();
    if (now - this.lastWarnTime < 650) return;
    this.lastWarnTime = now;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.linearRampToValueAtTime(135, t + 0.16);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  playGoalReached() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.06;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.13, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.3);
    });
  }

  playVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const st = t + idx * 0.09;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.16, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.52);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.55);
    });
  }

  playGameOver() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [293.66, 261.63, 220.0, 146.83];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const st = t + idx * 0.11;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.12, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.34);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.36);
    });
  }
}
