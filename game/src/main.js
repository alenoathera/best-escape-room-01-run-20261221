/**
 * Main game entry point: binds canvas rendering, WebAudio, input, and shot presets.
 */

import { createSoundEngine } from './audio.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { attachInputHandlers } from './input.js';
import { renderGame } from './render.js';
import { applyShotPreset, readShotParam } from './shots.js';
import { createInitialState, stepState } from './state.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const sound = createSoundEngine();

let state = createInitialState();
const initialShot = readShotParam(window.location.search);
applyShotPreset(state, initialShot);

function configureCanvasScale() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CANVAS_WIDTH * dpr;
  canvas.height = CANVAS_HEIGHT * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function restartGame() {
  const prevMuted = state.audioMuted;
  state = createInitialState();
  state.audioMuted = prevMuted;
  sound.setMuted(prevMuted);
}

configureCanvasScale();
window.addEventListener('resize', configureCanvasScale);
attachInputHandlers(canvas, () => state, sound, restartGame);

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  stepState(state, dt);
  renderGame(ctx, state);
  requestAnimationFrame(frame);
}

// Render synchronously once before rAF so deterministic ?shot= captures are immediately ready
renderGame(ctx, state);
requestAnimationFrame(frame);
