import test from 'node:test';
import assert from 'node:assert/strict';
import { SoundManager } from '../src/systems/SoundManager.js';
import { ScoreStorage } from '../src/systems/ScoreStorage.js';
import { buildHudCards } from '../src/ui/HudBuilder.js';
import { createKeyboardHandler } from '../src/ui/KeyboardShortcuts.js';

test('SoundManager toggles mute and safely no-ops without AudioContext', () => {
  const sfx = new SoundManager();
  assert.equal(sfx.muted, false);
  assert.equal(sfx.toggleMute(), true);
  sfx.playSpawn();
  sfx.playValid();
  sfx.playInvalid();
  sfx.playComplete();
});

test('ScoreStorage persists best scores per level using storage adapter', () => {
  const map = new Map();
  const mockStorage = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
  };
  const storage = new ScoreStorage(mockStorage);
  assert.equal(storage.getBest('level1'), 0);
  const res1 = storage.saveIfBest('level1', 350);
  assert.equal(res1.isNewBest, true);
  assert.equal(storage.getBest('level1'), 350);

  const res2 = storage.saveIfBest('level1', 200);
  assert.equal(res2.isNewBest, false);
  assert.equal(storage.getBest('level1'), 350);
});

test('HudBuilder and KeyboardShortcuts work cleanly', () => {
  const html = buildHudCards(1, {
    availableBeds: 5,
    totalBeds: 6,
    availableStaff: 3,
    totalStaff: 4,
    waitingCount: 2,
    maxWaiting: 6,
    activeCount: 1,
    completedCount: 4,
    streak: 2,
    score: 410,
  }, 500);
  assert.ok(html.includes('410 (500)'));

  let paused = false;
  let lvl = 1;
  const handler = createKeyboardHandler({
    onPause: () => (paused = !paused),
    onSwitchLevel: (n) => (lvl = n),
  });
  handler({ code: 'Space', preventDefault() {} });
  handler({ key: '3' });
  assert.equal(paused, true);
  assert.equal(lvl, 3);
});
