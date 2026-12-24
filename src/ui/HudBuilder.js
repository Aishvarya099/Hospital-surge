import { HAZARD_PHASE } from '../systems/HazardManager.js';

function card(label, value, extraClass = '') {
  return `<div class="hud-card ${extraClass}"><span class="hud-label">${label}</span><span class="hud-value">${value}</span></div>`;
}

/**
 * Builds HUD cards markup for Level 1, Level 2, and Level 3.
 */
export function buildHudCards(level, hud, bestScore = 0) {
  if (level === 1) {
    return [
      card('Available Beds', `${hud.availableBeds} / ${hud.totalBeds}`),
      card('Available Staff', `${hud.availableStaff} / ${hud.totalStaff}`),
      card('Waiting Area', `${hud.waitingCount} / ${hud.maxWaiting}`),
      card('Allocated / Active', `${hud.activeCount}`),
      card('Completed', `${hud.completedCount}`),
      card('Streak', `${hud.streak || 0}x`),
      card('Score (Best)', `${hud.score} (${bestScore})`),
    ].join('');
  }

  const hazardClass =
    hud.hazardPhase === HAZARD_PHASE.WARNING
      ? 'hazard-warning'
      : hud.hazardPhase === HAZARD_PHASE.ACTIVE
        ? 'hazard-active'
        : '';

  return [
    card('Lane A Queue', `${hud.laneAQueue} / ${hud.laneAMax}`),
    card('Lane B Queue', `${hud.laneBQueue} / ${hud.laneBMax}`),
    card('Available Beds', `${hud.availableBeds} / ${hud.totalBeds}`),
    card('Available Staff', `${hud.availableStaff} / ${hud.totalStaff}`),
    card('Active Hazard', hud.activeHazard, hazardClass),
    card('Timer', `${hud.timeRemaining}s`),
    card('Streak', `${hud.streak || 0}x`),
    card('Score (Best)', `${hud.score} (${bestScore})`),
    card('Mistakes', `${hud.mistakes}`),
    card('Progress', `${hud.progress} / ${hud.target}`),
  ].join('');
}
