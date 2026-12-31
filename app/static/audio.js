(() => {
  // Warm D-major / B-minor pentatonic frequencies across 3 octaves
  const PENTATONIC = [
    293.66, 329.63, 369.99, 440.00, 493.88,
    587.33, 659.25, 739.99, 880.00, 987.77,
    1174.66
  ];

  class NightAudio {
    constructor() {
      this.enabled = true;
      this.ctx = null;
      this.master = null;
      this.delayBus = null;
      this.noiseBuffer = null;
    }

    _ensure() {
      if (!this.enabled) return false;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return false;
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.72;
          this.master.connect(this.ctx.destination);

          // Spacious stereo shimmer delay
          const delay = this.ctx.createDelay(1.0);
          delay.delayTime.value = 0.27;
          const fb = this.ctx.createGain();
          fb.gain.value = 0.34;
          const lp = this.ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 2400;

          delay.connect(lp);
          lp.connect(fb);
          fb.connect(delay);
          lp.connect(this.master);
          this.delayBus = delay;

          // Pre-build 2s white noise buffer for firework crackle & fire whoosh
          const len = this.ctx.sampleRate * 2;
          const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const ch = buf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            ch[i] = Math.random() * 2 - 1;
          }
          this.noiseBuffer = buf;
        }
        if (this.ctx.state === "suspended") {
          this.ctx.resume();
        }
        return true;
      } catch (_) {
        return false;
      }
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      if (!this.enabled && this.ctx && this.ctx.state === "running") {
        // Keep context ready, silence smoothly
        this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      } else if (this.enabled && this.ctx && this.master) {
        this.master.gain.setTargetAtTime(0.72, this.ctx.currentTime, 0.04);
      }
    }

    playSpark(xRatio = 0.5, yRatio = 0.5, shimmer = false) {
      if (!this._ensure()) return;
      const now = this.ctx.currentTime;
      const idx = Math.max(0, Math.min(PENTATONIC.length - 1, Math.floor((1 - yRatio) * PENTATONIC.length)));
      const freq = PENTATONIC[idx];

      const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      if (panner) {
        panner.pan.setValueAtTime((xRatio - 0.5) * 1.2, now);
        panner.connect(this.master);
        panner.connect(this.delayBus);
      }
      const dest = panner || this.master;

      const osc = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const hGain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      harmonic.type = "triangle";
      harmonic.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

      hGain.gain.setValueAtTime(0.0001, now);
      hGain.gain.exponentialRampToValueAtTime(0.014, now + 0.01);
      hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      osc.connect(gain);
      harmonic.connect(hGain);
      gain.connect(dest);
      hGain.connect(dest);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 1.5);
      harmonic.stop(now + 0.46);

      if (shimmer && this.noiseBuffer) {
        this._playSoftCrackle(now + 0.05, 0.018, 0.38);
      }
    }

    _playSoftCrackle(startTime, peakGain = 0.025, duration = 0.5) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(3600, startTime);
      bp.Q.value = 1.8;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(startTime, Math.random() * 1.1, duration);
    }

    playUnveilChord() {
      if (!this._ensure()) return;
      const notes = [293.66, 369.99, 440.00, 587.33, 659.25, 880.00];
      notes.forEach((freq, i) => {
        setTimeout(() => {
          if (!this.enabled || !this.ctx) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(0.05, now + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
          osc.connect(g);
          g.connect(this.master);
          g.connect(this.delayBus);
          osc.start(now);
          osc.stop(now + 2.2);
        }, i * 85);
      });
      this._playSoftCrackle(this.ctx.currentTime + 0.25, 0.026, 0.75);
    }

    playFireEmbers() {
      if (!this._ensure() || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(1450, now + 0.85);
      filter.frequency.exponentialRampToValueAtTime(520, now + 1.9);
      filter.Q.value = 1.1;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.09, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.95);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now, 0, 1.98);

      // Gentle rising release chime
      setTimeout(() => this.playSpark(0.5, 0.28, false), 650);
    }

    playCarillonTick(step = 0) {
      if (!this._ensure()) return;
      const now = this.ctx.currentTime;
      const freq = 987.77 - (step % 4) * 55;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.045, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.21);
    }

    playCuartoStrike(high = true) {
      if (!this._ensure()) return;
      this._strikeBronze(high ? 659.25 : 523.25, 0.95, 0.075);
    }

    playCampanada(bellNumber = 1) {
      if (!this._ensure()) return;
      // Resonant Puerta del Sol bronze bell (C4/G3 partial structure)
      this._strikeBronze(392.0, 2.75, 0.12);
      if (bellNumber === 12) {
        setTimeout(() => this.playUnveilChord(), 420);
      }
    }

    _strikeBronze(fundamental, decaySec, level) {
      const now = this.ctx.currentTime;
      const partials = [
        [0.5, 0.45, 1.15],
        [1.0, 1.0, 1.0],
        [1.2, 0.62, 0.82],
        [2.0, 0.55, 0.65],
        [2.76, 0.32, 0.42],
        [3.42, 0.2, 0.28]
      ];
      partials.forEach(([ratio, amp, durMult]) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(fundamental * ratio, now);
        const dur = decaySec * durMult;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(level * amp, now + 0.009);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(this.master);
        g.connect(this.delayBus);
        osc.start(now);
        osc.stop(now + dur + 0.04);
      });
    }
  }

  window.nightAudio = new NightAudio();
})();
