/**
 * Bed availability states
 */
export const BED_STATE = {
  AVAILABLE: 'available',
  OCCUPIED: 'occupied',
  PROCESSING: 'processing',
};

/**
 * Hospital Bed Slot
 */
export class Bed {
  constructor({ id, label, x, y, w, h, zoneId = 'default', acceptedCategories = null }) {
    this.id = id;
    this.label = label;
    this.x = x; // center x
    this.y = y; // center y
    this.w = w;
    this.h = h;
    this.zoneId = zoneId;
    this.acceptedCategories = acceptedCategories; // null = accepts all

    this.state = BED_STATE.AVAILABLE;
    this.assignedPatientId = null;
    this.assignedStaffId = null;
    this.isClosed = false;

    this.hoverStatus = null; // null | 'valid' | 'invalid'
    this.pulseTimer = 0;
    this.shakeTimer = 0;
    this.flashColor = null;
  }

  isAvailable() {
    return !this.isClosed && this.state === BED_STATE.AVAILABLE && this.assignedPatientId === null;
  }

  acceptsCategory(category) {
    if (!this.acceptedCategories) return true;
    return this.acceptedCategories.includes(category);
  }

  hasPatient() {
    return this.assignedPatientId !== null;
  }

  needsStaff() {
    return this.hasPatient() && this.assignedStaffId === null;
  }

  containsPoint(px, py) {
    return (
      px >= this.x - this.w / 2 &&
      px <= this.x + this.w / 2 &&
      py >= this.y - this.h / 2 &&
      py <= this.y + this.h / 2
    );
  }

  assignPatient(patientId) {
    this.assignedPatientId = patientId;
    this.state = BED_STATE.OCCUPIED;
    this.pulseTimer = 0.6;
    this.flashColor = '#34d399';
  }

  assignStaff(staffId) {
    this.assignedStaffId = staffId;
    this.state = BED_STATE.PROCESSING;
    this.pulseTimer = 0.6;
    this.flashColor = '#38bdf8';
  }

  detachStaff() {
    this.assignedStaffId = null;
    this.state = this.assignedPatientId ? BED_STATE.OCCUPIED : BED_STATE.AVAILABLE;
    this.pulseTimer = 0.4;
    this.flashColor = '#fbbf24';
  }

  release() {
    this.assignedPatientId = null;
    this.assignedStaffId = null;
    this.state = BED_STATE.AVAILABLE;
    this.pulseTimer = 0.5;
    this.flashColor = '#34d399';
  }

  triggerInvalidFeedback() {
    this.shakeTimer = 0.4;
    this.flashColor = '#f87171';
  }

  update(dt) {
    if (this.pulseTimer > 0) {
      this.pulseTimer = Math.max(0, this.pulseTimer - dt);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
  }
}
