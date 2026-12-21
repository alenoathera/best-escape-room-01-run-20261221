/**
 * Puzzle state transitions, lock checks, inventory actions, and contextual hints.
 */

import { DIAL_SOLUTION, KEYPAD_SOLUTION } from './config.js';
import { isHintReady, markProgress, recordMove, setToast, triggerShake } from './state.js';

/** Converts a 1..12 dial stop into clockwise radians (12 at top = 0). */
export function dialNumberToAngle(num) {
  return ((num % 12) / 12) * Math.PI * 2;
}

/** Handles clicking a hotspot in the cabin room. */
export function interactWithHotspot(state, hotspotId, sound) {
  if (state.escaped) return;
  recordMove(state);

  switch (hotspotId) {
    case 'porthole':
      sound.playClick();
      state.activeModal = 'porthole';
      setToast(state, 'Cold sea spray lashes the porthole. Dawn is still hours off.', 'info');
      break;

    case 'clock':
      sound.playClick();
      state.activeModal = 'clock';
      setToast(state, 'The brass bulkhead clock has stopped dead.', 'info');
      break;

    case 'painting':
      sound.playClick();
      state.activeModal = 'painting';
      setToast(state, 'An oil painting of the lighthouse, framed with a brass plaque.', 'info');
      break;

    case 'tideboard':
      sound.playClick();
      state.activeModal = 'tideboard';
      setToast(state, 'The harbour tide board chalks tonight’s watch depths.', 'info');
      break;

    case 'drawer':
      handleDrawerClick(state, sound);
      break;

    case 'dial':
      sound.playClick();
      state.activeModal = 'dial';
      if (state.dialSolved) {
        setToast(state, 'Lock 1 (Rotating Brass Dial) is already disengaged.', 'success');
      } else {
        setToast(state, 'Turn the brass dial to each stop in order and press SET.', 'info');
      }
      break;

    case 'keypad':
      sound.playClick();
      state.activeModal = 'keypad';
      if (state.keypadSolved) {
        setToast(state, 'Lock 2 (Brass Keypad) is already disengaged.', 'success');
      } else {
        setToast(state, 'Enter the 4-digit storm keypad code.', 'info');
      }
      break;

    case 'keyhole':
      handleKeyholeClick(state, sound);
      break;

    default:
      break;
  }
}

function handleDrawerClick(state, sound) {
  if (!state.drawerUnlocked) {
    sound.playErrorBuzz();
    triggerShake(state, 5, 0.25);
    setToast(
      state,
      'Latched tight by the brass counterweight cable running to the door’s dial.',
      'warn',
    );
    return;
  }

  state.drawerOpen = true;
  if (!state.drawerLooted) {
    sound.playClick();
    state.activeModal = 'drawer';
    setToast(state, 'The drawer slid free! Inspect inside to take what the keeper left.', 'info');
  } else {
    sound.playClick();
    state.activeModal = 'drawer';
    setToast(state, 'The keeper’s drawer is empty now.', 'info');
  }
}

/** Collects the Brass Key and Lamplighter's Note from the unlocked drawer. */
export function collectDrawerItems(state, sound) {
  if (!state.drawerUnlocked || state.drawerLooted) return;
  recordMove(state);
  if (!state.inventory.includes('key')) state.inventory.push('key');
  if (!state.inventory.includes('note')) state.inventory.push('note');
  state.drawerLooted = true;
  state.selectedItemId = 'note';
  sound.playPickup();
  markProgress(state);
  setToast(
    state,
    "Collected Brass Key and Lamplighter's Note! Click the Note in your tray to read it.",
    'success',
    5.5,
  );
  state.activeModal = 'note';
}

/** Rotates the brass dial by delta (-1 or +1) or sets it directly to targetNum. */
export function rotateDial(state, delta, sound, targetNum = null) {
  if (state.dialSolved) return;
  recordMove(state);
  if (targetNum !== null) {
    state.dialValue = ((targetNum - 1 + 12) % 12) + 1;
  } else {
    state.dialValue = ((state.dialValue - 1 + delta + 12) % 12) + 1;
  }
  state.dialTargetAngle = dialNumberToAngle(state.dialValue);
  sound.playDialTick();
}

/** Latches the current dial position as the next stop in the 3-stop sequence. */
export function latchDialStop(state, sound) {
  if (state.dialSolved || state.dialEntries.length >= 3) return;
  recordMove(state);
  state.dialEntries.push(state.dialValue);
  sound.playClick();

  if (state.dialEntries.length < 3) {
    setToast(
      state,
      `Dial stop ${state.dialEntries.length}/3 set to ${state.dialValue}.`,
      'info',
      3.0,
    );
    return;
  }

  const matched = DIAL_SOLUTION.every((val, idx) => state.dialEntries[idx] === val);
  if (matched) {
    state.dialSolved = true;
    state.drawerUnlocked = true;
    state.drawerOpen = true;
    sound.playLatchClunk();
    markProgress(state);
    setToast(
      state,
      'Lock 1 released! The counterweight drops and pops open the desk drawer!',
      'success',
      6.0,
    );
    state.activeModal = null;
  } else {
    sound.playErrorBuzz();
    triggerShake(state, 9, 0.42);
    setToast(state, 'Wrong dial sequence — the brass tumblers snap back.', 'warn', 4.0);
    state.dialEntries = [];
  }
}

export function clearDialEntries(state, sound) {
  if (state.dialSolved) return;
  recordMove(state);
  state.dialEntries = [];
  sound.playClick();
  setToast(state, 'Dial stops cleared.', 'info', 2.5);
}

/** Appends a digit 0..9 to the keypad buffer. */
export function pressKeypadDigit(state, digit, sound) {
  if (state.keypadSolved || state.keypadInput.length >= 4) return;
  recordMove(state);
  state.keypadInput += String(digit);
  sound.playClick();

  if (state.keypadInput.length === 4) {
    submitKeypad(state, sound);
  }
}

export function clearKeypad(state, sound) {
  if (state.keypadSolved) return;
  recordMove(state);
  state.keypadInput = '';
  sound.playClick();
}

export function submitKeypad(state, sound) {
  if (state.keypadSolved) return;
  if (state.keypadInput.length < 4) {
    sound.playErrorBuzz();
    triggerShake(state, 6, 0.25);
    setToast(state, 'Enter all 4 digits before pressing OK.', 'warn', 3.0);
    return;
  }

  if (state.keypadInput === KEYPAD_SOLUTION) {
    state.keypadSolved = true;
    sound.playLatchClunk();
    markProgress(state);
    setToast(state, 'Lock 2 (Storm Keypad) disengaged!', 'success', 5.0);
    state.activeModal = null;
    checkEscapeVictory(state, sound);
  } else {
    sound.playErrorBuzz();
    triggerShake(state, 11, 0.45);
    setToast(state, `Code "${state.keypadInput}" rejected — red lamp flashes.`, 'warn', 4.0);
    state.keypadInput = '';
  }
}

function handleKeyholeClick(state, sound) {
  if (state.keyholeSolved) {
    sound.playClick();
    setToast(state, 'Lock 3 (Mortise Deadbolt) is already unlocked.', 'success');
    return;
  }

  if (!state.inventory.includes('key')) {
    sound.playErrorBuzz();
    triggerShake(state, 5, 0.25);
    setToast(state, 'A heavy brass mortise keyhole. You do not have the key yet.', 'warn');
    return;
  }

  if (state.selectedItemId !== 'key') {
    sound.playClick();
    state.selectedItemId = 'key';
    setToast(
      state,
      'Brass Key selected from inventory — click the keyhole again to turn it.',
      'info',
      4.5,
    );
    return;
  }

  state.keyholeSolved = true;
  state.selectedItemId = null;
  sound.playLatchClunk();
  markProgress(state);
  setToast(state, 'Lock 3 turned! The heavy mortise bolt slides clear.', 'success', 5.0);
  checkEscapeVictory(state, sound);
}

/** Handles clicking an inventory slot in the bottom bar. */
export function clickInventoryItem(state, itemId, sound) {
  if (!state.inventory.includes(itemId) || state.escaped) return;
  recordMove(state);
  sound.playClick();

  if (itemId === 'note') {
    state.selectedItemId = 'note';
    state.activeModal = 'note';
    setToast(state, "Reading the Lamplighter's Note.", 'info', 3.0);
    return;
  }

  if (state.selectedItemId === itemId) {
    state.selectedItemId = null;
    setToast(state, 'Deselected Brass Key.', 'info', 2.0);
  } else {
    state.selectedItemId = itemId;
    setToast(state, 'Brass Key ready — click the Door Keyhole to unlock Lock 3.', 'info', 4.0);
  }
}

/** Checks if all 3 door locks are solved and triggers the dawn escape sequence. */
export function checkEscapeVictory(state, sound) {
  if (state.dialSolved && state.keypadSolved && state.keyholeSolved && !state.escaped) {
    state.escaped = true;
    state.activeModal = 'win';
    sound.playVictory();
    setToast(
      state,
      'All three locks yield! The storm door swings wide into breaking dawn.',
      'success',
      8.0,
    );
  }
}

/** Computes a non-spoiling hint for the earliest unsolved step. */
export function requestHint(state, sound) {
  if (!isHintReady(state) || state.escaped) {
    sound.playClick();
    setToast(state, 'Keep inspecting the cabin — Hint unlocks after stalling.', 'info', 3.0);
    return;
  }

  state.hintsUsed += 1;
  state.hintVisible = true;
  sound.playHint();

  if (!state.dialSolved) {
    state.hintText =
      'Compare the Bulkhead Clock hands (Crimson, Long, Short) with the Painting plaque order to set the 3 stops on the Door Brass Dial.';
  } else if (!state.drawerLooted) {
    state.hintText =
      'The counterweight dropped! Click the open Keeper’s Desk Drawer to collect the Brass Key and Lamplighter’s Note.';
  } else if (!state.keypadSolved) {
    state.hintText =
      "Read the Lamplighter's Note in your inventory, then apply its rule to the Harbour Tide Board to get the 4-digit Keypad code.";
  } else if (!state.keyholeSolved) {
    state.hintText =
      'Select the Brass Key in your bottom inventory tray, then click the Door Mortise Keyhole (Lock 3).';
  }
  setToast(state, `Hint: ${state.hintText}`, 'info', 8.0);
}
