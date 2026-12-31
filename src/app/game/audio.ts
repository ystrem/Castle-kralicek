import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SaveStore } from './save';

@Injectable({ providedIn: 'root' })
export class GameAudio {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly save = inject(SaveStore);
  private ctx: AudioContext | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private beatStep = 0;

  private ensureContext(): AudioContext | null {
    if (!this.isBrowser || this.save.state().muted) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  private tone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    vol = 0.14,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol = 0.09, filterFreq = 900): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  playSwing(): void {
    this.noise(0.09, 0.08, 1200);
    this.tone(320, 140, 0.08, 'sine', 0.06);
  }

  playHit(heavy = false): void {
    this.noise(heavy ? 0.14 : 0.08, heavy ? 0.16 : 0.11, heavy ? 420 : 750);
    this.tone(heavy ? 180 : 240, 60, heavy ? 0.14 : 0.09, 'square', heavy ? 0.12 : 0.08);
  }

  playBlock(): void {
    this.tone(680, 420, 0.09, 'square', 0.1);
    this.tone(940, 620, 0.06, 'triangle', 0.08);
  }

  playJump(): void {
    this.tone(240, 520, 0.12, 'triangle', 0.09);
  }

  playMagic(element: 'fire' | 'ice' | 'poison' | 'lightning' | 'rainbow'): void {
    switch (element) {
      case 'fire':
        this.noise(0.28, 0.16, 480);
        this.tone(220, 95, 0.25, 'sawtooth', 0.08);
        break;
      case 'ice':
        this.tone(1100, 1650, 0.12, 'sine', 0.1);
        this.tone(1500, 920, 0.2, 'triangle', 0.09, 0.06);
        break;
      case 'poison':
        this.tone(320, 180, 0.18, 'sawtooth', 0.07);
        this.tone(420, 220, 0.16, 'sine', 0.08, 0.08);
        break;
      case 'lightning':
        this.noise(0.14, 0.14, 2400);
        this.tone(920, 180, 0.16, 'sawtooth', 0.1);
        break;
      case 'rainbow':
        [523, 659, 784, 1046].forEach((n, i) => {
          this.tone(n, n * 1.05, 0.16, 'triangle', 0.09, i * 0.055);
        });
        break;
    }
  }

  playCoin(): void {
    this.tone(988, 1318, 0.08, 'sine', 0.08);
    this.tone(1318, 1568, 0.1, 'sine', 0.08, 0.05);
  }

  playCarrot(): void {
    this.noise(0.06, 0.12, 1700);
    this.tone(380, 620, 0.12, 'triangle', 0.1);
  }

  playGiantCarrot(): void {
    [261, 329, 392, 523, 659, 784].forEach((f, i) => {
      this.tone(f, f * 1.06, 0.16, 'square', 0.07, i * 0.06);
    });
  }

  playHorn(): void {
    this.tone(196, 196, 0.35, 'sawtooth', 0.1);
    this.tone(294, 300, 0.45, 'sawtooth', 0.1, 0.14);
  }

  playVictory(): void {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) => {
      this.tone(f, f, i === 5 ? 0.42 : 0.14, 'triangle', 0.12, i * 0.12);
    });
  }

  playDefeat(): void {
    [392, 349, 311, 261].forEach((f, i) => {
      this.tone(f, f * 0.94, 0.25, 'sawtooth', 0.09, i * 0.18);
    });
  }

  playClick(): void {
    this.tone(540, 660, 0.05, 'triangle', 0.07);
  }

  playBossRoar(): void {
    this.tone(130, 58, 0.42, 'sawtooth', 0.14);
    this.noise(0.32, 0.12, 260);
  }

  playDig(): void {
    this.noise(0.12, 0.14, 360);
    this.tone(140, 90, 0.12, 'triangle', 0.08);
  }

  startMusic(intense = false): void {
    this.stopMusic();
    if (!this.isBrowser || !this.save.state().musicEnabled || this.save.state().muted) return;
    // Playful medieval-arcade plucks (low volume so SFX shine)
    const melody = intense
      ? [293, 349, 440, 392, 349, 330, 293, 261]
      : [261, 329, 392, 329, 349, 440, 392, 293];
    const bass = intense
      ? [110, 110, 130, 130, 98, 98, 123, 123]
      : [130, 130, 146, 146, 110, 110, 130, 98];

    this.beatStep = 0;
    this.musicTimer = setInterval(() => {
      if (this.save.state().muted || !this.save.state().musicEnabled) return;
      const step = this.beatStep % melody.length;
      if (this.beatStep % 2 === 0) {
        this.tone(bass[step], bass[step], 0.18, 'triangle', 0.032);
      }
      this.tone(melody[step], melody[step], 0.12, 'sine', 0.025, 0.01);
      this.beatStep += 1;
    }, intense ? 230 : 280);
  }

  stopMusic(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
