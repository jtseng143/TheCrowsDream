/* Procedural audio: all music and SFX are synthesized — no asset files. */
(function (G) {
  'use strict';

  const SCALES = {
    aeolian: [0, 2, 3, 5, 7, 8, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11]
  };

  const TRACKS = {
    title:     { root: 55,  scale: 'aeolian',  bpm: 52, drone: [1, 1.5, 2.0], droneType: 'sine',     wave: 'triangle', pluck: 0.10, hat: 0,    kick: 0.0, snare: 0,
                 pattern: [0, 4, 2, 5, 0, 3, 4, 2] },
    throne:    { root: 49,  scale: 'phrygian', bpm: 62, drone: [1, 1.5, 2.0], droneType: 'sawtooth', wave: 'triangle', pluck: 0.13, hat: 0.02, kick: 0.55, snare: 0.2,
                 pattern: [0, 0, 3, 0, 5, 0, 4, 1] },
    foundry:   { root: 58.27, scale: 'phrygian', bpm: 76, drone: [1, 2.0],     droneType: 'sawtooth', wave: 'square',   pluck: 0.09, hat: 0.05, kick: 0.62, snare: 0.26,
                 pattern: [0, 3, 0, 6, 4, 3, 0, 1] },
    cistern:   { root: 65.41, scale: 'dorian',  bpm: 58, drone: [1, 1.5],      droneType: 'sine',     wave: 'sine',     pluck: 0.16, hat: 0.0,  kick: 0.12, snare: 0.05,
                 pattern: [0, 4, 2, 6, 5, 2, 4, 1] },
    catacombs: { root: 46.25, scale: 'aeolian', bpm: 50, drone: [1, 1.335, 2], droneType: 'triangle', wave: 'triangle', pluck: 0.12, hat: 0.0,  kick: 0.24, snare: 0.08,
                 pattern: [0, 2, 5, 4, 0, 6, 3, 2] },
    cliffs:    { root: 73.42, scale: 'lydian',  bpm: 64, drone: [1, 1.5, 2.25],droneType: 'sine',     wave: 'sine',     pluck: 0.14, hat: 0.03, kick: 0.16, snare: 0.08,
                 pattern: [0, 2, 4, 6, 4, 2, 5, 1] },
    village:   { root: 65.41, scale: 'lydian',  bpm: 54, drone: [1, 1.25, 1.5], droneType: 'sine',    wave: 'sine',     pluck: 0.15, hat: 0.0, kick: 0.0, snare: 0,
                 pattern: [0, 2, 4, 2, 5, 4, 2, 0] },
    boss:      { root: 43.65, scale: 'phrygian',bpm: 104,drone: [1, 2, 3],      droneType: 'sawtooth', wave: 'square',   pluck: 0.10, hat: 0.07, kick: 0.85, snare: 0.34,
                 pattern: [0, 1, 0, 5, 6, 5, 3, 1], stabs: true }
  };

  const Audio = {
    ctx: null,
    master: null,
    musicBus: null,
    sfxBus: null,
    verb: null,
    verbGain: null,
    muted: false,
    ready: false,
    track: null,
    trackName: '',
    step: 0,
    nextTime: 0,
    droneNodes: [],

    init() {
      if (this.ready) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const ctx = new AC();
        this.ctx = ctx;
        this.master = ctx.createGain();
        this.master.gain.value = 0.9;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 4;
        comp.attack.value = 0.006;
        comp.release.value = 0.22;
        this.master.connect(comp);
        comp.connect(ctx.destination);

        this.musicBus = ctx.createGain();
        this.musicBus.gain.value = 0.0;
        this.musicBus.connect(this.master);

        this.sfxBus = ctx.createGain();
        this.sfxBus.gain.value = 0.55;
        this.sfxBus.connect(this.master);

        // Algorithmic reverb send.
        this.verb = ctx.createConvolver();
        const len = Math.floor(ctx.sampleRate * 2.1);
        const ir = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let c = 0; c < 2; c++) {
          const d = ir.getChannelData(c);
          for (let i = 0; i < len; i++) {
            d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
          }
        }
        this.verb.buffer = ir;
        this.verbGain = ctx.createGain();
        this.verbGain.gain.value = 0.5;
        this.verb.connect(this.verbGain);
        this.verbGain.connect(this.master);

        this.ready = true;
      } catch (err) {
        console.warn('Audio unavailable', err);
      }
    },

    resume() {
      if (!this.ready) this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },

    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
      return this.muted;
    },
    playMusic(name, opts) {
      if (!this.ready) this.init();
      if (!this.ready) { this.trackName = name; return; }
      if (this.trackName === name && this.track && !(opts && opts.restart)) return;
      this.trackName = name;
      this.track = TRACKS[name] || TRACKS.title;
      this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.06;
      this._killDrone();
      this._startDrone();
      const g = this.musicBus.gain;
      g.cancelScheduledValues(this.ctx.currentTime);
      g.setValueAtTime(g.value, this.ctx.currentTime);
      g.linearRampToValueAtTime(0.5, this.ctx.currentTime + 1.8);
    },

    fadeMusic(to, time) {
      if (!this.ready || !this.musicBus) return;
      const t = this.ctx.currentTime;
      const g = this.musicBus.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(to, t + (time || 1.2));
    },

    stopMusic() {
      if (!this.ready) return;
      this.track = null;
      this.trackName = '';
      this._killDrone();
      this.musicBus.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.0);
    },

    _startDrone() {
      const ctx = this.ctx, tr = this.track;
      if (!tr) return;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 2.5);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = tr.droneType === 'sawtooth' ? 420 : 900;
      filter.Q.value = 0.6;
      gain.connect(filter);
      filter.connect(this.musicBus);
      const verbSend = ctx.createGain();
      verbSend.gain.value = 0.35;
      filter.connect(verbSend);
      verbSend.connect(this.verb);

      tr.drone.forEach((mult, i) => {
        const o = ctx.createOscillator();
        o.type = tr.droneType;
        o.frequency.value = tr.root * mult;
        o.detune.value = (i - 1) * 6;
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.5 : 0.26 / i;
        o.connect(g);
        g.connect(gain);
        o.start();
        this.droneNodes.push(o);
      });
      // Slow filter breathing.
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.06;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = tr.droneType === 'sawtooth' ? 160 : 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.droneNodes.push(lfo);
      this.droneNodes.push(gain);
    },

    _killDrone() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      for (const n of this.droneNodes) {
        if (n.stop) { try { n.stop(now + 0.4); } catch (e) {} }
        else if (n.gain) {
          try {
            n.gain.cancelScheduledValues(now);
            n.gain.setValueAtTime(n.gain.value, now);
            n.gain.linearRampToValueAtTime(0, now + 0.4);
          } catch (e) {}
        }
      }
      this.droneNodes = [];
    },

    /** Called every frame from the game loop. */
    tick() {
      if (!this.ready || !this.track) return;
      const ctx = this.ctx;
      const spb = 60 / this.track.bpm / 2; // eighth notes
      let guard = 0;
      while (this.nextTime < ctx.currentTime + 0.25 && guard++ < 32) {
        this._scheduleStep(this.step, this.nextTime, this.track);
        this.step = (this.step + 1) % 16;
        this.nextTime += spb;
      }
    },

    _scheduleStep(step, t, tr) {
      const scale = SCALES[tr.scale];
      const degree = tr.pattern[step % tr.pattern.length];
      const octave = step % 8 === 4 ? 1 : 2;
      const semi = scale[degree % scale.length] + 12 * (degree >= scale.length ? 1 : 0);
      const freq = tr.root * Math.pow(2, semi / 12) * octave;

      if (step % 2 === 0 || (tr.stabs && step % 4 === 3)) {
        this._pluck(freq, t, tr.pluck, tr.wave);
        if (step % 8 === 3) this._pluck(freq * 1.5, t + 0.02, tr.pluck * 0.55, tr.wave);
      }
      if (tr.kick && step % 4 === 0) this._kick(t, tr.kick);
      if (tr.snare && (step === 4 || step === 12)) this._snare(t, tr.snare);
      if (tr.hat && step % 2 === 1) this._hat(t, tr.hat);
      if (tr.stabs && (step === 6 || step === 14)) this._stab(t, freq * 0.5);
    },

    _pluck(freq, t, gainV, wave) {
      const ctx = this.ctx;
      const o = ctx.createOscillator();
      o.type = wave || 'sine';
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainV), t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 2400;
      o.connect(g);
      g.connect(f);
      f.connect(this.musicBus);
      const vs = ctx.createGain(); vs.gain.value = 0.45;
      f.connect(vs);
      vs.connect(this.verb);
      o.start(t); o.stop(t + 1.6);
    },
    _kick(t, v) {
      const ctx = this.ctx;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.16);
      g.gain.setValueAtTime(v * 0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(g);
      g.connect(this.musicBus);
      o.start(t); o.stop(t + 0.34);
    },

    _snare(t, v) {
      const ctx = this.ctx;
      const len = 0.16;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.value = v * 0.3;
      src.connect(f); f.connect(g); g.connect(this.musicBus);
      src.start(t);
    },

    _hat(t, v) {
      const ctx = this.ctx;
      const len = 0.05;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = 7000;
      const g = ctx.createGain(); g.gain.value = v * 0.22;
      src.connect(f); f.connect(g); g.connect(this.musicBus);
      src.start(t);
    },

    _stab(t, freq) {
      const ctx = this.ctx;
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.985, t + 0.5);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 900;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(f); f.connect(g); g.connect(this.musicBus);
      o.start(t); o.stop(t + 0.75);
    },
    /* ---------------- sfx ---------------- */

    _noise(dur) {
      const ctx = this.ctx;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      return src;
    },

    sfx(name, opt) {
      if (!this.ready || this.muted) return;
      try { this._sfx(name, opt || {}); } catch (e) { /* ignore audio glitches */ }
    },

    _sfx(name, opt) {
      const ctx = this.ctx;
      const t = ctx.currentTime + 0.001;
      const out = this.sfxBus;
      const vol = opt.volume != null ? opt.volume : 1;
      const pitch = opt.pitch || 1;

      const env = (g, peak, attack, decay, when) => {
        const s = when == null ? t : when;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), s + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, s + attack + decay);
      };
      const tone = (type, f0, f1, dur, peak, when, attack) => {
        const s = when == null ? t : when;
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f0, s);
        if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, s + dur);
        const g = ctx.createGain();
        env(g, peak, attack || 0.006, dur, s);
        o.connect(g); g.connect(out);
        o.start(s); o.stop(s + dur + 0.06);
        return o;
      };
      const noise = (fType, f0, f1, q, dur, peak, when, attack) => {
        const s = when == null ? t : when;
        const src = this._noise(dur + 0.05);
        const f = ctx.createBiquadFilter();
        f.type = fType;
        f.frequency.setValueAtTime(f0, s);
        if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, s + dur);
        f.Q.value = q;
        const g = ctx.createGain();
        env(g, peak, attack || 0.005, dur, s);
        src.connect(f); f.connect(g); g.connect(out);
        src.start(s);
      };
      const bells = (freqs, dur, peak, delay, type) => {
        freqs.forEach((f0, i) => {
          const s = t + i * (delay || 0.07);
          const o = ctx.createOscillator();
          o.type = type || 'sine';
          o.frequency.value = f0 * pitch;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, s);
          g.gain.exponentialRampToValueAtTime(peak, s + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
          o.connect(g); g.connect(out);
          const vs = ctx.createGain(); vs.gain.value = 0.4;
          g.connect(vs); vs.connect(this.verb);
          o.start(s); o.stop(s + dur + 0.05);
        });
      };

      switch (name) {
        case 'swing':
          noise('bandpass', 500 * pitch, 2700 * pitch, 1.2, 0.16, 0.24 * vol);
          break;
        case 'swingHeavy':
          noise('bandpass', 300 * pitch, 1800 * pitch, 1.0, 0.26, 0.3 * vol);
          break;
        case 'hit':
          tone('triangle', 190 * pitch, 56, 0.16, 0.4 * vol);
          noise('bandpass', 1300, 900, 1.0, 0.09, 0.2 * vol);
          break;
        case 'crit':
          tone('square', 320, 90, 0.2, 0.24 * vol);
          noise('bandpass', 2200, 700, 1.4, 0.16, 0.28 * vol);
          break;
        case 'hurt':
          tone('sawtooth', 300 * pitch, 68, 0.3, 0.26 * vol);
          noise('lowpass', 900, 300, 0.7, 0.22, 0.16 * vol);
          break;
        case 'jump':
          tone('sine', 230 * pitch, 520 * pitch, 0.14, 0.12 * vol, t, 0.008);
          break;
        case 'doubleJump':
          tone('triangle', 380 * pitch, 820 * pitch, 0.16, 0.11 * vol);
          noise('highpass', 2600, 4200, 0.8, 0.14, 0.05 * vol);
          break;
        case 'land':
          noise('lowpass', 800, 400, 0.7, 0.08, 0.12 * vol);
          break;
        case 'dash':
          noise('bandpass', 2200, 500, 0.9, 0.22, 0.16 * vol);
          break;
        case 'select':
          tone('square', 760 * pitch, 760, 0.05, 0.04 * vol, t, 0.002);
          break;
        case 'ui':
          tone('sine', 320 * pitch, 320, 0.09, 0.05 * vol, t, 0.004);
          break;
        case 'confirm':
          bells([523.25, 659.25, 783.99], 0.8, 0.1 * vol, 0.05);
          break;
        case 'pickup':
          bells([659.25, 987.77], 0.55, 0.1 * vol, 0.09, 'triangle');
          break;
        case 'relic':
          noise('bandpass', 400, 3200, 4, 1.2, 0.1 * vol, t, 0.4);
          bells([440, 660, 880], 1.8, 0.055 * vol, 0.12);
          break;
        case 'heal':
          bells([392, 523.25, 659.25], 0.7, 0.08 * vol, 0.07);
          break;
        case 'death':
          tone('sine', 110, 42, 2.0, 0.3 * vol, t, 0.02);
          noise('lowpass', 400, 120, 0.6, 1.6, 0.12 * vol, t, 0.2);
          break;
        case 'roar':
          tone('sawtooth', 86 * pitch, 40, 1.2, 0.34 * vol, t, 0.06);
          noise('bandpass', 300, 160, 0.8, 1.0, 0.2 * vol, t, 0.1);
          break;
        case 'seal':
          bells([130.81, 196, 261.63, 392], 3.4, 0.11 * vol, 0.04);
          noise('bandpass', 200, 2400, 2, 2.4, 0.08 * vol, t, 0.5);
          break;
        case 'slam':
          tone('sine', 150, 32, 0.4, 0.45 * vol, t, 0.004);
          noise('lowpass', 700, 200, 0.7, 0.3, 0.28 * vol);
          break;
        case 'block':
          tone('square', 1200 * pitch, 900, 0.12, 0.09 * vol, t, 0.002);
          noise('bandpass', 2600, 1600, 3, 0.1, 0.1 * vol);
          break;
        case 'fire':
          noise('lowpass', 1200, 300, 0.8, 0.5, 0.16 * vol, t, 0.1);
          break;
        case 'splash':
          noise('bandpass', 900, 2600, 0.7, 0.35, 0.13 * vol);
          break;
        case 'step':
          noise('lowpass', 500, 300, 0.6, 0.05, 0.035 * vol);
          break;
        default: break;
      }
    }
/* __APPEND__ */
  };

  G.Audio = Audio;
})(window.G);
