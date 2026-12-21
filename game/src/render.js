/**
 * Procedural 2D canvas renderer for "The Lamplighter's Last Shift".
 * Draws the lighthouse cabin, plain-sight clues, three-lock storm door,
 * bottom inventory tray, top HUD, hover highlights, and close-up modals.
 */

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CLOCK_HANDS,
  HOTSPOTS,
  HUD_HEIGHT,
  INVENTORY_HEIGHT,
  INVENTORY_Y,
  ITEMS,
  PALETTE,
  TIDE_ROWS,
} from './config.js';
import { dialNumberToAngle } from './puzzles.js';
import { hintStallProgress, isHintReady } from './state.js';

function addRegion(state, id, x, y, w, h, cursor = 'pointer', payload = null) {
  state.uiRegions.push({ id, x, y, w, h, cursor, payload });
}

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function formatClockTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function renderGame(ctx, state) {
  state.uiRegions = [];
  ctx.save();

  // Apply damped shake for wrong-code feedback
  if (state.shakeTimer > 0 && !state.activeModal) {
    const mag = state.shakeIntensity * (state.shakeTimer / 0.45);
    const sx = Math.sin(state.ambientTime * 58) * mag;
    ctx.translate(sx, 0);
  }

  drawRoomBackdrop(ctx, state);
  drawPorthole(ctx, state);
  drawBulkheadClock(ctx, state);
  drawPainting(ctx, state);
  drawTideBoard(ctx, state);
  drawCounterweightCable(ctx, state);
  drawDeskAndDrawer(ctx, state);
  drawStormDoor(ctx, state);
  drawHangingLanternGlow(ctx, state);

  drawHotspotHighlights(ctx, state);
  drawTopHud(ctx, state);
  drawInventoryBar(ctx, state);
  if (state.activeModal) {
    drawActiveModal(ctx, state);
    drawToastBanner(ctx, state);
  } else {
    drawToastBanner(ctx, state);
    if (state.hoveredId) {
      drawHoverTooltip(ctx, state);
    }
  }

  ctx.restore();
}

function drawRoomBackdrop(ctx, state) {
  // Deep teal cabin walls
  const wallGrad = ctx.createLinearGradient(0, HUD_HEIGHT, 0, INVENTORY_Y);
  wallGrad.addColorStop(0, PALETTE.wallDark);
  wallGrad.addColorStop(0.55, PALETTE.wallMid);
  wallGrad.addColorStop(1, '#0c1c23');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle vertical lighthouse plank seams & stonework texture
  ctx.strokeStyle = 'rgba(5, 14, 18, 0.5)';
  ctx.lineWidth = 2;
  for (let x = 64; x < CANVAS_WIDTH; x += 88) {
    ctx.beginPath();
    ctx.moveTo(x, HUD_HEIGHT);
    ctx.lineTo(x, 392);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
  ctx.lineWidth = 1;
  for (let y = 94; y < 380; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(990, y);
    ctx.stroke();
  }

  // Timber ceiling beam
  ctx.fillStyle = PALETTE.timberDark;
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, 26);
  ctx.fillStyle = PALETTE.timberMid;
  ctx.fillRect(0, HUD_HEIGHT + 22, CANVAS_WIDTH, 6);

  // Wainscoting along lower wall
  ctx.fillStyle = '#181412';
  ctx.fillRect(0, 392, CANVAS_WIDTH, 66);
  ctx.fillStyle = PALETTE.timberLight;
  ctx.fillRect(0, 390, CANVAS_WIDTH, 5);
  ctx.strokeStyle = '#0e0b09';
  ctx.lineWidth = 2;
  for (let x = 24; x < 980; x += 74) {
    ctx.strokeRect(x, 402, 58, 46);
  }

  // Timber floorboards with perspective lines
  const floorGrad = ctx.createLinearGradient(0, 458, 0, INVENTORY_Y);
  floorGrad.addColorStop(0, PALETTE.floorDark);
  floorGrad.addColorStop(1, PALETTE.floorLight);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 458, CANVAS_WIDTH, INVENTORY_Y - 458);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = 2;
  for (let y = 478; y < INVENTORY_Y; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }
  for (let i = -3; i <= 10; i++) {
    const topX = i * 130;
    const botX = (i - 4.5) * 195 + 640;
    ctx.beginPath();
    ctx.moveTo(topX, 458);
    ctx.lineTo(botX, INVENTORY_Y);
    ctx.stroke();
  }

  // Warm rug beneath the keeper's desk
  ctx.fillStyle = '#2b1e1c';
  drawRoundRect(ctx, 220, 524, 490, 74, 14);
  ctx.fill();
  ctx.strokeStyle = '#6f4b28';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Dawn light beam spilling across the floor once door opens
  if (state.doorOpenAnim > 0.02) {
    ctx.save();
    ctx.globalAlpha = state.doorOpenAnim * 0.72;
    const dawnBeam = ctx.createLinearGradient(1180, 260, 420, 620);
    dawnBeam.addColorStop(0, '#ffeaad');
    dawnBeam.addColorStop(0.45, 'rgba(246, 186, 94, 0.48)');
    dawnBeam.addColorStop(1, 'rgba(244, 178, 86, 0)');
    ctx.fillStyle = dawnBeam;
    ctx.beginPath();
    ctx.moveTo(1002, 134);
    ctx.lineTo(1200, 134);
    ctx.lineTo(1200, 598);
    ctx.lineTo(420, 626);
    ctx.lineTo(700, 458);
    ctx.lineTo(1002, 458);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawPorthole(ctx, state) {
  const cx = 174;
  const cy = 202;
  const r = 68;

  // Outer brass ring
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Rivets around brass frame
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sky / Sea inside porthole
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  const skyGrad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  if (state.escaped) {
    skyGrad.addColorStop(0, '#4f7a8a');
    skyGrad.addColorStop(0.65, '#f2a85a');
    skyGrad.addColorStop(1, '#1d4454');
  } else {
    skyGrad.addColorStop(0, '#07141d');
    skyGrad.addColorStop(0.65, '#133140');
    skyGrad.addColorStop(1, '#081b24');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Moon or dawn sun + sweeping lighthouse beam
  ctx.fillStyle = state.escaped ? '#ffe5a3' : '#c6e5e8';
  ctx.beginPath();
  ctx.arc(cx + 26, cy - 22, 11, 0, Math.PI * 2);
  ctx.fill();

  const sweepX = cx + Math.sin(state.ambientTime * 0.7) * 55;
  const beam = ctx.createLinearGradient(cx - 40, cy - 50, sweepX, cy + 25);
  beam.addColorStop(0, 'rgba(255, 214, 130, 0.28)');
  beam.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx - 50, cy - 30);
  ctx.lineTo(sweepX + 26, cy + 25);
  ctx.lineTo(sweepX - 26, cy + 25);
  ctx.closePath();
  ctx.fill();

  // Horizon waves
  ctx.fillStyle = '#09222d';
  ctx.fillRect(cx - r, cy + 18, r * 2, r);
  ctx.strokeStyle = state.escaped ? '#f3bd75' : '#4a8594';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = cx - r; x <= cx + r; x += 8) {
    const wy = cy + 18 + Math.sin(x * 0.14 + state.ambientTime * 2) * 2.5;
    if (x === cx - r) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();

  // Glass sheen
  ctx.strokeStyle = 'rgba(220, 245, 250, 0.18)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 10, Math.PI * 1.1, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}

function drawBulkheadClock(ctx, state) {
  const cx = 385;
  const cy = 184;
  const r = 58;

  // Brass housing
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Aged cream dial face
  ctx.fillStyle = '#dfd0af';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Hour ticks & key numerals
  ctx.fillStyle = '#241a10';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
    const tx = cx + Math.cos(a) * (r - 12);
    const ty = cy + Math.sin(a) * (r - 12);
    ctx.fillText(String(n), tx, ty);
  }

  drawClockHand(ctx, cx, cy, CLOCK_HANDS.shortHour, 28, 5, '#2b1e12');
  drawClockHand(ctx, cx, cy, CLOCK_HANDS.longMinute, 42, 3.5, '#193540');
  drawClockHand(ctx, cx, cy, CLOCK_HANDS.crimsonSecond, 46, 2, PALETTE.crimson);

  // Center pin
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawClockHand(ctx, cx, cy, twelvePos, length, width, color) {
  const angle = (twelvePos / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
  ctx.stroke();
  ctx.restore();
}

function drawPainting(ctx, _state) {
  const x = 498;
  const y = 114;
  const w = 202;
  const h = 144;

  // Heavy gilt timber frame
  ctx.fillStyle = '#3b2818';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);

  // Canvas sky & sea
  const px = x + 12;
  const py = y + 12;
  const pw = w - 24;
  const ph = h - 34;
  const sky = ctx.createLinearGradient(px, py, px, py + ph);
  sky.addColorStop(0, '#102430');
  sky.addColorStop(0.7, '#285261');
  sky.addColorStop(1, '#12262e');
  ctx.fillStyle = sky;
  ctx.fillRect(px, py, pw, ph);

  // Painted lighthouse silhouette & three colored beacons
  ctx.fillStyle = '#0c181e';
  ctx.beginPath();
  ctx.moveTo(px + 78, py + ph);
  ctx.lineTo(px + 84, py + 34);
  ctx.lineTo(px + 96, py + 34);
  ctx.lineTo(px + 102, py + ph);
  ctx.closePath();
  ctx.fill();

  // Three beacon flares (Crimson, Long Silver, Short Brass)
  const beacons = [
    { bx: px + 44, by: py + 40, r: 6, col: PALETTE.crimsonBright },
    { bx: px + 90, by: py + 26, r: 8, col: '#b8dce0' },
    { bx: px + 138, by: py + 44, r: 7, col: PALETTE.amberBright },
  ];
  for (const b of beacons) {
    ctx.fillStyle = b.col;
    ctx.beginPath();
    ctx.arc(b.bx, b.by, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Engraved brass plaque along bottom frame
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(x + 34, y + h - 18, w - 68, 13);
  ctx.fillStyle = '#1f160b';
  ctx.font = 'bold 9px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('THREE BEACONS', x + w / 2, y + h - 11);
}

function drawTideBoard(ctx, _state) {
  const x = 748;
  const y = 120;
  const w = 210;
  const h = 216;

  // Wooden board frame
  ctx.fillStyle = PALETTE.timberMid;
  drawRoundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Slate chalkboard surface
  ctx.fillStyle = PALETTE.chalkSlate;
  ctx.fillRect(x + 10, y + 10, w - 20, h - 20);

  ctx.fillStyle = PALETTE.chalkAmber;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOUR TIDE', x + w / 2, y + 30);

  ctx.strokeStyle = 'rgba(220, 232, 230, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + 40);
  ctx.lineTo(x + w - 20, y + 40);
  ctx.stroke();

  ctx.font = '12px monospace';
  TIDE_ROWS.forEach((row, idx) => {
    const ry = y + 64 + idx * 30;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.chalkWhite;
    ctx.fillText(`${row.time} ${row.phase}`, x + 20, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.amberBright;
    ctx.fillText(`${row.feet}ft`, x + 150, ry);

    ctx.fillStyle = row.lit ? PALETTE.emeraldBright : '#6c7a7c';
    ctx.fillText(row.lit ? 'LIT' : 'OUT', x + 190, ry);
  });
}

function drawCounterweightCable(ctx, state) {
  // Visible brass pulley wire linking Door Dial Lock 1 to Desk Drawer
  ctx.save();
  ctx.strokeStyle = state.drawerUnlocked ? '#6e8c76' : PALETTE.brassMid;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(1036, 246);
  ctx.lineTo(975, 246);
  ctx.lineTo(975, 434);
  ctx.lineTo(604, 434);
  ctx.stroke();

  // Counterweight brass cylinder on wall beside door
  const weightY = state.drawerUnlocked ? 368 : 276;
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(967, weightY, 16, 36);
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(967, weightY, 16, 36);
  ctx.restore();
}

function drawDeskAndDrawer(ctx, state) {
  const x = 310;
  const y = 396;
  const w = 310;

  // Desk legs
  ctx.fillStyle = PALETTE.timberDark;
  ctx.fillRect(x + 18, y + 18, 22, 164);
  ctx.fillRect(x + w - 40, y + 18, 22, 164);

  // Desk tabletop
  ctx.fillStyle = PALETTE.timberLight;
  ctx.fillRect(x - 10, y, w + 20, 22);
  ctx.strokeStyle = '#18100a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 10, y, w + 20, 22);

  // Desk body & drawer housing
  ctx.fillStyle = PALETTE.timberMid;
  ctx.fillRect(x + 14, y + 22, w - 28, 128);
  ctx.strokeRect(x + 14, y + 22, w - 28, 128);

  // Desk items on top: open logbook inkwell & brass oil lamp
  drawDeskCandleLamp(ctx, x + 46, y - 34, state.ambientTime);
  ctx.fillStyle = '#d4c39e';
  ctx.fillRect(x + 128, y - 8, 92, 8);

  // Sliding drawer (slides slightly downward/outward when open)
  const slideOffset = state.drawerAnim * 26;
  const dx = x + 36;
  const dy = y + 36 + slideOffset;
  const dw = w - 72;
  const dh = 76;

  if (state.drawerAnim > 0.05) {
    // Dark drawer recess behind pulled drawer
    ctx.fillStyle = '#0f0b09';
    ctx.fillRect(dx, y + 36, dw, 76);

    // Visible items inside pulled drawer if not looted yet
    if (!state.drawerLooted) {
      ctx.fillStyle = PALETTE.parchment;
      ctx.fillRect(dx + 28, y + 44, 62, 18);
      ctx.fillStyle = PALETTE.brassBright;
      ctx.beginPath();
      ctx.arc(dx + 148, y + 52, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(dx + 154, y + 50, 22, 4);
    }
  }

  ctx.fillStyle = '#3d2a1e';
  ctx.fillRect(dx, dy, dw, dh);
  ctx.strokeStyle = state.drawerUnlocked ? PALETTE.emeraldBright : PALETTE.brassMid;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(dx, dy, dw, dh);

  // Drawer brass pull handle & status tag
  ctx.fillStyle = PALETTE.brassBright;
  drawRoundRect(ctx, dx + dw / 2 - 26, dy + 28, 52, 12, 4);
  ctx.fill();

  ctx.fillStyle = state.drawerUnlocked ? PALETTE.emeraldBright : PALETTE.amberGlow;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  const statusStr = state.drawerLooted
    ? 'EMPTY'
    : state.drawerUnlocked
      ? 'OPEN — INSPECT'
      : 'CABLE LOCKED';
  ctx.fillText(statusStr, dx + dw / 2, dy + 60);
}

function drawDeskCandleLamp(ctx, x, y, t) {
  const flicker = Math.sin(t * 9) * 1.5;
  // Brass base
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(x - 12, y + 26, 24, 8);
  ctx.fillRect(x - 4, y + 8, 8, 20);
  // Warm glow halo
  const glow = ctx.createRadialGradient(x, y + 2, 2, x, y + 2, 75 + flicker * 3);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
  glow.addColorStop(1, 'rgba(255, 168, 76, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y + 2, 78, 0, Math.PI * 2);
  ctx.fill();
  // Flame
  ctx.fillStyle = '#ffe59c';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 4, 8 + flicker * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawStormDoor(ctx, state) {
  const dx = 1002;
  const dy = 132;
  const dw = 198;
  const dh = 466;

  // Door frame
  ctx.fillStyle = PALETTE.timberDark;
  ctx.fillRect(dx - 14, dy - 14, dw + 28, dh + 14);
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(dx - 14, dy - 14, dw + 28, dh + 14);

  // Dawn sea vista revealed behind door when escaped
  if (state.doorOpenAnim > 0.02) {
    const sky = ctx.createLinearGradient(dx, dy, dx, dy + dh);
    sky.addColorStop(0, '#5a8396');
    sky.addColorStop(0.55, '#f6b364');
    sky.addColorStop(0.75, '#ffd98c');
    sky.addColorStop(1, '#265363');
    ctx.fillStyle = sky;
    ctx.fillRect(dx, dy, dw, dh);

    // Calm dawn horizon water
    ctx.fillStyle = '#1b4757';
    ctx.fillRect(dx, dy + dh * 0.68, dw, dh * 0.32);

    // Rising sun reflection
    ctx.fillStyle = 'rgba(255, 224, 148, 0.75)';
    ctx.beginPath();
    ctx.arc(dx + dw * 0.55, dy + dh * 0.62, 28, Math.PI, 0);
    ctx.fill();
  }

  // Swinging heavy oak storm door leaf
  const scaleX = Math.max(0.14, 1 - state.doorOpenAnim * 0.86);
  ctx.save();
  ctx.translate(dx + dw, dy);
  ctx.scale(scaleX, 1);
  ctx.translate(-(dx + dw), -dy);

  ctx.fillStyle = '#2d2017';
  ctx.fillRect(dx, dy, dw, dh);
  ctx.strokeStyle = '#160f0a';
  ctx.lineWidth = 3;
  ctx.strokeRect(dx + 8, dy + 8, dw - 16, dh - 16);

  // Iron hinge straps
  ctx.fillStyle = '#1f282c';
  ctx.fillRect(dx + dw - 34, dy + 42, 34, 16);
  ctx.fillRect(dx + dw - 34, dy + dh - 78, 34, 16);

  // Lock 1: Rotating Brass Dial
  drawDoorDial(ctx, state, dx + 90, dy + 116);
  // Lock 2: Brass Keypad
  drawDoorKeypad(ctx, state, dx + 44, dy + 206);
  // Lock 3: Brass Mortise Keyhole
  drawDoorKeyhole(ctx, state, dx + 90, dy + 386);

  ctx.restore();
}

function drawDoorDial(ctx, state, cx, cy) {
  ctx.fillStyle = '#1b262b';
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = state.dialSolved ? PALETTE.emeraldBright : PALETTE.brassBright;
  ctx.lineWidth = 3;
  ctx.stroke();

  // 12 outer tick notches around bezel
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = 'rgba(224, 180, 88, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38);
    ctx.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
    ctx.stroke();
  }

  // Rotating dial disc
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.dialAngle);
  ctx.fillStyle = PALETTE.brassMid;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Pointer notch
  ctx.fillStyle = '#1a120a';
  ctx.fillRect(-3, -32, 6, 14);
  ctx.restore();

  // Center boss
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();

  // Status LED dot
  ctx.fillStyle = state.dialSolved ? PALETTE.emeraldBright : PALETTE.crimsonBright;
  ctx.beginPath();
  ctx.arc(cx + 50, cy - 36, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawDoorKeypad(ctx, state, x, y) {
  const w = 92;
  const h = 118;
  ctx.fillStyle = '#182429';
  drawRoundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = state.keypadSolved ? PALETTE.emeraldBright : PALETTE.brassMid;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Mini screen
  ctx.fillStyle = '#091114';
  ctx.fillRect(x + 10, y + 10, w - 20, 22);
  ctx.fillStyle = state.keypadSolved ? PALETTE.emeraldBright : PALETTE.amberBright;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.keypadSolved ? 'OPEN' : state.keypadInput.padEnd(4, '-'), x + w / 2, y + 25);

  // 3x4 keypad grid
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = PALETTE.brassDark;
      ctx.fillRect(x + 12 + c * 24, y + 40 + r * 18, 18, 13);
    }
  }

  ctx.fillStyle = state.keypadSolved ? PALETTE.emeraldBright : PALETTE.crimsonBright;
  ctx.beginPath();
  ctx.arc(x + w + 8, y + 12, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawDoorKeyhole(ctx, state, cx, cy) {
  ctx.fillStyle = PALETTE.brassDark;
  drawRoundRect(ctx, cx - 22, cy - 28, 44, 56, 10);
  ctx.fill();
  ctx.strokeStyle = state.keyholeSolved ? PALETTE.emeraldBright : PALETTE.brassBright;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Classic warded keyhole cutout
  ctx.fillStyle = '#080c0e';
  ctx.beginPath();
  ctx.arc(cx, cy - 7, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 2);
  ctx.lineTo(cx + 5, cy - 2);
  ctx.lineTo(cx + 7, cy + 16);
  ctx.lineTo(cx - 7, cy + 16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = state.keyholeSolved ? PALETTE.emeraldBright : PALETTE.crimsonBright;
  ctx.beginPath();
  ctx.arc(cx + 34, cy - 18, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawHangingLanternGlow(ctx, state) {
  const lx = 264;
  const ly = 86;
  // Lantern chain from ceiling beam
  ctx.strokeStyle = '#3a2b1d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lx, HUD_HEIGHT + 24);
  ctx.lineTo(lx, ly);
  ctx.stroke();

  // Brass top cap & bail ring
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.moveTo(lx - 18, ly + 8);
  ctx.lineTo(lx + 18, ly + 8);
  ctx.lineTo(lx + 9, ly);
  ctx.lineTo(lx - 9, ly);
  ctx.closePath();
  ctx.fill();

  // Lantern glass cage & bottom base
  ctx.fillStyle = 'rgba(255, 212, 130, 0.25)';
  ctx.fillRect(lx - 12, ly + 8, 24, 26);
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 2;
  ctx.strokeRect(lx - 12, ly + 8, 24, 26);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(lx - 15, ly + 34, 30, 6);

  // Inner warm wick flame
  ctx.fillStyle = PALETTE.amberBright;
  ctx.beginPath();
  ctx.ellipse(lx, ly + 22, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const pulse = Math.sin(state.ambientTime * 4.5) * 8;
  const glow = ctx.createRadialGradient(lx, ly + 20, 6, lx, ly + 20, 260 + pulse);
  glow.addColorStop(0, 'rgba(255, 206, 118, 0.26)');
  glow.addColorStop(1, 'rgba(255, 168, 76, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly + 20, 270, 0, Math.PI * 2);
  ctx.fill();
}

function drawHotspotHighlights(ctx, state) {
  if (state.activeModal || state.escaped) return;
  const focused = state.focusIndex >= 0 ? HOTSPOTS[state.focusIndex]?.id : null;
  const activeId = state.hoveredId || focused;
  if (!activeId) return;

  const hs = HOTSPOTS.find((h) => h.id === activeId);
  if (!hs) return;

  ctx.save();
  ctx.strokeStyle = PALETTE.amberBright;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 5]);
  drawRoundRect(ctx, hs.x, hs.y, hs.w, hs.h, 8);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 213, 132, 0.08)';
  ctx.fill();
  ctx.restore();
}

function drawHoverTooltip(ctx, state) {
  const hs = HOTSPOTS.find((h) => h.id === state.hoveredId);
  if (!hs) return;

  ctx.save();
  ctx.font = 'bold 13px sans-serif';
  const tw = ctx.measureText(hs.label).width + 24;
  const tx = Math.min(CANVAS_WIDTH - tw - 12, Math.max(12, state.pointerX - tw / 2));
  const ty = Math.max(HUD_HEIGHT + 8, state.pointerY - 38);

  ctx.fillStyle = 'rgba(8, 19, 24, 0.92)';
  drawRoundRect(ctx, tx, ty, tw, 28, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = PALETTE.amberBright;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hs.label, tx + tw / 2, ty + 14);
  ctx.restore();
}

function drawTopHud(ctx, state) {
  ctx.fillStyle = 'rgba(6, 15, 20, 0.92)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, HUD_HEIGHT);
  ctx.lineTo(CANVAS_WIDTH, HUD_HEIGHT);
  ctx.stroke();

  // Title
  ctx.fillStyle = PALETTE.amberBright;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText("THE LAMPLIGHTER'S LAST SHIFT", 20, 24);

  // Lock status pills
  const locks = [
    { label: 'DIAL', done: state.dialSolved, x: 350 },
    { label: 'KEYPAD', done: state.keypadSolved, x: 432 },
    { label: 'KEYHOLE', done: state.keyholeSolved, x: 526 },
  ];
  for (const lk of locks) {
    ctx.fillStyle = lk.done ? 'rgba(78, 168, 120, 0.25)' : 'rgba(201, 67, 56, 0.2)';
    drawRoundRect(ctx, lk.x, 11, 74, 26, 5);
    ctx.fill();
    ctx.strokeStyle = lk.done ? PALETTE.emeraldBright : PALETTE.crimsonBright;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = lk.done ? PALETTE.emeraldBright : '#f2b8b2';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${lk.label} ${lk.done ? '✓' : '✕'}`, lk.x + 37, 24);
  }

  // Timer & Moves
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`TIME ${formatClockTime(state.elapsedSeconds)}`, 645, 24);
  ctx.fillText(`MOVES ${state.moves}`, 765, 24);

  // Hint Button (unlocks after stall)
  const ready = isHintReady(state);
  const progress = hintStallProgress(state);
  const hx = 885;
  ctx.fillStyle = ready ? 'rgba(242, 166, 73, 0.22)' : 'rgba(255, 255, 255, 0.05)';
  drawRoundRect(ctx, hx, 9, 124, 30, 6);
  ctx.fill();
  ctx.strokeStyle = ready ? PALETTE.amberBright : '#3a5159';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (!ready && !state.escaped) {
    ctx.fillStyle = 'rgba(242, 166, 73, 0.22)';
    ctx.fillRect(hx + 2, 34, 120 * progress, 3);
  }
  ctx.fillStyle = ready ? PALETTE.amberBright : PALETTE.textMuted;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(ready ? 'HINT READY' : 'HINT LOCKED', hx + 62, 24);
  addRegion(state, 'hud:hint', hx, 9, 124, 30);

  // Audio Toggle
  const ax = 1024;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  drawRoundRect(ctx, ax, 9, 112, 30, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.stroke();
  ctx.fillStyle = PALETTE.textLight;
  ctx.fillText(state.audioMuted ? 'AUDIO: OFF' : 'AUDIO: ON', ax + 56, 24);
  addRegion(state, 'hud:audio', ax, 9, 112, 30);

  // Restart Button
  const rx = 1150;
  ctx.fillStyle = 'rgba(201, 67, 56, 0.16)';
  drawRoundRect(ctx, rx, 9, 110, 30, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.crimson;
  ctx.stroke();
  ctx.fillStyle = '#f5ccc7';
  ctx.fillText('RESTART', rx + 55, 24);
  addRegion(state, 'hud:restart', rx, 9, 110, 30);
}

function drawInventoryBar(ctx, state) {
  ctx.fillStyle = 'rgba(7, 16, 21, 0.96)';
  ctx.fillRect(0, INVENTORY_Y, CANVAS_WIDTH, INVENTORY_HEIGHT);
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, INVENTORY_Y);
  ctx.lineTo(CANVAS_WIDTH, INVENTORY_Y);
  ctx.stroke();

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', 22, INVENTORY_Y + 26);
  ctx.font = '11px sans-serif';
  ctx.fillText('Click item to select or read', 22, INVENTORY_Y + 46);

  const slotX0 = 220;
  const slotW = 212;
  const slotH = 66;
  const slotY = INVENTORY_Y + 14;

  for (let i = 0; i < 4; i++) {
    const sx = slotX0 + i * (slotW + 16);
    const itemId = state.inventory[i];
    const selected = itemId && state.selectedItemId === itemId;

    ctx.fillStyle = selected ? 'rgba(242, 166, 73, 0.18)' : 'rgba(19, 41, 50, 0.72)';
    drawRoundRect(ctx, sx, slotY, slotW, slotH, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.amberBright : PALETTE.brassDark;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();

    if (itemId) {
      const meta = ITEMS[itemId];
      drawInventoryItemIcon(ctx, itemId, sx + 32, slotY + 33);
      ctx.fillStyle = selected ? PALETTE.amberBright : PALETTE.textLight;
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(meta.name, sx + 62, slotY + 26);
      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = '11px sans-serif';
      ctx.fillText(itemId === 'note' ? 'Click to read log' : selected ? 'Selected — click keyhole' : 'Click to equip key', sx + 62, slotY + 45);
      addRegion(state, `inv:${itemId}`, sx, slotY, slotW, slotH);
    } else {
      ctx.fillStyle = 'rgba(147, 171, 168, 0.25)';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('— EMPTY SLOT —', sx + slotW / 2, slotY + 37);
    }
  }
}

function drawInventoryItemIcon(ctx, itemId, cx, cy) {
  if (itemId === 'key') {
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx - 10, cy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 1, cy);
    ctx.lineTo(cx + 18, cy);
    ctx.lineTo(cx + 18, cy + 7);
    ctx.moveTo(cx + 11, cy);
    ctx.lineTo(cx + 11, cy + 6);
    ctx.stroke();
  } else if (itemId === 'note') {
    ctx.fillStyle = PALETTE.parchment;
    ctx.fillRect(cx - 14, cy - 17, 28, 34);
    ctx.strokeStyle = '#6f5534';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 14, cy - 17, 28, 34);
    ctx.strokeStyle = PALETTE.parchmentInk;
    for (let i = -9; i <= 9; i += 6) {
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy + i);
      ctx.lineTo(cx + 9, cy + i);
      ctx.stroke();
    }
  }
}

function drawToastBanner(ctx, state) {
  if (state.toastTimer <= 0 && !state.toastText) return;
  if (state.activeModal && state.activeModal !== 'win' && state.toastTimer <= 0) return;

  const y = INVENTORY_Y - 36;
  ctx.save();
  ctx.fillStyle = 'rgba(7, 17, 22, 0.88)';
  ctx.fillRect(0, y, CANVAS_WIDTH, 36);
  ctx.fillStyle =
    state.toastTone === 'success'
      ? PALETTE.emeraldBright
      : state.toastTone === 'warn'
        ? PALETTE.crimsonBright
        : PALETTE.amberBright;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.toastText, CANVAS_WIDTH / 2, y + 18);
  ctx.restore();
}

function drawActiveModal(ctx, state) {
  // Dim backdrop
  ctx.fillStyle = 'rgba(4, 10, 14, 0.72)';
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_WIDTH, INVENTORY_Y - HUD_HEIGHT);
  addRegion(state, 'modal:backdrop', 0, HUD_HEIGHT, CANVAS_WIDTH, INVENTORY_Y - HUD_HEIGHT, 'default');

  const mw = state.activeModal === 'win' ? 580 : 540;
  const mh = state.activeModal === 'win' ? 370 : 430;
  const mx = state.activeModal === 'win' ? 210 : (CANVAS_WIDTH - mw) / 2;
  const my = HUD_HEIGHT + (INVENTORY_Y - HUD_HEIGHT - mh) / 2;

  ctx.save();
  if (state.shakeTimer > 0) {
    const mag = state.shakeIntensity * (state.shakeTimer / 0.45);
    ctx.translate(Math.sin(state.ambientTime * 58) * mag, 0);
  }

  ctx.fillStyle = PALETTE.panelBg;
  drawRoundRect(ctx, mx, my, mw, mh, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Catch clicks inside modal body so backdrop doesn't close it
  addRegion(state, 'modal:body', mx, my, mw, mh, 'default');

  // Close button (except win panel has Play Again button)
  if (state.activeModal !== 'win') {
    const cx = mx + mw - 42;
    const cy = my + 14;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    drawRoundRect(ctx, cx, cy, 28, 28, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassMid;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', cx + 14, cy + 14);
    addRegion(state, 'modal:close', cx, cy, 28, 28);
  }

  switch (state.activeModal) {
    case 'clock':
      drawClockModal(ctx, mx, my, mw, mh);
      break;
    case 'painting':
      drawPaintingModal(ctx, mx, my, mw, mh);
      break;
    case 'tideboard':
      drawTideBoardModal(ctx, mx, my, mw, mh);
      break;
    case 'drawer':
      drawDrawerModal(ctx, state, mx, my, mw, mh);
      break;
    case 'note':
      drawNoteModal(ctx, mx, my, mw, mh);
      break;
    case 'dial':
      drawDialModal(ctx, state, mx, my, mw, mh);
      break;
    case 'keypad':
      drawKeypadModal(ctx, state, mx, my, mw, mh);
      break;
    case 'porthole':
      drawPortholeModal(ctx, state, mx, my, mw, mh);
      break;
    case 'win':
      drawWinModal(ctx, state, mx, my, mw, mh);
      break;
    default:
      break;
  }

  ctx.restore();
}

function drawModalHeader(ctx, title, mx, my, mw) {
  ctx.fillStyle = PALETTE.amberBright;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, mx + mw / 2, my + 30);
  ctx.strokeStyle = 'rgba(176, 131, 52, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mx + 24, my + 52);
  ctx.lineTo(mx + mw - 24, my + 52);
  ctx.stroke();
}

function drawClockModal(ctx, mx, my, mw, mh) {
  drawModalHeader(ctx, 'BULKHEAD CLOCK', mx, my, mw);
  const cx = mx + mw / 2;
  const cy = my + 195;
  const r = 112;

  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#e8d8b5';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#241a10';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(n), cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22));
  }

  drawClockHand(ctx, cx, cy, CLOCK_HANDS.shortHour, 56, 8, '#2b1e12');
  drawClockHand(ctx, cx, cy, CLOCK_HANDS.longMinute, 80, 5, '#193540');
  drawClockHand(ctx, cx, cy, CLOCK_HANDS.crimsonSecond, 88, 3, PALETTE.crimson);

  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '14px sans-serif';
  ctx.fillText('Three stopped hands: Short Hour (4) · Long Hand (9) · Crimson Needle (2)', cx, my + mh - 50);
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '13px sans-serif';
  ctx.fillText('Check the painting beside the clock for the keeper’s turn order.', cx, my + mh - 26);
}

function drawPaintingModal(ctx, mx, my, mw, mh) {
  drawModalHeader(ctx, '"THE THREE BEACONS"', mx, my, mw);
  const px = mx + 60;
  const py = my + 72;
  const pw = mw - 120;
  const ph = 210;

  ctx.fillStyle = '#102430';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 4;
  ctx.strokeRect(px, py, pw, ph);

  // Lighthouse tower + beacons
  ctx.fillStyle = '#09141a';
  ctx.beginPath();
  ctx.moveTo(px + 185, py + ph);
  ctx.lineTo(px + 196, py + 58);
  ctx.lineTo(px + 224, py + 58);
  ctx.lineTo(px + 235, py + ph);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.crimsonBright;
  ctx.beginPath();
  ctx.arc(px + 92, py + 76, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8e9ed';
  ctx.beginPath();
  ctx.arc(px + 210, py + 44, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.amberBright;
  ctx.beginPath();
  ctx.arc(px + 328, py + 84, 14, 0, Math.PI * 2);
  ctx.fill();

  // Brass plaque
  ctx.fillStyle = PALETTE.brassMid;
  drawRoundRect(ctx, mx + 44, my + 298, mw - 88, 92, 6);
  ctx.fill();
  ctx.fillStyle = '#1c1208';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ENGRAVED PLAQUE:', mx + mw / 2, my + 324);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('"Crimson Needle first,', mx + mw / 2, my + 349);
  ctx.fillText('Long Hand second, Short Hand last."', mx + mw / 2, my + 372);
}

function drawTideBoardModal(ctx, mx, my, mw, mh) {
  drawModalHeader(ctx, 'HARBOUR TIDE SCHEDULE', mx, my, mw);
  const bx = mx + 48;
  const by = my + 72;
  const bw = mw - 96;
  const bh = 285;

  ctx.fillStyle = PALETTE.chalkSlate;
  drawRoundRect(ctx, bx, by, bw, bh, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = PALETTE.chalkAmber;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('WATCH', bx + 28, by + 34);
  ctx.fillText('PHASE', bx + 114, by + 34);
  ctx.fillText('FEET', bx + 236, by + 34);
  ctx.fillText('LAMP', bx + 336, by + 34);

  ctx.strokeStyle = 'rgba(220, 232, 230, 0.3)';
  ctx.beginPath();
  ctx.moveTo(bx + 24, by + 48);
  ctx.lineTo(bx + bw - 24, by + 48);
  ctx.stroke();

  ctx.font = 'bold 17px monospace';
  TIDE_ROWS.forEach((row, idx) => {
    const ry = by + 84 + idx * 42;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.chalkWhite;
    ctx.fillText(row.time, bx + 28, ry);
    ctx.fillText(row.phase, bx + 114, ry);
    ctx.fillStyle = PALETTE.amberBright;
    ctx.fillText(`${row.feet} ft`, bx + 236, ry);
    ctx.fillStyle = row.lit ? PALETTE.emeraldBright : '#79898b';
    ctx.fillText(row.lit ? '[LIT]' : '[OUT]', bx + 336, ry);
  });

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Chalked before the gale. Pair with the keeper’s log for the keypad code.', mx + mw / 2, my + mh - 28);
}

function drawDrawerModal(ctx, state, mx, my, mw, mh) {
  drawModalHeader(ctx, "KEEPER'S DESK DRAWER", mx, my, mw);
  const cx = mx + mw / 2;

  ctx.fillStyle = '#21160f';
  drawRoundRect(ctx, mx + 54, my + 74, mw - 108, 220, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (!state.drawerLooted) {
    // Draw key & folded note resting inside drawer
    drawInventoryItemIcon(ctx, 'key', cx - 80, my + 168);
    drawInventoryItemIcon(ctx, 'note', cx + 80, my + 168);
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Brass Key', cx - 80, my + 216);
    ctx.fillText("Lamplighter's Note", cx + 80, my + 216);

    const bx = cx - 120;
    const by = my + 322;
    ctx.fillStyle = PALETTE.brassMid;
    drawRoundRect(ctx, bx, by, 240, 48, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.amberBright;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#181008';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('COLLECT BOTH ITEMS', cx, by + 24);
    addRegion(state, 'drawer:collect', bx, by, 240, 48);
  } else {
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Only cedar shavings remain inside the drawer.', cx, my + 184);
  }
}

function drawNoteModal(ctx, mx, my, mw, mh) {
  drawModalHeader(ctx, "LAMPLIGHTER'S SHIFT NOTE", mx, my, mw);
  const px = mx + 52;
  const py = my + 74;
  const pw = mw - 104;
  const ph = 310;

  ctx.fillStyle = PALETTE.parchment;
  drawRoundRect(ctx, px, py, pw, ph, 6);
  ctx.fill();
  ctx.strokeStyle = '#735837';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('Relief Keeper — Final Watch Note', px + 26, py + 42);

  ctx.font = '15px Georgia, serif';
  const lines = [
    'The gale severed the outer lamp lines, so I bolted',
    'the storm door before climbing down for spares.',
    '',
    'If the brass keypad will not yield:',
    '  • Read ONLY the watches marked [LIT] on the',
    '    Harbour Tide Board.',
    '  • Enter their FEET digits from BOTTOM to TOP.',
    '',
    'Do not forget the brass key for the lower mortise.',
  ];
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, px + 26, py + 84 + idx * 24);
  });
}

function drawDialModal(ctx, state, mx, my, mw, mh) {
  drawModalHeader(ctx, 'LOCK 1: ROTATING BRASS DIAL', mx, my, mw);
  const cx = mx + mw / 2;
  const cy = my + 194;
  const r = 104;

  // Dial stop progress slots
  for (let i = 0; i < 3; i++) {
    const sx = cx - 96 + i * 72;
    const sy = my + 62;
    ctx.fillStyle = '#0e1d24';
    drawRoundRect(ctx, sx, sy, 52, 30, 5);
    ctx.fill();
    ctx.strokeStyle = state.dialSolved ? PALETTE.emeraldBright : PALETTE.brassMid;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = state.dialSolved ? PALETTE.emeraldBright : PALETTE.amberBright;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const val = state.dialSolved ? [2, 9, 4][i] : state.dialEntries[i] ?? '–';
    ctx.fillText(String(val), sx + 26, sy + 15);
  }

  // Outer dial ring with clickable 1..12 positions
  ctx.fillStyle = '#182930';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Top pointer triangle
  ctx.fillStyle = PALETTE.crimsonBright;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 14);
  ctx.lineTo(cx - 8, cy - r - 4);
  ctx.lineTo(cx + 8, cy - r - 4);
  ctx.closePath();
  ctx.fill();

  for (let n = 1; n <= 12; n++) {
    const a = dialNumberToAngle(n) - Math.PI / 2;
    const nx = cx + Math.cos(a) * (r + 2);
    const ny = cy + Math.sin(a) * (r + 2);
    const isCurrent = state.dialValue === n;
    ctx.fillStyle = isCurrent ? PALETTE.amberBright : '#253942';
    ctx.beginPath();
    ctx.arc(nx, ny, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isCurrent ? '#171007' : PALETTE.textLight;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), nx, ny);
    addRegion(state, `dial:num:${n}`, nx - 16, ny - 16, 32, 32);
  }

  // Rotating brass knob
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.dialAngle);
  ctx.fillStyle = PALETTE.brassMid;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#1b1209';
  ctx.fillRect(-4, -54, 8, 22);
  ctx.restore();

  // Center indicator text
  ctx.fillStyle = '#1b1209';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(state.dialValue), cx, cy + 2);

  // Left / Set Stop / Clear / Right controls
  const btns = [
    { id: 'dial:left', label: '◄ TURN', x: mx + 44, w: 96, col: '#223842', txt: PALETTE.textLight },
    {
      id: 'dial:set',
      label: state.dialSolved ? 'UNLOCKED' : 'SET STOP',
      x: mx + 154,
      w: 126,
      col: state.dialSolved ? PALETTE.emerald : PALETTE.brassMid,
      txt: '#160f07',
    },
    { id: 'dial:clear', label: 'CLEAR', x: mx + 294, w: 92, col: '#2a2220', txt: PALETTE.textLight },
    { id: 'dial:right', label: 'TURN ►', x: mx + 400, w: 96, col: '#223842', txt: PALETTE.textLight },
  ];
  const by = my + mh - 68;
  for (const b of btns) {
    ctx.fillStyle = b.col;
    drawRoundRect(ctx, b.x, by, b.w, 42, 7);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = b.txt;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(b.label, b.x + b.w / 2, by + 21);
    addRegion(state, b.id, b.x, by, b.w, 42);
  }
}

function drawKeypadModal(ctx, state, mx, my, mw, mh) {
  drawModalHeader(ctx, 'LOCK 2: STORM KEYPAD', mx, my, mw);
  const cx = mx + mw / 2;

  // 4-digit LED readout
  const dispW = 240;
  ctx.fillStyle = '#071115';
  drawRoundRect(ctx, cx - dispW / 2, my + 74, dispW, 54, 8);
  ctx.fill();
  ctx.strokeStyle = state.keypadSolved ? PALETTE.emeraldBright : PALETTE.brassMid;
  ctx.lineWidth = 2;
  ctx.stroke();

  const shown = state.keypadSolved
    ? '1 5 8 3'
    : state.keypadInput
        .padEnd(4, '_')
        .split('')
        .join(' ');
  ctx.fillStyle = state.keypadSolved ? PALETTE.emeraldBright : PALETTE.amberBright;
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(shown, cx, my + 101);

  // 3x4 keypad buttons
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];
  const bw = 72;
  const bh = 48;
  const gap = 14;
  const gridX = cx - (3 * bw + 2 * gap) / 2;
  const gridY = my + 148;

  keys.forEach((k, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const kx = gridX + col * (bw + gap);
    const ky = gridY + row * (bh + gap);

    ctx.fillStyle = k === 'OK' ? PALETTE.brassMid : k === 'CLR' ? '#3a2220' : '#1b313a';
    drawRoundRect(ctx, kx, ky, bw, bh, 7);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = k === 'OK' ? '#170f06' : PALETTE.textLight;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(k, kx + bw / 2, ky + bh / 2);
    addRegion(state, `keypad:${k}`, kx, ky, bw, bh);
  });

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '12px sans-serif';
  ctx.fillText('Type 0–9 on your keyboard or click keys directly.', cx, my + mh - 20);
}

function drawPortholeModal(ctx, state, mx, my, mw, mh) {
  drawModalHeader(ctx, 'NORTH SEA PORTHOLE', mx, my, mw);
  const cx = mx + mw / 2;
  const cy = my + 196;
  const r = 112;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#091922';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = '#c8e4e8';
  ctx.beginPath();
  ctx.arc(cx + 42, cy - 36, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#11303d';
  ctx.fillRect(cx - r, cy + 28, r * 2, r);
  ctx.restore();

  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Gale-force swells pound the breakwater below the tower.', cx, my + mh - 42);
}

function drawWinModal(ctx, state, mx, my, mw, mh) {
  drawModalHeader(ctx, 'DAWN BREAKS — YOU ESCAPED!', mx, my, mw);
  const cx = mx + mw / 2;

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'All three storm locks snap free. Warm morning sun floods the cabin',
    cx,
    my + 92,
  );
  ctx.fillText('as you step onto the gallery walkway above calm waters.', cx, my + 118);

  // Stats box
  ctx.fillStyle = 'rgba(20, 42, 50, 0.85)';
  drawRoundRect(ctx, mx + 70, my + 150, mw - 140, 112, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.emeraldBright;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = PALETTE.amberBright;
  ctx.fillText(`ESCAPE TIME : ${formatClockTime(state.elapsedSeconds)}`, cx, my + 184);
  ctx.fillText(`TOTAL MOVES : ${state.moves}`, cx, my + 214);
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '14px monospace';
  ctx.fillText(`HINTS USED  : ${state.hintsUsed}`, cx, my + 244);

  const bx = cx - 115;
  const by = my + mh - 74;
  ctx.fillStyle = PALETTE.brassMid;
  drawRoundRect(ctx, bx, by, 230, 46, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.amberBright;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#181007';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('PLAY AGAIN (R)', cx, by + 23);
  addRegion(state, 'win:restart', bx, by, 230, 46);
}
