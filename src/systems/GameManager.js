import {
  BED_DEFINITIONS,
  CATEGORY_KEYS,
  EXIT_TARGET_POINT,
  GAME_CONFIG,
  INTAKE_SPAWN_POINT,
  STAFF_DEFINITIONS,
  WAITING_SLOTS,
} from '../config/level1Config.js';
import { Bed } from '../entities/Bed.js';
import { Patient, PATIENT_STATUS } from '../entities/Patient.js';
import { Staff } from '../entities/Staff.js';
import { EffectsManager } from './EffectsManager.js';

/**
 * Core game manager for Level 1: Emergency Basics.
 * Handles spawning, selection, drag-and-drop, allocation validation, and HUD state.
 */
export class GameManager {
  constructor({ autoSpawn = true } = {}) {
    this.effects = new EffectsManager();
    this.autoSpawn = autoSpawn;
    this.reset();
  }

  reset() {
    this.elapsedTime = 0;
    this.spawnTimer = 1.0;
    this.nextPatientNum = 1;
    this.completedCount = 0;
    this.allocatedCount = 0;
    this.score = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.paused = false;
    this.speedMultiplier = 1;

    this.beds = BED_DEFINITIONS.map((def) => new Bed(def));
    this.staff = STAFF_DEFINITIONS.map((def) => new Staff(def));
    this.patients = [];

    this.selected = null; // { type: 'patient' | 'staff', id: string }
    this.dragState = null; // { type: 'patient' | 'staff', id: string, offsetX: number, offsetY: number }
    this.feedback = {
      message: 'Drag waiting patients to available beds, then assign staff.',
      type: 'info',
    };
    this.effects.clear();

    for (let i = 0; i < GAME_CONFIG.initialPatients; i++) {
      this.spawnPatient();
    }
  }

  setFeedback(message, type = 'info') {
    this.feedback = { message, type };
  }

  getFreeWaitingSlot() {
    const occupiedSlotIds = new Set(
      this.patients
        .filter(
          (p) =>
            p.status === PATIENT_STATUS.ENTERING ||
            p.status === PATIENT_STATUS.WAITING ||
            p.status === PATIENT_STATUS.DRAGGING
        )
        .map((p) => p.waitingSlotId)
    );
    return WAITING_SLOTS.find((slot) => !occupiedSlotIds.has(slot.id)) || null;
  }

  spawnPatient(categoryOverride = null) {
    const freeSlot = this.getFreeWaitingSlot();
    if (!freeSlot) {
      this.setFeedback('Waiting area full! Allocate patients to beds.', 'warning');
      return { ok: false, reason: 'Waiting area full' };
    }

    const category =
      categoryOverride || CATEGORY_KEYS[Math.floor(Math.random() * CATEGORY_KEYS.length)];
    const id = `P-${String(this.nextPatientNum++).padStart(3, '0')}`;

    const patient = new Patient({
      id,
      category,
      arrivalTime: Number(this.elapsedTime.toFixed(1)),
      x: INTAKE_SPAWN_POINT.x,
      y: INTAKE_SPAWN_POINT.y,
      targetX: freeSlot.x,
      targetY: freeSlot.y,
      waitingSlotId: freeSlot.id,
    });

    this.patients.push(patient);
    this.effects.spawnRing(INTAKE_SPAWN_POINT.x, INTAKE_SPAWN_POINT.y, patient.categoryMeta.color);
    this.setFeedback(`Patient ${id} (${patient.categoryMeta.label}) arrived at intake.`, 'info');
    return { ok: true, patient };
  }

  getPatientById(id) {
    return this.patients.find((p) => p.id === id) || null;
  }

  getBedById(id) {
    return this.beds.find((b) => b.id === id) || null;
  }

  getStaffById(id) {
    return this.staff.find((s) => s.id === id) || null;
  }

  clearSelection() {
    this.patients.forEach((p) => (p.selected = false));
    this.staff.forEach((s) => (s.selected = false));
    this.selected = null;
  }

  /**
   * Handle pointer down: select or start dragging a patient or staff token,
   * or click-to-assign if an entity was already selected and a bed is clicked.
   */
  handlePointerDown(x, y) {
    // 1. Check draggable patients (topmost first)
    for (let i = this.patients.length - 1; i >= 0; i--) {
      const patient = this.patients[i];
      if (patient.containsPoint(x, y)) {
        if (!patient.isDraggable()) {
          patient.triggerShake();
          this.effects.spawnFloatingText(patient.x, patient.y - 26, 'Already Allocated!', '#f87171');
          this.setFeedback(`${patient.id} is already allocated.`, 'warning');
          return { action: 'blocked', reason: 'Patient already allocated' };
        }
        this.clearSelection();
        patient.selected = true;
        patient.isDragging = true;
        patient.status = PATIENT_STATUS.DRAGGING;
        this.selected = { type: 'patient', id: patient.id };
        this.dragState = {
          type: 'patient',
          id: patient.id,
          offsetX: patient.x - x,
          offsetY: patient.y - y,
        };
        return { action: 'drag_start', type: 'patient', id: patient.id };
      }
    }

    // 2. Check draggable staff
    for (let i = this.staff.length - 1; i >= 0; i--) {
      const staffMember = this.staff[i];
      if (staffMember.containsPoint(x, y)) {
        if (!staffMember.isAvailable()) {
          staffMember.triggerShake();
          this.effects.spawnFloatingText(staffMember.x, staffMember.y - 26, 'Staff Busy!', '#f87171');
          this.setFeedback(`${staffMember.name} is currently assigned.`, 'warning');
          return { action: 'blocked', reason: 'Staff busy' };
        }
        this.clearSelection();
        staffMember.selected = true;
        staffMember.isDragging = true;
        this.selected = { type: 'staff', id: staffMember.id };
        this.dragState = {
          type: 'staff',
          id: staffMember.id,
          offsetX: staffMember.x - x,
          offsetY: staffMember.y - y,
        };
        return { action: 'drag_start', type: 'staff', id: staffMember.id };
      }
    }

    // 3. Click-to-assign fallback: if something was selected and user clicks a bed
    const clickedBed = this.beds.find((b) => b.containsPoint(x, y));
    if (clickedBed && this.selected) {
      if (this.selected.type === 'patient') {
        const result = this.allocatePatientToBed(this.selected.id, clickedBed.id);
        this.clearSelection();
        return result;
      }
      if (this.selected.type === 'staff') {
        const result = this.assignStaffToBed(this.selected.id, clickedBed.id);
        this.clearSelection();
        return result;
      }
    }

    this.clearSelection();
    return { action: 'none' };
  }

  handlePointerMove(x, y) {
    if (!this.dragState) return;

    const targetX = x + this.dragState.offsetX;
    const targetY = y + this.dragState.offsetY;

    if (this.dragState.type === 'patient') {
      const patient = this.getPatientById(this.dragState.id);
      if (patient) {
        patient.x = targetX;
        patient.y = targetY;
      }
    } else if (this.dragState.type === 'staff') {
      const staffMember = this.getStaffById(this.dragState.id);
      if (staffMember) {
        staffMember.x = targetX;
        staffMember.y = targetY;
      }
    }

    // Update bed hover validity feedback
    this.beds.forEach((bed) => {
      if (!bed.containsPoint(x, y)) {
        bed.hoverStatus = null;
        return;
      }
      if (this.dragState.type === 'patient') {
        bed.hoverStatus = bed.isAvailable() ? 'valid' : 'invalid';
      } else {
        bed.hoverStatus = bed.needsStaff() ? 'valid' : 'invalid';
      }
    });
  }

  handlePointerUp(x, y) {
    this.beds.forEach((b) => (b.hoverStatus = null));
    if (!this.dragState) return { action: 'none' };

    const { type, id } = this.dragState;
    this.dragState = null;

    const dropBed = this.beds.find((b) => b.containsPoint(x, y)) || null;

    if (type === 'patient') {
      const patient = this.getPatientById(id);
      if (!patient) return { action: 'none' };
      patient.isDragging = false;

      if (dropBed) {
        return this.allocatePatientToBed(patient.id, dropBed.id);
      }

      // Snap back to waiting area
      patient.status = PATIENT_STATUS.WAITING;
      patient.targetX = patient.homeX;
      patient.targetY = patient.homeY;
      return { action: 'snap_back', type: 'patient', id: patient.id };
    }

    if (type === 'staff') {
      const staffMember = this.getStaffById(id);
      if (!staffMember) return { action: 'none' };
      staffMember.isDragging = false;

      if (dropBed) {
        return this.assignStaffToBed(staffMember.id, dropBed.id);
      }

      staffMember.targetX = staffMember.homeX;
      staffMember.targetY = staffMember.homeY;
      return { action: 'snap_back', type: 'staff', id: staffMember.id };
    }

    return { action: 'none' };
  }

  /**
   * Allocate a waiting patient to an available bed. Prevents duplicate assignments.
   */
  allocatePatientToBed(patientId, bedId) {
    const patient = this.getPatientById(patientId);
    const bed = this.getBedById(bedId);

    if (!patient || !bed) {
      return { ok: false, reason: 'Invalid patient or bed' };
    }

    if (
      patient.assignedBedId !== null ||
      patient.status === PATIENT_STATUS.ALLOCATED ||
      patient.status === PATIENT_STATUS.PROCESSING ||
      patient.status === PATIENT_STATUS.COMPLETED
    ) {
      patient.triggerShake();
      this.effects.spawnFloatingText(patient.x, patient.y - 26, 'Already Assigned!', '#f87171');
      this.setFeedback(`${patient.id} is already assigned to ${patient.assignedBedId}.`, 'warning');
      return { ok: false, reason: 'Patient already assigned' };
    }

    if (!bed.isAvailable()) {
      bed.triggerInvalidFeedback();
      patient.triggerShake();
      patient.status = PATIENT_STATUS.WAITING;
      patient.targetX = patient.homeX;
      patient.targetY = patient.homeY;
      this.effects.spawnFloatingText(bed.x, bed.y - 36, 'Bed Occupied!', '#f87171');
      this.setFeedback(`${bed.label} is already occupied! Choose an available bed.`, 'warning');
      return { ok: false, reason: 'Bed occupied' };
    }

    bed.assignPatient(patient.id);
    patient.status = PATIENT_STATUS.ALLOCATED;
    patient.assignedBedId = bed.id;
    patient.waitingSlotId = null;
    patient.targetX = bed.x - 14;
    patient.targetY = bed.y;

    this.allocatedCount += 1;
    this.effects.spawnBurst(bed.x, bed.y, '#34d399', 14);
    this.effects.spawnFloatingText(bed.x, bed.y - 40, `${patient.id} → ${bed.label}`, '#34d399');
    this.setFeedback(`Allocated ${patient.id} to ${bed.label}. Now assign a staff member!`, 'success');

    return { ok: true, patientId: patient.id, bedId: bed.id };
  }

  /**
   * Assign an available staff member to an occupied bed. Prevents duplicate assignments.
   */
  assignStaffToBed(staffId, bedId) {
    const staffMember = this.getStaffById(staffId);
    const bed = this.getBedById(bedId);

    if (!staffMember || !bed) {
      return { ok: false, reason: 'Invalid staff or bed' };
    }

    if (!staffMember.isAvailable()) {
      staffMember.triggerShake();
      this.effects.spawnFloatingText(staffMember.x, staffMember.y - 26, 'Staff Busy!', '#f87171');
      this.setFeedback(`${staffMember.name} is already assigned!`, 'warning');
      return { ok: false, reason: 'Staff already assigned' };
    }

    if (!bed.hasPatient()) {
      bed.triggerInvalidFeedback();
      staffMember.triggerShake();
      staffMember.targetX = staffMember.homeX;
      staffMember.targetY = staffMember.homeY;
      this.effects.spawnFloatingText(bed.x, bed.y - 36, 'Assign Patient First!', '#fbbf24');
      this.setFeedback(`${bed.label} has no patient. Drag a patient there first.`, 'warning');
      return { ok: false, reason: 'Bed has no patient' };
    }

    if (!bed.needsStaff()) {
      bed.triggerInvalidFeedback();
      staffMember.triggerShake();
      staffMember.targetX = staffMember.homeX;
      staffMember.targetY = staffMember.homeY;
      this.effects.spawnFloatingText(bed.x, bed.y - 36, 'Staff Already Assigned!', '#f87171');
      this.setFeedback(`${bed.label} already has staff assigned!`, 'warning');
      return { ok: false, reason: 'Bed already has staff' };
    }

    const patient = this.getPatientById(bed.assignedPatientId);
    if (!patient) {
      return { ok: false, reason: 'Assigned patient missing' };
    }

    bed.assignStaff(staffMember.id);
    staffMember.assignToBed(bed);
    patient.status = PATIENT_STATUS.PROCESSING;
    patient.assignedStaffId = staffMember.id;

    this.effects.spawnBurst(bed.x, bed.y, '#38bdf8', 14);
    this.effects.spawnFloatingText(bed.x, bed.y - 40, `${staffMember.name} Assigned!`, '#38bdf8');
    this.setFeedback(`${staffMember.name} is assisting ${patient.id} in ${bed.label}.`, 'success');

    return { ok: true, staffId: staffMember.id, bedId: bed.id, patientId: patient.id };
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    return this.paused;
  }

  togglePause() {
    return this.setPaused(!this.paused);
  }

  setSpeedMultiplier(mult) {
    this.speedMultiplier = mult === 2 ? 2 : 1;
    return this.speedMultiplier;
  }

  update(dt) {
    if (this.paused) return;
    const simDt = dt * this.speedMultiplier;
    this.elapsedTime += simDt;

    if (this.autoSpawn) {
      this.spawnTimer -= simDt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = GAME_CONFIG.spawnIntervalSec;
        this.spawnPatient();
      }
    }

    this.beds.forEach((b) => b.update(simDt));
    this.staff.forEach((s) => s.update(simDt));
    this.effects.update(simDt);

    for (let i = this.patients.length - 1; i >= 0; i--) {
      const patient = this.patients[i];
      patient.update(simDt);

      if (patient.status === PATIENT_STATUS.PROCESSING) {
        const duration = patient.categoryMeta.processDuration;
        patient.processProgress = Math.min(1, patient.processProgress + simDt / duration);

        if (patient.processProgress >= 1) {
          this.completePatient(patient);
        }
      }

      if (patient.status === PATIENT_STATUS.COMPLETED && patient.opacity <= 0.02) {
        this.patients.splice(i, 1);
      }
    }
  }

  completePatient(patient) {
    const bed = this.getBedById(patient.assignedBedId);
    const staffMember = this.getStaffById(patient.assignedStaffId);

    if (bed) bed.release();
    if (staffMember) staffMember.returnToStation();

    patient.status = PATIENT_STATUS.COMPLETED;
    patient.targetX = EXIT_TARGET_POINT.x;
    patient.targetY = EXIT_TARGET_POINT.y;

    this.completedCount += 1;
    this.streak += 1;
    if (this.streak > this.maxStreak) this.maxStreak = this.streak;
    const bonus = Math.min(50, (this.streak - 1) * 10);
    this.score += 100 + bonus;
    this.effects.spawnComboBadge(EXIT_TARGET_POINT.x, EXIT_TARGET_POINT.y, this.streak);

    this.effects.spawnBurst(EXIT_TARGET_POINT.x, EXIT_TARGET_POINT.y, '#34d399', 16);
    this.effects.spawnFloatingText(
      EXIT_TARGET_POINT.x,
      EXIT_TARGET_POINT.y - 40,
      `${patient.id} Completed +100`,
      '#34d399'
    );
    this.setFeedback(`${patient.id} completed! Bed and staff are now available.`, 'success');
  }

  getHudState() {
    const availableBeds = this.beds.filter((b) => b.isAvailable()).length;
    const availableStaff = this.staff.filter((s) => s.isAvailable()).length;
    const waitingCount = this.patients.filter(
      (p) =>
        p.status === PATIENT_STATUS.ENTERING ||
        p.status === PATIENT_STATUS.WAITING ||
        p.status === PATIENT_STATUS.DRAGGING
    ).length;
    const activeCount = this.patients.filter(
      (p) => p.status === PATIENT_STATUS.ALLOCATED || p.status === PATIENT_STATUS.PROCESSING
    ).length;

    return {
      levelName: 'Level 1: Emergency Basics',
      availableBeds,
      totalBeds: this.beds.length,
      availableStaff,
      totalStaff: this.staff.length,
      waitingCount,
      maxWaiting: WAITING_SLOTS.length,
      activeCount,
      completedCount: this.completedCount,
      allocatedCount: this.allocatedCount,
      score: this.score,
      streak: this.streak,
      maxStreak: this.maxStreak,
      paused: this.paused,
      speedMultiplier: this.speedMultiplier,
      elapsedTime: this.elapsedTime,
      feedback: this.feedback,
    };
  }
}
