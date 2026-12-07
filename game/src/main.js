// main.js — THE CLOCKWORK MANOR glue: input, game loop, sound cues,
// high score, and the `?shot=` staging hook for screenshots.
(function () {
  'use strict';

  var CFG = window.ManorConfig;
  var World = window.ManorWorld;
  var Render = window.ManorRender;
  var Audio = window.ManorAudio;
  var Shots = window.ManorShots;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  canvas.width = CFG.W;
  canvas.height = CFG.H;

  var params = new URLSearchParams(window.location.search);
  var seedParam = params.get('seed');
  var seed = seedParam ? parseInt(seedParam, 10) >>> 0 : (Date.now() % 2147483647);
  var shot = params.get('shot');

  var world = World.createWorld(seed);
  var audio = Audio.createAudio();
  var hiScore = 0;
  try { hiScore = parseInt(window.localStorage.getItem('clockwork-manor-hi') || '0', 10) || 0; } catch (e) { hiScore = 0; }

  var mouse = { x: null, y: null, seen: false };
  var lastT = performance.now();
  var shotFrames = 0;
  var shotReady = false;

  if (shot) {
    shotFrames = Shots.stage(world, shot);
    world.events.length = 0;
  }

  function toGame(e) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (CFG.W / r.width),
      y: (e.clientY - r.top) * (CFG.H / r.height)
    };
  }

  function drainEvents() {
    while (world.events.length) {
      var ev = world.events.shift();
      audio.play(ev.sound);
    }
    if (world.state === 'victory' && world.score > hiScore) {
      hiScore = world.score;
      try { window.localStorage.setItem('clockwork-manor-hi', String(hiScore)); } catch (e) { /* best effort */ }
    }
  }

  canvas.addEventListener('mousemove', function (e) {
    var p = toGame(e);
    mouse.x = p.x; mouse.y = p.y; mouse.seen = true;
    canvas.style.cursor = World.hoverAt(world, p.x, p.y) ? 'pointer' : 'default';
  });
  canvas.addEventListener('click', function (e) {
    audio.ensure();
    var p = toGame(e);
    World.clickAt(world, p.x, p.y);
    drainEvents();
  });
  canvas.addEventListener('touchstart', function (e) {
    e.preventDefault();
    audio.ensure();
    var t = e.touches[0];
    var p = toGame(t);
    World.clickAt(world, p.x, p.y);
    drainEvents();
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (e.code === 'KeyP') {
      if (World.togglePause(world)) { audio.ensure(); drainEvents(); }
    } else if (e.code === 'KeyM') {
      audio.ensure();
      audio.toggleMute();
    } else if (e.code === 'KeyR') {
      World.restart(world);
      audio.ensure();
      drainEvents();
    } else if (e.code === 'KeyH') {
      World.useHint(world);
      audio.ensure();
      drainEvents();
    }
  });

  function frame(now) {
    var dt = Math.min((now - lastT) / 1000, 0.1);
    lastT = now;
    World.update(world, dt);
    var hover = mouse.seen ? World.hoverAt(world, mouse.x, mouse.y) : null;
    Render.draw(ctx, world, hover, mouse.seen ? mouse : null);
    drainEvents();
    if (shot && !shotReady) {
      if (--shotFrames <= 0) {
        shotReady = true;
        window.__shotReady = true;
      }
    }
    requestAnimationFrame(frame);
  }

  window.__manor = { world: world, CFG: CFG };
  window.__errs = [];
  window.onerror = function (m) { window.__errs.push(String(m)); };
  requestAnimationFrame(frame);
})();
