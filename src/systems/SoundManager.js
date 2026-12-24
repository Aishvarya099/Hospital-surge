/**
 * Synthesized Web Audio API sound effects (no external audio assets required).
 * Safely no-ops in non-browser/test environments.
 */
export class SoundManager {
  constructor() {
    this.muted = false;
    this.ctx = null;
  }

  ensureContext() {
    if (this.muted || typeof window === 'undefined') return null;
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

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration = 0.1, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playSpawn() {
    this.playTone(520, 0.09, 'sine', 0.05);
  }

  playValid() {
    this.playTone(587, 0.09, 'triangle', 0.08, 0);
    this.playTone(880, 0.14, 'triangle', 0.08, 0.07);
  }

  playInvalid() {
    this.playTone(190, 0.16, 'sawtooth', 0.07, 0);
    this.playTone(150, 0.18, 'sawtooth', 0.06, 0.08);
  }

  playHazard() {
    this.playTone(440, 0.12, 'square', 0.05, 0);
    this.playTone(330, 0.15, 'square', 0.05, 0.12);
  }

  playComplete() {
    this.playTone(659, 0.1, 'triangle', 0.07, 0);
    this.playTone(784, 0.1, 'triangle', 0.07, 0.08);
    this.playTone(1046, 0.18, 'triangle', 0.08, 0.16);
  }
}
