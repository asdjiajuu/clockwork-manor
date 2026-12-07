// audio.js — all sound effects synthesized with WebAudio. No assets,
// no network. Silently inert when there is no browser audio (Node tests).
(function (root) {
  'use strict';

  function createAudio() {
    var ctx = null;
    var muted = false;
    var api = {
      get muted() { return muted; },
      toggleMute: function () {
        muted = !muted;
        return muted;
      },
      ensure: function () {
        if (typeof window === 'undefined') return;
        if (!ctx) {
          try {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (AC) ctx = new AC();
          } catch (e) { ctx = null; }
        }
        if (ctx && ctx.state === 'suspended') ctx.resume();
      },
      // One short oscillator blip: freq sweep, tiny gain envelope.
      blip: function (f0, f1, dur, type, vol) {
        if (muted || !ctx) return;
        try {
          var t = ctx.currentTime;
          var o = ctx.createOscillator();
          var g = ctx.createGain();
          o.type = type || 'square';
          o.frequency.setValueAtTime(f0, t);
          o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
          g.gain.setValueAtTime(vol || 0.08, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          o.connect(g).connect(ctx.destination);
          o.start(t);
          o.stop(t + dur + 0.02);
        } catch (e) { /* audio is best-effort */ }
      },
      arpeggio: function (notes, step, type, vol) {
        var self = this;
        notes.forEach(function (f, i) {
          setTimeout(function () { self.blip(f, f, 0.16, type || 'triangle', vol || 0.08); }, i * step);
        });
      },
      play: function (name) {
        if (muted || !ctx) return;
        if (name === 'click') api.blip(700, 500, 0.05, 'square', 0.05);
        else if (name === 'pickup') api.blip(660, 990, 0.09, 'sine', 0.08);
        else if (name === 'unlock') api.arpeggio([392, 523, 659], 80, 'triangle', 0.09);
        else if (name === 'error') api.blip(180, 120, 0.12, 'square', 0.07);
        else if (name === 'step') api.blip(523, 784, 0.1, 'triangle', 0.08);
        else if (name === 'chime') api.arpeggio([523, 659, 784, 1047], 140, 'sine', 0.1);
        else if (name === 'win') api.arpeggio([523, 659, 784, 1047, 1319], 110, 'triangle', 0.09);
        else if (name === 'page') api.blip(900, 600, 0.06, 'triangle', 0.06);
      }
    };
    return api;
  }

  var api = { createAudio: createAudio };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ManorAudio = api;
})(typeof window !== 'undefined' ? window : globalThis);
