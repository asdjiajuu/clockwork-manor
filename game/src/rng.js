// rng.js — tiny seeded RNG (mulberry32 + FNV-1a string hash). The world
// uses only this for randomness, so a fixed seed replays the same sector.
(function (root) {
  'use strict';

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

  var api = { mulberry32: mulberry32, hashSeed: hashSeed, pick: pick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ManorRng = api;
})(typeof window !== 'undefined' ? window : globalThis);
