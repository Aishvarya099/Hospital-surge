import test from 'node:test';
import assert from 'node:assert/strict';
import { Level2GameManager } from '../src/systems/Level2GameManager.js';
import { HAZARD_TYPES, LEVEL2_SETTINGS } from '../src/config/level2Config.js';
import { HAZARD_PHASE } from '../src/systems/HazardManager.js';
import { PATIENT_STATUS } from '../src/entities/Patient.js';

test('Lane A operates independently: spawning, allocation, and overflow mistakes', () => {
  const game = new Level2GameManager({ autoSpawn: false, enableHazards: false });
  assert.equal(game.getLaneQueueCount('A'), 1);

  // Fill Lane A (max 4)
  for (let i = 0; i < 3; i++) {
    const res = game.spawnPatientInLane('A', 'BLUE');
    assert.equal(res.ok, true);
  }
  assert.equal(game.getLaneQueueCount('A'), 4);
  assert.equal(game.getLaneQueueCount('B'), 1);

  // Overflow on Lane A increments mistakes
  const overflow = game.spawnPatientInLane('A', 'BLUE');
  assert.equal(overflow.ok, false);
  assert.equal(game.mistakes, 1);

  // Allocate Lane A BLUE patient to Zone Alpha bed (L2-A1)
  const laneAPatient = game.patients.find((p) => p.lane === 'A');
  const alloc = game.allocatePatientToBed(laneAPatient.id, 'L2-A1');
  assert.equal(alloc.ok, true);
  assert.equal(game.getLaneQueueCount('A'), 3);
});

test('Lane B operates independently: spawning, allocation, and overflow mistakes', () => {
  const game = new Level2GameManager({ autoSpawn: false, enableHazards: false });
  assert.equal(game.getLaneQueueCount('B'), 1);

  for (let i = 0; i < 3; i++) {
    const res = game.spawnPatientInLane('B', 'VIOLET');
    assert.equal(res.ok, true);
  }
  assert.equal(game.getLaneQueueCount('B'), 4);
  assert.equal(game.getLaneQueueCount('A'), 1);

  const overflow = game.spawnPatientInLane('B', 'VIOLET');
  assert.equal(overflow.ok, false);
  assert.equal(game.mistakes, 1);

  // Allocate Lane B VIOLET patient to Zone Beta bed (L2-B1)
  const laneBPatient = game.patients.find((p) => p.lane === 'B');
  const alloc = game.allocatePatientToBed(laneBPatient.id, 'L2-B1');
  assert.equal(alloc.ok, true);
  assert.equal(game.getLaneQueueCount('B'), 3);
});

test('Both lanes together: simultaneous groups, zone matching rules, and HUD updates', () => {
  const game = new Level2GameManager({ autoSpawn: false, enableHazards: false });
  const sim = game.spawnSimultaneousGroup();
  assert.equal(sim.resA.ok, true);
  assert.equal(sim.resB.ok, true);
  assert.equal(game.getLaneQueueCount('A'), 2);
  assert.equal(game.getLaneQueueCount('B'), 2);

  // Zone mismatch: BLUE patient cannot go to Zone Beta (AMBER/VIOLET)
  const bluePatient = game.patients.find((p) => p.category === 'BLUE');
  const badZone = game.allocatePatientToBed(bluePatient.id, 'L2-B1');
  assert.equal(badZone.ok, false);
  assert.equal(badZone.reason, 'Zone mismatch');

  // Zone mismatch: VIOLET patient cannot go to Zone Alpha (BLUE/AMBER)
  const violetPatient = game.patients.find((p) => p.category === 'VIOLET');
  const badZone2 = game.allocatePatientToBed(violetPatient.id, 'L2-A1');
  assert.equal(badZone2.ok, false);
  assert.equal(badZone2.reason, 'Zone mismatch');

  // Valid allocations for both lanes simultaneously
  assert.equal(game.allocatePatientToBed(bluePatient.id, 'L2-A1').ok, true);
  assert.equal(game.allocatePatientToBed(violetPatient.id, 'L2-B1').ok, true);

  assert.equal(game.assignStaffToBed('L2-STF-1', 'L2-A1').ok, true);
  assert.equal(game.assignStaffToBed('L2-STF-2', 'L2-B1').ok, true);

  const hud = game.getHudState();
  assert.equal(hud.availableBeds, 4);
  assert.equal(hud.availableStaff, 2);

  // Complete both
  for (let i = 0; i < 80; i++) game.update(0.1);
  assert.equal(game.getHudState().progress, 2);
  assert.equal(game.getHudState().availableBeds, 6);
  assert.equal(game.getHudState().availableStaff, 4);
});

test('Staff can be dragged and reassigned between beds', () => {
  const game = new Level2GameManager({ autoSpawn: false, enableHazards: false });
  const p1 = game.patients.find((p) => p.category === 'BLUE');
  const p2 = game.patients.find((p) => p.category === 'VIOLET');

  assert.equal(game.allocatePatientToBed(p1.id, 'L2-A1').ok, true);
  assert.equal(game.allocatePatientToBed(p2.id, 'L2-B1').ok, true);

  // Assign Staff 01 to Alpha 01
  assert.equal(game.assignStaffToBed('L2-STF-1', 'L2-A1').ok, true);
  assert.equal(p1.status, PATIENT_STATUS.PROCESSING);

  // Drag Staff 01 from Alpha 01 to Beta 01 (reassignment)
  for (let i = 0; i < 20; i++) game.update(0.1);
  const staff1 = game.getStaffById('L2-STF-1');
  const dragStart = game.handlePointerDown(staff1.x, staff1.y);
  assert.equal(dragStart.action, 'drag_start');
  assert.equal(dragStart.type, 'staff');

  const bedB1 = game.getBedById('L2-B1');
  game.handlePointerMove(bedB1.x, bedB1.y);
  assert.equal(bedB1.hoverStatus, 'valid');
  const dropRes = game.handlePointerUp(bedB1.x, bedB1.y);

  assert.equal(dropRes.ok, true);
  assert.equal(dropRes.reassigned, true);
  assert.equal(p1.status, PATIENT_STATUS.ALLOCATED);
  assert.equal(p2.status, PATIENT_STATUS.PROCESSING);
  assert.equal(game.getBedById('L2-A1').needsStaff(), true);
});

test('Hazard system transitions and fair Resource Shortage guard', () => {
  const game = new Level2GameManager({ autoSpawn: false, enableHazards: true });

  // 1. Zone Closure
  game.hazards.triggerHazard(HAZARD_TYPES.ZONE_CLOSURE, 'zoneAlpha');
  assert.equal(game.hazards.phase, HAZARD_PHASE.WARNING);

  // Advance past warning (2.5s)
  for (let i = 0; i < 26; i++) game.update(0.1);
  assert.equal(game.hazards.phase, HAZARD_PHASE.ACTIVE);

  const pBlue = game.patients.find((p) => p.category === 'BLUE');
  const closedRes = game.allocatePatientToBed(pBlue.id, 'L2-A1');
  assert.equal(closedRes.ok, false);
  assert.equal(closedRes.reason, 'Zone closed');

  // Advance past duration (7s) -> hazard clears
  for (let i = 0; i < 75; i++) game.update(0.1);
  assert.equal(game.hazards.phase, HAZARD_PHASE.IDLE);
  assert.equal(game.allocatePatientToBed(pBlue.id, 'L2-A1').ok, true);

  // 2. Resource Shortage locks 1 of 4 staff (leaving 3 available) and restores cleanly
  game.hazards.triggerHazard(HAZARD_TYPES.RESOURCE_SHORTAGE);
  for (let i = 0; i < 26; i++) game.update(0.1);
  assert.equal(game.getHudState().availableStaff, 3);
  for (let i = 0; i < 75; i++) game.update(0.1);
  assert.equal(game.getHudState().availableStaff, 4);

  // 3. Surge Wave spawns into both lanes
  const beforeA = game.getLaneQueueCount('A');
  const beforeB = game.getLaneQueueCount('B');
  game.hazards.triggerHazard(HAZARD_TYPES.SURGE_WAVE);
  for (let i = 0; i < 26; i++) game.update(0.1);
  assert.ok(game.getLaneQueueCount('A') >= beforeA + 1);
  assert.ok(game.getLaneQueueCount('B') >= beforeB + 1);

  // 4. Lane Congestion tightens dynamic interval
  const normalInterval = game.getDynamicInterval('A');
  game.hazards.triggerHazard(HAZARD_TYPES.LANE_CONGESTION, 'A');
  for (let i = 0; i < 26; i++) game.update(0.1);
  assert.ok(game.getDynamicInterval('A') <= normalInterval);
});

test('Level 2 ends ONLY on 12 completions or timer expiration (not mistakes)', () => {
  // Mistakes do not end the game prematurely
  const mistakeGame = new Level2GameManager({ autoSpawn: false, enableHazards: false });
  mistakeGame.registerMistake('Test 1');
  mistakeGame.registerMistake('Test 2');
  mistakeGame.registerMistake('Test 3');
  mistakeGame.registerMistake('Test 4');
  assert.equal(mistakeGame.mistakes, 4);
  assert.equal(mistakeGame.gameState, 'playing');

  // Loss by timer expiration
  const timeGame = new Level2GameManager({ autoSpawn: false, enableHazards: false });
  timeGame.timeRemaining = 0.05;
  timeGame.update(0.1);
  assert.equal(timeGame.gameState, 'lost');

  // Win by reaching 12 completions
  const winGame = new Level2GameManager({ autoSpawn: false, enableHazards: false });
  winGame.completedCount = LEVEL2_SETTINGS.targetAllocations - 1;
  const p = winGame.patients[0];
  p.status = PATIENT_STATUS.PROCESSING;
  winGame.completePatient(p);
  assert.equal(winGame.gameState, 'won');
  assert.equal(winGame.getHudState().progress, 12);

  // Pause & 2x speed
  winGame.reset();
  winGame.togglePause();
  const t0 = winGame.timeRemaining;
  winGame.update(1.0);
  assert.equal(winGame.timeRemaining, t0);
  winGame.setPaused(false);
  winGame.setSpeedMultiplier(2);
  winGame.update(1.0);
  assert.ok(winGame.timeRemaining <= t0 - 1.9);
});
