// Sintetizador WebAudio: efeitos + musica de harpa em loop. Sem assets externos.

type SfxName =
  | 'click' | 'open' | 'close' | 'coin' | 'error' | 'step' | 'sparkle'
  | 'hit' | 'heal' | 'shield' | 'win' | 'lose' | 'bubble' | 'stir' | 'catch'
  | 'floo' | 'magic' | 'buzz' | 'flip';

class AudioSys {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  muted = false;
  private musicTimer: number | null = null;
  private nextNote = 0;
  private step = 0;
  private musicOn = false;

  /** Deve ser chamado apos um gesto do usuario (politica de autoplay). */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC: typeof AudioContext =
        (window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
      this.nextNote = this.ctx.currentTime + 0.1;
      this.musicTimer = window.setInterval(() => this.schedule(), 90);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.03);
    }
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    slideTo?: number,
    delay = 0,
    dest?: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest || this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  private noise(dur: number, vol: number, filterFreq = 1200, delay = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  sfx(name: SfxName): void {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'click': this.tone(660, 0.06, 'square', 0.12, 440); break;
      case 'open': this.tone(392, 0.09, 'triangle', 0.2); this.tone(587, 0.12, 'triangle', 0.2, undefined, 0.07); break;
      case 'close': this.tone(440, 0.09, 'triangle', 0.18, 294); break;
      case 'coin': this.tone(988, 0.08, 'square', 0.12); this.tone(1319, 0.18, 'square', 0.12, undefined, 0.07); break;
      case 'error': this.tone(196, 0.16, 'sawtooth', 0.14, 147); break;
      case 'step': this.noise(0.045, 0.1, 500 + Math.random() * 300); break;
      case 'sparkle': this.tone(1319, 0.1, 'sine', 0.18); this.tone(1760, 0.12, 'sine', 0.16, undefined, 0.06); this.tone(2637, 0.16, 'sine', 0.13, undefined, 0.12); break;
      case 'hit': this.noise(0.14, 0.4, 700); this.tone(160, 0.16, 'square', 0.2, 70); break;
      case 'heal': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.18, undefined, i * 0.07)); break;
      case 'shield': this.tone(330, 0.22, 'triangle', 0.22, 660); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.22, 'square', 0.13, undefined, i * 0.1)); break;
      case 'lose': [392, 349, 311, 262].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.2, undefined, i * 0.14)); break;
      case 'bubble': this.tone(880, 0.05, 'sine', 0.12, 1320); break;
      case 'stir': this.noise(0.16, 0.12, 380); break;
      case 'catch': this.tone(784, 0.09, 'square', 0.16); this.tone(1175, 0.16, 'square', 0.16, undefined, 0.08); this.tone(1568, 0.2, 'sine', 0.14, undefined, 0.16); break;
      case 'floo': this.noise(0.4, 0.25, 900); this.tone(300, 0.4, 'sine', 0.18, 1200); break;
      case 'magic': this.tone(660, 0.12, 'sine', 0.16, 1320); this.tone(990, 0.16, 'triangle', 0.12, 1980, 0.06); break;
      case 'buzz': this.tone(110, 0.25, 'sawtooth', 0.18, 90); break;
      case 'flip': this.noise(0.08, 0.2, 2400); this.tone(440, 0.06, 'triangle', 0.12, 880); break;
    }
  }

  // ---- Musica: harpa em Lá menor, 16 compassos com variacao -----------------
  private readonly bass = [45, 41, 48, 43, 45, 41, 43, 40, 45, 41, 48, 43, 50, 48, 43, 40];
  private readonly chords: Record<number, number[]> = {
    45: [57, 60, 64], // Am
    41: [53, 57, 60], // F
    48: [60, 64, 67], // C
    43: [55, 59, 62], // G
    50: [62, 66, 69], // Dm
    40: [52, 55, 59], // Em
  };

  private midi(n: number): number {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  setMusic(on: boolean): void {
    this.musicOn = on;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(on ? 0.16 : 0.0, this.ctx.currentTime, 0.2);
    }
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || !this.musicOn) return;
    const sixteenth = 0.2;
    while (this.nextNote < ctx.currentTime + 0.35) {
      const s = this.step;
      const bar = Math.floor(s / 16) % 16;
      const pos = s % 16;
      const root = this.bass[bar];
      const chord = this.chords[root] || [57, 60, 64];
      const delay = Math.max(0, this.nextNote - ctx.currentTime);
      if (pos % 8 === 0) this.tone(this.midi(root), 1.4, 'triangle', 0.32, undefined, delay, this.musicGain);
      if (pos % 8 === 4) this.tone(this.midi(root + 7), 1.1, 'triangle', 0.2, undefined, delay, this.musicGain);
      // arpejo de harpa
      const pat = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 1, 2, 1];
      const note = chord[pat[pos] % 3] + (pos % 8 === 6 ? 12 : 0);
      this.tone(this.midi(note), 0.5, 'sine', 0.22, undefined, delay, this.musicGain);
      this.tone(this.midi(note + 12), 0.25, 'sine', 0.07, undefined, delay, this.musicGain);
      // melodia esparsa
      const mel = [76, -1, -1, 74, -1, 72, -1, -1, -1, 71, -1, -1, 72, -1, -1, 69];
      const m = mel[pos];
      if (m > 0) this.tone(this.midi(m), 0.7, 'triangle', 0.16, undefined, delay, this.musicGain);
      this.nextNote += sixteenth;
      this.step = (this.step + 1) % (16 * 16);
    }
  }
}

export const audio = new AudioSys();
export type { SfxName };
