// logic.test.mjs — THE CLOCKWORK MANOR world tests. Pure logic, no DOM.
// Run: node --test tests/logic.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CFG = require('../game/src/config.js');
const World = require('../game/src/world.js');
const Shots = require('../game/src/shots.js');

function clickHotspot(w, id) {
  const hs = World.sceneHotspots(w).find((h) => h.id === id);
  assert.ok(hs, `hotspot ${id} present in scene ${w.scene}`);
  World.clickAt(w, hs.x + hs.w / 2, hs.y + hs.h / 2);
}

function clickInv(w, itemId) {
  const i = w.inventory.indexOf(itemId);
  assert.ok(i >= 0, `${itemId} in inventory`);
  const s = World.invSlotRect(i);
  World.clickAt(w, s.x + s.w / 2, s.y + s.h / 2);
}

function playthrough(seed) {
  const w = World.createWorld(seed || 7);
  World.clickAt(w, 640, 360); // menu -> start
  assert.equal(w.state, 'play');
  // 1. Brass key from the coat stand.
  clickHotspot(w, 'coatStand');
  assert.ok(w.inventory.includes('brassKey'));
  // 2. Unlock the library with it.
  clickInv(w, 'brassKey');
  clickHotspot(w, 'libDoor');
  assert.equal(w.scene, 'library');
  assert.ok(w.flags.libraryUnlocked);
  // 3. Candle from the desk; torn page from the bookshelf.
  clickHotspot(w, 'desk');
  assert.ok(w.inventory.includes('candle'));
  clickHotspot(w, 'bookshelf');
  assert.ok(w.flags.tookPage);
  // 4. Back to foyer, light the candle at the fireplace.
  clickHotspot(w, 'libExit');
  assert.equal(w.scene, 'foyer');
  clickInv(w, 'candle');
  clickHotspot(w, 'fireplace');
  assert.ok(w.inventory.includes('litCandle'));
  assert.ok(!w.inventory.includes('candle'));
  assert.ok(w.flags.candleLit);
  // 5. Library, dark corner with the lit candle -> gear.
  clickHotspot(w, 'libDoor');
  clickInv(w, 'litCandle');
  clickHotspot(w, 'darkCorner');
  assert.ok(w.inventory.includes('gear'));
  assert.ok(w.flags.gearFound);
  // 6. Garden: oil can from the shed, gear + oil on the sundial.
  clickHotspot(w, 'libExit');
  clickHotspot(w, 'gardenDoor');
  assert.equal(w.scene, 'garden');
  clickHotspot(w, 'shed');
  assert.ok(w.inventory.includes('oilCan'));
  clickInv(w, 'gear');
  clickHotspot(w, 'sundial');
  assert.ok(w.flags.sundialGeared);
  clickInv(w, 'oilCan');
  clickHotspot(w, 'sundial');
  assert.ok(w.flags.sundialFixed);
  clickHotspot(w, 'sundial');
  assert.ok(w.inventory.includes('silverKey'));
  // 7. Library desk drawer with the silver key -> heart.
  clickHotspot(w, 'gardenExit');
  clickHotspot(w, 'libDoor');
  clickInv(w, 'silverKey');
  clickHotspot(w, 'desk');
  assert.ok(w.flags.drawerOpen);
  assert.ok(w.inventory.includes('heart'));
  // 8. Foyer: heart into the clock, dial 3-1-5.
  clickHotspot(w, 'libExit');
  clickInv(w, 'heart');
  clickHotspot(w, 'clock');
  assert.ok(w.flags.heartPlaced);
  assert.ok(!w.dial.open, 'dial opens on a second clock click');
  clickHotspot(w, 'clock');
  assert.ok(w.dial.open);
  const d = World.dialRects();
  for (let n = 0; n < 3; n++) World.clickAt(w, d.wheels[0].x + 45, d.wheels[0].y + 60);
  World.clickAt(w, d.wheels[1].x + 45, d.wheels[1].y + 60);
  for (let n = 0; n < 5; n++) World.clickAt(w, d.wheels[2].x + 45, d.wheels[2].y + 60);
  assert.deepEqual(w.dial.digits, [3, 1, 5]);
  World.clickAt(w, d.confirm.x + 100, d.confirm.y + 28);
  assert.ok(w.flags.clockSolved);
  assert.ok(!w.dial.open);
  // 9. Portrait doorway -> secret room -> sapphire -> victory.
  clickHotspot(w, 'portrait');
  assert.equal(w.scene, 'secret');
  clickHotspot(w, 'pedestal');
  assert.equal(w.state, 'victory');
  assert.ok(w.flags.sapphireTaken);
  return w;
}

test('determinism: same seed replays the same dust', () => {
  const a = World.createWorld(7);
  const b = World.createWorld(7);
  assert.deepEqual(a.dust, b.dust);
  const c = World.createWorld(8);
  assert.notDeepEqual(a.dust, c.dust);
});

test('menu starts the game; empty clicks narrate, not crash', () => {
  const w = World.createWorld(7);
  assert.equal(w.state, 'menu');
  World.clickAt(w, 10, 10);
  assert.equal(w.state, 'play');
  World.clickAt(w, 640, 260); // empty foyer floor
  assert.equal(w.state, 'play');
  assert.ok(w.log.length > 0);
});

test('locked library door refuses entry until unlocked', () => {
  const w = World.createWorld(7);
  World.clickAt(w, 640, 360);
  clickHotspot(w, 'libDoor');
  assert.equal(w.scene, 'foyer');
  assert.ok(!w.flags.libraryUnlocked);
});

test('wrong item use is refused and the item stays selected-free', () => {
  const w = World.createWorld(7);
  World.clickAt(w, 640, 360);
  clickHotspot(w, 'coatStand');
  clickInv(w, 'brassKey');
  clickHotspot(w, 'fireplace'); // key does nothing on the fireplace
  assert.equal(w.scene, 'foyer');
  assert.ok(w.inventory.includes('brassKey'));
  assert.equal(w.selected, null);
});

test('unlit candle cannot light the dark corner', () => {
  const w = World.createWorld(7);
  World.clickAt(w, 640, 360);
  clickHotspot(w, 'coatStand');
  clickInv(w, 'brassKey');
  clickHotspot(w, 'libDoor');
  clickHotspot(w, 'desk'); // take candle
  clickInv(w, 'candle');
  clickHotspot(w, 'darkCorner');
  assert.ok(!w.flags.gearFound);
  assert.ok(w.inventory.includes('candle'));
});

test('oil before gear is refused', () => {
  const w = World.createWorld(7);
  World.clickAt(w, 640, 360);
  clickHotspot(w, 'gardenDoor');
  clickHotspot(w, 'shed');
  clickInv(w, 'oilCan');
  clickHotspot(w, 'sundial');
  assert.ok(!w.flags.sundialFixed);
  assert.ok(w.inventory.includes('oilCan'));
});

test('wrong clock code is refused; right code opens the secret', () => {
  const w = World.createWorld(7);
  World.clickAt(w, 640, 360);
  // Fast-forward: place the heart directly.
  w.flags.heartPlaced = true;
  clickHotspot(w, 'clock');
  assert.ok(w.dial.open);
  const d = World.dialRects();
  for (let n = 0; n < 9; n++) World.clickAt(w, d.wheels[0].x + 45, d.wheels[0].y + 60);
  World.clickAt(w, d.confirm.x + 100, d.confirm.y + 28);
  assert.ok(!w.flags.clockSolved);
  assert.ok(w.dial.open);
  // Dial wraps 0-9: one more turn on wheel 0 brings 9 -> 0... set 3-1-5.
  for (let n = 0; n < 4; n++) World.clickAt(w, d.wheels[0].x + 45, d.wheels[0].y + 60);
  World.clickAt(w, d.wheels[1].x + 45, d.wheels[1].y + 60);
  for (let n = 0; n < 5; n++) World.clickAt(w, d.wheels[2].x + 45, d.wheels[2].y + 60);
  assert.deepEqual(w.dial.digits, [3, 1, 5]);
  World.clickAt(w, d.confirm.x + 100, d.confirm.y + 28);
  assert.ok(w.flags.clockSolved);
});

test('full playthrough wins with 8 steps and a positive score', () => {
  const w = playthrough(7);
  assert.equal(w.state, 'victory');
  assert.equal(w.stats.stepsSolved, 8);
  assert.ok(w.score >= 800, 'score=' + w.score);
  assert.ok(w.winBonus >= 0);
  assert.ok(w.moves > 20);
});

test('playthrough is seed-independent (same puzzle, same score path)', () => {
  const a = playthrough(7);
  const b = playthrough(42);
  assert.equal(a.stats.stepsSolved, b.stats.stepsSolved);
  assert.equal(a.score - a.winBonus, b.score - b.winBonus);
});

test('hint costs 50 and names the next step', () => {
  const w = World.createWorld(7);
  World.clickAt(w, 640, 360);
  const h = World.useHint(w);
  assert.ok(h.includes('coat stand'));
  assert.equal(w.hintsUsed, 1);
  assert.equal(w.score, 0); // floored at 0, never negative
  clickHotspot(w, 'coatStand');
  const h2 = World.useHint(w);
  assert.ok(h2.includes('brass key'));
});

test('pause freezes the timer; restart resets everything', () => {
  const w = playthrough(7);
  assert.equal(w.state, 'victory');
  World.restart(w);
  assert.equal(w.state, 'play');
  assert.equal(w.scene, 'foyer');
  assert.equal(w.score, 0);
  assert.equal(w.inventory.length, 0);
  assert.equal(w.stats.stepsSolved, 0);
  World.update(w, 5);
  assert.equal(w.elapsed, 5);
  World.togglePause(w);
  assert.equal(w.state, 'paused');
  World.update(w, 5);
  assert.equal(w.elapsed, 5); // frozen while paused
  World.togglePause(w);
  assert.equal(w.state, 'play');
});

test('hover labels name hotspots and inventory', () => {
  const w = World.createWorld(7);
  World.clickAt(w, 640, 360);
  assert.equal(World.hoverAt(w, 640, 200), 'Grandfather Clock (stopped)');
  assert.equal(World.hoverAt(w, 500, 250), null); // empty foyer wall
  clickHotspot(w, 'coatStand');
  const s = World.invSlotRect(0);
  assert.equal(World.hoverAt(w, s.x + 10, s.y + 10), 'Brass Key');
});

test('all four staged shots stage without error', () => {
  for (const name of ['start', 'library', 'garden', 'victory']) {
    const w = World.createWorld(7);
    const frames = Shots.stage(w, name);
    assert.ok(frames > 0, name);
    if (name === 'victory') assert.equal(w.state, 'victory');
    if (name === 'library') assert.equal(w.scene, 'library');
    if (name === 'garden') assert.equal(w.scene, 'garden');
  }
});
