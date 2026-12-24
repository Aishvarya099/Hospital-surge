/**
 * Builds the HTML markup for the interactive How-to-Play guide modal.
 */
export function buildHowToPlayMarkup() {
  return `
    <div class="modal-card">
      <div class="modal-header">
        <h2>How to Play — G0995 Hospital Surge</h2>
        <button id="btn-close-guide" class="icon-btn" aria-label="Close guide">✕</button>
      </div>
      <div class="modal-body">
        <p><strong>Core Loop:</strong> Drag waiting patient tokens onto open beds, then drag a Staff token onto an occupied bed to start processing.</p>
        <div class="legend-grid">
          <div class="legend-item"><span class="badge blue">● Type-A</span> General Care (Zone Alpha)</div>
          <div class="legend-item"><span class="badge amber">▲ Type-B</span> Rapid Support (Alpha/Beta)</div>
          <div class="legend-item"><span class="badge violet">◆ Type-C</span> Specialist (Zone Beta / Gamma)</div>
        </div>
        <ul>
          <li><strong>Level 1:</strong> Single queue, 6 universal beds, 4 staff.</li>
          <li><strong>Level 2:</strong> Dual lanes (A &amp; B), Zone Alpha/Beta matching, 150s timer, target 12, and 4 hazards (Lane Congestion, Resource Shortage, Surge Wave, Zone Closure).</li>
          <li><strong>Level 3:</strong> 3 specialized zones (Alpha/Beta/Gamma), 5 staff, 180s timer, target 18.</li>
        </ul>
        <p class="shortcuts-note"><strong>Shortcuts:</strong> <code>Space</code> Pause • <code>1</code>/<code>2</code>/<code>3</code> Switch Level • <code>R</code> Reset • <code>M</code> Mute</p>
      </div>
    </div>
  `;
}
