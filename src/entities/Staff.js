/**
 * Staff availability states
 */
export const STAFF_STATE = {
  AVAILABLE: 'available',
  ASSIGNED: 'assigned',
  BUSY: 'busy',
};

/**
 * Staff Resource Token
 */
export class Staff {
  constructor({ id, name, role, x, y, color }) {
    this.id = id;
    this.name = name;
    this.role = role;
    this.homeX = x;
    this.homeY = y;
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.color = color;

    this.state = STAFF_STATE.AVAILABLE;
    this.assignedBedId = null;
    this.assignedPatientId = null;
    this.isShortage = false;

    this.radius = 20;
    this.selected = false;
    this.isDragging = false;
    this.animTime = Math.random() * Math.PI * 2;
    this.shakeTimer = 0;
    this.scale = 1;
  }

  isAvailable() {
    return !this.isShortage && this.state === STAFF_STATE.AVAILABLE && this.assignedBedId === null;
  }

  isDraggable() {
    return !this.isShortage;
  }

  containsPoint(px, py) {
    return Math.hypot(px - this.x, py - this.y) <= this.radius + 7;
  }

  assignToBed(bed) {
    this.state = STAFF_STATE.BUSY;
    this.assignedBedId = bed.id;
    this.assignedPatientId = bed.assignedPatientId;
    this.targetX = bed.x + bed.w / 2 - 14;
    this.targetY = bed.y - bed.h / 2 + 16;
  }

  returnToStation() {
    this.state = STAFF_STATE.AVAILABLE;
    this.assignedBedId = null;
    this.assignedPatientId = null;
    this.targetX = this.homeX;
    this.targetY = this.homeY;
  }

  triggerShake(duration = 0.4) {
    this.shakeTimer = duration;
  }

  update(dt) {
    this.animTime += dt * 3.5;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    const targetScale = this.isDragging ? 1.18 : this.selected ? 1.08 : 1.0;
    this.scale += (targetScale - this.scale) * Math.min(1, dt * 14);

    if (!this.isDragging) {
      this.x += (this.targetX - this.x) * Math.min(1, dt * 8);
      this.y += (this.targetY - this.y) * Math.min(1, dt * 8);
    }
  }
}
