// Procedural Web Audio API Sound Effects & Multi-Track Cartoon Theme Sequencer

class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicEnabled = true;
    this.currentTrack = null;
    this.stepIdx = 0;
    this.timerId = null;
  }

  ensureCtx() {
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

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled) {
      this.stopMusic(false);
    } else if (this.currentTrack) {
      this.playMusic(this.currentTrack);
    }
    return this.musicEnabled;
  }

  playTone({ freq = 300, endFreq = 120, duration = 0.12, type = 'square', gain = 0.16, delay = 0 }) {
    if (!this.enabled) return;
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

  playMusicNote(freq, duration, type = 'triangle', gain = 0.075) {
    if (!this.musicEnabled || !freq) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.92);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playDrum(isKick) {
    if (!this.musicEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isKick ? 140 : 260, now);
    osc.frequency.exponentialRampToValueAtTime(isKick ? 42 : 95, now + 0.09);
    g.gain.setValueAtTime(isKick ? 0.12 : 0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playMusic(trackId) {
    this.currentTrack = trackId;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (!this.musicEnabled) return;

    const track = TRACKS[trackId] || TRACKS.menu;
    this.stepIdx = 0;
    const stepMs = Math.round((60 / track.bpm / 2) * 1000);

    this.timerId = setInterval(() => {
      if (!this.musicEnabled) return;
      const i = this.stepIdx % track.lead.length;
      const leadFreq = track.lead[i];
      const bassFreq = track.bass[i % track.bass.length];

      if (leadFreq) {
        this.playMusicNote(leadFreq, stepMs / 1000, track.leadType || 'square', 0.085);
      }
      if (bassFreq) {
        this.playMusicNote(bassFreq, stepMs / 1000, 'triangle', 0.095);
      }
      if (track.drums[i % track.drums.length] === 1) {
        this.playDrum(true);
      } else if (track.drums[i % track.drums.length] === 2) {
        this.playDrum(false);
      }
      this.stepIdx++;
    }, stepMs);
  }

  stopMusic(clearTrack = true) {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (clearTrack) this.currentTrack = null;
  }

  playNoise({ duration = 0.1, gain = 0.18, filterFreq = 800 }) {
    if (!this.enabled) return;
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

// Cartoon-inspired looping arcade themes (frequencies in Hz, 0 = rest)
const TRACKS = {
  menu: {
    bpm: 136,
    leadType: 'sawtooth',
    lead: [
      523, 0, 659, 784, 880, 0, 784, 659,
      587, 0, 698, 880, 784, 659, 587, 0,
      523, 659, 784, 1046, 880, 784, 659, 523,
      587, 659, 784, 659, 523, 0, 392, 0
    ],
    bass: [131, 196, 131, 196, 147, 220, 196, 147],
    drums: [1, 0, 2, 0, 1, 1, 2, 0]
  },
  // Chhota Bheem / Dholakpur heroic dholak-style theme
  dholakpur_palace: {
    bpm: 148,
    leadType: 'square',
    lead: [523, 587, 659, 659, 784, 659, 587, 523, 587, 659, 587, 523, 440, 523, 587, 0],
    bass: [131, 196, 131, 196, 147, 220, 131, 196],
    drums: [1, 2, 1, 0, 1, 2, 1, 2]
  },
  dholakpur_akhada: {
    bpm: 152,
    leadType: 'sawtooth',
    lead: [440, 523, 587, 659, 587, 523, 440, 392, 440, 523, 659, 784, 659, 587, 523, 0],
    bass: [110, 165, 110, 165, 131, 196, 110, 165],
    drums: [1, 2, 1, 2, 1, 1, 2, 0]
  },
  // Oggy bouncy slapstick cartoon title groove
  oggy_house: {
    bpm: 162,
    leadType: 'triangle',
    lead: [523, 0, 659, 622, 659, 0, 784, 0, 698, 659, 587, 523, 494, 587, 523, 0],
    bass: [131, 262, 165, 262, 147, 294, 196, 247],
    drums: [1, 2, 1, 2, 1, 2, 1, 2]
  },
  // Furfuri Nagar upbeat comedy street beat
  furfuri_nagar: {
    bpm: 144,
    leadType: 'square',
    lead: [494, 523, 587, 0, 659, 587, 523, 494, 440, 494, 523, 587, 523, 494, 440, 0],
    bass: [147, 220, 147, 220, 131, 196, 110, 165],
    drums: [1, 0, 2, 1, 1, 0, 2, 2]
  },
  // Tom & Jerry fast classic chase ragtime
  living_room: {
    bpm: 168,
    leadType: 'triangle',
    lead: [587, 659, 698, 784, 698, 659, 587, 523, 587, 659, 784, 880, 784, 698, 659, 0],
    bass: [147, 294, 196, 294, 131, 262, 196, 247],
    drums: [1, 2, 1, 2, 1, 2, 1, 2]
  },
  // Shinchan Kasukabe superhero synth
  kasukabe: {
    bpm: 156,
    leadType: 'square',
    lead: [659, 659, 784, 0, 880, 784, 659, 587, 523, 587, 659, 784, 659, 587, 523, 0],
    bass: [165, 165, 196, 196, 131, 131, 147, 196],
    drums: [1, 0, 2, 0, 1, 1, 2, 0]
  }
};

export const sfx = new SoundFX();
