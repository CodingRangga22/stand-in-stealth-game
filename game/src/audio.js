// Generated sound for STAND-IN. No audio files: every cue is synthesized
// with WebAudio after the first user gesture, and M mutes the whole mix.
// Footsteps change with the set surface so the player hears gravel, metal,
// tile, stone, leaves, or carpet under their own feet.

class StudioAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.stepClock = 0;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.context.destination);
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, seconds, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (!this.ensure()) return;
    const ctx = this.context;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(amp).connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  noise(seconds, filterFreq, gain = 0.12, delay = 0, type = 'lowpass') {
    if (!this.ensure()) return;
    const ctx = this.context;
    const start = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter).connect(amp).connect(this.master);
    source.start(start);
  }

  footstep(surface, sprinting, crouching) {
    const gain = crouching ? 0.025 : sprinting ? 0.11 : 0.06;
    if (surface === 'gravel') this.noise(0.09, 2400, gain, 0, 'highpass');
    else if (surface === 'metal deck') {
      this.tone(620 + Math.random() * 160, 0.16, 'triangle', gain * 0.8);
      this.noise(0.05, 3200, gain * 0.5, 0, 'highpass');
    } else if (surface === 'quiet tile' || surface === 'carpet') this.noise(0.05, 700, gain * 0.6);
    else if (surface === 'stone') this.tone(180, 0.07, 'sine', gain);
    else if (surface === 'leaf litter') this.noise(0.12, 1800, gain, 0, 'bandpass');
    else this.noise(0.08, 500, gain * 0.8);
  }

  updateFootsteps(dt, game) {
    if (!game.player.moving || game.player.hiddenInRack) return;
    this.stepClock -= dt;
    if (this.stepClock <= 0) {
      this.footstep(game.set.surface, game.player.sprinting, game.player.crouching);
      this.stepClock = game.player.sprinting ? 0.24 : game.player.crouching ? 0.52 : 0.36;
    }
  }

  costumeOn() { this.noise(0.22, 1200, 0.1, 0, 'bandpass'); this.tone(520, 0.12, 'triangle', 0.1, 760, 0.05); }
  costumeOff() { this.noise(0.18, 900, 0.08, 0, 'bandpass'); this.tone(420, 0.12, 'triangle', 0.08, 300, 0.04); }
  pickup() { this.tone(660, 0.1, 'triangle', 0.12, 990); }
  placeProp() { this.tone(523, 0.14, 'triangle', 0.14); this.tone(784, 0.2, 'triangle', 0.14, null, 0.1); }
  page() { this.noise(0.14, 2600, 0.07, 0, 'highpass'); this.tone(880, 0.1, 'sine', 0.08, 1180, 0.05); }
  lureThrow() { this.noise(0.18, 2000, 0.05, 0, 'bandpass'); }
  lureLand() { this.tone(340, 0.08, 'square', 0.05, 240); this.noise(0.06, 1500, 0.06); }
  smoke() { this.noise(0.55, 650, 0.16); }
  suspicious() { this.tone(740, 0.14, 'square', 0.05, 880); }
  nearMiss() { this.tone(980, 0.12, 'triangle', 0.12, 1320); this.tone(1320, 0.16, 'triangle', 0.1, 1760, 0.1); }
  alarm() { this.tone(880, 0.22, 'square', 0.09, 660); this.tone(880, 0.22, 'square', 0.09, 660, 0.26); }
  caught() { this.tone(392, 0.3, 'sawtooth', 0.1, 196); }
  takeStart() { this.tone(1046, 0.09, 'square', 0.06); this.tone(1046, 0.09, 'square', 0.06, null, 0.14); }
  clapper() { this.noise(0.05, 3000, 0.16, 0, 'highpass'); this.noise(0.05, 2600, 0.14, 0.09, 'highpass'); }
  fanfare() {
    [523, 659, 784, 1046].forEach((freq, i) => this.tone(freq, 0.28, 'triangle', 0.14, null, i * 0.13));
  }
}
