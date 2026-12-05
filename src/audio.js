// Procedural Web Audio API Sound Effects & Polyphonic Arcade Music Sequencer

class SoundFX {
  constructor() {
    this.ctx = null;
    this.musicBus = null;
    this.enabled = true;
    this.musicEnabled = true;
    this.currentTrack = null;
    this.stepIdx = 0;
    this.timerId = null;
    this.htmlAudio = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        // Warm lowpass + master gain bus for smooth, non-harsh music
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 3200;
        const master = this.ctx.createGain();
        master.gain.value = 0.72;
        filter.connect(master);
        master.connect(this.ctx.destination);
        this.musicBus = filter;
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

  playMusicVoice(freq, duration, type = 'triangle', gain = 0.08, detune = 0) {
    if (!this.musicEnabled || !freq) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.musicBus) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (detune) osc.detune.setValueAtTime(detune, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.95);

    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + duration);
  }

  playChord(freqs, duration) {
    if (!this.musicEnabled || !freqs) return;
    freqs.forEach((f) => this.playMusicVoice(f, duration, 'sine', 0.038));
  }

  playPerc(hitType) {
    if (!this.musicEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.musicBus) return;
    const now = ctx.currentTime;

    if (hitType === 1) {
      // Punchy kick
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g);
      g.connect(this.musicBus);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (hitType === 2 || hitType === 3) {
      // Crisp snare (2) or closed hi-hat (3)
      const dur = hitType === 2 ? 0.09 : 0.035;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = hitType === 2 ? 1200 : 4500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(hitType === 2 ? 0.08 : 0.04, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.musicBus);
      src.start(now);
    }
  }

  playMusic(trackId) {
    this.currentTrack = trackId;
    this.stopMusic(false);
    if (!this.musicEnabled) return;

    // Try playing a real custom MP3 from assets/music/ first (e.g. bheem.mp3 for Dholakpur),
    // and fall back cleanly to the built-in synth theme if no MP3 file is present.
    const mp3Name =
      trackId === 'dholakpur_palace' || trackId === 'dholakpur_akhada' ? 'bheem' : trackId;
    const audio = new Audio(`assets/music/${mp3Name}.mp3`);
    audio.loop = true;
    audio.volume = 0.55;
    this.htmlAudio = audio;

    audio.play().catch(() => {
      if (this.htmlAudio === audio) {
        this.htmlAudio = null;
        this.startSynthLoop(trackId);
      }
    });
  }

  startSynthLoop(trackId) {
    if (!this.musicEnabled) return;
    const track = TRACKS[trackId] || TRACKS.menu;
    this.stepIdx = 0;
    const stepMs = Math.round((60 / track.bpm / 2) * 1000);

    this.timerId = setInterval(() => {
      if (!this.musicEnabled) return;
      const i = this.stepIdx % track.lead.length;
      const leadFreq = track.lead[i];
      const bassFreq = track.bass[i % track.bass.length];
      const drumHit = track.drums[i % track.drums.length];

      if (leadFreq) {
        this.playMusicVoice(leadFreq, (stepMs / 1000) * 1.15, track.leadType || 'triangle', 0.068, -6);
        this.playMusicVoice(leadFreq, (stepMs / 1000) * 1.15, 'sine', 0.045, 6);
      }
      if (bassFreq) {
        this.playMusicVoice(bassFreq, (stepMs / 1000) * 0.95, 'triangle', 0.095, 0);
      }
      if (track.chords && i % 8 === 0) {
        const chord = track.chords[Math.floor(i / 8) % track.chords.length];
        this.playChord(chord, (stepMs / 1000) * 7.2);
      }
      if (drumHit) {
        this.playPerc(drumHit);
      }
      this.stepIdx++;
    }, stepMs);
  }

  stopMusic(clearTrack = true) {
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.currentTime = 0;
      this.htmlAudio = null;
    }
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

  powerup() {
    this.playTone({ freq: 523, endFreq: 784, duration: 0.1, type: 'triangle', gain: 0.16 });
    this.playTone({ freq: 784, endFreq: 1046, duration: 0.14, type: 'triangle', gain: 0.16, delay: 0.08 });
  }

  uiClick() {
    this.playTone({ freq: 680, endFreq: 860, duration: 0.045, type: 'sine', gain: 0.08 });
  }
}

// Warm polyphonic tracks (Am - F - C - G synthwave/arcade grooves + stage themes)
const TRACKS = {
  // Smooth, heroic synthwave arcade landing theme (Am - F - C - G)
  menu: {
    bpm: 124,
    leadType: 'triangle',
    chords: [
      [220, 261.6, 329.6], // Am
      [174.6, 220, 261.6], // F
      [261.6, 329.6, 392], // C
      [196, 246.9, 293.7]  // G
    ],
    lead: [
      440, 0, 523.3, 659.3, 0, 587.3, 523.3, 440,
      349.2, 0, 440, 523.3, 0, 493.9, 440, 349.2,
      523.3, 0, 659.3, 784, 0, 659.3, 587.3, 523.3,
      392, 493.9, 587.3, 0, 659.3, 587.3, 493.9, 0
    ],
    bass: [
      110, 0, 110, 164.8, 110, 0, 110, 164.8,
      87.3, 0, 87.3, 130.8, 87.3, 0, 87.3, 130.8,
      130.8, 0, 130.8, 196, 130.8, 0, 130.8, 196,
      98, 0, 98, 146.8, 98, 123.5, 146.8, 0
    ],
    drums: [1, 3, 2, 3, 1, 3, 2, 3]
  },

  // Chhota Bheem / Dholakpur title-inspired heroic dholak theme
  dholakpur_palace: {
    title: 'Chhota Bheem — Dholakpur Theme',
    bpm: 152,
    leadType: 'triangle',
    chords: [
      [261.6, 329.6, 392],
      [293.7, 349.2, 440],
      [261.6, 329.6, 392],
      [196, 246.9, 293.7]
    ],
    lead: [
      392, 392, 440, 392, 329.6, 293.7, 329.6, 392,
      392, 392, 440, 392, 329.6, 293.7, 261.6, 293.7,
      329.6, 392, 440, 0, 329.6, 392, 440, 0,
      523.3, 523.3, 523.3, 440, 392, 329.6, 392, 0
    ],
    bass: [130.8, 196, 130.8, 196, 146.8, 220, 130.8, 196],
    drums: [1, 3, 1, 2, 1, 3, 2, 1]
  },

  dholakpur_akhada: {
    title: 'Chhota Bheem — Akhada Theme',
    bpm: 156,
    leadType: 'triangle',
    chords: [
      [261.6, 329.6, 392],
      [220, 261.6, 329.6]
    ],
    lead: [
      392, 392, 440, 392, 329.6, 293.7, 329.6, 392,
      392, 392, 440, 392, 329.6, 293.7, 261.6, 293.7,
      329.6, 392, 440, 0, 329.6, 392, 440, 0,
      523.3, 523.3, 523.3, 440, 392, 329.6, 392, 0
    ],
    bass: [130.8, 196, 130.8, 196, 110, 164.8, 130.8, 196],
    drums: [1, 2, 1, 2, 1, 3, 2, 1]
  },

  // Oggy bouncy slapstick cartoon groove
  oggy_house: {
    title: 'Oggy Slapstick Groove',
    bpm: 166,
    leadType: 'square',
    chords: [
      [261.6, 329.6, 392],
      [196, 246.9, 293.7]
    ],
    lead: [
      523.3, 0, 659.3, 622.3, 659.3, 0, 784, 0,
      698.5, 659.3, 587.3, 523.3, 493.9, 587.3, 523.3, 0,
      784, 0, 880, 830.6, 880, 0, 1046.5, 0,
      880, 784, 698.5, 659.3, 587.3, 659.3, 523.3, 0
    ],
    bass: [130.8, 261.6, 164.8, 261.6, 146.8, 293.7, 196, 246.9],
    drums: [1, 3, 2, 3, 1, 3, 2, 3]
  },

  // Furfuri Nagar upbeat comedy groove
  furfuri_nagar: {
    title: 'Furfuri Nagar Masala',
    bpm: 146,
    leadType: 'triangle',
    chords: [
      [293.7, 349.2, 440],
      [220, 261.6, 329.6]
    ],
    lead: [
      493.9, 523.3, 587.3, 0, 659.3, 587.3, 523.3, 493.9,
      440, 493.9, 523.3, 587.3, 523.3, 493.9, 440, 0,
      587.3, 659.3, 784, 0, 659.3, 587.3, 523.3, 587.3,
      523.3, 493.9, 440, 392, 440, 0, 329.6, 0
    ],
    bass: [146.8, 220, 146.8, 220, 130.8, 196, 110, 164.8],
    drums: [1, 3, 2, 1, 1, 3, 2, 2]
  },

  // Tom & Jerry fast classic chase ragtime
  living_room: {
    title: 'Classic Chase Ragtime',
    bpm: 172,
    leadType: 'triangle',
    chords: [
      [293.7, 349.2, 440],
      [261.6, 329.6, 392]
    ],
    lead: [
      587.3, 659.3, 698.5, 784, 698.5, 659.3, 587.3, 523.3,
      587.3, 659.3, 784, 880, 784, 698.5, 659.3, 0,
      880, 784, 698.5, 659.3, 587.3, 659.3, 698.5, 784,
      659.3, 587.3, 523.3, 493.9, 523.3, 0, 392, 0
    ],
    bass: [146.8, 293.7, 196, 293.7, 130.8, 261.6, 196, 246.9],
    drums: [1, 3, 2, 3, 1, 3, 2, 3]
  },

  // Shinchan Kasukabe superhero synth
  kasukabe: {
    title: 'Kasukabe Action Theme',
    bpm: 156,
    leadType: 'square',
    chords: [
      [329.6, 392, 493.9],
      [261.6, 329.6, 392]
    ],
    lead: [
      659.3, 659.3, 784, 0, 880, 784, 659.3, 587.3,
      523.3, 587.3, 659.3, 784, 659.3, 587.3, 523.3, 0,
      784, 784, 880, 0, 1046.5, 880, 784, 659.3,
      587.3, 659.3, 784, 659.3, 523.3, 0, 440, 0
    ],
    bass: [164.8, 164.8, 196, 196, 130.8, 130.8, 146.8, 196],
    drums: [1, 3, 2, 3, 1, 1, 2, 3]
  },

  // Mr. Bean quirky London comedy theme
  london_street: {
    title: 'London Comedy Theme',
    bpm: 138,
    leadType: 'triangle',
    chords: [
      [261.6, 329.6, 392],
      [220, 261.6, 329.6]
    ],
    lead: [
      523.3, 0, 493.9, 523.3, 659.3, 0, 587.3, 523.3,
      440, 0, 523.3, 587.3, 659.3, 523.3, 493.9, 0,
      523.3, 587.3, 659.3, 784, 659.3, 587.3, 523.3, 440,
      493.9, 523.3, 587.3, 0, 523.3, 0, 392, 0
    ],
    bass: [130.8, 196, 130.8, 196, 110, 164.8, 146.8, 196],
    drums: [1, 3, 2, 3, 1, 3, 2, 0]
  },

  // Doraemon bright Tokyo anime adventure theme
  tokyo_park: {
    title: 'Tokyo Gadget Theme',
    bpm: 152,
    leadType: 'triangle',
    chords: [
      [261.6, 329.6, 392],
      [174.6, 220, 261.6]
    ],
    lead: [
      523.3, 659.3, 784, 0, 880, 784, 659.3, 523.3,
      587.3, 659.3, 698.5, 784, 659.3, 587.3, 523.3, 0,
      659.3, 784, 880, 1046.5, 880, 784, 659.3, 587.3,
      523.3, 587.3, 659.3, 784, 523.3, 0, 392, 0
    ],
    bass: [130.8, 196, 130.8, 196, 174.6, 220, 196, 146.8],
    drums: [1, 3, 2, 3, 1, 1, 2, 3]
  },

  // Ben 10 Omnitrix Heroic Sci-Fi Rock
  bellwood: {
    title: 'Omnitrix Hero Theme',
    bpm: 158,
    leadType: 'sawtooth',
    chords: [
      [164.8, 196, 246.9],
      [196, 246.9, 293.7]
    ],
    lead: [
      329.6, 0, 493.9, 440, 392, 329.6, 392, 493.9,
      659.3, 0, 587.3, 493.9, 440, 392, 329.6, 0,
      392, 440, 493.9, 659.3, 784, 659.3, 587.3, 493.9,
      440, 392, 329.6, 392, 493.9, 0, 329.6, 0
    ],
    bass: [82.4, 82.4, 123.5, 110, 98, 98, 146.8, 123.5],
    drums: [1, 3, 2, 1, 1, 3, 2, 3]
  },

  // Ninja Hattori fast shinobi flute & taiko
  ninja_rooftops: {
    title: 'Iga Shinobi Theme',
    bpm: 164,
    leadType: 'triangle',
    chords: [
      [220, 261.6, 329.6],
      [164.8, 196, 246.9]
    ],
    lead: [
      440, 523.3, 659.3, 659.3, 784, 659.3, 523.3, 440,
      493.9, 587.3, 659.3, 587.3, 493.9, 440, 329.6, 0,
      659.3, 784, 880, 0, 784, 659.3, 587.3, 523.3,
      440, 523.3, 659.3, 523.3, 440, 0, 329.6, 0
    ],
    bass: [110, 164.8, 110, 164.8, 82.4, 123.5, 110, 164.8],
    drums: [1, 2, 1, 2, 1, 3, 2, 1]
  }
};

export const TRACK_TITLES = {
  menu: 'Arcade Championship Theme',
  dholakpur_palace: 'Dholakpur Heroic Theme',
  dholakpur_akhada: 'Akhada Dholak Beat',
  oggy_house: 'Oggy Slapstick Groove',
  furfuri_nagar: 'Furfuri Nagar Masala',
  living_room: 'Classic Chase Ragtime',
  kasukabe: 'Kasukabe Action Theme',
  london_street: 'London Comedy Theme',
  tokyo_park: 'Tokyo Gadget Theme',
  bellwood: 'Omnitrix Hero Theme',
  ninja_rooftops: 'Iga Shinobi Theme'
};

export const sfx = new SoundFX();
