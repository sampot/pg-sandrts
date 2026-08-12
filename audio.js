/**
 * Sample-based combat SFX (Kenney CC0 oggs in assets/sfx/).
 * Synth kept only as tiny fallback if a bank fails to load.
 */

export class SandAudio {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    this.enabled = true;
    this.master = 0.55;
    /** @type {GainNode | null} */
    this.masterGain = null;
    /** @type {Record<string, AudioBuffer[]>} */
    this.banks = {};
    /** @type {Promise<void> | null} */
    this._loadPromise = null;
    this._shootGate = 0;
    this._hitGate = 0;
    this._explodeGate = 0;
    this.ready = false;
  }

  async unlock() {
    this.ensure();
    if (this.ctx?.state === "suspended") await this.ctx.resume();
    await this.preload();
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.master;
      this.masterGain.connect(this.ctx.destination);
    }
  }

  setEnabled(on) {
    this.enabled = !!on;
  }

  preload() {
    if (this._loadPromise) return this._loadPromise;
    this.ensure();
    if (!this.ctx) {
      this._loadPromise = Promise.resolve();
      return this._loadPromise;
    }
    
    // Get base path from script URL to handle subdirectory deployments
    const scriptUrl = (typeof document !== "undefined" && document.currentScript)
      ? document.currentScript.src
      : "";
    const basePath = scriptUrl ? new URL(".", scriptUrl).href : "./";
    
    /** @type {Record<string, string[]>} */
    const manifest = {
      shootUnit: ["thrusterFire_000.ogg", "thrusterFire_001.ogg", "thrusterFire_002.ogg"],
      shootTurret: ["laserLarge_000.ogg", "laserLarge_001.ogg", "laserLarge_002.ogg"],
      shootMissile: [
        "thrusterFire_002.ogg",
        "thrusterFire_003.ogg",
        "thrusterFire_004.ogg",
      ],
      shootAlt: ["laserSmall_000.ogg", "laserSmall_001.ogg", "laserSmall_002.ogg"],
      hit: [
        "impactMetal_000.ogg",
        "impactMetal_001.ogg",
        "impactMetal_002.ogg",
        "impactMetal_medium_000.ogg",
        "impactMetal_medium_001.ogg",
      ],
      hitHeavy: [
        "impactMetal_heavy_000.ogg",
        "impactMetal_heavy_001.ogg",
        "impactMetal_heavy_002.ogg",
      ],
      explode: [
        "explosionCrunch_000.ogg",
        "explosionCrunch_001.ogg",
        "explosionCrunch_002.ogg",
        "explosionCrunch_003.ogg",
        "explosionCrunch_004.ogg",
      ],
      explodeHq: ["lowFrequency_explosion_000.ogg", "lowFrequency_explosion_001.ogg"],
      raid: ["spaceEngine_000.ogg", "spaceEngine_001.ogg"],
      build: ["doorOpen_000.ogg", "doorOpen_001.ogg"],
      fanfare: ["forceField_000.ogg", "forceField_001.ogg"],
    };

    this._loadPromise = (async () => {
      for (const [bank, files] of Object.entries(manifest)) {
        /** @type {AudioBuffer[]} */
        const bufs = [];
        for (const f of files) {
          const buf = await this._fetchBuffer(`${basePath}assets/sfx/${f}`);
          if (buf) bufs.push(buf);
        }
        if (bufs.length) this.banks[bank] = bufs;
      }
      this.ready = Object.keys(this.banks).length > 0;
    })();
    return this._loadPromise;
  }

  /**
   * @param {string} url
   * @returns {Promise<AudioBuffer | null>}
   */
  async _fetchBuffer(url) {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const ab = await res.arrayBuffer();
      return await this.ctx.decodeAudioData(ab.slice(0));
    } catch {
      return null;
    }
  }

  /**
   * @param {string} bank
   * @param {{ gain?: number, rate?: number, rateJitter?: number, when?: number }} [opts]
   */
  play(bank, opts = {}) {
    if (!this.enabled) return;
    this.ensure();
    void this.preload();
    const list = this.banks[bank];
    if (!list?.length || !this.ctx || !this.masterGain) {
      this._fallbackBeep(bank);
      return;
    }
    const buf = list[(Math.random() * list.length) | 0];
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const jitter = opts.rateJitter ?? 0.06;
    const base = opts.rate ?? 1;
    src.playbackRate.value = base * (1 + (Math.random() * 2 - 1) * jitter);

    const g = this.ctx.createGain();
    const gain = (opts.gain ?? 0.7) * (0.9 + Math.random() * 0.2);
    const t0 = this.ctx.currentTime + (opts.when ?? 0);
    g.gain.setValueAtTime(Math.max(0.0001, gain), t0);

    src.connect(g);
    g.connect(this.masterGain);
    src.start(t0);
  }

  /**
   * Tiny synth fallback if samples missing.
   * @param {string} bank
   */
  _fallbackBeep(bank) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    let f = 220;
    if (bank.startsWith("shoot")) f = 480;
    else if (bank.startsWith("hit")) f = 160;
    else if (bank.startsWith("explode")) f = 90;
    osc.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.08 * this.master, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    osc.connect(g);
    g.connect(this.masterGain || this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.14);
  }

  /**
   * @param {'unit'|'turret'|'missile'|'air'} [source]
   */
  shoot(source = "unit") {
    const now = performance.now();
    const gate = source === "missile" ? 90 : source === "air" ? 35 : source === "turret" ? 40 : 55;
    if (now - this._shootGate < gate) return;
    this._shootGate = now;
    if (source === "missile") {
      this.play("shootMissile", { gain: 0.7, rate: 0.85, rateJitter: 0.04 });
      this.play("shootTurret", { gain: 0.35, rate: 0.7, when: 0.03 });
    } else if (source === "air") {
      this.play("shootAlt", { gain: 0.48, rate: 1.25, rateJitter: 0.12 });
    } else if (source === "turret") {
      this.play("shootTurret", { gain: 0.55, rate: 0.92, rateJitter: 0.05 });
    } else {
      this.play("shootUnit", { gain: 0.5, rate: 1.05, rateJitter: 0.08 });
      if (Math.random() < 0.45) {
        this.play("shootAlt", { gain: 0.28, rate: 1.15, rateJitter: 0.1, when: 0.01 });
      }
    }
  }

  hit() {
    const now = performance.now();
    if (now - this._hitGate < 40) return;
    this._hitGate = now;
    this.play(Math.random() < 0.35 ? "hitHeavy" : "hit", {
      gain: 0.45,
      rate: 1,
      rateJitter: 0.1,
    });
  }

  /**
   * @param {'unit'|'building'|'hq'} [scale]
   */
  explode(scale = "building") {
    const now = performance.now();
    const gate = scale === "hq" ? 80 : 55;
    if (now - this._explodeGate < gate) return;
    this._explodeGate = now;
    if (scale === "hq") {
      this.play("explodeHq", { gain: 0.85, rate: 0.95, rateJitter: 0.03 });
      this.play("explode", { gain: 0.55, rate: 0.85, rateJitter: 0.04, when: 0.04 });
      this.play("hitHeavy", { gain: 0.4, rate: 0.7, when: 0.08 });
    } else if (scale === "unit") {
      this.play("explode", { gain: 0.5, rate: 1.15, rateJitter: 0.08 });
    } else {
      this.play("explode", { gain: 0.7, rate: 0.95, rateJitter: 0.06 });
      this.play("hitHeavy", { gain: 0.35, rate: 0.85, when: 0.03 });
    }
  }

  build() {
    this.play("build", { gain: 0.45, rate: 1.05, rateJitter: 0.05 });
  }

  raid() {
    this.play("raid", { gain: 0.55, rate: 1.1, rateJitter: 0.04 });
    this.play("shootUnit", { gain: 0.25, rate: 0.8, when: 0.05 });
  }

  win() {
    this.play("fanfare", { gain: 0.55, rate: 1.2 });
    this.play("fanfare", { gain: 0.4, rate: 1.45, when: 0.12 });
    this.play("build", { gain: 0.35, rate: 1.3, when: 0.2 });
  }

  lose() {
    this.play("explodeHq", { gain: 0.55, rate: 0.75 });
    this.play("hitHeavy", { gain: 0.4, rate: 0.6, when: 0.1 });
  }
}
