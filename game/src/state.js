/**
 * Game state factory, UI feedback timers, and stall/hint readiness helpers.
 */

import { STALL_HINT_MOVES, STALL_HINT_SECONDS } from './config.js';

/** Creates a fresh, deterministic initial game state. */
export function createInitialState() {
  return {
    elapsedSeconds: 0,
    moves: 0,
    lastProgressTime: 0,
    lastProgressMoves: 0,
    hintsUsed: 0,

    // Lock progression (all 3 on the right storm door)
    dialSolved: false,
    keypadSolved: false,
    keyholeSolved: false,

    // Rotating Brass Dial state (1..12)
    dialValue: 12,
    dialAngle: 0, // interpolated visual angle in radians
    dialTargetAngle: 0,
    dialEntries: [],

    // Keypad state (4 digits)
    keypadInput: '',

    // Drawer & Inventory
    drawerUnlocked: false,
    drawerOpen: false,
    drawerAnim: 0, // 0 closed .. 1 open
    drawerLooted: false,
    inventory: [], // array of item IDs ('key', 'note')
    selectedItemId: null,

    // Door & Escape Win state
    escaped: false,
    doorOpenAnim: 0, // 0 closed .. 1 open

    // Modal / Examine Overlay
    // null | 'clock' | 'painting' | 'tideboard' | 'drawer' | 'note' | 'dial' | 'keypad' | 'porthole' | 'win'
    activeModal: null,

    // Hover & Keyboard Focus
    hoveredId: null,
    focusIndex: -1,
    pointerX: 0,
    pointerY: 0,

    // Feedback & Animation
    toastText: 'Three locks seal the storm door. Examine the cabin to find a way out.',
    toastTone: 'info', // 'info' | 'success' | 'warn'
    toastTimer: 6.0,
    shakeTimer: 0,
    shakeIntensity: 0,
    hintText: '',
    hintVisible: false,

    // Ambient visual time (lighthouse sweep, lantern flicker)
    ambientTime: 0,
    audioMuted: false,
    isShotMode: false,

    // Transient UI hitboxes populated by the renderer each frame
    uiRegions: [],
  };
}

/** Updates timers and smooth visual interpolations. */
export function stepState(state, dt) {
  state.ambientTime += dt;

  if (!state.escaped && !state.isShotMode) {
    state.elapsedSeconds += dt;
  }

  if (state.toastTimer > 0) {
    state.toastTimer = Math.max(0, state.toastTimer - dt);
  }

  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  }

  // Smooth dial needle angle interpolation (shortest angular path)
  const diff = Math.atan2(
    Math.sin(state.dialTargetAngle - state.dialAngle),
    Math.cos(state.dialTargetAngle - state.dialAngle),
  );
  state.dialAngle += diff * Math.min(1, dt * 14);

  // Smooth drawer slide
  const targetDrawer = state.drawerOpen ? 1 : 0;
  state.drawerAnim += (targetDrawer - state.drawerAnim) * Math.min(1, dt * 10);

  // Smooth door swing on escape
  const targetDoor = state.escaped ? 1 : 0;
  state.doorOpenAnim += (targetDoor - state.doorOpenAnim) * Math.min(1, dt * 3.5);
}

/** Displays a transient feedback message in the bottom status strip. */
export function setToast(state, text, tone = 'info', duration = 4.5) {
  state.toastText = text;
  state.toastTone = tone;
  state.toastTimer = duration;
}

/** Triggers a damped UI shake for wrong-code feedback. */
export function triggerShake(state, intensity = 10, duration = 0.42) {
  state.shakeIntensity = intensity;
  state.shakeTimer = duration;
}

/** Increments player move count (excluding passive UI closes). */
export function recordMove(state) {
  if (state.escaped) return;
  state.moves += 1;
}

/** Marks puzzle progress so the stall timer resets cleanly. */
export function markProgress(state) {
  state.lastProgressTime = state.elapsedSeconds;
  state.lastProgressMoves = state.moves;
  state.hintVisible = false;
  state.hintText = '';
}

/** Returns true once the player has stalled long enough for a hint. */
export function isHintReady(state) {
  if (state.escaped) return false;
  const idleSeconds = state.elapsedSeconds - state.lastProgressTime;
  const idleMoves = state.moves - state.lastProgressMoves;
  return idleSeconds >= STALL_HINT_SECONDS || idleMoves >= STALL_HINT_MOVES;
}

/** Returns normalized 0..1 progress toward unlocking the hint button. */
export function hintStallProgress(state) {
  if (state.escaped) return 0;
  const tRatio = (state.elapsedSeconds - state.lastProgressTime) / STALL_HINT_SECONDS;
  const mRatio = (state.moves - state.lastProgressMoves) / STALL_HINT_MOVES;
  return Math.max(0, Math.min(1, Math.max(tRatio, mRatio)));
}
