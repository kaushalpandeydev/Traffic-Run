import { clamp } from './math.js';

export class BulletAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ready = false;
    this.gear = 1;
    this.pulseAccum = 0;
    this.shiftPause = 0;
    this.windGain = null;
    this.windFilter = null;
  }

  init() {
    try {
      if (this.ready) {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 320;
      this.windFilter.Q.value = 0.7;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      src.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.ctx.destination);
      src.start();
      this.ready = true;
    } catch {
      // Ignore Web Audio initialization errors
    }
  }

  setMuted(m) {
    this.muted = m;
    try {
      if (this.windGain && this.ctx) this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    } catch {
      // Ignore
    }
  }

  triggerThump(rpmNorm, throttleOn) {
    try {
      if (!this.ready || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(74 + rpmNorm * 42, now);
      osc.frequency.exponentialRampToValueAtTime(34 + rpmNorm * 16, now + 0.075);

      filt.type = 'lowpass';
      filt.frequency.value = 175 + rpmNorm * 140;
      filt.Q.value = 1.3;

      const vol = (throttleOn ? 0.14 : 0.075) + rpmNorm * 0.045;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Ignore
    }
  }

  update(dt, speedRatio, active, throttleOn) {
    const r = clamp(speedRatio, 0, 1);
    const th = [0, 0.20, 0.40, 0.62, 0.82, 1.05];
    let g = 1;
    for (let i = 1; i <= 5; i++) if (r >= th[i - 1]) g = i;
    if (g > this.gear) this.shiftPause = 0.09;
    this.gear = g;

    try {
      if (!this.ready || !this.ctx || this.muted || !active) {
        if (this.windGain && this.ctx) this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
        return;
      }
      const gNorm = clamp((r - th[g - 1]) / (th[g] - th[g - 1]), 0, 1);
      const rpmNorm = r < 0.02 ? 0.05 : 0.25 + gNorm * 0.75;
      const pulseHz = 7.0 + rpmNorm * 15.5;

      if (this.shiftPause > 0) {
        this.shiftPause -= dt;
      } else {
        this.pulseAccum += dt * pulseHz;
        if (this.pulseAccum >= 1) {
          this.pulseAccum -= Math.floor(this.pulseAccum);
          this.triggerThump(rpmNorm, throttleOn);
        }
      }

      const wind = clamp((r - 0.35) / 0.65, 0, 1);
      this.windFilter.frequency.setTargetAtTime(280 + wind * 520, this.ctx.currentTime, 0.08);
      this.windGain.gain.setTargetAtTime(wind * 0.02, this.ctx.currentTime, 0.08);
    } catch {
      // Ignore
    }
  }

  playHorn() {
    try {
      if (!this.ready || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const g = this.ctx.createGain();
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 1.4;
      const a = this.ctx.createOscillator();
      const b = this.ctx.createOscillator();
      a.type = 'sawtooth';
      b.type = 'square';
      a.frequency.value = 440;
      b.frequency.value = 554.37;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      a.connect(bp);
      b.connect(bp);
      bp.connect(g);
      g.connect(this.ctx.destination);
      a.start(now);
      b.start(now);
      a.stop(now + 0.25);
      b.stop(now + 0.25);
    } catch {
      // Ignore
    }
  }

  playPothole() {
    try {
      if (!this.ready || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(130, now);
      o.frequency.exponentialRampToValueAtTime(35, now + 0.16);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now);
      o.stop(now + 0.19);
    } catch {
      // Ignore
    }
  }

  playScrape() {
    try {
      if (!this.ready || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.11);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 950;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      src.connect(f);
      f.connect(g);
      g.connect(this.ctx.destination);
      src.start(now);
    } catch {
      // Ignore
    }
  }

  playCrash() {
    try {
      if (!this.ready || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g1 = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(145, now);
      o.frequency.exponentialRampToValueAtTime(28, now + 0.32);
      g1.gain.setValueAtTime(0.28, now);
      g1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      o.connect(g1);
      g1.connect(this.ctx.destination);
      o.start(now);
      o.stop(now + 0.36);

      const len = Math.floor(this.ctx.sampleRate * 0.55);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 780;
      f.Q.value = 0.8;
      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.2, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      src.connect(f);
      f.connect(g2);
      g2.connect(this.ctx.destination);
      src.start(now);
    } catch {
      // Ignore
    }
  }

  playNearMiss() {
    try {
      if (!this.ready || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(587.33, now);
      o.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now);
      o.stop(now + 0.15);
    } catch {
      // Ignore
    }
  }

  playFinish(won) {
    try {
      if (!this.ready || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = won ? [523.25, 659.25, 783.99, 1046.5] : [311.13, 277.18, 220];
      notes.forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = won ? 'triangle' : 'sawtooth';
        o.frequency.setValueAtTime(f, now + i * 0.1);
        g.gain.setValueAtTime(0.11, now + i * 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(now + i * 0.1);
        o.stop(now + i * 0.1 + 0.32);
      });
    } catch {
      // Ignore
    }
  }
}
