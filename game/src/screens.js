// Screen painters for Postcard Twins: live-hunt cover, play HUD with a
// draining time bar, the Wipe-Compare slider, Flicker-Compare, pause, help
// and the postcard-complete breakdown. The Postal Route and Journal live in
// worldmap.js and journal.js; this module wires them in with shared button
// helpers. Layout constants live here so input hit-testing and painting
// always agree.
import { ACHIEVEMENTS, MODES, TICKS_PER_SECOND, gradeFor, remainingCount } from './state.js';
import { PANEL_H, PANEL_W, SCENES, buildScene, challengeFor, sneakyDots, totalDifferences } from './scenes.js';
import { drawPanel, drawPanelFrame, drawParticles, drawSyncLens, roundRect, verticalGradient } from './draw.js';
import { drawWorldMap } from './worldmap.js';
import { drawJournal as paintJournal } from './journal.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PANEL_LEFT = { x: 24, y: 88, w: 608, h: 584 };
export const PANEL_RIGHT = { x: 648, y: 88, w: 608, h: 584 };
export const FLICKER_PANEL = { x: 336, y: 88, w: 608, h: 584 };
export const WIPE_PANEL = { x: 170, y: 88, w: 940, h: 584 };

const FONT = 'system-ui, "Segoe UI", sans-serif';

/** Format ticks as m:ss. */
export function formatClock(ticks) {
  const seconds = Math.max(0, Math.ceil(ticks / TICKS_PER_SECOND));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Chunky button with label; returns its rect for hit-testing. */
export function drawButton(ctx, x, y, w, h, label, sub, active) {
  ctx.save();
  ctx.fillStyle = active ? '#ffd166' : '#2e3357';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = active ? '#ffffff' : '#ffd166';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = active ? '#26304a' : '#ffffff';
  ctx.font = `bold ${w < 160 ? 15 : 19}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, sub ? y + h / 2 - 10 : y + h / 2);
  if (sub) {
    ctx.font = `12.5px ${FONT}`;
    ctx.globalAlpha = 0.85;
    ctx.fillText(sub, x + w / 2, y + h / 2 + 13);
  }
  ctx.restore();
  return { x, y, w, h };
}

/** Small pill chip with a label. */
export function drawChip(ctx, x, y, text, fill, ink) {
  ctx.save();
  ctx.font = `bold 14px ${FONT}`;
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 14);
  ctx.restore();
  return w;
}

/** Paint a panel scaled into a screen rect, with frame and label. */
export function paintPanelAt(ctx, rect, scene, side, tick, marks, label) {
  ctx.save();
  ctx.translate(rect.x, rect.y);
  ctx.scale(rect.w / PANEL_W, rect.h / PANEL_H);
  drawPanel(ctx, scene, side, tick, marks);
  ctx.restore();
  if (label) drawPanelFrame(ctx, rect.x, rect.y, rect.w, rect.h, label);
}

/** Confetti dots drifting on ticks, identical for every viewer. */
export function drawConfetti(ctx, tick, count) {
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#f78c6b', '#c77dff'];
  for (let i = 0; i < count; i += 1) {
    const x = (i * 137 + 41) % VIEW_W;
    const y = ((i * 89 + tick * (0.4 + (i % 5) * 0.08)) % VIEW_H);
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, y, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Shared helpers handed to the Route and Journal painters. */
export function uiHelpers() {
  return { font: FONT, viewW: VIEW_W, viewH: VIEW_H, button: drawButton, chip: drawChip, confetti: drawConfetti };
}

/** Postal Route screen (painted in worldmap.js). */
export function drawMap(ctx, game) {
  return drawWorldMap(ctx, game, uiHelpers());
}

/** Journal screen (painted in journal.js). */
export function drawJournal(ctx, game) {
  return paintJournal(ctx, game, uiHelpers());
}

/** One HUD pill: big value over a small caption. */
export function drawHudPill(ctx, x, y, w, value, caption, fill, ink) {
  ctx.save();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, 56, 12);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 28px ${FONT}`;
  ctx.fillText(value, x + w / 2, y + 24);
  ctx.font = `bold 11.5px ${FONT}`;
  ctx.fillText(caption, x + w / 2, y + 45);
  ctx.restore();
}

/** Progress pips: one dot per difference, green with a tick when found. */
export function drawProgressPips(ctx, found, x, y, spacing) {
  found.forEach((isFound, i) => {
    ctx.fillStyle = isFound ? '#06d6a0' : '#4a4f7a';
    ctx.beginPath();
    ctx.arc(x + i * spacing, y, 10, 0, Math.PI * 2);
    ctx.fill();
    if (isFound) {
      ctx.strokeStyle = '#10301f';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x - 5 + i * spacing, y);
      ctx.lineTo(x - 1 + i * spacing, y + 4);
      ctx.lineTo(x + 6 + i * spacing, y - 5);
      ctx.stroke();
    }
  });
}

/** Marks object for panel painting from the live run. */
export function marksFor(game, run) {
  if (!run) return { found: [], freshId: -1, pulseQuadrant: -1, revealId: -1, miss: null };
  return {
    found: run.found,
    freshId: game.freshId,
    pulseQuadrant: game.tick <= run.pulseUntilTick || run.pulseUntilTick > 90000 ? run.pulseQuadrant : -1,
    revealId: game.tick <= run.revealUntilTick ? run.revealId : -1,
    miss: game.missMark && game.tick - game.missMark.tick < 50 ? game.missMark : null,
  };
}

function backdrop(ctx, game) {
  ctx.fillStyle = verticalGradient(ctx, 0, VIEW_H, '#1d2440', '#2b3a67');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawConfetti(ctx, game.tick, 16);
}

/** Cover: a live lighthouse hunt fills the frame, mode strip below. */
export function drawCover(ctx, game) {
  const buttons = [];
  backdrop(ctx, game);
  const scene = game.coverScene;
  const run = game.coverRun;
  const marks = marksFor(game, run);
  marks.freshId = game.coverFreshId;
  // Title + HUD strip.
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 44px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('POSTCARD TWINS', 24, 34);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`20 giant postcards · ${totalDifferences()} differences · 20 mutations`, 26, 66);
  const left = run ? remainingCount(run) : 6;
  drawHudPill(ctx, 742, 12, 128, run ? formatClock(run.timeLeftTicks) : '1:24', 'TIME', '#2e3357', '#ffffff');
  drawHudPill(ctx, 882, 12, 128, run ? String(run.score) : '900', 'SCORE', '#2e3357', '#ffffff');
  drawHudPill(ctx, 1022, 12, 108, run ? `x${run.combo}` : 'x3', 'COMBO', '#2e3357', '#ffd166');
  // Giant LEFT counter.
  ctx.save();
  ctx.fillStyle = '#ef476f';
  roundRect(ctx, 1140, 8, 116, 64, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${left} LEFT`, 1198, 40);
  ctx.restore();
  // Twin postcards, 73% of screen height.
  paintPanelAt(ctx, PANEL_LEFT, scene, 'L', game.tick, marks, 'A');
  paintPanelAt(ctx, PANEL_RIGHT, scene, 'R', game.tick, marks, 'B');
  drawParticlesInPanel(ctx, game, PANEL_LEFT);
  drawParticlesInPanel(ctx, game, PANEL_RIGHT);
  // Bottom strip: modes + actions.
  const modeW = 150;
  MODES.forEach((mode, i) => {
    const rect = drawButton(ctx, 24 + i * (modeW + 10), 688, modeW, 52, mode.name, null, game.mode === mode.id);
    buttons.push({ ...rect, action: 'mode', value: mode.id });
  });
  const dailyLabel = game.mode === 'daily' ? `Day ${game.dailyDay} ←→` : SCENES[game.sceneIndex].name;
  drawChip(ctx, 24, 752, dailyLabel, '#2e3357', '#ffd166');
  const play = drawButton(ctx, 664, 688, 170, 52, '▶ PLAY', null, true);
  buttons.push({ ...play, action: 'play' });
  const map = drawButton(ctx, 846, 688, 150, 52, 'Route', null, false);
  buttons.push({ ...map, action: 'map' });
  const journal = drawButton(ctx, 1006, 688, 110, 52, 'Journal', null, false);
  buttons.push({ ...journal, action: 'journal' });
  const help = drawButton(ctx, 1126, 688, 130, 52, 'How to Play', null, false);
  buttons.push({ ...help, action: 'help' });
  drawProgressPips(ctx, run ? run.found : [], 380, 762, 26);
  return buttons;
}

/** Particles + float texts mapped into a panel rect. */
function drawParticlesInPanel(ctx, game, rect) {
  if (!game.particles.length && !game.floatTexts.length) return;
  ctx.save();
  ctx.translate(rect.x, rect.y);
  ctx.scale(rect.w / PANEL_W, rect.h / PANEL_H);
  drawParticles(ctx, game.particles);
  ctx.restore();
  ctx.save();
  ctx.translate(rect.x, rect.y);
  ctx.scale(rect.w / PANEL_W, rect.h / PANEL_H);
  for (const f of game.floatTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.age / 70);
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#26304a';
    ctx.lineWidth = 5;
    ctx.strokeText(f.text, f.x, f.y - f.age * 0.5);
    ctx.fillText(f.text, f.x, f.y - f.age * 0.5);
    ctx.restore();
  }
  ctx.restore();
}

/** Draining time bar under the HUD. */
export function drawTimeBar(ctx, game) {
  const run = game.run;
  if (!run || run.mode === 'zen') return;
  const total = run.mode === 'blitz' ? 90 * TICKS_PER_SECOND : Math.max(1, run.timeLeftTicks + run.tick);
  const ratio = Math.max(0, Math.min(1, run.timeLeftTicks / total));
  ctx.save();
  ctx.fillStyle = '#232743';
  roundRect(ctx, 24, 686, 1232, 16, 8);
  ctx.fill();
  ctx.fillStyle = ratio < 0.25 ? '#ef476f' : ratio < 0.5 ? '#ffb703' : '#06d6a0';
  roundRect(ctx, 26, 688, 1228 * ratio, 12, 6);
  ctx.fill();
  ctx.restore();
}

/** Play HUD: scene name, clock, score, combo, giant LEFT counter. */
export function drawHud(ctx, game) {
  const run = game.run;
  const scene = game.scene;
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 30px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(scene.theme.name, 24, 30);
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  const challenge = challengeFor(game.sceneIndex);
  ctx.fillText(`${scene.theme.tag} · Sneaky ${sneakyDots(game.sceneIndex)} · Challenge ${challenge.seconds}s @ 90%`, 26, 60);
  const lowTime = run && run.mode !== 'zen' && run.timeLeftTicks < 30 * TICKS_PER_SECOND;
  drawHudPill(ctx, 700, 12, 124, run ? (run.mode === 'zen' ? '∞' : formatClock(run.timeLeftTicks)) : '0:00', run && run.freezeLeftTicks > 0 ? 'FROZEN' : 'TIME', lowTime ? '#ef476f' : '#2e3357', '#ffffff');
  drawHudPill(ctx, 836, 12, 124, run ? String(run.score) : '0', 'SCORE', '#2e3357', '#ffffff');
  drawHudPill(ctx, 972, 12, 100, run ? `x${run.combo}` : 'x1', 'COMBO', '#2e3357', '#ffd166');
  ctx.save();
  ctx.fillStyle = '#ef476f';
  roundRect(ctx, 1084, 8, 172, 64, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 36px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${run ? remainingCount(run) : 0} LEFT`, 1170, 40);
  ctx.restore();
  if (game.message && game.tick <= game.message.untilTick) {
    ctx.save();
    ctx.font = `bold 16px ${FONT}`;
    const w = ctx.measureText(game.message.text).width + 36;
    ctx.fillStyle = 'rgba(20,24,48,0.92)';
    roundRect(ctx, VIEW_W / 2 - w / 2, 676, w, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(game.message.text, VIEW_W / 2, 694);
    ctx.restore();
  }
}

/** Bottom play bar: hints, compare tools, pause, progress pips. */
export function drawPlayBar(ctx, game) {
  const buttons = [];
  const run = game.run;
  drawTimeBar(ctx, game);
  const y = 712;
  const hints = [
    ['pulse', `Pulse ×${run ? run.hints.pulse : 0}`],
    ['reveal', `Reveal ×${run ? run.hints.reveal : 0}`],
    ['freeze', `Freeze ×${run ? run.hints.freeze : 0}`],
  ];
  hints.forEach(([kind, label], i) => {
    const rect = drawButton(ctx, 24 + i * 150, y, 140, 52, label, null, false);
    buttons.push({ ...rect, action: 'hint', value: kind });
  });
  const wipe = drawButton(ctx, 484, y, 150, 52, '⇔ Wipe', null, game.wipeOn);
  buttons.push({ ...wipe, action: 'wipe' });
  const flicker = drawButton(ctx, 644, y, 150, 52, 'Flicker', null, game.flicker);
  buttons.push({ ...flicker, action: 'flicker' });
  const lens = drawButton(ctx, 804, y, 150, 52, 'Lens 3×', null, game.lens);
  buttons.push({ ...lens, action: 'lens' });
  const pause = drawButton(ctx, 964, y, 130, 52, 'Pause', null, false);
  buttons.push({ ...pause, action: 'pause' });
  const restart = drawButton(ctx, 1104, y, 152, 52, 'Restart', null, false);
  buttons.push({ ...restart, action: 'restart' });
  if (run) drawProgressPips(ctx, run.found, 560, 788, 24);
  return buttons;
}

/** Wipe-Compare: one wide postcard, A left of the slider, B right of it. */
export function drawWipePanel(ctx, game, marks) {
  const rect = WIPE_PANEL;
  const sliderX = rect.x + rect.w * game.wipeX;
  paintPanelAt(ctx, rect, game.scene, 'L', game.tick, marks, null);
  ctx.save();
  ctx.beginPath();
  ctx.rect(sliderX, rect.y, rect.x + rect.w - sliderX, rect.h);
  ctx.clip();
  paintPanelAt(ctx, rect, game.scene, 'R', game.tick, marks, null);
  ctx.restore();
  drawPanelFrame(ctx, rect.x, rect.y, rect.w, rect.h, null);
  // Handle: thick gold bar with a giant grip.
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(sliderX - 4, rect.y, 8, rect.h);
  ctx.strokeStyle = '#26304a';
  ctx.lineWidth = 2;
  ctx.strokeRect(sliderX - 4, rect.y, 8, rect.h);
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.arc(sliderX, rect.y + rect.h / 2, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⇔', sliderX, rect.y + rect.h / 2 + 1);
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, rect.x + 10, rect.y + 10, 44, 30, 9);
  ctx.fill();
  ctx.fillStyle = '#26304a';
  ctx.font = `900 19px ${FONT}`;
  ctx.fillText('A', rect.x + 32, rect.y + 26);
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, rect.x + rect.w - 54, rect.y + 10, 44, 30, 9);
  ctx.fill();
  ctx.fillStyle = '#26304a';
  ctx.fillText('B', rect.x + rect.w - 32, rect.y + 26);
  ctx.restore();
}

/** Play screen: twin postcards, wipe or flicker compare, lens, HUD. */
export function drawPlay(ctx, game) {
  backdrop(ctx, game);
  const marks = marksFor(game, game.run);
  if (game.wipeOn) {
    drawWipePanel(ctx, game, marks);
    drawParticlesInPanel(ctx, game, WIPE_PANEL);
  } else if (game.flicker) {
    const side = Math.floor(game.tick / 22) % 2 === 0 ? 'L' : 'R';
    paintPanelAt(ctx, FLICKER_PANEL, game.scene, side, game.tick, marks, side === 'L' ? 'A' : 'B');
    ctx.fillStyle = '#ffd166';
    ctx.font = `900 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('FLICKER-COMPARE — watch it blink', VIEW_W / 2, 700 - 24);
    drawParticlesInPanel(ctx, game, FLICKER_PANEL);
  } else {
    paintPanelAt(ctx, PANEL_LEFT, game.scene, 'L', game.tick, marks, 'A');
    paintPanelAt(ctx, PANEL_RIGHT, game.scene, 'R', game.tick, marks, 'B');
    drawParticlesInPanel(ctx, game, PANEL_LEFT);
    drawParticlesInPanel(ctx, game, PANEL_RIGHT);
  }
  // Keyboard cursor: twin rings on both panels.
  if (game.keyboardCursor && !game.wipeOn && !game.flicker) {
    for (const rect of [PANEL_LEFT, PANEL_RIGHT]) {
      const cx = rect.x + (game.cursor.x / PANEL_W) * rect.w;
      const cy = rect.y + (game.cursor.y / PANEL_H) * rect.h;
      ctx.save();
      ctx.strokeStyle = '#4cc9f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Sync Lens on both panels at the cursor.
  if (game.lens) {
    const rects = game.wipeOn ? [WIPE_PANEL] : game.flicker ? [FLICKER_PANEL] : [PANEL_LEFT, PANEL_RIGHT];
    for (const rect of rects) {
      ctx.save();
      ctx.translate(rect.x, rect.y);
      ctx.scale(rect.w / PANEL_W, rect.h / PANEL_H);
      drawSyncLens(ctx, game.scene, rect === PANEL_RIGHT ? 'R' : 'L', game.tick, game.cursor.x, game.cursor.y, marks);
      ctx.restore();
    }
  }
  drawHud(ctx, game);
  return drawPlayBar(ctx, game);
}

/** Pause overlay with resume, restart and cover exits. */
export function drawPause(ctx, game) {
  const buttons = drawPlay(ctx, game);
  ctx.save();
  ctx.fillStyle = 'rgba(10,12,28,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 54px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', VIEW_W / 2, 300);
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${game.scene.theme.name} · ${game.run ? remainingCount(game.run) : 0} differences still hiding`, VIEW_W / 2, 348);
  const resume = drawButton(ctx, VIEW_W / 2 - 270, 396, 170, 58, 'Resume', null, true);
  buttons.push({ ...resume, action: 'resume' });
  const restart = drawButton(ctx, VIEW_W / 2 - 85, 396, 170, 58, 'Restart', null, false);
  buttons.push({ ...restart, action: 'restart' });
  const cover = drawButton(ctx, VIEW_W / 2 + 100, 396, 170, 58, 'Cover', null, false);
  buttons.push({ ...cover, action: 'cover' });
  ctx.restore();
  return buttons;
}

/** Help screen: rules, compare tools and every control. */
export function drawHelp(ctx, game) {
  const buttons = [];
  backdrop(ctx, game);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 42px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HOW TO PLAY', VIEW_W / 2, 52);
  const lines = [
    'Two postcards, one giant subject, a handful of sneaky changes.',
    'Tap every difference on either postcard. Wrong taps cost 5 seconds.',
    'Fast finds chain combos up to ×5. Hints: Pulse lights a quadrant,',
    'Reveal rings one change, Freeze stops the clock for 10 seconds.',
    '',
    '⇔ WIPE-COMPARE: drag the slider to split A and B on one postcard.',
    'FLICKER: hold Space and watch the postcard blink between A and B.',
    'SYNC LENS 3×: magnifies both postcards in perfect step.',
    '',
    'Mouse / touch: tap to mark · drag the wipe handle to compare.',
    'Keyboard: arrows move the twin cursor · Enter marks · W wipe ·',
    '[ ] slide the wipe · Space/F flicker · H/R/T hints · +/− lens · Esc pause.',
    '',
    'Clear postcards to collect their stamps and unlock the route.',
    'Modes: Campaign route · Blitz 90 · Zen (no clock) · Daily Seed 1–30.',
  ];
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = '#e8ecff';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 118 + i * 33));
  const back = drawButton(ctx, VIEW_W / 2 - 90, 700, 180, 56, '← Cover', null, true);
  buttons.push({ ...back, action: 'cover' });
  return buttons;
}

/** Word-wrap helper for result text. */
export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

/** Next postcard on the route (wraps to the first). */
export function nextWorldPreview(sceneIndex) {
  return SCENES[(sceneIndex + 1) % SCENES.length];
}

/** Giant collected-stamp graphic for the win screen. */
function drawBigStamp(ctx, scene, x, y, size, tick) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.05 + Math.sin(tick / 30) * 0.01);
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(-size / 2, -size * 0.62, size, size * 1.24);
  ctx.fillStyle = 'rgba(38,48,74,0.25)';
  for (let px = -size / 2 + 4; px < size / 2; px += 12) {
    ctx.beginPath(); ctx.arc(px, -size * 0.62, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px, size * 0.62, 3, 0, Math.PI * 2); ctx.fill();
  }
  for (let py = -size * 0.62 + 4; py < size * 0.62; py += 12) {
    ctx.beginPath(); ctx.arc(-size / 2, py, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(size / 2, py, 3, 0, Math.PI * 2); ctx.fill();
  }
  // Mini postcard art inside the stamp.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-size / 2 + 10, -size * 0.62 + 10, size - 20, size * 0.86);
  ctx.clip();
  ctx.translate(-size / 2 + 10, -size * 0.62 + 10);
  ctx.scale((size - 20) / PANEL_W, (size * 0.86) / PANEL_H);
  drawPanel(ctx, buildScene(SCENES.indexOf(scene)), 'L', tick, null);
  ctx.restore();
  ctx.fillStyle = '#26304a';
  ctx.font = `900 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${scene.name.toUpperCase()} · 25¢`, 0, size * 0.5);
  // Postmark over the stamp.
  ctx.strokeStyle = 'rgba(38,48,74,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(size * 0.3, -size * 0.42, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(size * 0.3, -size * 0.42, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/** Win screen: POSTCARD COMPLETE, giant stamp, grade, breakdown, next card. */
export function drawWin(ctx, game) {
  const buttons = [];
  backdrop(ctx, game);
  const run = game.run;
  const scene = game.scene;
  const won = run && run.won;
  const accuracy = run ? run.accuracy : 0;
  const timeRatio = run && run.mode !== 'zen' ? run.timeLeftTicks / Math.max(1, run.timeLeftTicks + run.tick) : 0.6;
  const grade = won ? gradeFor(accuracy, timeRatio) : '—';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 52px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(won ? 'POSTCARD COMPLETE!' : 'TIME UP!', VIEW_W / 2, 54);
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(won ? `${scene.theme.name} cleared · stamp collected ✉` : `${scene.theme.name} · ${run ? remainingCount(run) : 0} differences got away`, VIEW_W / 2, 94);
  // Left: giant stamp. Centre: grade + stars. Right: next postcard preview.
  drawBigStamp(ctx, scene.theme, 250, 330, 300, game.tick);
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 120px ${FONT}`;
  ctx.fillText(grade, 560, 250);
  ctx.font = `900 22px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GRADE', 560, 326);
  ctx.font = `44px ${FONT}`;
  ctx.fillStyle = '#ffb703';
  ctx.fillText('★'.repeat(game.lastStars) + '☆'.repeat(3 - game.lastStars), 560, 380);
  // Score breakdown.
  const bonus = run && run.bonus ? run.bonus : { timeBonus: 0, accuracyBonus: 0, challengeBonus: 0 };
  const finds = run ? run.score - bonus.timeBonus - bonus.accuracyBonus - bonus.challengeBonus : 0;
  const rows = [
    ['Finds', finds], ['Time bonus', bonus.timeBonus],
    ['Accuracy', bonus.accuracyBonus], ['Challenge', bonus.challengeBonus],
  ];
  ctx.font = `bold 17px ${FONT}`;
  rows.forEach(([label, value], i) => {
    const x = 440 + (i % 2) * 180;
    const y = 452 + Math.floor(i / 2) * 64;
    ctx.fillStyle = '#2e3357';
    roundRect(ctx, x, y, 164, 54, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = `900 24px ${FONT}`;
    ctx.fillText(String(value), x + 82, y + 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText(label.toUpperCase(), x + 82, y + 42);
  });
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText(`TOTAL ${run ? run.score : 0}`, 560, 606);
  if (game.lastAchievements.length) {
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = '#06d6a0';
    const names = game.lastAchievements.map((id) => (ACHIEVEMENTS.find((a) => a.id === id) || {}).name || id);
    ctx.fillText(`🏆 ${names.join(' · ')}`, 560, 644);
  }
  // Next postcard preview.
  const next = nextWorldPreview(game.sceneIndex);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 19px ${FONT}`;
  ctx.fillText('NEXT POSTCARD', 1010, 150);
  paintPanelAt(ctx, { x: 840, y: 172, w: 340, h: 354 }, buildScene((game.sceneIndex + 1) % SCENES.length), 'L', game.tick, null, null);
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${next.name} · ${next.diffs} diffs`, 1010, 552);
  // Buttons.
  const nextBtn = drawButton(ctx, 440, 700, 200, 58, won ? 'Next Postcard →' : 'Try Again', null, true);
  buttons.push({ ...nextBtn, action: won ? 'next' : 'restart' });
  const map = drawButton(ctx, 656, 700, 170, 58, 'Route', null, false);
  buttons.push({ ...map, action: 'map' });
  const cover = drawButton(ctx, 842, 700, 170, 58, 'Cover', null, false);
  buttons.push({ ...cover, action: 'cover' });
  return buttons;
}
