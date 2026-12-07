// config.js — THE CLOCKWORK MANOR: dimensions, item catalogue, code.
(function (root) {
  'use strict';

  var CFG = {
    W: 1280,
    H: 720,
    // Play area is the scene (top), dialog strip, then the inventory bar.
    SCENE_H: 520,
    DIALOG_Y: 520,
    DIALOG_H: 84,
    INV_Y: 604,
    INV_H: 116,
    // The clock's secret code, fixed by the three clues in the manor:
    // desk note = 3, torn page = 1, sundial plaque = 5.
    CODE: [3, 1, 5],
    STEP_SCORE: 100,
    HINT_COST: 50,
    WIN_BONUS_BASE: 600,
    ITEMS: {
      brassKey: { name: 'Brass Key', desc: 'A small brass key, warm from the coat stand.' },
      candle: { name: 'Candle', desc: 'A white candle. It needs a flame.' },
      litCandle: { name: 'Lit Candle', desc: 'A lit candle — it pushes back the dark corners.' },
      gear: { name: 'Brass Gear', desc: 'A toothed brass gear, sized for a sundial.' },
      oilCan: { name: 'Oil Can', desc: 'A little oil can, still half full.' },
      silverKey: { name: 'Silver Key', desc: 'A slim silver key, cold to the touch.' },
      heart: { name: 'Clockwork Heart', desc: 'A ticking brass heart. It belongs inside the grandfather clock.' }
    },
    SCENES: {
      foyer: { name: 'Foyer', exits: ['library', 'garden'] },
      library: { name: 'Library', exits: ['foyer'] },
      garden: { name: 'Garden', exits: ['foyer'] },
      secret: { name: 'Secret Room', exits: ['foyer'] }
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CFG;
  root.ManorConfig = CFG;
})(typeof window !== 'undefined' ? window : globalThis);
