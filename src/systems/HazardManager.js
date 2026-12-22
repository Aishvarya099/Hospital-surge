import { HAZARD_TYPES, LEVEL2_SETTINGS } from '../config/level2Config.js';

export const HAZARD_PHASE = {
  IDLE: 'idle',
  WARNING: 'warning',
  ACTIVE: 'active',
};

const HAZARD_ORDER = [
  HAZARD_TYPES.LANE_CONGESTION,
  HAZARD_TYPES.SURGE_WAVE,
  HAZARD_TYPES.RESOURCE_SHORTAGE,
  HAZARD_TYPES.ZONE_CLOSURE,
];

/**
 * Manages fictional Level 2 hazard transitions, warning states, and active effects.
 */
export class HazardManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.phase = HAZARD_PHASE.IDLE;
    this.currentType = null;
    this.target = null; // 'A'|'B' | 'zoneAlpha'|'zoneBeta' | staffId | 'BOTH'
    this.timer = LEVEL2_SETTINGS.hazardCooldownSec;
    this.surgeWaveSecondPulseDone = false;
    this.hazardIndex = 0;
  }

  /**
   * Programmatically or automatically start a hazard warning phase.
   */
  triggerHazard(type = null, targetOverride = null) {
    const chosenType = type || HAZARD_ORDER[this.hazardIndex % HAZARD_ORDER.length];
    this.hazardIndex += 1;

    this.currentType = chosenType;
    this.phase = HAZARD_PHASE.WARNING;
    this.timer = LEVEL2_SETTINGS.hazardWarningSec;
    this.surgeWaveSecondPulseDone = false;

    if (targetOverride) {
      this.target = targetOverride;
    } else if (chosenType === HAZARD_TYPES.LANE_CONGESTION) {
      this.target = this.hazardIndex % 2 === 0 ? 'A' : 'B';
    } else if (chosenType === HAZARD_TYPES.ZONE_CLOSURE) {
      this.target = this.hazardIndex % 2 === 0 ? 'zoneAlpha' : 'zoneBeta';
    } else if (chosenType === HAZARD_TYPES.SURGE_WAVE) {
      this.target = 'BOTH';
    } else {
      this.target = 'STAFF';
    }
  }

  getLabel() {
    if (this.phase === HAZARD_PHASE.IDLE || !this.currentType) {
      return 'None';
    }
    const prefix = this.phase === HAZARD_PHASE.WARNING ? '⚠ WARNING' : '🔥 ACTIVE';
    switch (this.currentType) {
      case HAZARD_TYPES.LANE_CONGESTION:
        return `${prefix}: Lane ${this.target} Congestion`;
      case HAZARD_TYPES.RESOURCE_SHORTAGE:
        return `${prefix}: Staff Resource Shortage`;
      case HAZARD_TYPES.SURGE_WAVE:
        return `${prefix}: Incoming Surge Wave`;
      case HAZARD_TYPES.ZONE_CLOSURE:
        return `${prefix}: ${this.target === 'zoneAlpha' ? 'Zone Alpha' : 'Zone Beta'} Closure`;
      default:
        return `${prefix}: Hazard`;
    }
  }

  update(dt, callbacks = {}) {
    this.timer -= dt;

    if (this.phase === HAZARD_PHASE.IDLE) {
      if (this.timer <= 0) {
        this.triggerHazard();
        callbacks.onWarning?.(this.currentType, this.target);
      }
      return;
    }

    if (this.phase === HAZARD_PHASE.WARNING) {
      if (this.timer <= 0) {
        this.phase = HAZARD_PHASE.ACTIVE;
        this.timer =
          this.currentType === HAZARD_TYPES.SURGE_WAVE ? 5.0 : LEVEL2_SETTINGS.hazardDurationSec;
        callbacks.onActivate?.(this.currentType, this.target);
      }
      return;
    }

    if (this.phase === HAZARD_PHASE.ACTIVE) {
      if (
        this.currentType === HAZARD_TYPES.SURGE_WAVE &&
        !this.surgeWaveSecondPulseDone &&
        this.timer <= 2.5
      ) {
        this.surgeWaveSecondPulseDone = true;
        callbacks.onSurgePulse?.();
      }

      if (this.timer <= 0) {
        const endedType = this.currentType;
        const endedTarget = this.target;
        this.phase = HAZARD_PHASE.IDLE;
        this.currentType = null;
        this.target = null;
        this.timer = LEVEL2_SETTINGS.hazardCooldownSec;
        callbacks.onEnd?.(endedType, endedTarget);
      }
    }
  }
}
