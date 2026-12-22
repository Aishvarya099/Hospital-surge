import { RESOURCE_CATEGORIES } from '../config/level1Config.js';

/**
 * Patient allocation states
 */
export const PATIENT_STATUS = {
  ENTERING: 'entering',
  WAITING: 'waiting',
  DRAGGING: 'dragging',
  ALLOCATED: 'allocated',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
};

/**
 * Animated Patient Token
 */
export class Patient {
  constructor({ id, category, arrivalTime, x, y, targetX, targetY, waitingSlotId = null, lane = null }) {
    this.id = id;
    this.category = category; // 'BLUE' | 'AMBER' | 'VIOLET'
    this.arrivalTime = arrivalTime;
    this.lane = lane; // 'A' | 'B' | null
    this.x = x;
    this.y = y;
    this.targetX = targetX ?? x;
    this.targetY = targetY ?? y;
    this.homeX = this.targetX;
    this.homeY = this.targetY;
    this.waitingSlotId = waitingSlotId;

    this.status = PATIENT_STATUS.ENTERING;
    this.assignedBedId = null;
    this.assignedStaffId = null;

    this.radius = 22;
    this.selected = false;
    this.isDragging = false;
    this.processProgress = 0; // 0..1
    this.animTime = Math.random() * Math.PI * 2;
    this.shakeTimer = 0;
    this.scale = 1;
    this.opacity = 1;
  }

  get categoryMeta() {
    return RESOURCE_CATEGORIES[this.category] || RESOURCE_CATEGORIES.BLUE;
  }

  get patternTag() {
    if (this.category === 'BLUE') return 'A';
    if (this.category === 'AMBER') return 'B';
    return 'C';
  }

  setHomePosition(x, y, waitingSlotId = this.waitingSlotId) {
    this.homeX = x;
    this.homeY = y;
    this.targetX = x;
    this.targetY = y;
    this.waitingSlotId = waitingSlotId;
  }

  triggerShake(duration = 0.4) {
    this.shakeTimer = duration;
  }

  containsPoint(px, py) {
    const hitRadius = this.radius + 6;
    return Math.hypot(px - this.x, py - this.y) <= hitRadius;
  }

  isDraggable() {
    return (
      this.status === PATIENT_STATUS.WAITING ||
      this.status === PATIENT_STATUS.ENTERING
    );
  }

  update(dt) {
    this.animTime += dt * 4;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    const targetScale = this.isDragging ? 1.18 : this.selected ? 1.08 : 1.0;
    this.scale += (targetScale - this.scale) * Math.min(1, dt * 14);

    if (!this.isDragging) {
      const speed = this.status === PATIENT_STATUS.COMPLETED ? 8 : 7;
      this.x += (this.targetX - this.x) * Math.min(1, dt * speed);
      this.y += (this.targetY - this.y) * Math.min(1, dt * speed);

      if (
        this.status === PATIENT_STATUS.ENTERING &&
        Math.hypot(this.targetX - this.x, this.targetY - this.y) < 6
      ) {
        this.status = PATIENT_STATUS.WAITING;
      }
    }

    if (this.status === PATIENT_STATUS.COMPLETED) {
      const distToExit = Math.hypot(this.targetX - this.x, this.targetY - this.y);
      if (distToExit < 30) {
        this.opacity = Math.max(0, this.opacity - dt * 2.5);
      }
    }
  }
}
