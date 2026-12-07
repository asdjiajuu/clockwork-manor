// shots.js — staged scenes for screenshots. `?shot=start|library|garden|victory`
// places the world into one frozen, good-looking moment, steps it a fixed
// number of frames so flames and dust settle, then leaves the frame on the
// canvas for a headless screenshot.
(function (root) {
  'use strict';

  var World = root.ManorWorld ||
    (typeof require !== 'undefined' ? require('./world.js') : null);

  function stage(w, name) {
    if (name === 'start') {
      // Title screen over the foyer: clock, fireplace, portrait, doors.
      w.state = 'menu';
      return 24;
    }
    if (name === 'library') {
      // Mid-run: library unlocked, candle lit, gear in hand, torn page read.
      World.startGame(w);
      w.flags.tookBrassKey = true;
      w.inventory.push('brassKey');
      w.flags.libraryUnlocked = true;
      w.score += 100; w.stats.stepsSolved++;
      w.flags.tookCandle = true;
      w.flags.candleLit = true;
      w.inventory.push('litCandle');
      w.score += 100; w.stats.stepsSolved++;
      w.flags.tookPage = true;
      w.inventory.push('gear');
      w.flags.gearFound = true;
      w.score += 100; w.stats.stepsSolved++;
      w.scene = 'library';
      w.score = 300;
      w.moves = 9;
      w.elapsed = 96;
      w.log = ['A lit candle pushes back the dark corner of the library.',
        'Candlelight finds it: a brass gear, dropped behind the shelf. Taken.'];
      return 20;
    }
    if (name === 'garden') {
      // Sundial fixed and open: silver key glinting, oil can spent.
      World.startGame(w);
      w.flags.tookBrassKey = true;
      w.flags.libraryUnlocked = true;
      w.flags.tookCandle = true;
      w.flags.candleLit = true;
      w.flags.tookPage = true;
      w.flags.gearFound = true;
      w.flags.tookOil = true;
      w.flags.sundialGeared = true;
      w.flags.sundialFixed = true;
      w.score = 400; w.stats.stepsSolved = 4;
      w.inventory.push('brassKey', 'litCandle', 'silverKey');
      w.scene = 'garden';
      w.moves = 17;
      w.elapsed = 214;
      w.log = ['Oil frees the mechanism — the sundial face swings open, revealing a hidden compartment!',
        'Inside the sundial: a slim silver key — and a plaque: “the last hand rests on FIVE.”'];
      return 20;
    }
    if (name === 'victory') {
      // The run won: sapphire taken, victory panel up.
      World.startGame(w);
      w.flags.tookBrassKey = true;
      w.flags.libraryUnlocked = true;
      w.flags.tookCandle = true;
      w.flags.candleLit = true;
      w.flags.tookPage = true;
      w.flags.gearFound = true;
      w.flags.tookOil = true;
      w.flags.sundialGeared = true;
      w.flags.sundialFixed = true;
      w.flags.tookSilverKey = true;
      w.flags.drawerOpen = true;
      w.flags.heartPlaced = true;
      w.flags.clockSolved = true;
      w.flags.sapphireTaken = true;
      w.score = 800; w.stats.stepsSolved = 8;
      w.moves = 31;
      w.elapsed = 342;
      w.winBonus = 258;
      w.score += w.winBonus;
      w.scene = 'secret';
      w.state = 'victory';
      w.log = ['The Star Sapphire! The manor sighs, and every clock in the house begins to chime at once.'];
      return 30;
    }
    return 0;
  }

  var api = { stage: stage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ManorShots = api;
})(typeof window !== 'undefined' ? window : globalThis);
