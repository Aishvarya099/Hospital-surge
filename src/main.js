import './style.css';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config/level1Config.js';
import { L2_CANVAS_HEIGHT, L2_CANVAS_WIDTH } from './config/level2Config.js';
import { GameManager } from './systems/GameManager.js';
import { Renderer } from './systems/Renderer.js';
import { Level2GameManager } from './systems/Level2GameManager.js';
import { Level2Renderer } from './systems/Level2Renderer.js';
import { HAZARD_PHASE } from './systems/HazardManager.js';

document.querySelector('#app').innerHTML = `
  <div class="shell">
    <header class="topbar">
      <div class="title-block">
        <h1>G0995 HOSPITAL SURGE</h1>
        <p id="hud-level">Level 1: Emergency Basics</p>
      </div>
      <div class="level-tabs">
        <button id="tab-l1" class="active-tab">Level 1: Basics</button>
        <button id="tab-l2">Level 2: Critical Surge</button>
      </div>
      <div class="actions">
        <button id="btn-spawn" class="primary">+ Spawn Patient</button>
        <button id="btn-autospawn">Auto-Spawn: ON</button>
        <button id="btn-reset">Reset Level</button>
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
`;

const canvas = document.querySelector('#game-canvas');
const ctx = canvas.getContext('2d');
const hudLevel = document.querySelector('#hud-level');
const hudGrid = document.querySelector('#hud-grid');
const feedbackBar = document.querySelector('#feedback-bar');
const btnSpawn = document.querySelector('#btn-spawn');
const btnAutoSpawn = document.querySelector('#btn-autospawn');
const btnReset = document.querySelector('#btn-reset');
const tabL1 = document.querySelector('#tab-l1');
const tabL2 = document.querySelector('#tab-l2');

const level1Game = new GameManager({ autoSpawn: true });
const level1Renderer = new Renderer(ctx);

const level2Game = new Level2GameManager({ autoSpawn: true, enableHazards: true });
const level2Renderer = new Level2Renderer(ctx);

let activeLevel = 1;

function getActive() {
  return activeLevel === 1
    ? { game: level1Game, renderer: level1Renderer, w: CANVAS_WIDTH, h: CANVAS_HEIGHT }
    : { game: level2Game, renderer: level2Renderer, w: L2_CANVAS_WIDTH, h: L2_CANVAS_HEIGHT };
}

function switchLevel(lvl) {
  activeLevel = lvl;
  const { game, w, h } = getActive();
  canvas.width = w;
  canvas.height = h;
  tabL1.classList.toggle('active-tab', lvl === 1);
  tabL2.classList.toggle('active-tab', lvl === 2);
  btnAutoSpawn.textContent = `Auto-Spawn: ${game.autoSpawn ? 'ON' : 'OFF'}`;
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
  getActive().game.handlePointerDown(x, y);
});

canvas.addEventListener('pointermove', (e) => {
  const { x, y } = getCanvasCoords(e);
  getActive().game.handlePointerMove(x, y);
});

canvas.addEventListener('pointerup', (e) => {
  const { x, y } = getCanvasCoords(e);
  getActive().game.handlePointerUp(x, y);
});

canvas.addEventListener('pointercancel', (e) => {
  const { x, y } = getCanvasCoords(e);
  getActive().game.handlePointerUp(x, y);
});

tabL1.addEventListener('click', () => switchLevel(1));
tabL2.addEventListener('click', () => switchLevel(2));

btnSpawn.addEventListener('click', () => {
  if (activeLevel === 1) {
    level1Game.spawnPatient();
  } else {
    level2Game.spawnSimultaneousGroup();
  }
});

btnAutoSpawn.addEventListener('click', () => {
  const { game } = getActive();
  game.autoSpawn = !game.autoSpawn;
  btnAutoSpawn.textContent = `Auto-Spawn: ${game.autoSpawn ? 'ON' : 'OFF'}`;
});

btnReset.addEventListener('click', () => {
  getActive().game.reset();
});

function hudCard(label, value, extraClass = '') {
  return `<div class="hud-card ${extraClass}"><span class="hud-label">${label}</span><span class="hud-value">${value}</span></div>`;
}

function renderHud() {
  const hud = getActive().game.getHudState();
  hudLevel.textContent = hud.levelName;

  if (activeLevel === 1) {
    hudGrid.innerHTML = [
      hudCard('Available Beds', `${hud.availableBeds} / ${hud.totalBeds}`),
      hudCard('Available Staff', `${hud.availableStaff} / ${hud.totalStaff}`),
      hudCard('Waiting Area', `${hud.waitingCount} / ${hud.maxWaiting}`),
      hudCard('Allocated / Active', `${hud.activeCount}`),
      hudCard('Completed', `${hud.completedCount}`),
      hudCard('Score', `${hud.score}`),
    ].join('');
  } else {
    const hazardClass =
      hud.hazardPhase === HAZARD_PHASE.WARNING
        ? 'hazard-warning'
        : hud.hazardPhase === HAZARD_PHASE.ACTIVE
          ? 'hazard-active'
          : '';
    hudGrid.innerHTML = [
      hudCard('Lane A Queue', `${hud.laneAQueue} / ${hud.laneAMax}`),
      hudCard('Lane B Queue', `${hud.laneBQueue} / ${hud.laneBMax}`),
      hudCard('Available Beds', `${hud.availableBeds} / ${hud.totalBeds}`),
      hudCard('Available Staff', `${hud.availableStaff} / ${hud.totalStaff}`),
      hudCard('Active Hazard', hud.activeHazard, hazardClass),
      hudCard('Timer', `${hud.timeRemaining}s`),
      hudCard('Score', `${hud.score}`),
      hudCard('Mistakes', `${hud.mistakes}`),
      hudCard('Progress', `${hud.progress} / ${hud.target}`),
    ].join('');
  }

  feedbackBar.textContent = hud.feedback.message;
  feedbackBar.className = `feedback-bar ${hud.feedback.type}`;
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  const { game, renderer } = getActive();
  game.update(dt);
  renderer.render(game);
  renderHud();

  requestAnimationFrame(loop);
}

switchLevel(1);
requestAnimationFrame(loop);
