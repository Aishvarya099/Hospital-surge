import test from 'node:test';
import assert from 'node:assert/strict';
import { GameManager } from '../src/systems/GameManager.js';
import { PATIENT_STATUS } from '../src/entities/Patient.js';
import { BED_STATE } from '../src/entities/Bed.js';
import { STAFF_STATE } from '../src/entities/Staff.js';
import { GAME_CONFIG } from '../src/config/level1Config.js';

test('Spawning creates patients with unique IDs and respects waiting area capacity', () => {
  const game = new GameManager({ autoSpawn: false });
  assert.equal(game.patients.length, GAME_CONFIG.initialPatients);

  const ids = new Set(game.patients.map((p) => p.id));
  assert.equal(ids.size, GAME_CONFIG.initialPatients);

  // Fill remaining waiting slots
  while (game.patients.length < GAME_CONFIG.maxWaitingPatients) {
    const res = game.spawnPatient('BLUE');
    assert.equal(res.ok, true);
  }

  // Next spawn should fail gracefully when waiting area is full
  const overflow = game.spawnPatient('AMBER');
  assert.equal(overflow.ok, false);
  assert.equal(overflow.reason, 'Waiting area full');
});

test('Selection, dragging, hover feedback, and snap-back work cleanly', () => {
  const game = new GameManager({ autoSpawn: false });
  const patient = game.patients[0];

  // Move patient to its waiting position
  for (let i = 0; i < 20; i++) game.update(0.1);
  assert.equal(patient.status, PATIENT_STATUS.WAITING);

  const startRes = game.handlePointerDown(patient.x, patient.y);
  assert.equal(startRes.action, 'drag_start');
  assert.equal(startRes.type, 'patient');
  assert.equal(patient.selected, true);
  assert.equal(patient.isDragging, true);

  // Hover over Bed 01 -> valid
  const bed1 = game.beds[0];
  game.handlePointerMove(bed1.x, bed1.y);
  assert.equal(bed1.hoverStatus, 'valid');

  // Drop outside any bed -> snaps back
  const dropRes = game.handlePointerUp(10, 10);
  assert.equal(dropRes.action, 'snap_back');
  assert.equal(patient.isDragging, false);
  assert.equal(patient.status, PATIENT_STATUS.WAITING);
  assert.equal(bed1.hoverStatus, null);
});

test('Dragging patient to bed allocates and prevents duplicate assignments', () => {
  const game = new GameManager({ autoSpawn: false });
  for (let i = 0; i < 20; i++) game.update(0.1);

  const p1 = game.patients[0];
  const p2 = game.patients[1];
  const bed1 = game.beds[0];

  // Drag p1 to bed1
  game.handlePointerDown(p1.x, p1.y);
  game.handlePointerMove(bed1.x, bed1.y);
  const allocRes = game.handlePointerUp(bed1.x, bed1.y);

  assert.equal(allocRes.ok, true);
  assert.equal(bed1.state, BED_STATE.OCCUPIED);
  assert.equal(bed1.assignedPatientId, p1.id);
  assert.equal(p1.status, PATIENT_STATUS.ALLOCATED);
  assert.equal(game.getHudState().availableBeds, 5);
  assert.equal(game.getHudState().activeCount, 1);

  // Trying to drag already-allocated p1 should be blocked
  for (let i = 0; i < 20; i++) game.update(0.1);
  const blockedRes = game.handlePointerDown(p1.x, p1.y);
  assert.equal(blockedRes.action, 'blocked');

  // Trying to drop p2 onto occupied bed1 should fail
  game.handlePointerDown(p2.x, p2.y);
  game.handlePointerMove(bed1.x, bed1.y);
  assert.equal(bed1.hoverStatus, 'invalid');
  const dupRes = game.handlePointerUp(bed1.x, bed1.y);
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.reason, 'Bed occupied');
  assert.equal(bed1.assignedPatientId, p1.id);
});

test('Staff assignment, duplicate prevention, and completion lifecycle', () => {
  const game = new GameManager({ autoSpawn: false });
  for (let i = 0; i < 20; i++) game.update(0.1);

  const p1 = game.patients[0];
  const bed1 = game.beds[0];
  const bed2 = game.beds[1];
  const staff1 = game.staff[0];
  const staff2 = game.staff[1];

  // Assigning staff to an empty bed fails
  game.handlePointerDown(staff1.x, staff1.y);
  const emptyBedRes = game.handlePointerUp(bed2.x, bed2.y);
  assert.equal(emptyBedRes.ok, false);
  assert.equal(emptyBedRes.reason, 'Bed has no patient');

  // Allocate p1 to bed1, then assign staff1 to bed1
  game.allocatePatientToBed(p1.id, bed1.id);
  game.handlePointerDown(staff1.x, staff1.y);
  game.handlePointerMove(bed1.x, bed1.y);
  assert.equal(bed1.hoverStatus, 'valid');
  const staffRes = game.handlePointerUp(bed1.x, bed1.y);

  assert.equal(staffRes.ok, true);
  assert.equal(bed1.state, BED_STATE.PROCESSING);
  assert.equal(staff1.state, STAFF_STATE.BUSY);
  assert.equal(p1.status, PATIENT_STATUS.PROCESSING);
  assert.equal(game.getHudState().availableStaff, 3);

  // Assigning second staff to same bed fails
  game.handlePointerDown(staff2.x, staff2.y);
  const dupStaffRes = game.handlePointerUp(bed1.x, bed1.y);
  assert.equal(dupStaffRes.ok, false);
  assert.equal(dupStaffRes.reason, 'Bed already has staff');

  // Advance simulation until patient completes
  for (let i = 0; i < 80; i++) {
    game.update(0.1);
  }

  assert.equal(bed1.state, BED_STATE.AVAILABLE);
  assert.equal(staff1.state, STAFF_STATE.AVAILABLE);
  assert.equal(game.getHudState().completedCount, 1);
  assert.equal(game.getHudState().score, 100);
});

test('Level 1 supports pause, 2x speed multiplier, and combo streaks', () => {
  const game = new GameManager({ autoSpawn: false });
  game.togglePause();
  assert.equal(game.paused, true);
  const beforeTime = game.elapsedTime;
  game.update(1.0);
  assert.equal(game.elapsedTime, beforeTime);

  game.setPaused(false);
  game.setSpeedMultiplier(2);
  game.update(0.5);
  assert.ok(game.elapsedTime >= 0.99);

  const p1 = game.patients[0];
  const p2 = game.patients[1];
  game.completePatient(p1);
  game.completePatient(p2);
  assert.equal(game.streak, 2);
  assert.equal(game.maxStreak, 2);
  assert.equal(game.score, 210);
});
