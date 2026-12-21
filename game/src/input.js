/**
 * Mouse, touch, and keyboard input handlers mapped to logical 1280x720 canvas coordinates.
 */

import { CANVAS_HEIGHT, CANVAS_WIDTH, HOTSPOTS } from './config.js';
import {
  clearDialEntries,
  clearKeypad,
  clickInventoryItem,
  collectDrawerItems,
  interactWithHotspot,
  latchDialStop,
  pressKeypadDigit,
  requestHint,
  rotateDial,
  submitKeypad,
} from './puzzles.js';
import { setToast } from './state.js';

function clientToLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

function hitTestRegion(state, x, y) {
  for (let i = state.uiRegions.length - 1; i >= 0; i--) {
    const r = state.uiRegions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return r;
    }
  }
  return null;
}

function hitTestHotspot(x, y) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i--) {
    const h = HOTSPOTS[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
      return h;
    }
  }
  return null;
}

function handleRegionAction(state, regionId, sound, onRestart) {
  if (regionId === 'hud:hint') {
    requestHint(state, sound);
    return;
  }
  if (regionId === 'hud:audio') {
    const next = !state.audioMuted;
    state.audioMuted = next;
    sound.setMuted(next);
    if (!next) sound.playClick();
    setToast(state, next ? 'Audio muted.' : 'Audio enabled.', 'info', 2.0);
    return;
  }
  if (regionId === 'hud:restart' || regionId === 'win:restart') {
    sound.playClick();
    onRestart();
    return;
  }

  if (regionId.startsWith('inv:')) {
    const itemId = regionId.slice(4);
    clickInventoryItem(state, itemId, sound);
    return;
  }

  if (regionId === 'modal:close' || regionId === 'modal:backdrop') {
    sound.playClick();
    state.activeModal = null;
    return;
  }

  if (regionId === 'drawer:collect') {
    collectDrawerItems(state, sound);
    return;
  }

  if (regionId === 'dial:left') {
    rotateDial(state, -1, sound);
    return;
  }
  if (regionId === 'dial:right') {
    rotateDial(state, 1, sound);
    return;
  }
  if (regionId === 'dial:set') {
    latchDialStop(state, sound);
    return;
  }
  if (regionId === 'dial:clear') {
    clearDialEntries(state, sound);
    return;
  }
  if (regionId.startsWith('dial:num:')) {
    const num = Number(regionId.slice('dial:num:'.length));
    rotateDial(state, 0, sound, num);
    return;
  }

  if (regionId.startsWith('keypad:')) {
    const key = regionId.slice('keypad:'.length);
    if (key === 'CLR') clearKeypad(state, sound);
    else if (key === 'OK') submitKeypad(state, sound);
    else pressKeypadDigit(state, key, sound);
  }
}

export function attachInputHandlers(canvas, getState, sound, onRestart) {
  function onPointerMove(e) {
    const state = getState();
    const { x, y } = clientToLogical(canvas, e.clientX, e.clientY);
    state.pointerX = x;
    state.pointerY = y;

    const region = hitTestRegion(state, x, y);
    if (region && region.id !== 'modal:body') {
      state.hoveredId = null;
      canvas.style.cursor = region.cursor || 'pointer';
      return;
    }

    if (!state.activeModal && !state.escaped) {
      const hs = hitTestHotspot(x, y);
      state.hoveredId = hs ? hs.id : null;
      canvas.style.cursor = hs ? 'pointer' : 'default';
    } else {
      state.hoveredId = null;
      canvas.style.cursor = 'default';
    }
  }

  function onPointerDown(e) {
    const state = getState();
    const { x, y } = clientToLogical(canvas, e.clientX, e.clientY);

    const region = hitTestRegion(state, x, y);
    if (region) {
      if (region.id !== 'modal:body') {
        handleRegionAction(state, region.id, sound, onRestart);
      }
      return;
    }

    if (!state.activeModal && !state.escaped) {
      const hs = hitTestHotspot(x, y);
      if (hs) {
        interactWithHotspot(state, hs.id, sound);
      }
    }
  }

  function onKeyDown(e) {
    const state = getState();

    if (e.key === 'Escape' && state.activeModal && state.activeModal !== 'win') {
      e.preventDefault();
      sound.playClick();
      state.activeModal = null;
      return;
    }

    if (e.key === 'r' || e.key === 'R') {
      if (state.escaped || e.shiftKey) {
        e.preventDefault();
        sound.playClick();
        onRestart();
        return;
      }
    }

    if (e.key === 'h' || e.key === 'H') {
      e.preventDefault();
      requestHint(state, sound);
      return;
    }

    // Modal-specific keyboard shortcuts
    if (state.activeModal === 'keypad') {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pressKeypadDigit(state, e.key, sound);
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        clearKeypad(state, sound);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        submitKeypad(state, sound);
        return;
      }
    }

    if (state.activeModal === 'dial') {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        rotateDial(state, -1, sound);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        rotateDial(state, 1, sound);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        latchDialStop(state, sound);
        return;
      }
    }

    if (state.activeModal === 'drawer' && !state.drawerLooted && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      collectDrawerItems(state, sound);
      return;
    }

    // Inventory quick select (1 / 2)
    if (!state.activeModal && !state.escaped && (e.key === '1' || e.key === '2')) {
      const idx = Number(e.key) - 1;
      const itemId = state.inventory[idx];
      if (itemId) {
        e.preventDefault();
        clickInventoryItem(state, itemId, sound);
      }
      return;
    }

    // Room hotspot focus cycling
    if (!state.activeModal && !state.escaped) {
      if (e.key === 'Tab' || e.key === 'ArrowRight') {
        e.preventDefault();
        state.focusIndex = (state.focusIndex + 1) % HOTSPOTS.length;
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        state.focusIndex = (state.focusIndex - 1 + HOTSPOTS.length) % HOTSPOTS.length;
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && state.focusIndex >= 0) {
        e.preventDefault();
        const hs = HOTSPOTS[state.focusIndex];
        if (hs) interactWithHotspot(state, hs.id, sound);
      }
    }
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('keydown', onKeyDown);
  };
}
