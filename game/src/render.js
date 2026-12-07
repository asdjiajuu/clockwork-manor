// render.js — THE CLOCKWORK MANOR canvas drawing. All art is drawn
// primitives: no assets, no network.
(function (root) {
  'use strict';

  var CFG = root.ManorConfig ||
    (typeof require !== 'undefined' ? require('./config.js') : null);

  // Local mulberry32 (render-only, for deterministic book-spine colours).
  function srand(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function grad(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }

  function text(ctx, s, x, y, size, color, align, bold) {
    ctx.fillStyle = color;
    ctx.font = (bold ? 'bold ' : '') + size + 'px Georgia, serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  function drawDoor(ctx, x, y, w, h, label, open, color) {
    ctx.fillStyle = color || '#5a3a22';
    rr(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = '#2e1c0e'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(x + 10, y + 14, w - 20, h / 2 - 20);
    ctx.fillRect(x + 10, y + h / 2 + 6, w - 20, h / 2 - 20);
    ctx.fillStyle = '#d8b25c';
    ctx.beginPath(); ctx.arc(x + w - 22, y + h / 2, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, label, x + w / 2, y + h + 16, 14, '#e8d9b0', 'center');
    if (open) {
      ctx.fillStyle = 'rgba(255, 220, 140, 0.25)';
      ctx.fillRect(x, y, w, h);
    }
  }

  function drawClock(ctx, w, t) {
    var x = 590, y = 80, cw = 100, ch = 340;
    ctx.fillStyle = '#4a2c14';
    rr(ctx, x, y, cw, ch, 10); ctx.fill();
    ctx.strokeStyle = '#2a1808'; ctx.lineWidth = 4; ctx.stroke();
    // Face.
    ctx.fillStyle = '#f2e6c8';
    ctx.beginPath(); ctx.arc(x + cw / 2, y + 70, 40, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 3; ctx.stroke();
    // Stopped at 3:15 — the clockmaker's favourite hour.
    var cx = x + cw / 2, cy = y + 70;
    ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 26, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 34, cy + 4); ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
    // Pendulum (swings only once solved).
    var swing = w.flags.clockSolved ? Math.sin(t * 2.2) * 0.35 : 0;
    ctx.strokeStyle = '#d8b25c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, y + 120);
    ctx.lineTo(cx + Math.sin(swing) * 60, y + 120 + Math.cos(swing) * 60); ctx.stroke();
    ctx.fillStyle = '#d8b25c';
    ctx.beginPath(); ctx.arc(cx + Math.sin(swing) * 60, y + 120 + Math.cos(swing) * 60, 14, 0, Math.PI * 2); ctx.fill();
    // Heart hollow / heart.
    if (!w.flags.heartPlaced) {
      ctx.fillStyle = '#1c0f06';
      ctx.beginPath(); ctx.arc(cx, y + 250, 18, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'empty hollow', cx, y + 290, 12, '#c9a86a', 'center');
    } else if (!w.flags.clockSolved) {
      drawHeart(ctx, cx, y + 250, 16, '#c94f4f');
    }
    if (w.flags.clockSolved) {
      ctx.fillStyle = 'rgba(255, 220, 140, 0.25)';
      ctx.fillRect(x - 6, y - 6, cw + 12, ch + 12);
    }
    text(ctx, w.flags.clockSolved ? 'Grandfather Clock — ticking' : 'Grandfather Clock — stopped', cx, y + ch + 16, 14, '#e8d9b0', 'center');
  }

  function drawHeart(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.2, y, x - s * 0.6, y - s, x, y - s * 0.3);
    ctx.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.2, y, x, y + s * 0.9);
    ctx.fill();
  }

  function drawFireplace(ctx, w, t) {
    var x = 40, y = 300, fw = 200, fh = 180;
    ctx.fillStyle = '#6b6b72';
    rr(ctx, x, y, fw, fh, 8); ctx.fill();
    ctx.fillStyle = '#1a0d08';
    rr(ctx, x + 24, y + 60, fw - 48, fh - 80, 6); ctx.fill();
    // Flames, flickering with time.
    for (var i = 0; i < 3; i++) {
      var fl = 26 + Math.sin(t * 5 + i * 2.1) * 8;
      ctx.fillStyle = i === 0 ? '#ff9a2a' : (i === 1 ? '#ffc23a' : '#ff5a1a');
      ctx.beginPath();
      var fx = x + 60 + i * 40;
      ctx.moveTo(fx - 14, y + fh - 24);
      ctx.quadraticCurveTo(fx - 18, y + fh - 24 - fl, fx, y + fh - 30 - fl);
      ctx.quadraticCurveTo(fx + 18, y + fh - 24 - fl, fx + 14, y + fh - 24);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(x + 24, y + fh - 26, fw - 48, 8);
    text(ctx, 'Fireplace', x + fw / 2, y + fh + 16, 14, '#e8d9b0', 'center');
  }

  function drawPortrait(ctx, w) {
    var x = 90, y = 60, pw = 140, ph = 180;
    ctx.fillStyle = '#8a6a2a';
    rr(ctx, x - 6, y - 6, pw + 12, ph + 12, 6); ctx.fill();
    ctx.fillStyle = w.flags.clockSolved ? '#0a0a14' : '#2a3a55';
    ctx.fillRect(x, y, pw, ph);
    if (!w.flags.clockSolved) {
      // Stern clockmaker silhouette.
      ctx.fillStyle = '#d8c9a0';
      ctx.beginPath(); ctx.arc(x + pw / 2, y + 62, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1c22';
      ctx.fillRect(x + pw / 2 - 30, y + 88, 60, 92);
      ctx.fillStyle = '#d8c9a0';
      ctx.fillRect(x + pw / 2 - 8, y + 88, 16, 20);
      text(ctx, 'The Clockmaker', x + pw / 2, y + ph + 16, 14, '#e8d9b0', 'center');
    } else {
      text(ctx, '…a doorway!', x + pw / 2, y + ph / 2, 16, '#ffd98a', 'center', true);
      text(ctx, 'Portrait (ajar)', x + pw / 2, y + ph + 16, 14, '#ffd98a', 'center');
    }
  }

  function drawCoatStand(ctx, w) {
    var x = 1010, y = 120;
    ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x + 60, y); ctx.lineTo(x + 60, y + 300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 20, y + 300); ctx.lineTo(x + 100, y + 300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 60, y + 20); ctx.lineTo(x + 20, y + 50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 60, y + 20); ctx.lineTo(x + 100, y + 50); ctx.stroke();
    // Coats.
    ctx.fillStyle = '#5a2a3a';
    rr(ctx, x + 22, y + 60, 34, 130, 10); ctx.fill();
    ctx.fillStyle = '#2a4a5a';
    rr(ctx, x + 64, y + 60, 34, 130, 10); ctx.fill();
    if (!w.flags.tookBrassKey) {
      ctx.fillStyle = '#d8b25c';
      ctx.beginPath(); ctx.arc(x + 60, y + 46, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x + 60, y + 46, 16, 5);
    }
    text(ctx, 'Coat Stand', x + 60, y + 320, 14, '#e8d9b0', 'center');
  }

  function drawFoyer(ctx, w, t) {
    ctx.fillStyle = grad(ctx, 0, 0, 0, CFG.SCENE_H, [[0, '#3a2418'], [1, '#241608']]);
    ctx.fillRect(0, 0, CFG.W, CFG.SCENE_H);
    ctx.fillStyle = '#4a2f1c';
    ctx.fillRect(0, 420, CFG.W, 100);
    for (var i = 0; i < 8; i++) {
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 440 + i * 10); ctx.lineTo(CFG.W, 440 + i * 10); ctx.stroke();
    }
    // Rug.
    ctx.fillStyle = '#7a2a2a';
    ctx.beginPath(); ctx.ellipse(640, 465, 170, 32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8b25c'; ctx.lineWidth = 3; ctx.stroke();
    drawPortrait(ctx, w);
    drawFireplace(ctx, w, t);
    drawClock(ctx, w, t);
    drawCoatStand(ctx, w);
    drawDoor(ctx, 300, 110, 120, 310, w.flags.libraryUnlocked ? 'Library — open' : 'Library — locked', w.flags.libraryUnlocked);
    drawDoor(ctx, 820, 110, 120, 310, 'Garden', true);
  }

  function drawLibrary(ctx, w, t) {
    ctx.fillStyle = grad(ctx, 0, 0, 0, CFG.SCENE_H, [[0, '#241a10'], [1, '#171008']]);
    ctx.fillRect(0, 0, CFG.W, CFG.SCENE_H);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(0, 420, CFG.W, 100);
    // Bookshelves.
    for (var s = 0; s < 2; s++) {
      var bx = 70 + s * 0;
      ctx.fillStyle = '#4a3018';
      ctx.fillRect(bx, 60, 320, 340);
      var rng = srand(100 + s);
      for (var row = 0; row < 4; row++) {
        for (var b = 0; b < 12; b++) {
          var hues = ['#7a2a2a', '#2a5a3a', '#2a3a6a', '#8a6a2a', '#5a2a5a'];
          ctx.fillStyle = hues[Math.floor(rng() * hues.length)];
          ctx.fillRect(bx + 10 + b * 25, 78 + row * 82, 20, 66);
        }
      }
    }
    // Window with rain.
    ctx.fillStyle = '#1c2a44';
    rr(ctx, 480, 60, 180, 160, 8); ctx.fill();
    ctx.strokeStyle = '#8a9ab8'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(200,220,255,0.6)'; ctx.lineWidth = 2;
    for (var r = 0; r < 8; r++) {
      var rx = 495 + ((r * 53 + Math.floor(t * 40)) % 150);
      ctx.beginPath(); ctx.moveTo(rx, 70 + (r * 37 % 130)); ctx.lineTo(rx - 6, 90 + (r * 37 % 130)); ctx.stroke();
    }
    text(ctx, 'Window', 570, 236, 14, '#e8d9b0', 'center');
    // Desk.
    ctx.fillStyle = '#5a3a1a';
    rr(ctx, 680, 280, 340, 150, 8); ctx.fill();
    ctx.fillStyle = '#3a2410';
    ctx.fillRect(700, 300, 300, 26);
    if (!w.flags.tookCandle) {
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(730, 250, 12, 40);
      ctx.fillStyle = '#ffcf5a';
      ctx.beginPath(); ctx.arc(736, 244, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (w.flags.drawerOpen) {
      ctx.fillStyle = '#2a1808';
      ctx.fillRect(820, 330, 120, 60);
    } else {
      ctx.fillStyle = '#d8b25c';
      ctx.beginPath(); ctx.arc(880, 360, 6, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, w.flags.drawerOpen ? 'Desk — drawer open' : 'Desk — locked drawer', 850, 452, 14, '#e8d9b0', 'center');
    // Dark corner.
    ctx.fillStyle = w.flags.gearFound ? '#2a2018' : '#050505';
    ctx.fillRect(1090, 60, 150, 220);
    if (!w.flags.gearFound) {
      ctx.fillStyle = 'rgba(216,178,92,0.85)';
      ctx.beginPath(); ctx.arc(1160, 170, 4 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, 'Dark Corner', 1165, 296, 14, '#e8d9b0', 'center');
    drawDoor(ctx, 1150, 380, 100, 120, 'Foyer', true, '#4a3a2a');
  }

  function drawGarden(ctx, w, t) {
    ctx.fillStyle = grad(ctx, 0, 0, 0, CFG.SCENE_H, [[0, '#2a2a55'], [0.6, '#4a3a6a'], [1, '#1c2a1a']]);
    ctx.fillRect(0, 0, CFG.W, CFG.SCENE_H);
    // Moon.
    ctx.fillStyle = '#f2e6c8';
    ctx.beginPath(); ctx.arc(1120, 70, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(242,230,200,0.25)';
    ctx.beginPath(); ctx.arc(1120, 70, 48, 0, Math.PI * 2); ctx.fill();
    // Ground + hedge.
    ctx.fillStyle = '#1c3a1c';
    ctx.fillRect(0, 400, CFG.W, 120);
    ctx.fillStyle = '#244d24';
    for (var h = 0; h < 10; h++) {
      ctx.beginPath(); ctx.arc(60 + h * 130, 400, 46, Math.PI, 0); ctx.fill();
    }
    // Shed.
    ctx.fillStyle = '#5a3a22';
    rr(ctx, 70, 120, 220, 260, 6); ctx.fill();
    ctx.fillStyle = '#7a2a2a';
    ctx.beginPath(); ctx.moveTo(60, 130); ctx.lineTo(180, 60); ctx.lineTo(300, 130); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a1808';
    ctx.fillRect(150, 240, 60, 140);
    if (!w.flags.tookOil) {
      ctx.fillStyle = '#c9c9c9';
      ctx.fillRect(165, 290, 30, 40);
    }
    text(ctx, 'Garden Shed', 180, 400, 14, '#e8d9b0', 'center');
    // Sundial.
    ctx.fillStyle = '#8a8a92';
    ctx.beginPath(); ctx.ellipse(640, 400, 90, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b8b8c0';
    ctx.beginPath(); ctx.arc(640, 350, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a5a62'; ctx.lineWidth = 3; ctx.stroke();
    if (w.flags.sundialGeared || w.flags.sundialFixed) {
      ctx.fillStyle = '#d8b25c';
      ctx.beginPath(); ctx.arc(640, 350, 20, 0, Math.PI * 2); ctx.fill();
      for (var g = 0; g < 8; g++) {
        var ga = (g / 8) * Math.PI * 2 + (w.flags.sundialFixed ? t * 0.4 : 0);
        ctx.fillRect(640 + Math.cos(ga) * 20 - 3, 350 + Math.sin(ga) * 20 - 3, 6, 6);
      }
    }
    ctx.strokeStyle = '#3a3a42'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(640, 350); ctx.lineTo(640, 300); ctx.stroke();
    if (w.flags.sundialFixed && !w.flags.tookSilverKey) {
      ctx.fillStyle = '#e8e8f2';
      ctx.beginPath(); ctx.arc(640, 350, 8, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, w.flags.sundialFixed ? 'Sundial — open!' : (w.flags.sundialGeared ? 'Sundial — stiff' : 'Sundial — missing a gear'), 640, 448, 14, '#e8d9b0', 'center');
    // Fountain.
    ctx.fillStyle = '#3a6a8a';
    ctx.beginPath(); ctx.ellipse(1060, 330, 110, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a9ac0';
    ctx.beginPath(); ctx.ellipse(1060, 322, 90, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(220,240,255,0.8)'; ctx.lineWidth = 2;
    for (var f = 0; f < 5; f++) {
      var fa = -Math.PI / 2 + (f - 2) * 0.3;
      ctx.beginPath(); ctx.moveTo(1060, 300);
      ctx.quadraticCurveTo(1060 + Math.cos(fa) * 30, 300 + Math.sin(fa) * 40, 1060 + Math.cos(fa) * 55, 322);
      ctx.stroke();
    }
    text(ctx, 'Fountain', 1060, 392, 14, '#e8d9b0', 'center');
    // Rose bush.
    ctx.fillStyle = '#2a5a2a';
    ctx.beginPath(); ctx.arc(450, 390, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c94f6a';
    for (var rb = 0; rb < 8; rb++) {
      ctx.beginPath(); ctx.arc(400 + (rb % 4) * 34, 360 + Math.floor(rb / 4) * 30, 8, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, 'Rose Bush', 450, 472, 14, '#e8d9b0', 'center');
    drawDoor(ctx, 1150, 380, 100, 120, 'Foyer', true, '#4a3a2a');
  }

  function drawSecret(ctx, w, t) {
    ctx.fillStyle = grad(ctx, 0, 0, 0, CFG.SCENE_H, [[0, '#0e0e20'], [1, '#05050e']]);
    ctx.fillRect(0, 0, CFG.W, CFG.SCENE_H);
    ctx.fillStyle = '#1c1c2c';
    ctx.fillRect(0, 420, CFG.W, 100);
    // Cobwebs.
    ctx.strokeStyle = 'rgba(200,200,220,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(120, 90); ctx.moveTo(40, 0); ctx.lineTo(90, 110); ctx.moveTo(0, 40); ctx.lineTo(110, 60); ctx.stroke();
    // Pedestal + sapphire.
    ctx.fillStyle = '#3a3a4a';
    rr(ctx, 600, 380, 80, 90, 6); ctx.fill();
    ctx.fillStyle = '#2a2a3a';
    rr(ctx, 560, 360, 160, 30, 6); ctx.fill();
    if (!w.flags.sapphireTaken) {
      var glow = 0.5 + Math.sin(t * 2) * 0.2;
      ctx.fillStyle = 'rgba(120,180,255,' + glow * 0.4 + ')';
      ctx.beginPath(); ctx.arc(640, 300, 70, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7ab8ff';
      ctx.beginPath();
      ctx.moveTo(640, 250); ctx.lineTo(680, 300); ctx.lineTo(640, 350); ctx.lineTo(600, 300);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d8ecff';
      ctx.beginPath();
      ctx.moveTo(640, 268); ctx.lineTo(662, 300); ctx.lineTo(640, 332); ctx.lineTo(618, 300);
      ctx.closePath(); ctx.fill();
    }
    text(ctx, 'The Star Sapphire', 640, 448, 16, '#b8d8ff', 'center', true);
    drawDoor(ctx, 1150, 380, 100, 120, 'Foyer', true, '#4a3a2a');
  }

  function drawItemIcon(ctx, id, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    var u = s / 60;
    if (id === 'brassKey' || id === 'silverKey') {
      ctx.fillStyle = id === 'brassKey' ? '#d8b25c' : '#d8d8e8';
      ctx.beginPath(); ctx.arc(18 * u, 22 * u, 10 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(24 * u, 18 * u, 28 * u, 7 * u);
      ctx.fillRect(44 * u, 25 * u, 6 * u, 10 * u);
      ctx.fillRect(36 * u, 25 * u, 6 * u, 8 * u);
    } else if (id === 'candle' || id === 'litCandle') {
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(24 * u, 20 * u, 12 * u, 32 * u);
      if (id === 'litCandle') {
        ctx.fillStyle = '#ffcf5a';
        ctx.beginPath(); ctx.arc(30 * u, 14 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,200,90,0.3)';
        ctx.beginPath(); ctx.arc(30 * u, 14 * u, 14 * u, 0, Math.PI * 2); ctx.fill();
      }
    } else if (id === 'gear') {
      ctx.fillStyle = '#d8b25c';
      ctx.beginPath(); ctx.arc(30 * u, 30 * u, 16 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a6a2a';
      ctx.beginPath(); ctx.arc(30 * u, 30 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
      for (var g = 0; g < 8; g++) {
        var ga = (g / 8) * Math.PI * 2;
        ctx.fillStyle = '#d8b25c';
        ctx.fillRect(30 * u + Math.cos(ga) * 16 * u - 3 * u, 30 * u + Math.sin(ga) * 16 * u - 3 * u, 6 * u, 6 * u);
      }
    } else if (id === 'oilCan') {
      ctx.fillStyle = '#b8b8c0';
      rr(ctx, 14 * u, 24 * u, 30 * u, 26 * u, 4); ctx.fill();
      ctx.fillRect(40 * u, 14 * u, 14 * u, 6 * u);
      ctx.beginPath(); ctx.arc(14 * u, 34 * u, 8 * u, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'heart') {
      drawHeart(ctx, 30 * u, 26 * u, 14 * u, '#c94f4f');
    }
    ctx.restore();
  }

  function drawHUD(ctx, w) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, CFG.W, 40);
    text(ctx, CFG.SCENES[w.scene].name.toUpperCase(), 16, 21, 18, '#e8d9b0', 'left', true);
    text(ctx, 'Score ' + w.score, 240, 21, 16, '#ffd98a', 'left', true);
    var mm = Math.floor(w.elapsed / 60), ss = Math.floor(w.elapsed % 60);
    text(ctx, 'Time ' + mm + ':' + (ss < 10 ? '0' : '') + ss, 400, 21, 16, '#e8d9b0', 'left');
    text(ctx, 'Moves ' + w.moves, 540, 21, 16, '#e8d9b0', 'left');
    text(ctx, 'Puzzles ' + w.stats.stepsSolved + '/8', 680, 21, 16, '#e8d9b0', 'left');
    // Buttons.
    ctx.fillStyle = '#5a3a22';
    rr(ctx, 1010, 6, 120, 28, 6); ctx.fill();
    ctx.strokeStyle = '#d8b25c'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, 'II  Pause  (P)', 1070, 21, 13, '#e8d9b0', 'center');
    ctx.fillStyle = '#5a3a22';
    rr(ctx, 1150, 6, 120, 28, 6); ctx.fill();
    ctx.strokeStyle = '#d8b25c'; ctx.stroke();
    text(ctx, '?  Hint  (−50)', 1210, 21, 13, '#e8d9b0', 'center');
  }

  function drawDialog(ctx, w) {
    ctx.fillStyle = '#14100a';
    ctx.fillRect(0, CFG.DIALOG_Y, CFG.W, CFG.DIALOG_H);
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, CFG.DIALOG_Y); ctx.lineTo(CFG.W, CFG.DIALOG_Y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, CFG.DIALOG_Y + CFG.DIALOG_H); ctx.lineTo(CFG.W, CFG.DIALOG_Y + CFG.DIALOG_H); ctx.stroke();
    for (var i = 0; i < w.log.length; i++) {
      var line = w.log[w.log.length - 1 - i];
      text(ctx, line, 24, CFG.DIALOG_Y + CFG.DIALOG_H - 16 - i * 20,
        i === 0 ? 17 : 14, i === 0 ? '#f2e6c8' : '#9a8a6a', 'left', i === 0);
    }
  }

  function drawInventory(ctx, w) {
    ctx.fillStyle = '#1c140c';
    ctx.fillRect(0, CFG.INV_Y, CFG.W, CFG.INV_H);
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, CFG.INV_Y); ctx.lineTo(CFG.W, CFG.INV_Y); ctx.stroke();
    text(ctx, 'INVENTORY', 16, CFG.INV_Y + 14, 13, '#9a8a6a', 'left', true);
    for (var i = 0; i < 7; i++) {
      var s = { x: 40 + i * 130, y: CFG.INV_Y + 16, w: 120, h: 84 };
      var item = w.inventory[i];
      ctx.fillStyle = item ? '#2a2014' : '#171208';
      rr(ctx, s.x, s.y, s.w, s.h, 8); ctx.fill();
      ctx.strokeStyle = w.selected === item ? '#ffd98a' : '#5a4a2a';
      ctx.lineWidth = w.selected === item ? 3 : 1;
      ctx.stroke();
      if (item) {
        drawItemIcon(ctx, item, s.x + 30, s.y + 8, 60);
        text(ctx, CFG.ITEMS[item].name, s.x + s.w / 2, s.y + s.h - 12, 12, '#e8d9b0', 'center');
      }
    }
    text(ctx, w.selected ? 'Using: ' + CFG.ITEMS[w.selected].name + ' — click something to use it on.' : 'Click an item to select it, then click something in the scene.',
      40, CFG.INV_Y + CFG.INV_H - 6, 12, '#9a8a6a', 'left');
  }

  function drawMenu(ctx, w) {
    ctx.fillStyle = 'rgba(5,5,12,0.82)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    text(ctx, 'THE CLOCKWORK MANOR', 640, 200, 52, '#ffd98a', 'center', true);
    text(ctx, 'A point-and-click mystery', 640, 250, 22, '#e8d9b0', 'center');
    text(ctx, 'The Star Sapphire is hidden somewhere in the manor.', 640, 300, 18, '#c9b890', 'center');
    text(ctx, 'Click to explore. Click an item, then click the world to use it.', 640, 330, 18, '#c9b890', 'center');
    text(ctx, 'Find the clues. Set the clock. Open the secret room.', 640, 360, 18, '#c9b890', 'center');
    ctx.fillStyle = '#5a3a22';
    rr(ctx, 540, 410, 200, 56, 10); ctx.fill();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'CLICK TO BEGIN', 640, 439, 20, '#ffd98a', 'center', true);
    var hi = 0;
    try { hi = parseInt(window.localStorage.getItem('clockwork-manor-hi') || '0', 10) || 0; } catch (e) { hi = 0; }
    if (hi > 0) text(ctx, 'Best score: ' + hi, 640, 500, 16, '#9a8a6a', 'center');
  }

  function drawPause(ctx) {
    ctx.fillStyle = 'rgba(5,5,12,0.7)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    text(ctx, 'PAUSED', 640, 330, 44, '#e8d9b0', 'center', true);
    text(ctx, 'Press P or click Pause to resume · R to restart', 640, 380, 18, '#c9b890', 'center');
  }

  function drawDial(ctx, w) {
    ctx.fillStyle = 'rgba(5,5,12,0.78)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    text(ctx, 'SET THE CLOCK', 640, 150, 34, '#ffd98a', 'center', true);
    text(ctx, 'Three numbers: the desk note, the torn page, the sundial plaque.', 640, 186, 17, '#e8d9b0', 'center');
    var wheels = [
      { x: 470, y: 200, w: 90, h: 120 },
      { x: 590, y: 200, w: 90, h: 120 },
      { x: 710, y: 200, w: 90, h: 120 }
    ];
    for (var i = 0; i < 3; i++) {
      var r = wheels[i];
      ctx.fillStyle = '#2a2014';
      rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.strokeStyle = '#d8b25c'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, String(w.dial.digits[i]), r.x + r.w / 2, r.y + r.h / 2, 64, '#ffd98a', 'center', true);
      text(ctx, '▲ click to turn', r.x + r.w / 2, r.y + r.h + 14, 11, '#9a8a6a', 'center');
    }
    ctx.fillStyle = '#5a3a22';
    rr(ctx, 540, 350, 200, 56, 10); ctx.fill();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'STRIKE THE CLOCK', 640, 379, 18, '#ffd98a', 'center', true);
    ctx.fillStyle = '#2a2014';
    rr(ctx, 540, 420, 200, 44, 8); ctx.fill();
    ctx.strokeStyle = '#8a7a5a'; ctx.stroke();
    text(ctx, 'Close', 640, 443, 15, '#c9b890', 'center');
  }

  function drawVictory(ctx, w) {
    ctx.fillStyle = 'rgba(5,5,16,0.82)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.fillStyle = 'rgba(120,180,255,0.25)';
    ctx.beginPath(); ctx.arc(640, 240, 110, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7ab8ff';
    ctx.beginPath();
    ctx.moveTo(640, 160); ctx.lineTo(700, 240); ctx.lineTo(640, 320); ctx.lineTo(580, 240);
    ctx.closePath(); ctx.fill();
    text(ctx, 'THE STAR SAPPHIRE IS YOURS', 640, 400, 40, '#ffd98a', 'center', true);
    text(ctx, 'Every clock in the manor chimes at once. The mystery is solved.', 640, 448, 19, '#e8d9b0', 'center');
    text(ctx, 'Puzzles solved: ' + w.stats.stepsSolved + ' / 8    ·    Time: ' +
      Math.floor(w.elapsed / 60) + ':' + String(Math.floor(w.elapsed % 60)).padStart(2, '0') +
      '    ·    Moves: ' + w.moves + '    ·    Hints: ' + w.hintsUsed, 640, 488, 17, '#c9b890', 'center');
    text(ctx, 'Time bonus: +' + w.winBonus, 640, 520, 17, '#c9b890', 'center');
    text(ctx, 'FINAL SCORE: ' + w.score, 640, 566, 30, '#ffd98a', 'center', true);
    text(ctx, 'Press R to play again', 640, 616, 16, '#9a8a6a', 'center');
  }

  function drawDust(ctx, w) {
    ctx.fillStyle = 'rgba(232,217,176,0.35)';
    for (var i = 0; i < w.dust.length; i++) {
      var d = w.dust[i];
      var y = d.y + Math.sin(w.time * d.speed + d.phase) * 8;
      ctx.beginPath(); ctx.arc(d.x, y, d.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  function draw(ctx, w, hover, mouse) {
    ctx.clearRect(0, 0, CFG.W, CFG.H);
    if (w.scene === 'foyer') drawFoyer(ctx, w, w.time);
    else if (w.scene === 'library') drawLibrary(ctx, w, w.time);
    else if (w.scene === 'garden') drawGarden(ctx, w, w.time);
    else drawSecret(ctx, w, w.time);
    drawDust(ctx, w);
    drawDialog(ctx, w);
    drawInventory(ctx, w);
    drawHUD(ctx, w);
    if (hover && mouse) {
      var label = hover;
      ctx.font = '14px Georgia, serif';
      var lw = ctx.measureText(label).width + 20;
      var lx = Math.min(mouse.x + 14, CFG.W - lw - 8);
      var ly = Math.max(mouse.y - 34, 44);
      ctx.fillStyle = 'rgba(10,8,4,0.9)';
      rr(ctx, lx, ly, lw, 26, 6); ctx.fill();
      ctx.strokeStyle = '#d8b25c'; ctx.lineWidth = 1; ctx.stroke();
      text(ctx, label, lx + 10, ly + 14, 14, '#ffd98a', 'left');
    }
    if (w.state === 'menu') drawMenu(ctx, w);
    else if (w.state === 'paused') drawPause(ctx);
    else if (w.dial.open) drawDial(ctx, w);
    else if (w.state === 'victory') drawVictory(ctx, w);
  }

  var api = { draw: draw, drawItemIcon: drawItemIcon };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ManorRender = api;
})(typeof window !== 'undefined' ? window : globalThis);
