import './style.css';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config/level1Config.js';
import { L2_CANVAS_HEIGHT, L2_CANVAS_WIDTH } from './config/level2Config.js';
import { L3_CANVAS_HEIGHT, L3_CANVAS_WIDTH } from './config/level3Config.js';
import { GameManager } from './systems/GameManager.js';
import { Renderer } from './systems/Renderer.js';
import { Level2GameManager } from './systems/Level2GameManager.js';
import { Level2Renderer } from './systems/Level2Renderer.js';
import { Level3GameManager } from './systems/Level3GameManager.js';
import { Level3Renderer } from './systems/Level3Renderer.js';
import { SoundManager } from './systems/SoundManager.js';
import { ScoreStorage } from './systems/ScoreStorage.js';
import { HAZARD_PHASE } from './systems/HazardManager.js';
import { buildHudCards } from './ui/HudBuilder.js';
import { buildHowToPlayMarkup } from './ui/HowToPlayModal.js';
import { buildSummaryMarkup } from './ui/SummaryModal.js';
import { createKeyboardHandler } from './ui/KeyboardShortcuts.js';

document.querySelector('#app').innerHTML = `
  <div class="shell">
    <header class="topbar">
      <div class="title-block">
        <h1>G0995 HOSPITAL SURGE <span class="version-tag">v1.3</span></h1>
        <p id="hud-level">Level 1: Emergency Basics</p>
      </div>
      <div class="level-tabs">
        <button id="tab-l1" class="active-tab">1: Basics</button>
        <button id="tab-l2">2: Critical Surge</button>
        <button id="tab-l3">3: Surge Overload</button>
      </div>
      <div class="actions">
        <button id="btn-spawn" class="primary">+ Spawn</button>
        <button id="btn-autospawn">Auto: ON</button>
        <button id="btn-pause">Pause</button>
        <button id="btn-speed">Speed: 1x</button>
        <button id="btn-mute">🔊 SFX</button>
        <button id="btn-cb">Patterns: OFF</button>
        <button id="btn-guide">?</button>
        <button id="btn-reset">Reset</button>
      </div>
    </header>

    <section id="hud-grid" class="hud-grid"></section>

    <div class="canvas-wrap">
      <canvas id="game-canvas" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}"></canvas>
    </div>

    <div id="feedback-bar" class="feedback-bar info">
      Drag waiting patients to available beds, then assign staff.
    </div>
  </div>
  <div id="modal-backdrop" class="modal-backdrop hidden"></div>
`;

const canvas = document.querySelector('#game-canvas');
const ctx = canvas.getContext('2d');
const hudLevel = document.querySelector('#hud-level');
const hudGrid = document.querySelector('#hud-grid');
const feedbackBar = document.querySelector('#feedback-bar');
const modalBackdrop = document.querySelector('#modal-backdrop');

const btnSpawn = document.querySelector('#btn-spawn');
const btnAutoSpawn = document.querySelector('#btn-autospawn');
const btnPause = document.querySelector('#btn-pause');
const btnSpeed = document.querySelector('#btn-speed');
const btnMute = document.querySelector('#btn-mute');
const btnCb = document.querySelector('#btn-cb');
const btnGuide = document.querySelector('#btn-guide');
const btnReset = document.querySelector('#btn-reset');
const tabL1 = document.querySelector('#tab-l1');
const tabL2 = document.querySelector('#tab-l2');
const tabL3 = document.querySelector('#tab-l3');

const sound = new SoundManager();
const storage = new ScoreStorage();

const level1Game = new GameManager({ autoSpawn: true });
const level1Renderer = new Renderer(ctx);
const level2Game = new Level2GameManager({ autoSpawn: true, enableHazards: true });
const level2Renderer = new Level2Renderer(ctx);
const level3Game = new Level3GameManager({ autoSpawn: true, enableHazards: true });
const level3Renderer = new Level3Renderer(ctx);

let activeLevel = 1;
let hoverPoint = null;
let colorblindMode = false;
let shownSummaryForState = null;
const prevCompleted = { level1: 0, level2: 0, level3: 0 };
const prevHazardPhase = { level2: HAZARD_PHASE.IDLE, level3: HAZARD_PHASE.IDLE };

function resetActiveLevel() {
  const { game, key } = getActive();
  shownSummaryForState = null;
  prevCompleted[key] = 0;
  if (activeLevel > 1) prevHazardPhase[key] = HAZARD_PHASE.IDLE;
  closeModal();
  game.reset();
  syncToolbarButtons();
}

function getActive() {
  if (activeLevel === 1) {
    return { game: level1Game, renderer: level1Renderer, w: CANVAS_WIDTH, h: CANVAS_HEIGHT, key: 'level1' };
  }
  if (activeLevel === 2) {
    return { game: level2Game, renderer: level2Renderer, w: L2_CANVAS_WIDTH, h: L2_CANVAS_HEIGHT, key: 'level2' };
  }
  return { game: level3Game, renderer: level3Renderer, w: L3_CANVAS_WIDTH, h: L3_CANVAS_HEIGHT, key: 'level3' };
}

function syncToolbarButtons() {
  const { game } = getActive();
  btnAutoSpawn.textContent = `Auto: ${game.autoSpawn ? 'ON' : 'OFF'}`;
  btnPause.textContent = game.paused ? 'Resume' : 'Pause';
  btnSpeed.textContent = `Speed: ${game.speedMultiplier}x`;
  btnMute.textContent = sound.muted ? '🔇 Muted' : '🔊 SFX';
  btnCb.textContent = `Patterns: ${colorblindMode ? 'ON' : 'OFF'}`;
}

function switchLevel(lvl) {
  activeLevel = lvl;
  shownSummaryForState = null;
  closeModal();
  const { w, h } = getActive();
  canvas.width = w;
  canvas.height = h;
  tabL1.classList.toggle('active-tab', lvl === 1);
  tabL2.classList.toggle('active-tab', lvl === 2);
  tabL3.classList.toggle('active-tab', lvl === 3);
  syncToolbarButtons();
  renderHud();
}

function getCanvasCoords(event) {
  const { w, h } = getActive();
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (w / rect.width),
    y: (event.clientY - rect.top) * (h / rect.height),
  };
}

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  const { x, y } = getCanvasCoords(e);
  const res = getActive().game.handlePointerDown(x, y);
  if (res?.action === 'blocked') sound.playInvalid();
});

canvas.addEventListener('pointermove', (e) => {
  const { x, y } = getCanvasCoords(e);
  hoverPoint = { x, y };
  getActive().game.handlePointerMove(x, y);
});

canvas.addEventListener('pointerleave', () => {
  hoverPoint = null;
});

canvas.addEventListener('pointerup', (e) => {
  const { x, y } = getCanvasCoords(e);
  const res = getActive().game.handlePointerUp(x, y);
  if (res?.ok === true) sound.playValid();
  else if (res?.ok === false) sound.playInvalid();
});

canvas.addEventListener('pointercancel', (e) => {
  const { x, y } = getCanvasCoords(e);
  getActive().game.handlePointerUp(x, y);
});

tabL1.addEventListener('click', () => switchLevel(1));
tabL2.addEventListener('click', () => switchLevel(2));
tabL3.addEventListener('click', () => switchLevel(3));

btnSpawn.addEventListener('click', () => {
  if (activeLevel === 1) level1Game.spawnPatient();
  else if (activeLevel === 2) level2Game.spawnSimultaneousGroup();
  else level3Game.spawnSimultaneousGroup();
  sound.playSpawn();
});

btnAutoSpawn.addEventListener('click', () => {
  const { game } = getActive();
  game.autoSpawn = !game.autoSpawn;
  syncToolbarButtons();
});

btnPause.addEventListener('click', () => {
  getActive().game.togglePause();
  syncToolbarButtons();
});

btnSpeed.addEventListener('click', () => {
  const { game } = getActive();
  game.setSpeedMultiplier(game.speedMultiplier === 1 ? 2 : 1);
  syncToolbarButtons();
});

btnMute.addEventListener('click', () => {
  sound.toggleMute();
  syncToolbarButtons();
});

btnCb.addEventListener('click', () => {
  colorblindMode = !colorblindMode;
  level1Renderer.colorblindMode = colorblindMode;
  level2Renderer.colorblindMode = colorblindMode;
  level3Renderer.colorblindMode = colorblindMode;
  syncToolbarButtons();
});

function closeModal() {
  modalBackdrop.classList.add('hidden');
  modalBackdrop.innerHTML = '';
}

function openGuideModal() {
  modalBackdrop.innerHTML = buildHowToPlayMarkup();
  modalBackdrop.classList.remove('hidden');
  document.querySelector('#btn-close-guide')?.addEventListener('click', closeModal);
}

function openSummaryModal(hud, key) {
  const { isNewBest, best } = storage.saveIfBest(key, hud.score);
  modalBackdrop.innerHTML = buildSummaryMarkup({
    level: activeLevel,
    hud,
    bestScore: best,
    isNewBest,
  });
  modalBackdrop.classList.remove('hidden');
  document.querySelector('#btn-close-summary')?.addEventListener('click', closeModal);
  document.querySelector('#btn-summary-replay')?.addEventListener('click', () => {
    resetActiveLevel();
  });
  document.querySelector('#btn-summary-next')?.addEventListener('click', () => {
    switchLevel(activeLevel + 1);
  });
}

btnGuide.addEventListener('click', openGuideModal);
modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeModal();
});

btnReset.addEventListener('click', () => {
  resetActiveLevel();
});

window.addEventListener(
  'keydown',
  createKeyboardHandler({
    onPause: () => {
      getActive().game.togglePause();
      syncToolbarButtons();
    },
    onSwitchLevel: (lvl) => switchLevel(lvl),
    onReset: () => {
      resetActiveLevel();
    },
    onToggleMute: () => {
      sound.toggleMute();
      syncToolbarButtons();
    },
  })
);

function renderHud() {
  const { game, key } = getActive();
  const hud = game.getHudState();

  const completed = activeLevel === 1 ? hud.completedCount : hud.progress;
  if (completed > prevCompleted[key]) sound.playComplete();
  prevCompleted[key] = completed;

  if (activeLevel > 1) {
    if (hud.hazardPhase === HAZARD_PHASE.WARNING && prevHazardPhase[key] !== HAZARD_PHASE.WARNING) {
      sound.playHazard();
    }
    prevHazardPhase[key] = hud.hazardPhase;
  }

  storage.saveIfBest(key, hud.score);
  const best = storage.getBest(key);

  hudLevel.textContent = hud.levelName;
  hudGrid.innerHTML = buildHudCards(activeLevel, hud, best);

  feedbackBar.textContent = hud.feedback.message;
  feedbackBar.className = `feedback-bar ${hud.feedback.type}`;

  if (activeLevel > 1 && hud.gameState !== 'playing' && shownSummaryForState !== hud.gameState) {
    shownSummaryForState = hud.gameState;
    openSummaryModal(hud, key);
  }
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  const { game, renderer } = getActive();
  game.update(dt);
  renderer.render(game, hoverPoint);
  renderHud();

  requestAnimationFrame(loop);
}

switchLevel(1);
requestAnimationFrame(loop);
