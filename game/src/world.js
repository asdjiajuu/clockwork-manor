// world.js — THE CLOCKWORK MANOR logic. Pure: no DOM, no audio, no clock.
// Every random choice comes from the seeded rng, so a fixed seed replays
// the same manor exactly. main.js owns input, rendering and sound;
// tests require this file directly.
(function (root) {
  'use strict';

  var CFG = root.ManorConfig ||
    (typeof require !== 'undefined' ? require('./config.js') : null);
  var Rng = root.ManorRng ||
    (typeof require !== 'undefined' ? require('./rng.js') : null);

  function hasItem(w, id) { return w.inventory.indexOf(id) !== -1; }
  function takeItem(w, id) {
    if (!hasItem(w, id)) w.inventory.push(id);
  }
  function removeItem(w, id) {
    var i = w.inventory.indexOf(id);
    if (i !== -1) w.inventory.splice(i, 1);
    if (w.selected === id) w.selected = null;
  }
  function say(w, text) {
    w.log.push(text);
    if (w.log.length > 4) w.log.shift();
  }
  function cue(w, sound) { w.events.push({ sound: sound }); }
  function solve(w, step) {
    if (w.flags[step]) return false;
    w.flags[step] = true;
    w.score += CFG.STEP_SCORE;
    w.stats.stepsSolved++;
    return true;
  }

  var HINTS = [
    'The coat stand by the door holds something small and brass.',
    'The library door is locked. A brass key would open it.',
    'Take the candle from the library desk, then light it at the foyer fireplace.',
    'A lit candle pushes back the dark corner of the library.',
    'The sundial in the garden is missing a gear. Oil the mechanism once it is fitted.',
    'The silver key opens the library desk drawer.',
    'The desk note names the first number. The torn page and the sundial plaque name the other two.',
    'Fit the clockwork heart into the grandfather clock, then set the three dials.'
  ];

  function hintFor(w) {
    if (!hasItem(w, 'brassKey') && !w.flags.libraryUnlocked) return HINTS[0];
    if (!w.flags.libraryUnlocked) return HINTS[1];
    if (!hasItem(w, 'candle') && !hasItem(w, 'litCandle') && !w.flags.candleLit) return HINTS[2];
    if (!w.flags.gearFound) return HINTS[3];
    if (!w.flags.sundialFixed) return HINTS[4];
    if (!w.flags.drawerOpen) return HINTS[5];
    if (!w.flags.clockSolved) return w.flags.heartPlaced ? HINTS[7] : HINTS[6];
    return 'The portrait in the foyer hides a doorway now. Take the Star Sapphire.';
  }

  // Hotspot table. Each entry: rect in scene space (1280x520), a label,
  // a visibility test, a default click, and item-use handlers.
  var HOTSPOTS = [
    // ---- Foyer ----
    { id: 'clock', scene: 'foyer', x: 590, y: 80, w: 100, h: 340,
      label: function (w) { return w.flags.clockSolved ? 'Grandfather Clock (ticking)' : 'Grandfather Clock (stopped)'; },
      visible: function () { return true; },
      click: function (w) {
        if (w.flags.clockSolved) { say(w, 'The clock ticks happily. Its secret door stands open behind the portrait.'); return 'click'; }
        if (!w.flags.heartPlaced) { say(w, 'The grandfather clock is stopped. Its chest is empty — a heart-shaped hollow waits inside.'); return 'click'; }
        w.dial.open = true;
        say(w, 'The heart ticks. Three brass dials wait to be set.');
        return 'click';
      },
      uses: {
        heart: function (w) {
          removeItem(w, 'heart');
          solve(w, 'heartPlaced');
          say(w, 'The clockwork heart slots into the clock with a soft thunk. It begins to tick.');
          return 'unlock';
        }
      } },
    { id: 'portrait', scene: 'foyer', x: 90, y: 60, w: 140, h: 180,
      label: function (w) { return w.flags.clockSolved ? 'Portrait (ajar — a doorway!)' : 'Portrait of the Clockmaker'; },
      visible: function () { return true; },
      click: function (w) {
        if (w.flags.clockSolved) {
          w.scene = 'secret';
          say(w, 'Behind the portrait: a narrow stair down to a hidden room.');
          return 'step';
        }
        say(w, 'The clockmaker, stern and proud. Something about the frame looks… hinged.');
        return 'click';
      } },
    { id: 'coatStand', scene: 'foyer', x: 1010, y: 120, w: 120, h: 300,
      label: function () { return 'Coat Stand'; },
      visible: function () { return true; },
      click: function (w) {
        if (!w.flags.tookBrassKey) {
          w.flags.tookBrassKey = true;
          takeItem(w, 'brassKey');
          say(w, 'A small brass key hangs from the coat stand. Taken.');
          return 'pickup';
        }
        say(w, 'Just coats now. The key is already in your pocket.');
        return 'click';
      } },
    { id: 'fireplace', scene: 'foyer', x: 40, y: 300, w: 200, h: 180,
      label: function () { return 'Fireplace'; },
      visible: function () { return true; },
      click: function (w) {
        say(w, 'A warm fire crackles in the hearth. It would light a candle nicely.');
        return 'click';
      },
      uses: {
        candle: function (w) {
          removeItem(w, 'candle');
          takeItem(w, 'litCandle');
          solve(w, 'candleLit');
          say(w, 'The candle catches. Its flame steadies — now it can light dark corners.');
          return 'step';
        }
      } },
    { id: 'libDoor', scene: 'foyer', x: 300, y: 110, w: 120, h: 310,
      label: function (w) { return w.flags.libraryUnlocked ? 'Library Door (open)' : 'Library Door (locked)'; },
      visible: function () { return true; },
      click: function (w) {
        if (w.flags.libraryUnlocked) {
          w.scene = 'library';
          say(w, 'The library smells of old paper and dust.');
          return 'step';
        }
        say(w, 'Locked. The keyhole is brass, and small.');
        return 'error';
      },
      uses: {
        brassKey: function (w) {
          solve(w, 'libraryUnlocked');
          w.scene = 'library';
          say(w, 'The brass key turns. The library door swings open.');
          return 'unlock';
        }
      } },
    { id: 'gardenDoor', scene: 'foyer', x: 820, y: 110, w: 120, h: 310,
      label: function () { return 'Garden Door'; },
      visible: function () { return true; },
      click: function (w) {
        w.scene = 'garden';
        say(w, 'Cool evening air. The garden waits under a violet sky.');
        return 'step';
      } },
    { id: 'foyerRug', scene: 'foyer', x: 480, y: 430, w: 320, h: 70,
      label: function () { return 'Worn Rug'; },
      visible: function () { return true; },
      click: function (w) {
        say(w, 'A worn rug. Nothing hidden under it — you checked twice.');
        return 'click';
      } },
    // ---- Library ----
    { id: 'bookshelf', scene: 'library', x: 70, y: 60, w: 320, h: 340,
      label: function () { return 'Bookshelf'; },
      visible: function () { return true; },
      click: function (w) {
        if (!w.flags.tookPage) {
          w.flags.tookPage = true;
          say(w, 'A torn page, tucked between two clock manuals: “the second hand rests on ONE.” That is the second number: 1.');
          return 'page';
        }
        say(w, 'Rows of clock manuals. The torn page is already in your notes.');
        return 'click';
      } },
    { id: 'desk', scene: 'library', x: 680, y: 280, w: 340, h: 150,
      label: function (w) { return w.flags.drawerOpen ? 'Desk (drawer open)' : 'Desk (locked drawer)'; },
      visible: function () { return true; },
      click: function (w) {
        if (!w.flags.tookCandle) {
          w.flags.tookCandle = true;
          takeItem(w, 'candle');
          say(w, 'A white candle stands on the desk. Taken.');
          return 'pickup';
        }
        if (!w.flags.drawerOpen) {
          say(w, 'The desk drawer is locked. A slim silver keyhole glints.');
          return 'error';
        }
        say(w, 'The drawer hangs open, empty now.');
        return 'click';
      },
      uses: {
        silverKey: function (w) {
          solve(w, 'drawerOpen');
          takeItem(w, 'heart');
          say(w, 'The drawer clicks open: a ticking clockwork heart — and a note: “my favourite number is THREE.” That is the first number: 3.');
          return 'unlock';
        }
      } },
    { id: 'darkCorner', scene: 'library', x: 1090, y: 60, w: 150, h: 220,
      label: function () { return 'Dark Corner'; },
      visible: function () { return true; },
      click: function (w) {
        say(w, 'Too dark to see. Something glints in the shadows, just out of reach.');
        return 'click';
      },
      uses: {
        litCandle: function (w) {
          solve(w, 'gearFound');
          takeItem(w, 'gear');
          say(w, 'Candlelight finds it: a brass gear, dropped behind the shelf. Taken.');
          return 'step';
        },
        candle: function (w) {
          say(w, 'The candle is unlit — it cannot push back this dark.');
          return 'error';
        }
      } },
    { id: 'libWindow', scene: 'library', x: 480, y: 60, w: 180, h: 160,
      label: function () { return 'Window'; },
      visible: function () { return true; },
      click: function (w) {
        say(w, 'Rain patters on the glass. The garden sundial stands out there, still as stone.');
        return 'click';
      } },
    { id: 'libExit', scene: 'library', x: 1150, y: 380, w: 100, h: 120,
      label: function () { return 'Back to Foyer'; },
      visible: function () { return true; },
      click: function (w) {
        w.scene = 'foyer';
        say(w, 'Back in the foyer. The clock ticks — or waits to.');
        return 'step';
      } },
    // ---- Garden ----
    { id: 'shed', scene: 'garden', x: 70, y: 120, w: 220, h: 260,
      label: function () { return 'Garden Shed'; },
      visible: function () { return true; },
      click: function (w) {
        if (!w.flags.tookOil) {
          w.flags.tookOil = true;
          takeItem(w, 'oilCan');
          say(w, 'Inside the shed: a little oil can, still half full. Taken.');
          return 'pickup';
        }
        say(w, 'The shed holds only dusty tools now.');
        return 'click';
      } },
    { id: 'sundial', scene: 'garden', x: 560, y: 280, w: 160, h: 160,
      label: function (w) {
        if (w.flags.sundialFixed) return 'Sundial (open — a silver key!)';
        if (w.flags.sundialGeared) return 'Sundial (geared, stiff)';
        return 'Sundial (missing a gear)';
      },
      visible: function () { return true; },
      click: function (w) {
        if (w.flags.sundialFixed) {
          if (!w.flags.tookSilverKey) {
            w.flags.tookSilverKey = true;
            takeItem(w, 'silverKey');
            say(w, 'Inside the sundial: a slim silver key — and a plaque: “the last hand rests on FIVE.” That is the third number: 5.');
            return 'pickup';
          }
          say(w, 'The sundial is open and empty.');
          return 'click';
        }
        if (w.flags.sundialGeared) {
          say(w, 'The gear is in, but the mechanism is stiff with rust. It needs oil.');
          return 'click';
        }
        say(w, 'A brass sundial, its heart missing: a gear-shaped hollow, and a rusted mechanism.');
        return 'click';
      },
      uses: {
        gear: function (w) {
          removeItem(w, 'gear');
          w.flags.sundialGeared = true;
          say(w, 'The gear slots into the sundial with a satisfying click. Now it needs oil.');
          return 'step';
        },
        oilCan: function (w) {
          if (!w.flags.sundialGeared) {
            say(w, 'Oil alone will not fix it — the gear is still missing.');
            return 'error';
          }
          removeItem(w, 'oilCan');
          solve(w, 'sundialFixed');
          say(w, 'Oil frees the mechanism — the sundial face swings open, revealing a hidden compartment!');
          return 'unlock';
        }
      } },
    { id: 'fountain', scene: 'garden', x: 950, y: 150, w: 220, h: 220,
      label: function () { return 'Fountain'; },
      visible: function () { return true; },
      click: function (w) {
        say(w, 'The fountain murmurs. A few old coins glint at the bottom — not what you need.');
        return 'click';
      } },
    { id: 'roseBush', scene: 'garden', x: 350, y: 330, w: 200, h: 120,
      label: function () { return 'Rose Bush'; },
      visible: function () { return true; },
      click: function (w) {
        say(w, 'Dark roses, thorned and sweet-smelling. Nothing hidden in them.');
        return 'click';
      } },
    { id: 'gardenExit', scene: 'garden', x: 1150, y: 380, w: 100, h: 120,
      label: function () { return 'Back to Foyer'; },
      visible: function () { return true; },
      click: function (w) {
        w.scene = 'foyer';
        say(w, 'Back in the foyer. The clock ticks — or waits to.');
        return 'step';
      } },
    // ---- Secret room ----
    { id: 'pedestal', scene: 'secret', x: 560, y: 220, w: 160, h: 220,
      label: function () { return 'Pedestal — the Star Sapphire'; },
      visible: function () { return true; },
      click: function (w) {
        if (!w.flags.sapphireTaken) {
          solve(w, 'sapphireTaken');
          w.flags.sapphireTaken = true;
          var bonus = Math.max(0, CFG.WIN_BONUS_BASE - Math.floor(w.elapsed));
          w.score += bonus;
          w.winBonus = bonus;
          w.state = 'victory';
          say(w, 'The Star Sapphire! The manor sighs, and every clock in the house begins to chime at once.');
          return 'win';
        }
        return 'click';
      } },
    { id: 'secretExit', scene: 'secret', x: 1150, y: 380, w: 100, h: 120,
      label: function () { return 'Back to Foyer'; },
      visible: function () { return true; },
      click: function (w) {
        w.scene = 'foyer';
        say(w, 'Back in the foyer.');
        return 'step';
      } }
  ];

  function createWorld(seed) {
    var rng = Rng.mulberry32(seed >>> 0);
    var dust = [];
    for (var i = 0; i < 60; i++) {
      dust.push({
        x: rng() * CFG.W, y: rng() * CFG.SCENE_H,
        r: 1 + rng() * 2, phase: rng() * Math.PI * 2, speed: 0.2 + rng() * 0.5
      });
    }
    return {
      seed: seed >>> 0,
      state: 'menu',
      scene: 'foyer',
      inventory: [],
      selected: null,
      flags: {},
      score: 0,
      moves: 0,
      elapsed: 0,
      time: 0,
      hintsUsed: 0,
      winBonus: 0,
      dial: { open: false, digits: [0, 0, 0] },
      log: ['You stand in the foyer of the Clockwork Manor.'],
      events: [],
      stats: { stepsSolved: 0 },
      dust: dust
    };
  }

  function startGame(w) {
    w.state = 'play';
    w.log = ['You stand in the foyer of the Clockwork Manor. Find the Star Sapphire.'];
    say(w, 'Somewhere in this house, a secret room waits.');
  }

  function restart(w) {
    var fresh = createWorld(w.seed);
    Object.keys(fresh).forEach(function (k) { w[k] = fresh[k]; });
    startGame(w);
  }

  function togglePause(w) {
    if (w.state === 'play') { w.state = 'paused'; return true; }
    if (w.state === 'paused') { w.state = 'play'; return true; }
    return false;
  }

  function useHint(w) {
    if (w.state !== 'play' || w.dial.open) return null;
    w.hintsUsed++;
    w.score = Math.max(0, w.score - CFG.HINT_COST);
    var h = hintFor(w);
    say(w, 'Hint (−' + CFG.HINT_COST + '): ' + h);
    return h;
  }

  function sceneHotspots(w) {
    return HOTSPOTS.filter(function (h) {
      return h.scene === w.scene && h.visible(w);
    }).map(function (h) {
      return { id: h.id, x: h.x, y: h.y, w: h.w, h: h.h, label: h.label(w) };
    });
  }

  function hotspotAt(w, x, y) {
    var list = HOTSPOTS.filter(function (h) {
      return h.scene === w.scene && h.visible(w);
    });
    for (var i = list.length - 1; i >= 0; i--) {
      var h = list[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function invSlotRect(i) {
    return { x: 40 + i * 130, y: CFG.INV_Y + 16, w: 120, h: 84 };
  }

  function dialRects() {
    // Three digit wheels + confirm button, in scene space.
    return {
      wheels: [
        { x: 470, y: 200, w: 90, h: 120 },
        { x: 590, y: 200, w: 90, h: 120 },
        { x: 710, y: 200, w: 90, h: 120 }
      ],
      confirm: { x: 540, y: 350, w: 200, h: 56 },
      close: { x: 540, y: 420, w: 200, h: 44 }
    };
  }

  function clickDial(w, x, y) {
    var r = dialRects();
    for (var i = 0; i < 3; i++) {
      var wheel = r.wheels[i];
      if (x >= wheel.x && x <= wheel.x + wheel.w && y >= wheel.y && y <= wheel.y + wheel.h) {
        w.dial.digits[i] = (w.dial.digits[i] + 1) % 10;
        cue(w, 'click');
        return true;
      }
    }
    var c = r.confirm;
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
      if (w.dial.digits.join('') === CFG.CODE.join('')) {
        w.dial.open = false;
        solve(w, 'clockSolved');
        say(w, '3 — 1 — 5. The clock strikes, gears whir, and somewhere behind the portrait, a hidden door swings open!');
        cue(w, 'chime');
      } else {
        say(w, 'The clock rattles and refuses. That combination is wrong.');
        cue(w, 'error');
      }
      return true;
    }
    var cl = r.close;
    if (x >= cl.x && x <= cl.x + cl.w && y >= cl.y && y <= cl.y + cl.h) {
      w.dial.open = false;
      return true;
    }
    return false;
  }

  function clickAt(w, x, y) {
    if (w.state === 'menu') {
      startGame(w);
      cue(w, 'click');
      return 'start';
    }
    if (w.state === 'victory' || w.state === 'paused') return null;
    if (w.state !== 'play') return null;
    w.moves++;

    // Code dial overlay takes all clicks while open.
    if (w.dial.open) {
      clickDial(w, x, y);
      return 'dial';
    }

    // HUD buttons: Hint (1150,6,120,30), Pause (1010,6,120,30).
    if (y >= 6 && y <= 36) {
      if (x >= 1150 && x <= 1270) { useHint(w); cue(w, 'click'); return 'hint'; }
      if (x >= 1010 && x <= 1130) { togglePause(w); cue(w, 'click'); return 'pause'; }
    }

    // Inventory bar.
    if (y >= CFG.INV_Y) {
      for (var i = 0; i < 7; i++) {
        var s = invSlotRect(i);
        if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) {
          var item = w.inventory[i];
          if (!item) return 'inv-empty';
          if (w.selected === item) {
            w.selected = null;
            say(w, CFG.ITEMS[item].name + ' put away.');
          } else {
            w.selected = item;
            say(w, CFG.ITEMS[item].name + ' selected — click something to use it on. ' + CFG.ITEMS[item].desc);
          }
          cue(w, 'click');
          return 'inv';
        }
      }
      return 'inv-empty';
    }

    // Dialog strip: nothing clickable.
    if (y >= CFG.DIALOG_Y) return null;

    // Scene hotspots.
    var h = hotspotAt(w, x, y);
    if (!h) {
      if (w.selected) {
        say(w, 'Nothing to use the ' + CFG.ITEMS[w.selected].name + ' on here.');
        w.selected = null;
        cue(w, 'click');
        return 'miss';
      }
      say(w, 'Nothing of interest there.');
      cue(w, 'click');
      return 'miss';
    }
    var sound = null;
    if (w.selected && h.uses && h.uses[w.selected]) {
      sound = h.uses[w.selected](w);
      w.selected = null;
    } else if (w.selected) {
      say(w, 'The ' + CFG.ITEMS[w.selected].name + ' does nothing here.');
      w.selected = null;
      sound = 'error';
    } else {
      sound = h.click(w);
    }
    if (sound) cue(w, sound);
    return h.id;
  }

  function update(w, dt) {
    w.time += dt;
    if (w.state === 'play' && !w.dial.open) w.elapsed += dt;
  }

  function hoverAt(w, x, y) {
    if (w.state !== 'play' || w.dial.open) return null;
    if (y >= CFG.INV_Y) {
      for (var i = 0; i < 7; i++) {
        var s = invSlotRect(i);
        if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h && w.inventory[i]) {
          return CFG.ITEMS[w.inventory[i]].name;
        }
      }
      return null;
    }
    if (y >= CFG.DIALOG_Y) return null;
    var h = hotspotAt(w, x, y);
    return h ? h.label(w) : null;
  }

  var api = {
    createWorld: createWorld,
    startGame: startGame,
    restart: restart,
    togglePause: togglePause,
    useHint: useHint,
    clickAt: clickAt,
    update: update,
    sceneHotspots: sceneHotspots,
    hoverAt: hoverAt,
    invSlotRect: invSlotRect,
    dialRects: dialRects,
    hintFor: hintFor,
    HOTSPOTS: HOTSPOTS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ManorWorld = api;
})(typeof window !== 'undefined' ? window : globalThis);
