// audio.js — tiny synthesised sound effects, no audio files.
// Everything is an oscillator/noise burst through WebAudio, created lazily
// on the first key press so browsers' autoplay rules are respected.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freqFrom, freqTo, duration, type, gain) {
    if (!this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + duration);
      amp.gain.setValueAtTime(gain, now);
      amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(amp);
      amp.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Sound is garnish; a failure must never break the game.
    }
  }

  play(kind) {
    this.ensure();
    if (!this.ctx) return;
    if (kind === 'hit') this.tone(180, 70, 0.09, 'square', 0.16);
    else if (kind === 'heavy') this.tone(120, 40, 0.16, 'sawtooth', 0.22);
    else if (kind === 'block') this.tone(520, 380, 0.06, 'triangle', 0.1);
    else if (kind === 'special') this.tone(300, 900, 0.22, 'sawtooth', 0.12);
    else if (kind === 'ko') this.tone(320, 40, 0.7, 'sawtooth', 0.25);
  }
}
