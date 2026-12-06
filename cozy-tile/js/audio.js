/* COZY TILE: CAFE MATCH — tiny Web Audio sound engine (no asset files) */
(function (global) {
  'use strict';

  var Sound = {
    ctx: null,
    master: null,
    muted: false,

    init: function () {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') { this.ctx.resume(); }
        return;
      }
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) { return; }
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.ctx.destination);
      } catch (e) { this.ctx = null; }
    },

    setMuted: function (m) {
      this.muted = !!m;
    },

    _tone: function (opt) {
      if (!this.ctx || this.muted) { return; }
      var ctx = this.ctx;
      var t0 = ctx.currentTime + (opt.delay || 0);
      var dur = opt.dur || 0.14;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = opt.type || 'sine';
      osc.frequency.setValueAtTime(opt.freq, t0);
      if (opt.slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, opt.slideTo), t0 + dur);
      }
      var peak = opt.gain == null ? 0.09 : opt.gain;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },

    _noise: function (opt) {
      if (!this.ctx || this.muted) { return; }
      var ctx = this.ctx;
      var t0 = ctx.currentTime + (opt.delay || 0);
      var dur = opt.dur || 0.16;
      var frames = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, frames, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < frames; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / frames, 2);
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var filter = ctx.createBiquadFilter();
      filter.type = opt.filter || 'bandpass';
      filter.frequency.value = opt.freq || 1200;
      filter.Q.value = opt.q == null ? 1.1 : opt.q;
      var gain = ctx.createGain();
      gain.gain.value = opt.gain == null ? 0.13 : opt.gain;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    },

    /* wooden tile pickup */
    pick: function () {
      this._tone({ freq: 430, slideTo: 330, dur: 0.07, type: 'triangle', gain: 0.06 });
    },

    /* soft drop into the tray */
    place: function () {
      this._tone({ freq: 300, slideTo: 210, dur: 0.09, type: 'sine', gain: 0.07 });
      this._noise({ freq: 900, dur: 0.05, gain: 0.05 });
    },

    /* trio cleared */
    match: function (combo) {
      var step = Math.min(4, Math.max(0, (combo || 1) - 1));
      var base = 880 * Math.pow(1.12246, step * 2);
      this._tone({ freq: base, dur: 0.16, type: 'sine', gain: 0.1 });
      this._tone({ freq: base * 1.5, dur: 0.22, type: 'sine', gain: 0.075, delay: 0.055 });
      this._tone({ freq: base * 2, dur: 0.3, type: 'sine', gain: 0.045, delay: 0.11 });
      this._noise({ freq: 2600, dur: 0.12, gain: 0.05, filter: 'highpass' });
    },

    error: function () {
      this._tone({ freq: 190, slideTo: 120, dur: 0.18, type: 'sawtooth', gain: 0.05 });
    },

    undo: function () {
      this._tone({ freq: 520, slideTo: 760, dur: 0.11, type: 'triangle', gain: 0.06 });
    },

    shuffle: function () {
      for (var i = 0; i < 5; i++) {
        this._tone({ freq: 500 + i * 130, dur: 0.07, type: 'triangle', gain: 0.045, delay: i * 0.045 });
      }
      this._noise({ freq: 1800, dur: 0.22, gain: 0.05 });
    },

    pocket: function () {
      this._tone({ freq: 640, slideTo: 460, dur: 0.1, type: 'sine', gain: 0.06 });
    },

    win: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var i = 0; i < notes.length; i++) {
        this._tone({ freq: notes[i], dur: 0.4, type: 'sine', gain: 0.085, delay: i * 0.11 });
      }
    },

    lose: function () {
      var notes = [392, 349.23, 293.66, 233.08];
      for (var i = 0; i < notes.length; i++) {
        this._tone({ freq: notes[i], dur: 0.34, type: 'triangle', gain: 0.07, delay: i * 0.13 });
      }
    }
  };

  global.CTSound = Sound;
})(window);
