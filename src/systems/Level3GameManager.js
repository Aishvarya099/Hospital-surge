import { CATEGORY_KEYS } from '../config/level1Config.js';
import {
  L3_BED_DEFINITIONS,
  L3_EXIT_POINT,
  L3_LANE_A_SLOTS,
  L3_LANE_A_SPAWN,
  L3_LANE_B_SLOTS,
  L3_LANE_B_SPAWN,
  L3_STAFF_DEFINITIONS,
  LEVEL3_SETTINGS,
} from '../config/level3Config.js';
import { HAZARD_TYPES } from '../config/level2Config.js';
import { Bed } from '../entities/Bed.js';
import { Patient, PATIENT_STATUS } from '../entities/Patient.js';
import { Staff } from '../entities/Staff.js';
import { EffectsManager } from './EffectsManager.js';
import { HAZARD_PHASE, HazardManager } from './HazardManager.js';

/**
 * Level 3: Surge Overload Game Manager
 * 3 specialized allocation zones (Alpha/Beta/Gamma), dual incoming lanes, and 5 staff.
 */
export class Level3GameManager {
  constructor({ autoSpawn = true, enableHazards = true } = {}) {
    this.effects = new EffectsManager();
    this.hazards = new HazardManager();
    this.autoSpawn = autoSpawn;
    this.enableHazards = enableHazards;
    this.reset();
  }

  reset() {
    this.elapsedTime = 0;
    this.timeRemaining = LEVEL3_SETTINGS.durationSec;
    this.laneATimer = 1.0;
    this.laneBTimer = 2.2;
    this.nextPatientNum = 1;

    this.completedCount = 0;
    this.allocatedCount = 0;
    this.mistakes = 0;
    this.score = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.paused = false;
    this.speedMultiplier = 1;
    this.gameState = 'playing';
    this.endReason = '';

    this.beds = L3_BED_DEFINITIONS.map((def) => new Bed(def));
    this.staff = L3_STAFF_DEFINITIONS.map((def) => new Staff(def));
    this.patients = [];

    this.selected = null;
    this.dragState = null;
    this.laneWarningTimer = { A: 0, B: 0 };
    this.hazards.reset();
    this.effects.clear();

    this.feedback = {
      message: 'Level 3: Route Type-A ● to Alpha, Type-B ▲ to Beta, Type-C ◆ to Gamma!',
      type: 'info',
    };

    this.spawnPatientInLane('A', 'BLUE');
    this.spawnPatientInLane('B', 'VIOLET');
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

  setFeedback(message, type = 'info') {
    this.feedback = { message, type };
  }

  getFreeSlotForLane(lane) {
    const slots = lane === 'A' ? L3_LANE_A_SLOTS : L3_LANE_B_SLOTS;
    const occupied = new Set(
      this.patients
        .filter(
          (p) =>
            p.lane === lane &&
            (p.status === PATIENT_STATUS.ENTERING ||
              p.status === PATIENT_STATUS.WAITING ||
              p.status === PATIENT_STATUS.DRAGGING)
        )
        .map((p) => p.waitingSlotId)
    );
    return slots.find((s) => !occupied.has(s.id)) || null;
  }

  getLaneQueueCount(lane) {
    return this.patients.filter(
      (p) =>
        p.lane === lane &&
        (p.status === PATIENT_STATUS.ENTERING ||
          p.status === PATIENT_STATUS.WAITING ||
          p.status === PATIENT_STATUS.DRAGGING)
    ).length;
  }

  spawnPatientInLane(lane, categoryOverride = null) {
    if (this.gameState !== 'playing') return { ok: false, reason: 'Game ended' };

    const freeSlot = this.getFreeSlotForLane(lane);
    const spawnPoint = lane === 'A' ? L3_LANE_A_SPAWN : L3_LANE_B_SPAWN;
    if (!freeSlot) {
      this.mistakes += 1;
      this.streak = 0;
      this.laneWarningTimer[lane] = 1.0;
      this.effects.spawnFloatingText(spawnPoint.x, spawnPoint.y, `Lane ${lane} Overflow!`, '#f87171');
      this.setFeedback(`Lane ${lane} queue overflow! Missed arrivals: ${this.mistakes}`, 'warning');
      return { ok: false, reason: `Lane ${lane} full` };
    }

    const category =
      categoryOverride || CATEGORY_KEYS[Math.floor(Math.random() * CATEGORY_KEYS.length)];
    const id = `P3-${String(this.nextPatientNum++).padStart(3, '0')}`;

    const patient = new Patient({
      id,
      category,
      arrivalTime: Number(this.elapsedTime.toFixed(1)),
      x: spawnPoint.x,
      y: spawnPoint.y,
      targetX: freeSlot.x,
      targetY: freeSlot.y,
      waitingSlotId: freeSlot.id,
      lane,
    });

    this.patients.push(patient);
    this.effects.spawnRing(spawnPoint.x, spawnPoint.y, patient.categoryMeta.color);
    return { ok: true, patient };
  }

  spawnSimultaneousGroup() {
    return {
      resA: this.spawnPatientInLane('A'),
      resB: this.spawnPatientInLane('B'),
    };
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

  handlePointerDown(x, y) {
    if (this.gameState !== 'playing' || this.paused) return { action: 'none' };

    for (let i = this.patients.length - 1; i >= 0; i--) {
      const patient = this.patients[i];
      if (patient.containsPoint(x, y)) {
        if (!patient.isDraggable()) {
          patient.triggerShake();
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

    for (let i = this.staff.length - 1; i >= 0; i--) {
      const staffMember = this.staff[i];
      if (staffMember.containsPoint(x, y)) {
        if (staffMember.isShortage) {
          staffMember.triggerShake();
          return { action: 'blocked', reason: 'Staff shortage' };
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

    const clickedBed = this.beds.find((b) => b.containsPoint(x, y));
    if (clickedBed && this.selected) {
      if (this.selected.type === 'patient') {
        const res = this.allocatePatientToBed(this.selected.id, clickedBed.id);
        this.clearSelection();
        return res;
      }
      if (this.selected.type === 'staff') {
        const res = this.assignStaffToBed(this.selected.id, clickedBed.id);
        this.clearSelection();
        return res;
      }
    }

    this.clearSelection();
    return { action: 'none' };
  }

  handlePointerMove(x, y) {
    if (!this.dragState) return;
    const targetX = x + this.dragState.offsetX;
    const targetY = y + this.dragState.offsetY;

    let draggedPatient = null;
    if (this.dragState.type === 'patient') {
      draggedPatient = this.getPatientById(this.dragState.id);
      if (draggedPatient) {
        draggedPatient.x = targetX;
        draggedPatient.y = targetY;
      }
    } else if (this.dragState.type === 'staff') {
      const staffMember = this.getStaffById(this.dragState.id);
      if (staffMember) {
        staffMember.x = targetX;
        staffMember.y = targetY;
      }
    }

    this.beds.forEach((bed) => {
      if (!bed.containsPoint(x, y)) {
        bed.hoverStatus = null;
        return;
      }
      if (this.dragState.type === 'patient' && draggedPatient) {
        bed.hoverStatus =
          bed.isAvailable() && bed.acceptsCategory(draggedPatient.category) ? 'valid' : 'invalid';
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
      if (dropBed) return this.allocatePatientToBed(patient.id, dropBed.id);
      patient.status = PATIENT_STATUS.WAITING;
      patient.targetX = patient.homeX;
      patient.targetY = patient.homeY;
      return { action: 'snap_back', type: 'patient', id: patient.id };
    }

    if (type === 'staff') {
      const staffMember = this.getStaffById(id);
      if (!staffMember) return { action: 'none' };
      staffMember.isDragging = false;
      if (dropBed) return this.assignStaffToBed(staffMember.id, dropBed.id);
      this.snapStaffBack(staffMember);
      return { action: 'snap_back', type: 'staff', id: staffMember.id };
    }

    return { action: 'none' };
  }

  snapStaffBack(staffMember) {
    if (staffMember.assignedBedId) {
      const currentBed = this.getBedById(staffMember.assignedBedId);
      if (currentBed) {
        staffMember.targetX = currentBed.x + currentBed.w / 2 - 14;
        staffMember.targetY = currentBed.y - currentBed.h / 2 + 16;
        return;
      }
    }
    staffMember.targetX = staffMember.homeX;
    staffMember.targetY = staffMember.homeY;
  }

  allocatePatientToBed(patientId, bedId) {
    const patient = this.getPatientById(patientId);
    const bed = this.getBedById(bedId);
    if (!patient || !bed) return { ok: false, reason: 'Invalid patient or bed' };

    if (patient.assignedBedId !== null || (!patient.isDraggable() && patient.status !== PATIENT_STATUS.DRAGGING)) {
      patient.triggerShake();
      return { ok: false, reason: 'Patient already assigned' };
    }

    const snapBack = (msg, reason) => {
      bed.triggerInvalidFeedback();
      patient.triggerShake();
      patient.status = PATIENT_STATUS.WAITING;
      patient.targetX = patient.homeX;
      patient.targetY = patient.homeY;
      this.effects.spawnFloatingText(bed.x, bed.y - 36, msg, '#f87171');
      this.setFeedback(msg, 'warning');
      return { ok: false, reason };
    };

    if (bed.isClosed) return snapBack('Zone Temporarily Closed!', 'Zone closed');
    if (!bed.isAvailable()) return snapBack('Bed Occupied!', 'Bed occupied');
    if (!bed.acceptsCategory(patient.category)) {
      return snapBack(`Zone Mismatch! ${patient.categoryMeta.label} goes to its matching zone`, 'Zone mismatch');
    }

    bed.assignPatient(patient.id);
    patient.status = PATIENT_STATUS.ALLOCATED;
    patient.assignedBedId = bed.id;
    patient.waitingSlotId = null;
    patient.targetX = bed.x - 18;
    patient.targetY = bed.y;

    this.allocatedCount += 1;
    this.effects.spawnBurst(bed.x, bed.y, '#34d399', 14);
    this.effects.spawnFloatingText(bed.x, bed.y - 38, `${patient.id} → ${bed.label}`, '#34d399');
    this.setFeedback(`Allocated ${patient.id} to ${bed.label}. Assign staff to process!`, 'success');
    return { ok: true, patientId: patient.id, bedId: bed.id };
  }

  assignStaffToBed(staffId, bedId) {
    const staffMember = this.getStaffById(staffId);
    const bed = this.getBedById(bedId);
    if (!staffMember || !bed) return { ok: false, reason: 'Invalid staff or bed' };

    if (staffMember.isShortage) {
      staffMember.triggerShake();
      this.snapStaffBack(staffMember);
      return { ok: false, reason: 'Staff shortage' };
    }

    if (staffMember.assignedBedId === bed.id) {
      this.snapStaffBack(staffMember);
      return { ok: true, staffId: staffMember.id, bedId: bed.id, patientId: bed.assignedPatientId };
    }

    if (!bed.hasPatient()) {
      bed.triggerInvalidFeedback();
      staffMember.triggerShake();
      this.snapStaffBack(staffMember);
      this.effects.spawnFloatingText(bed.x, bed.y - 36, 'Assign Patient First!', '#fbbf24');
      return { ok: false, reason: 'Bed has no patient' };
    }

    if (!bed.needsStaff()) {
      bed.triggerInvalidFeedback();
      staffMember.triggerShake();
      this.snapStaffBack(staffMember);
      this.effects.spawnFloatingText(bed.x, bed.y - 36, 'Staff Already Assigned!', '#f87171');
      return { ok: false, reason: 'Bed already has staff' };
    }

    const patient = this.getPatientById(bed.assignedPatientId);
    if (!patient) return { ok: false, reason: 'Assigned patient missing' };

    const isReassignment = Boolean(staffMember.assignedBedId);
    if (staffMember.assignedBedId) {
      const prevBed = this.getBedById(staffMember.assignedBedId);
      if (prevBed) {
        const prevPatient = this.getPatientById(prevBed.assignedPatientId);
        if (prevPatient && prevPatient.status === PATIENT_STATUS.PROCESSING) {
          prevPatient.status = PATIENT_STATUS.ALLOCATED;
          prevPatient.assignedStaffId = null;
        }
        prevBed.detachStaff();
      }
    }

    bed.assignStaff(staffMember.id);
    staffMember.assignToBed(bed);
    patient.status = PATIENT_STATUS.PROCESSING;
    patient.assignedStaffId = staffMember.id;

    this.effects.spawnBurst(bed.x, bed.y, '#38bdf8', 14);
    this.effects.spawnFloatingText(bed.x, bed.y - 38, `${staffMember.name} Assigned!`, '#38bdf8');
    this.setFeedback(`${staffMember.name} processing ${patient.id} in ${bed.label}.`, 'success');
    return { ok: true, staffId: staffMember.id, bedId: bed.id, patientId: patient.id, reassigned: isReassignment };
  }

  applyHazardActivation(type, target) {
    if (type === HAZARD_TYPES.ZONE_CLOSURE) {
      const zoneTarget = target === 'zoneBeta' ? 'zoneBeta' : target === 'zoneGamma' ? 'zoneGamma' : 'zoneAlpha';
      this.beds.forEach((b) => {
        if (b.zoneId === zoneTarget) b.isClosed = true;
      });
      this.setFeedback(`HAZARD: ${zoneTarget} temporarily closed!`, 'warning');
    } else if (type === HAZARD_TYPES.RESOURCE_SHORTAGE) {
      const availableStaff = this.staff.filter((s) => s.isAvailable());
      if (availableStaff.length >= 2) {
        availableStaff[0].isShortage = true;
        this.effects.spawnFloatingText(availableStaff[0].x, availableStaff[0].y - 28, 'SHORTAGE!', '#fbbf24');
      }
    } else if (type === HAZARD_TYPES.SURGE_WAVE) {
      this.spawnSimultaneousGroup();
    }
  }

  clearHazardEffects() {
    this.beds.forEach((b) => (b.isClosed = false));
    this.staff.forEach((s) => (s.isShortage = false));
    this.setFeedback('Hazard cleared. All zones and staff restored.', 'info');
  }

  getDynamicInterval(lane) {
    const base = lane === 'A' ? LEVEL3_SETTINGS.baseLaneAInterval : LEVEL3_SETTINGS.baseLaneBInterval;
    const factor = Math.min(1, this.elapsedTime / LEVEL3_SETTINGS.durationSec);
    let interval = base - factor * 1.4;
    if (
      this.hazards.phase === HAZARD_PHASE.ACTIVE &&
      this.hazards.currentType === HAZARD_TYPES.LANE_CONGESTION &&
      this.hazards.target === lane
    ) {
      interval *= 0.65;
    }
    return Math.max(LEVEL3_SETTINGS.minLaneInterval, interval);
  }

  update(dt) {
    if (this.paused) return;
    const simDt = dt * this.speedMultiplier;

    if (this.gameState !== 'playing') {
      this.effects.update(simDt);
      return;
    }

    this.elapsedTime += simDt;
    this.timeRemaining = Math.max(0, this.timeRemaining - simDt);
    if (this.laneWarningTimer.A > 0) this.laneWarningTimer.A = Math.max(0, this.laneWarningTimer.A - simDt);
    if (this.laneWarningTimer.B > 0) this.laneWarningTimer.B = Math.max(0, this.laneWarningTimer.B - simDt);

    if (this.timeRemaining <= 0) {
      this.gameState = 'lost';
      this.endReason = `Time expired! Completed ${this.completedCount}/${LEVEL3_SETTINGS.targetAllocations}.`;
      this.setFeedback(`LEVEL 3 FAILED: ${this.endReason}`, 'warning');
      return;
    }

    if (this.autoSpawn) {
      this.laneATimer -= simDt;
      if (this.laneATimer <= 0) {
        this.laneATimer = this.getDynamicInterval('A');
        this.spawnPatientInLane('A');
      }

      this.laneBTimer -= simDt;
      if (this.laneBTimer <= 0) {
        this.laneBTimer = this.getDynamicInterval('B');
        this.spawnPatientInLane('B');
      }
    }

    if (this.enableHazards) {
      this.hazards.update(simDt, {
        onWarning: () => this.setFeedback(`⚠ ${this.hazards.getLabel()} incoming!`, 'warning'),
        onActivate: (type, target) => this.applyHazardActivation(type, target),
        onSurgePulse: () => this.spawnSimultaneousGroup(),
        onEnd: () => this.clearHazardEffects(),
      });
    }

    this.beds.forEach((b) => b.update(simDt));
    this.staff.forEach((s) => s.update(simDt));
    this.effects.update(simDt);

    for (let i = this.patients.length - 1; i >= 0; i--) {
      const patient = this.patients[i];
      patient.update(simDt);

      if (patient.status === PATIENT_STATUS.PROCESSING) {
        const duration = patient.categoryMeta.processDuration * 0.8;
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
    patient.targetX = L3_EXIT_POINT.x;
    patient.targetY = L3_EXIT_POINT.y;

    this.completedCount += 1;
    this.streak += 1;
    if (this.streak > this.maxStreak) this.maxStreak = this.streak;
    const bonus = Math.min(100, (this.streak - 1) * 20);
    this.score += 200 + bonus;

    this.effects.spawnBurst(L3_EXIT_POINT.x, L3_EXIT_POINT.y, '#34d399', 16);
    this.effects.spawnComboBadge(L3_EXIT_POINT.x, L3_EXIT_POINT.y, this.streak);

    if (this.completedCount >= LEVEL3_SETTINGS.targetAllocations) {
      this.gameState = 'won';
      this.endReason = `Surge Overload cleared (${this.completedCount}/${LEVEL3_SETTINGS.targetAllocations}) with ${Math.ceil(this.timeRemaining)}s left!`;
      this.setFeedback(`LEVEL 3 COMPLETE! ${this.endReason}`, 'success');
    } else {
      this.setFeedback(`${patient.id} completed! Progress: ${this.completedCount}/${LEVEL3_SETTINGS.targetAllocations}`, 'success');
    }
  }

  getHudState() {
    return {
      levelName: 'Level 3: Surge Overload',
      laneAQueue: this.getLaneQueueCount('A'),
      laneAMax: L3_LANE_A_SLOTS.length,
      laneBQueue: this.getLaneQueueCount('B'),
      laneBMax: L3_LANE_B_SLOTS.length,
      availableBeds: this.beds.filter((b) => b.isAvailable()).length,
      totalBeds: this.beds.length,
      availableStaff: this.staff.filter((s) => s.isAvailable()).length,
      totalStaff: this.staff.length,
      activeHazard: this.hazards.getLabel(),
      hazardPhase: this.hazards.phase,
      timeRemaining: Math.ceil(this.timeRemaining),
      score: this.score,
      streak: this.streak,
      maxStreak: this.maxStreak,
      paused: this.paused,
      speedMultiplier: this.speedMultiplier,
      mistakes: this.mistakes,
      progress: this.completedCount,
      target: LEVEL3_SETTINGS.targetAllocations,
      gameState: this.gameState,
      endReason: this.endReason,
      feedback: this.feedback,
    };
  }
}
