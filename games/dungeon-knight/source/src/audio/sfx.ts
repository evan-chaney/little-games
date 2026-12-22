import { loadSettings, saveSettings } from '../core/settings';

/**
 * Procedural Web Audio sound effects. The AudioContext is created on the
 * first user gesture (browsers block audio before that).
 */
export type SfxName =
  | 'swing' | 'hit' | 'clang' | 'tick' | 'explosion' | 'key' | 'chest' | 'locked'
  | 'door' | 'hurt' | 'armor' | 'defuse' | 'enemyDie' | 'reflect' | 'victory' | 'gameover' | 'drop' | 'click'
  | 'bow' | 'wither' | 'crack' | 'shatter' | 'squish'
  | 'chill' | 'warm' | 'fade' | 'appear' | 'rumble' | 'slam';

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted = loadSettings().muted;

  /** Call from a user gesture handler. Safe to call repeatedly. */
  unlock(): void {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.35;
        this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    saveSettings({ muted });
    if (this.master) this.master.gain.value = muted ? 0 : 0.35;
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol = 0.5, delay = 0): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, filter: BiquadFilterType, f0: number, f1 = f0, delay = 0): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = filter;
    flt.frequency.setValueAtTime(f0, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt).connect(g).connect(this.master!);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  play(name: SfxName): void {
    if (!this.ctx || !this.master || this.muted) return;
    try {
      switch (name) {
        case 'swing': this.noise(0.12, 0.4, 'bandpass', 3000, 600); break;
        case 'hit': this.tone('square', 220, 80, 0.1, 0.3); this.noise(0.06, 0.3, 'lowpass', 2000); break;
        case 'clang':
          this.tone('triangle', 1250, 1180, 0.3, 0.35);
          this.tone('square', 1870, 1800, 0.18, 0.12);
          this.noise(0.05, 0.3, 'highpass', 4000);
          break;
        case 'reflect': this.tone('sine', 600, 1600, 0.2, 0.3); break;
        case 'tick': this.tone('square', 2200, 2200, 0.02, 0.08); break;
        case 'explosion':
          this.noise(0.7, 0.9, 'lowpass', 1400, 60);
          this.tone('sine', 90, 30, 0.5, 0.6);
          break;
        case 'key': this.tone('sine', 880, 880, 0.08, 0.3); this.tone('sine', 1320, 1320, 0.14, 0.3, 0.08); break;
        case 'chest':
          [440, 554, 659, 880].forEach((f, i) => this.tone('square', f, f, 0.1, 0.15, i * 0.08));
          break;
        case 'locked': this.tone('square', 160, 140, 0.08, 0.2); this.tone('square', 160, 140, 0.08, 0.2, 0.1); break;
        case 'door': this.noise(0.35, 0.35, 'lowpass', 500, 150); this.tone('sawtooth', 70, 50, 0.3, 0.1); break;
        case 'hurt': this.tone('sawtooth', 320, 90, 0.22, 0.3); break;
        case 'armor': this.tone('square', 700, 300, 0.15, 0.2); this.noise(0.08, 0.3, 'highpass', 2500); break;
        case 'defuse': this.noise(0.35, 0.35, 'highpass', 6000, 2000); this.tone('sine', 500, 900, 0.1, 0.15); break;
        case 'enemyDie': this.tone('square', 400, 60, 0.25, 0.25); this.noise(0.2, 0.2, 'lowpass', 1000, 200); break;
        case 'drop': this.tone('triangle', 300, 120, 0.15, 0.3); break;
        case 'click': this.tone('square', 900, 900, 0.03, 0.12); break;
        case 'bow': this.tone('triangle', 520, 180, 0.12, 0.25); this.noise(0.08, 0.2, 'bandpass', 1800, 900); break;
        case 'crack': this.noise(0.06, 0.35, 'highpass', 5000); this.tone('square', 1800, 1400, 0.04, 0.08); break;
        case 'shatter':
          this.noise(0.3, 0.45, 'highpass', 3500, 1500);
          [2400, 3100, 2700].forEach((f, i) => this.tone('triangle', f, f * 0.9, 0.08, 0.1, i * 0.04));
          this.noise(0.35, 0.25, 'lowpass', 700, 200, 0.12);
          break;
        case 'squish': this.tone('sine', 260, 520, 0.12, 0.3); this.tone('sine', 300, 600, 0.1, 0.2, 0.06); break;
        case 'chill': [1800, 2400, 3000].forEach((f, i) => this.tone('sine', f, f * 1.1, 0.12, 0.12, i * 0.05)); break;
        case 'warm': this.noise(0.3, 0.25, 'bandpass', 900, 500); this.tone('sine', 220, 330, 0.25, 0.12); break;
        case 'fade': this.tone('sine', 600, 200, 0.35, 0.18); break;
        case 'appear': this.tone('sawtooth', 180, 520, 0.12, 0.2); this.noise(0.1, 0.25, 'highpass', 3000); break;
        case 'rumble': this.noise(0.6, 0.35, 'lowpass', 220, 120); this.tone('triangle', 60, 50, 0.6, 0.3); break;
        case 'slam':
          this.noise(0.4, 0.6, 'lowpass', 500, 80);
          this.tone('square', 90, 40, 0.3, 0.35);
          this.noise(0.25, 0.25, 'highpass', 4000, 1500, 0.05);
          break;
        case 'wither': this.tone('sawtooth', 140, 70, 0.3, 0.25); this.noise(0.25, 0.2, 'lowpass', 600, 120); break;
        case 'victory':
          [523, 659, 784, 1046].forEach((f, i) => this.tone('square', f, f, 0.18, 0.18, i * 0.14));
          break;
        case 'gameover':
          [392, 330, 262, 196].forEach((f, i) => this.tone('triangle', f, f * 0.98, 0.3, 0.25, i * 0.22));
          break;
      }
    } catch {
      /* audio must never break gameplay */
    }
  }
}

export const sfx = new Sfx();

/** Unlock audio on the first gesture anywhere on the page. */
export function installAudioUnlock(): void {
  const unlock = () => sfx.unlock();
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) {
    window.addEventListener(ev, unlock, { passive: true });
  }
}
