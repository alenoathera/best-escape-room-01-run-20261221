/**
 * Deterministic ?shot= presets for automated visual verification and screenshots.
 */

import { DIAL_SOLUTION } from './config.js';
import { dialNumberToAngle } from './puzzles.js';

export function readShotParam(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  return shot ? shot.trim().toLowerCase() : null;
}

export function applyShotPreset(state, shotName) {
  if (!shotName) return false;
  state.isShotMode = true;
  state.ambientTime = 1.4;

  switch (shotName) {
    case 'cover':
      // Full room overview: clues visible, dial unlocked, drawer open, key & note in inventory,
      // keypad & keyhole still visibly locked on the right door.
      state.dialSolved = true;
      state.dialValue = DIAL_SOLUTION[2];
      state.dialAngle = dialNumberToAngle(state.dialValue);
      state.dialTargetAngle = state.dialAngle;
      state.dialEntries = [...DIAL_SOLUTION];
      state.drawerUnlocked = true;
      state.drawerOpen = true;
      state.drawerAnim = 1;
      state.drawerLooted = true;
      state.inventory = ['key', 'note'];
      state.selectedItemId = 'key';
      state.elapsedSeconds = 68;
      state.lastProgressTime = 60;
      state.moves = 11;
      state.lastProgressMoves = 10;
      state.toastText = 'Lock 1 open! Brass Key & Note collected — solve Keypad & Keyhole next.';
      state.toastTone = 'success';
      state.toastTimer = 10;
      return true;

    case 'keypad':
      state.dialSolved = true;
      state.dialValue = DIAL_SOLUTION[2];
      state.dialAngle = dialNumberToAngle(state.dialValue);
      state.dialTargetAngle = state.dialAngle;
      state.drawerUnlocked = true;
      state.drawerOpen = true;
      state.drawerAnim = 1;
      state.drawerLooted = true;
      state.inventory = ['key', 'note'];
      state.keypadInput = '158';
      state.activeModal = 'keypad';
      state.elapsedSeconds = 84;
      state.lastProgressTime = 74;
      state.moves = 16;
      state.lastProgressMoves = 14;
      state.toastText = 'Entering the 4-digit storm keypad code from the tide schedule.';
      state.toastTone = 'info';
      state.toastTimer = 10;
      return true;

    case 'clue':
      state.dialSolved = true;
      state.drawerUnlocked = true;
      state.drawerOpen = true;
      state.drawerAnim = 1;
      state.drawerLooted = true;
      state.inventory = ['key', 'note'];
      state.selectedItemId = 'note';
      state.activeModal = 'tideboard';
      state.elapsedSeconds = 76;
      state.lastProgressTime = 66;
      state.moves = 14;
      state.lastProgressMoves = 13;
      state.toastText = 'Comparing the Harbour Tide Schedule against the Lamplighter’s Note.';
      state.toastTone = 'info';
      state.toastTimer = 10;
      return true;

    case 'escape':
      state.dialSolved = true;
      state.keypadSolved = true;
      state.keyholeSolved = true;
      state.drawerUnlocked = true;
      state.drawerOpen = true;
      state.drawerAnim = 1;
      state.drawerLooted = true;
      state.inventory = ['key', 'note'];
      state.escaped = true;
      state.doorOpenAnim = 1;
      state.activeModal = 'win';
      state.elapsedSeconds = 112;
      state.moves = 21;
      state.hintsUsed = 0;
      state.toastText = 'All three locks yield! The storm door swings wide into breaking dawn.';
      state.toastTone = 'success';
      state.toastTimer = 10;
      return true;

    default:
      state.isShotMode = false;
      return false;
  }
}
