// Procedural Web Audio API sound effects for arcade cartoon combat

class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  playTone({ freq = 300, endFreq = 120, duration = 0.12, type = 'square', gain = 0.16, delay = 0 }) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playNoise({ duration = 0.1, gain = 0.18, filterFreq = 800 }) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    noise.start();
  }

  punch() {
    this.playTone({ freq: 240, endFreq: 75, duration: 0.09, type: 'triangle', gain: 0.2 });
    this.playNoise({ duration: 0.06, gain: 0.14, filterFreq: 1200 });
  }

  heavyHit() {
    this.playTone({ freq: 180, endFreq: 42, duration: 0.18, type: 'sawtooth', gain: 0.24 });
    this.playNoise({ duration: 0.14, gain: 0.25, filterFreq: 700 });
  }

  block() {
    this.playTone({ freq: 620, endFreq: 380, duration: 0.07, type: 'square', gain: 0.12 });
  }

  jump() {
    this.playTone({ freq: 220, endFreq: 520, duration: 0.11, type: 'sine', gain: 0.13 });
  }

  dash() {
    this.playNoise({ duration: 0.08, gain: 0.12, filterFreq: 1800 });
  }

  special() {
    this.playTone({ freq: 260, endFreq: 880, duration: 0.22, type: 'sawtooth', gain: 0.2 });
    this.playTone({ freq: 520, endFreq: 180, duration: 0.25, type: 'square', gain: 0.16, delay: 0.1 });
  }

  roundStart() {
    this.playTone({ freq: 440, endFreq: 440, duration: 0.12, type: 'square', gain: 0.12 });
    this.playTone({ freq: 660, endFreq: 660, duration: 0.22, type: 'square', gain: 0.14, delay: 0.14 });
  }

  ko() {
    this.playTone({ freq: 340, endFreq: 65, duration: 0.55, type: 'sawtooth', gain: 0.25 });
    this.playNoise({ duration: 0.35, gain: 0.22, filterFreq: 500 });
  }

  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone({
        freq: n,
        endFreq: n,
        duration: 0.16,
        type: 'triangle',
        gain: 0.15,
        delay: idx * 0.12
      });
    });
  }
}

export const sfx = new SoundFX();
