import test from 'node:test';
import assert from 'node:assert/strict';
import { Level3GameManager } from '../src/systems/Level3GameManager.js';
import { LEVEL3_SETTINGS } from '../src/config/level3Config.js';
import { PATIENT_STATUS } from '../src/entities/Patient.js';

test('Level 3 enforces 3-zone routing (Alpha=BLUE, Beta=AMBER, Gamma=VIOLET)', () => {
  const game = new Level3GameManager({ autoSpawn: false, enableHazards: false });
  const blueP = game.patients.find((p) => p.category === 'BLUE');
  const violetP = game.patients.find((p) => p.category === 'VIOLET');

  assert.equal(game.allocatePatientToBed(blueP.id, 'L3-B1').ok, false);
  assert.equal(game.allocatePatientToBed(blueP.id, 'L3-A1').ok, true);
  assert.equal(game.allocatePatientToBed(violetP.id, 'L3-G1').ok, true);

  assert.equal(game.assignStaffToBed('L3-STF-1', 'L3-A1').ok, true);
  assert.equal(game.assignStaffToBed('L3-STF-2', 'L3-G1').ok, true);

  for (let i = 0; i < 80; i++) game.update(0.1);
  assert.equal(game.getHudState().progress, 2);
  assert.equal(game.getHudState().availableStaff, 5);
});

test('Level 3 win condition at 18 completions and timer loss', () => {
  const game = new Level3GameManager({ autoSpawn: false, enableHazards: false });
  game.completedCount = LEVEL3_SETTINGS.targetAllocations - 1;
  const p = game.patients[0];
  p.status = PATIENT_STATUS.PROCESSING;
  game.completePatient(p);
  assert.equal(game.gameState, 'won');

  const loss = new Level3GameManager({ autoSpawn: false, enableHazards: false });
  loss.timeRemaining = 0.05;
  loss.update(0.1);
  assert.equal(loss.gameState, 'lost');
});

test('Level 3 supports staff reassignment between occupied beds', () => {
  const game = new Level3GameManager({ autoSpawn: false, enableHazards: false });
  const blueP = game.patients.find((p) => p.category === 'BLUE');
  const violetP = game.patients.find((p) => p.category === 'VIOLET');

  assert.equal(game.allocatePatientToBed(blueP.id, 'L3-A1').ok, true);
  assert.equal(game.allocatePatientToBed(violetP.id, 'L3-G1').ok, true);
  assert.equal(game.assignStaffToBed('L3-STF-1', 'L3-A1').ok, true);
  assert.equal(blueP.status, PATIENT_STATUS.PROCESSING);

  assert.equal(game.assignStaffToBed('L3-STF-1', 'L3-G1').ok, true);
  assert.equal(blueP.status, PATIENT_STATUS.ALLOCATED);
  assert.equal(blueP.assignedStaffId, null);
  assert.equal(violetP.status, PATIENT_STATUS.PROCESSING);
  assert.equal(violetP.assignedStaffId, 'L3-STF-1');
});

test('Level 3 supports pause and 2x speed multiplier', () => {
  const game = new Level3GameManager({ autoSpawn: false, enableHazards: false });
  const start = game.timeRemaining;

  assert.equal(game.togglePause(), true);
  game.update(0.5);
  assert.equal(game.timeRemaining, start);

  assert.equal(game.togglePause(), false);
  game.setSpeedMultiplier(2);
  game.update(0.5);
  assert.ok(Math.abs(start - game.timeRemaining - 1.0) < 1e-6);
});
