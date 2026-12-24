/**
 * Builds the HTML markup for the end-of-level performance summary modal.
 */
export function buildSummaryMarkup({ level, hud, bestScore, isNewBest }) {
  const isWin = hud.gameState === 'won';
  const hasNext = isWin && level < 3;
  return `
    <div class="modal-card summary-card ${isWin ? 'summary-win' : 'summary-loss'}">
      <div class="modal-header">
        <h2>${isWin ? '🎉 Level Complete!' : '⏱ Time Expired'}</h2>
        <button id="btn-close-summary" class="icon-btn" aria-label="Close summary">✕</button>
      </div>
      <div class="modal-body">
        <p class="summary-reason">${hud.endReason || ''}</p>
        <div class="summary-stats">
          <div><span>Score</span><strong>${hud.score}</strong></div>
          <div><span>Best Score</span><strong>${bestScore}${isNewBest ? ' ★ NEW' : ''}</strong></div>
          <div><span>Completed</span><strong>${hud.progress} / ${hud.target}</strong></div>
          <div><span>Max Streak</span><strong>${hud.maxStreak || 0}x</strong></div>
        </div>
        <div class="summary-actions">
          <button id="btn-summary-replay" class="primary">Play Again</button>
          ${hasNext ? `<button id="btn-summary-next" class="success-btn">Next: Level ${level + 1} →</button>` : ''}
        </div>
      </div>
    </div>
  `;
}
