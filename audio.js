/**
 * Lightweight Web Audio SFX — original tones, no commercial samples.
 */

export class SandAudio {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    this.enabled = true;
    this.master = 0.42;
    this._shootGate = 0;
  }

  async unlock() {
    this.ensure();
    if (this.ctx?.state === "suspended") await this.ctx.resume();
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
  }

  setEnabled(on) {
    this.enabled = on;
  }

  /**
   * @param {number} freq
   * @param {number} dur
   * @param {OscillatorType} [type]
   * @param {number} [gain]
   * @param {number} [when]
   * @param {number} [slide]
   */
  tone(freq, dur, type = "square", gain = 0.12, when = 0, slide = 0) {
    if (!this.enabled) return;
    this.ensure();
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain * this.master, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.03, dur));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }

  shoot() {
    const now = performance.now();
    if (now - this._shootGate < 40) return;
    this._shootGate = now;
    this.tone(640, 0.045, "square", 0.14, 0, -180);
  }

  hit() {
    this.tone(200, 0.04, "triangle", 0.12);
  }

  explode() {
    this.tone(140, 0.12, "sawtooth", 0.22, 0, -70);
    this.tone(80, 0.18, "triangle", 0.16, 0.02);
  }

  build() {
    this.tone(320, 0.06, "triangle", 0.16);
    this.tone(480, 0.07, "square", 0.12, 0.04);
  }

  raid() {
    this.tone(260, 0.09, "square", 0.18);
    this.tone(390, 0.11, "triangle", 0.14, 0.05);
  }

  win() {
    for (let i = 0; i < 6; i++) {
      this.tone(280 * Math.pow(1.18, i), 0.11, "square", 0.18, i * 0.07);
    }
  }

  lose() {
    this.tone(220, 0.22, "sawtooth", 0.2, 0, -100);
    this.tone(140, 0.3, "triangle", 0.16, 0.1, -40);
  }
}
