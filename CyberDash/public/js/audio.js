/**
 * Advanced Multi-Track Procedural Synthesizer & Jukebox for CyberDash.
 * Features 5 distinct full-length procedural arcade/synthwave tracks with selectable jukebox.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.isMusicPlaying = false;
    this.musicTimer = null;
    this.currentStep = 0;

    // Track definitions
    this.tracks = [
      {
        id: 'neon-horizon',
        title: 'Neon Horizon',
        genre: 'SYNTHWAVE',
        baseBpm: 124,
        scale: [220, 261.63, 293.66, 329.63, 392.00, 440, 523.25, 587.33],
        bassPattern: [110, 110, 110, 110, 87.31, 87.31, 87.31, 87.31, 130.81, 130.81, 130.81, 130.81, 98, 98, 98, 98],
        leadPattern: [0, 2, 4, 7, 5, 4, 2, 0, 1, 3, 5, 7, 6, 4, 2, 1],
        wave: 'sawtooth',
        filterFreq: 750
      },
      {
        id: 'cyber-pulse',
        title: 'Cyber Pulse',
        genre: 'ELECTRO',
        baseBpm: 136,
        scale: [146.83, 174.61, 196.00, 220.00, 261.63, 293.66, 349.23, 392.00],
        bassPattern: [73.42, 0, 73.42, 73.42, 58.27, 0, 58.27, 58.27, 87.31, 0, 87.31, 87.31, 65.41, 0, 65.41, 65.41],
        leadPattern: [2, 4, 5, 4, 2, 0, 1, 2, 3, 5, 6, 5, 3, 2, 0, 2],
        wave: 'square',
        filterFreq: 900
      },
      {
        id: '8bit-odyssey',
        title: '8-Bit Odyssey',
        genre: 'CHIPTUNE',
        baseBpm: 142,
        scale: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25],
        bassPattern: [130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 196.00, 196.00, 130.81, 130.81, 196.00, 196.00, 220.00, 220.00, 196.00, 196.00],
        leadPattern: [0, 4, 7, 11, 7, 4, 0, 2, 4, 7, 9, 7, 4, 2, 0, 4],
        wave: 'square',
        filterFreq: 1400
      },
      {
        id: 'midnight-drive',
        title: 'Midnight Drive',
        genre: 'OUTRUN',
        baseBpm: 114,
        scale: [174.61, 196.00, 220.00, 246.94, 261.63, 293.66, 329.63, 349.23],
        bassPattern: [87.31, 87.31, 0, 87.31, 110.00, 110.00, 0, 110.00, 98.00, 98.00, 0, 98.00, 82.41, 82.41, 0, 82.41],
        leadPattern: [4, 6, 7, 6, 4, 2, 0, 2, 3, 5, 7, 5, 3, 2, 0, 4],
        wave: 'sawtooth',
        filterFreq: 600
      },
      {
        id: 'hyper-turbo',
        title: 'Hyper Turbo',
        genre: 'HARDCORE ARCADE',
        baseBpm: 152,
        scale: [164.81, 196.00, 220.00, 246.94, 293.66, 329.63, 392.00, 440.00],
        bassPattern: [82.41, 82.41, 82.41, 82.41, 82.41, 82.41, 98.00, 98.00, 110.00, 110.00, 110.00, 110.00, 73.42, 73.42, 82.41, 82.41],
        leadPattern: [7, 5, 4, 2, 5, 4, 2, 0, 7, 6, 5, 3, 5, 4, 2, 0],
        wave: 'sawtooth',
        filterFreq: 1100
      }
    ];

    this.currentTrackIndex = 0;
    this.currentTempo = this.tracks[0].baseBpm;
    this.comboNotes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
  }

  init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.24, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);
    } catch (e) {
      console.warn('Web Audio API not supported', e);
    }
  }

  ensureContext() {
    if (!this.ctx) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime);
    }
    return this.muted;
  }

  getCurrentTrack() {
    return this.tracks[this.currentTrackIndex];
  }

  selectTrack(index) {
    this.currentTrackIndex = (index + this.tracks.length) % this.tracks.length;
    this.currentTempo = this.tracks[this.currentTrackIndex].baseBpm;
    this.currentStep = 0;
    return this.getCurrentTrack();
  }

  nextTrack() {
    return this.selectTrack(this.currentTrackIndex + 1);
  }

  prevTrack() {
    return this.selectTrack(this.currentTrackIndex - 1);
  }

  // --- SOUND EFFECTS ---

  playJump() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.14);
  }

  playDoubleJump() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.15);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  playCollect(combo = 1) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const noteIdx = Math.min(combo - 1, this.comboNotes.length - 1);
    const freq = this.comboNotes[noteIdx];

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.18);

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  playHeartCollect() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const freqs = [698.46, 880.00, 1046.50];
    freqs.forEach((freq, idx) => {
      const now = this.ctx.currentTime + idx * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.18);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.22);
    });
  }

  playMilestone() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const freqs = [523.25, 659.25, 783.99, 1046.50];
    freqs.forEach((freq, idx) => {
      const now = this.ctx.currentTime + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.22);
    });
  }

  playHurt() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.linearRampToValueAtTime(90, now + 0.16);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  playCrash() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(140, now);
    subOsc.frequency.exponentialRampToValueAtTime(25, now + 0.35);

    subGain.gain.setValueAtTime(0.6, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);

    subOsc.start(now);
    subOsc.stop(now + 0.38);

    const bufferSize = this.ctx.sampleRate * 0.25;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + 0.25);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.5, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);

    noise.start(now);
    noise.stop(now + 0.25);
  }

  playLaserShot() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.1);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  playExplosion() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.18);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  playSnailSlow() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.35);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.38);
  }

  playJetThrust() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.25);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  playSpringBoing() {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(750, now + 0.22);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.25);
  }

  // --- MUSIC ENGINE ---

  startMusic() {
    if (this.isMusicPlaying) return;
    this.ensureContext();
    if (!this.ctx) return;

    this.isMusicPlaying = true;
    this.currentStep = 0;
    this.scheduleNextBeat();
  }

  stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  updateTempo(speedRatio) {
    const track = this.getCurrentTrack();
    this.currentTempo = Math.min(track.baseBpm + 30, track.baseBpm + (speedRatio - 1) * 22);
  }

  scheduleNextBeat() {
    if (!this.isMusicPlaying || !this.ctx) return;

    const sixteenthDuration = (60 / this.currentTempo) / 4;

    // Skip scheduling audio nodes while AudioContext is suspended to avoid queued bursts
    if (this.ctx.state !== 'running') {
      this.musicTimer = setTimeout(() => {
        this.scheduleNextBeat();
      }, sixteenthDuration * 1000);
      return;
    }

    const now = this.ctx.currentTime;
    const track = this.getCurrentTrack();

    // 1. Bassline Layer
    const bassIdx = this.currentStep % track.bassPattern.length;
    const bassFreq = track.bassPattern[bassIdx];
    if (bassFreq > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = track.wave;
      osc.frequency.setValueAtTime(bassFreq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(track.filterFreq, now);
      filter.frequency.exponentialRampToValueAtTime(track.filterFreq * 0.3, now + sixteenthDuration * 0.9);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + sixteenthDuration * 0.9);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + sixteenthDuration * 0.9);
    }

    // 2. Melody Lead Arpeggio
    if (this.currentStep % 2 === 0) {
      const leadIdx = Math.floor(this.currentStep / 2) % track.leadPattern.length;
      const noteOffset = track.leadPattern[leadIdx];
      const leadFreq = track.scale[noteOffset % track.scale.length];

      if (leadFreq) {
        const leadOsc = this.ctx.createOscillator();
        const leadFilter = this.ctx.createBiquadFilter();
        const leadGain = this.ctx.createGain();

        leadOsc.type = 'triangle';
        leadOsc.frequency.setValueAtTime(leadFreq, now);

        leadFilter.type = 'bandpass';
        leadFilter.frequency.setValueAtTime(leadFreq * 1.5, now);

        leadGain.gain.setValueAtTime(0.16, now);
        leadGain.gain.exponentialRampToValueAtTime(0.005, now + sixteenthDuration * 1.8);

        leadOsc.connect(leadFilter);
        leadFilter.connect(leadGain);
        leadGain.connect(this.musicGain);

        leadOsc.start(now);
        leadOsc.stop(now + sixteenthDuration * 1.8);
      }
    }

    // 3. Cyber Hi-Hat Rhythm
    if (this.currentStep % 4 === 2) {
      const hatOsc = this.ctx.createOscillator();
      const hatGain = this.ctx.createGain();
      hatOsc.type = 'sine';
      hatOsc.frequency.setValueAtTime(3500 + Math.random() * 500, now);

      hatGain.gain.setValueAtTime(0.08, now);
      hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      hatOsc.connect(hatGain);
      hatGain.connect(this.musicGain);

      hatOsc.start(now);
      hatOsc.stop(now + 0.04);
    }

    this.currentStep++;
    this.musicTimer = setTimeout(() => {
      this.scheduleNextBeat();
    }, sixteenthDuration * 1000);
  }
}

window.audioEngine = new SoundEngine();
