// All sound is synthesized with WebAudio: no audio files to download.
type Wave = OscillatorType;
interface Track {
  tempo: number;
  lead: Wave;
  leadVol: number;
  hat: boolean;
  melody: number[];
  bass: number[];
}

class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  private noiseBuf!: AudioBuffer;
  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  musicVolume = 0.5;
  sfxVolume = 0.8;
  private throttle = new Map<string, number>();

  /** True once the browser lets us make sound (autoplay allowed or after a user gesture). */
  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  /** Call from a user gesture; also tried once at boot in case the browser allows autoplay. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.sfxVolume;
    this.sfxBus.connect(this.master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicVolume * 0.35;
    this.musicBus.connect(this.master);
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (this.wanted) this.playTrack(this.wanted as 'kitchen' | 'title');
  }

  setVolumes(music: number, sfx: number): void {
    this.musicVolume = music;
    this.sfxVolume = sfx;
    if (!this.ctx) return;
    this.musicBus.gain.value = music * 0.35;
    this.sfxBus.gain.value = sfx;
  }

  private tone(freq: number, dur: number, wave: Wave = 'sine', vol = 0.3, slideTo?: number, delay = 0, bus?: GainNode) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus ?? this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol = 0.2, freq = 2000, q = 1, type: BiquadFilterType = 'bandpass', delay = 0) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  /** Soft voice blip for dialogue text (pitch per speaker). */
  blip(freq: number): void {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - (this.throttle.get('blip') ?? 0) < 55) return;
    this.throttle.set('blip', now);
    this.tone(freq, 0.045, 'triangle', 0.06, freq * 1.08);
  }

  play(name: string): void {
    if (!this.ctx) return;
    const now = performance.now();
    const minGap: Record<string, number> = { hover: 60, chop: 140, sift: 120, wash: 220, spray: 90, fire: 260, step: 200 };
    const last = this.throttle.get(name) ?? 0;
    if (minGap[name] && now - last < minGap[name]) return;
    this.throttle.set(name, now);
    switch (name) {
      case 'pick':
        this.tone(520, 0.08, 'triangle', 0.25, 780);
        break;
      case 'place':
        this.tone(300, 0.09, 'triangle', 0.25, 180);
        break;
      case 'chop':
        this.noise(0.05, 0.35, 3000, 2);
        this.tone(180, 0.05, 'square', 0.08);
        break;
      case 'sift':
        this.noise(0.1, 0.18, 5000, 0.8, 'highpass');
        break;
      case 'wash':
        this.tone(600 + Math.random() * 400, 0.06, 'sine', 0.15, 1200);
        this.noise(0.12, 0.08, 1500, 1);
        break;
      case 'processed':
        this.tone(880, 0.08, 'triangle', 0.2);
        this.tone(1320, 0.12, 'triangle', 0.2, undefined, 0.06);
        break;
      case 'mixDone':
      case 'bakeDone':
        this.tone(1046, 0.25, 'sine', 0.25);
        this.tone(1568, 0.35, 'sine', 0.2, undefined, 0.1);
        break;
      case 'burnWarn':
        this.tone(880, 0.1, 'square', 0.12);
        this.tone(880, 0.1, 'square', 0.12, undefined, 0.18);
        break;
      case 'burnt':
        this.noise(0.5, 0.25, 800, 0.7, 'lowpass');
        this.tone(200, 0.4, 'sawtooth', 0.1, 90);
        break;
      case 'fire':
        this.noise(0.25, 0.12, 600 + Math.random() * 600, 0.6);
        break;
      case 'fireStart':
        this.tone(660, 0.15, 'square', 0.15);
        this.tone(440, 0.15, 'square', 0.15, undefined, 0.16);
        this.tone(660, 0.15, 'square', 0.15, undefined, 0.32);
        break;
      case 'fireOut':
        this.noise(0.6, 0.2, 3000, 0.5, 'highpass');
        break;
      case 'spray':
        this.noise(0.12, 0.12, 4000, 0.5, 'highpass');
        break;
      case 'serve':
        // one bright coin "ting": a high sine plus a soft overtone
        this.tone(1976, 0.35, 'sine', 0.22);
        this.tone(2960, 0.2, 'sine', 0.07, undefined, 0.01);
        break;
      case 'reject':
        this.tone(160, 0.25, 'sawtooth', 0.15, 120);
        break;
      case 'orderNew':
        this.tone(1318, 0.5, 'sine', 0.25);
        this.tone(1760, 0.6, 'sine', 0.12, undefined, 0.02);
        break;
      case 'orderExpire':
        [392, 370, 349, 262].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.18, undefined, i * 0.15));
        break;
      case 'dash':
        this.noise(0.18, 0.2, 1200, 1.2, 'bandpass');
        break;
      case 'throw':
        this.tone(300, 0.15, 'sine', 0.15, 900);
        break;
      case 'catch':
      case 'land':
        this.tone(400, 0.07, 'triangle', 0.2, 250);
        break;
      case 'plateReturn':
        this.tone(1200, 0.05, 'triangle', 0.12);
        this.tone(1000, 0.05, 'triangle', 0.12, undefined, 0.05);
        break;
      case 'trash':
        this.noise(0.2, 0.2, 400, 1);
        break;
      case 'swap':
        this.tone(660, 0.08, 'sine', 0.2, 990);
        break;
      case 'timeWarn':
        for (let i = 0; i < 3; i++) this.tone(1000, 0.08, 'square', 0.1, undefined, i * 0.25);
        break;
      case 'end':
        this.tone(1568, 0.6, 'square', 0.15, 1400);
        break;
      case 'star':
        this.tone(1046, 0.3, 'triangle', 0.25, 2093);
        break;
      case 'hover':
        this.tone(1320, 0.03, 'sine', 0.06);
        break;
      case 'ui':
        this.tone(700, 0.05, 'triangle', 0.15);
        break;
      case 'confirm':
        this.tone(880, 0.07, 'triangle', 0.2);
        this.tone(1320, 0.1, 'triangle', 0.2, undefined, 0.05);
        break;
      case 'step':
        this.noise(0.03, 0.05, 900, 1);
        break;
    }
  }

  // ------------------------------------------------------------ music
  // Original loops: 16 steps per bar. Notes are MIDI numbers (0 = rest).
  private tracks: Record<string, Track> = {
    // bouncy kitchen loop
    kitchen: {
      tempo: 128,
      lead: 'triangle',
      leadVol: 0.25,
      hat: true,
      melody: [
        72, 0, 76, 0, 79, 0, 76, 74, 72, 0, 74, 0, 76, 0, 0, 0,
        74, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 72, 0, 0, 0,
        72, 0, 76, 0, 79, 0, 84, 0, 83, 0, 81, 79, 77, 0, 76, 0,
        74, 0, 72, 74, 76, 0, 79, 0, 72, 0, 0, 0, 0, 0, 0, 0,
      ],
      bass: [48, 55, 50, 55, 53, 60, 55, 59],
    },
    // gentle music-box theme for the title / menus (a little wistful: the shop is in debt)
    title: {
      tempo: 92,
      lead: 'sine',
      leadVol: 0.3,
      hat: false,
      melody: [
        76, 0, 0, 79, 0, 0, 81, 0, 79, 0, 76, 0, 74, 0, 0, 0,
        72, 0, 0, 74, 0, 0, 76, 0, 0, 0, 72, 0, 69, 0, 0, 0,
        76, 0, 0, 79, 0, 0, 81, 0, 84, 0, 83, 0, 81, 0, 79, 0,
        77, 0, 76, 0, 74, 0, 72, 0, 74, 0, 0, 0, 0, 0, 0, 0,
      ],
      bass: [45, 52, 41, 48, 43, 50, 43, 47],
    },
  };
  private track: Track = this.tracks.kitchen;
  private trackName: string | null = null;
  private wanted: string | null = null;

  /** Start a named loop (no-op if already playing). Waits for unlock if audio is not ready. */
  playTrack(name: 'kitchen' | 'title'): void {
    this.wanted = name;
    if (!this.ctx) return;
    if (this.trackName === name && this.musicTimer !== null) return;
    this.stopMusic();
    this.wanted = name;
    this.track = this.tracks[name];
    this.trackName = name;
    const stepDur = 60 / this.track.tempo / 4;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.step = 0;
    const tick = () => {
      const c = this.ctx!;
      while (this.nextNoteTime < c.currentTime + 0.15) {
        this.scheduleStep(this.step, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.step = (this.step + 1) % this.track.melody.length;
      }
    };
    this.musicTimer = window.setInterval(tick, 40);
  }

  startMusic(): void {
    this.playTrack('kitchen');
  }

  stopMusic(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.trackName = null;
    this.wanted = null;
  }

  private scheduleStep(i: number, t: number, d: number) {
    const c = this.ctx!;
    const note = (m: number, dur: number, wave: Wave, vol: number) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = wave;
      o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.musicBus);
      o.start(t);
      o.stop(t + dur + 0.02);
    };
    const tr = this.track;
    const m = tr.melody[i];
    if (m) {
      note(m, d * (tr.hat ? 1.8 : 4), tr.lead, tr.leadVol);
      if (!tr.hat) note(m + 12, d * 2, 'sine', tr.leadVol * 0.25); // music-box shimmer
    }
    if (i % 8 === 0) note(tr.bass[(i / 8) % tr.bass.length], d * (tr.hat ? 3 : 7), 'sine', 0.45);
    if (i % 8 === 4) note(tr.bass[((i - 4) / 8) % tr.bass.length] + 12, d * 1.5, tr.hat ? 'square' : 'triangle', tr.hat ? 0.06 : 0.12);
    if (tr.hat && i % 4 === 2) {
      // hi-hat
      const s = c.createBufferSource();
      s.buffer = this.noiseBuf;
      const f = c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 7000;
      const g = c.createGain();
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(f).connect(g).connect(this.musicBus);
      s.start(t);
      s.stop(t + 0.06);
    }
  }
}

export const audio = new AudioEngine();
