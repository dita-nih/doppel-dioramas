// Screen painters for Doppel Dioramas II: live-hunt cover, play HUD with a
// draining time bar, pause, help and the results breakdown. The World Map
// and Hunt Journal live in worldmap.js and journal.js; this module wires
// them in with shared button helpers. Layout constants live here so input
// hit-testing and painting always agree.
import { ACHIEVEMENTS, MODES, TICKS_PER_SECOND, gradeFor, remainingCount } from './state.js';
import { PANEL_H, PANEL_W, SCENES, buildScene, challengeFor, sneakyDots, totalDifferences } from './scenes.js';
import { drawPanel, drawPanelFrame, drawParticles, drawSyncLens, roundRect, verticalGradient } from './draw.js';
import { drawWorldMap } from './worldmap.js';
import { drawJournal as paintJournal } from './journal.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PANEL_LEFT = { x: 24, y: 104, w: 608, h: 548 };
export const PANEL_RIGHT = { x: 648, y: 104, w: 608, h: 548 };
export const FLICKER_PANEL = { x: 336, y: 104, w: 608, h: 548 };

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
  ctx.fillStyle = active ? '#2b2b3d' : '#ffffff';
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

/** Shared helpers handed to the World Map and Journal painters. */
export function uiHelpers() {
  return { font: FONT, viewW: VIEW_W, viewH: VIEW_H, button: drawButton, chip: drawChip, confetti: drawConfetti };
}

/** World Map screen (painted in worldmap.js). */
export function drawMap(ctx, game) {
  return drawWorldMap(ctx, game, uiHelpers());
}

/** Hunt Journal screen (painted in journal.js). */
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

/**
 * Cover screen: a live hunt filling the frame. A compact title-and-HUD
 * strip sits over two full-height panels mid-hunt — gold rings on found
 * differences, big unfound changes still hiding, a "7 LEFT" counter and
 * progress pips — with a thin mode-and-play strip underneath.
 */
export function drawCover(ctx, game) {
  ctx.fillStyle = verticalGradient(ctx, 0, VIEW_H, '#141428', '#3b2d5e');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const hero = game.coverScene;
  const coverRun = game.coverRun;
  const found = coverRun ? coverRun.found : hero.diffs.map((d) => d.id < 5);
  const foundCount = found.filter(Boolean).length;
  const left = hero.diffs.length - foundCount;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 40px ${FONT}`;
  ctx.fillText('DOPPEL DIORAMAS II', 24, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 15.5px ${FONT}`;
  ctx.fillText(`Spot the difference · 18 layered worlds · ${totalDifferences()} differences · 16 sneaky mutations`, 24, 66);
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `13.5px ${FONT}`;
  ctx.fillText(`${hero.theme.name} — ${hero.theme.tag} · Sneaky ${sneakyDots(hero.sceneIndex)}`, 162, 88);
  ctx.restore();

  const timeText = coverRun ? formatClock(coverRun.timeLeftTicks) : '1:24';
  const scoreText = coverRun ? String(coverRun.score) : '1450';
  const comboText = coverRun ? `x${coverRun.combo}` : 'x3';
  drawHudPill(ctx, 700, 12, 120, timeText, 'TIME LEFT', '#2e3357', '#ffffff');
  drawHudPill(ctx, 830, 12, 130, scoreText, 'SCORE', '#2e3357', '#ffd166');
  drawHudPill(ctx, 970, 12, 120, comboText, 'COMBO', '#ef476f', '#ffffff');
  drawHudPill(ctx, 1100, 12, 156, `${left} LEFT`, `FOUND ${foundCount} / ${hero.diffs.length}`, '#06d6a0', '#10301f');

  const marks = {
    found, freshId: game.coverFreshId ?? 4, pulseQuadrant: -1, pulseUntilTick: -1,
    revealId: -1, revealUntilTick: -1, missMark: null,
  };
  paintPanelAt(ctx, PANEL_LEFT, hero, 'L', game.tick, marks, 'ORIGINAL');
  paintPanelAt(ctx, PANEL_RIGHT, hero, 'R', game.tick, marks, 'DOPPEL');

  ctx.save();
  ctx.fillStyle = '#141428';
  ctx.fillRect(0, 656, VIEW_W, 144);
  ctx.restore();
  drawProgressPips(ctx, found, 44, 682, 30);
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${left} differences still hiding — can you spot them all?`, 44 + hero.diffs.length * 30 + 16, 682);
  ctx.restore();

  const buttons = [];
  const modeSubs = { campaign: '18 worlds', blitz: '90 seconds', zen: 'no timer', daily: 'seeds 1-30' };
  let bx = 24;
  MODES.forEach((mode) => {
    const rect = drawButton(ctx, bx, 706, 132, 54, mode.name.toUpperCase(), modeSubs[mode.id], game.mode === mode.id);
    buttons.push({ ...rect, action: 'mode', value: mode.id });
    bx += 142;
  });
  const playSub = game.mode === 'daily'
    ? `Seed day ${game.dailyDay} of 30`
    : `World ${game.sceneIndex + 1}: ${SCENES[game.sceneIndex].name}`;
  const play = drawButton(ctx, bx + 4, 706, 240, 54, 'PLAY  ▶', playSub, true);
  buttons.push({ ...play, action: 'play' });
  bx += 254;
  const map = drawButton(ctx, bx, 706, 132, 54, 'WORLD MAP', '54 stars', false);
  buttons.push({ ...map, action: 'map' });
  bx += 142;
  const journal = drawButton(ctx, bx, 706, 132, 54, 'JOURNAL', '16 mutations', false);
  buttons.push({ ...journal, action: 'journal' });
  bx += 142;
  const help = drawButton(ctx, bx, 706, 132, 54, 'HOW TO PLAY', 'keys & hints', false);
  buttons.push({ ...help, action: 'help' });

  ctx.save();
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `bold 13.5px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('FLICKER-COMPARE · 3x SYNC LENS · COMBO x5 · PULSE / REVEAL / FREEZE HINTS · S-GRADE HUNTS · CLICK EITHER PANEL', VIEW_W / 2, 782);
  ctx.restore();
  return buttons;
}

/** Draining time bar under the HUD: green, then orange, then alarm red. */
export function drawTimeBar(ctx, game) {
  const run = game.run;
  ctx.save();
  ctx.fillStyle = '#232336';
  ctx.fillRect(0, 94, VIEW_W, 8);
  if (run.mode !== 'zen') {
    const total = Math.max(1, run.tick + run.timeLeftTicks);
    const ratio = Math.max(0, Math.min(1, run.timeLeftTicks / total));
    const secondsLeft = run.timeLeftTicks / TICKS_PER_SECOND;
    ctx.fillStyle = secondsLeft < 40 ? '#ef476f' : ratio < 0.4 ? '#fb8500' : '#06d6a0';
    ctx.fillRect(0, 94, VIEW_W * ratio, 8);
  } else {
    ctx.fillStyle = '#4cc9f0';
    ctx.fillRect(0, 94, VIEW_W, 8);
  }
  ctx.restore();
}

/** Top HUD: world name, clock, score, combo meter and remaining counter. */
export function drawHud(ctx, game) {
  const run = game.run;
  ctx.save();
  ctx.fillStyle = '#141428';
  ctx.fillRect(0, 0, VIEW_W, 94);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 27px ${FONT}`;
  ctx.fillText('DOPPEL DIORAMAS II', 24, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 16.5px ${FONT}`;
  ctx.fillText(`${game.scene.theme.name} · ${MODES.find((m) => m.id === run.mode).name}${run.mode === 'daily' ? ` · Seed ${game.dailyDay}` : ''} · Sneaky ${sneakyDots(run.sceneIndex)}`, 24, 54);
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `13px ${FONT}`;
  ctx.fillText(game.scene.theme.tag, 24, 76);
  ctx.restore();

  const danger = run.mode !== 'zen' && run.timeLeftTicks < 40 * TICKS_PER_SECOND && !run.finished;
  const timerFill = danger && Math.floor(game.tick / 18) % 2 === 0 ? '#ef476f' : '#2e3357';
  drawHudPill(ctx, 640, 12, 140, run.mode === 'zen' ? '∞ ZEN' : formatClock(run.timeLeftTicks), run.freezeLeftTicks > 0 ? 'FROZEN ❄' : 'TIME LEFT', timerFill, '#ffffff');
  drawHudPill(ctx, 790, 12, 150, String(run.score), 'SCORE', '#2e3357', '#ffd166');
  drawHudPill(ctx, 950, 12, 140, `x${run.combo}`, `COMBO · STREAK ${run.streak}`, run.combo >= 4 ? '#ef476f' : '#2e3357', '#ffffff');
  drawHudPill(ctx, 1100, 12, 156, `${remainingCount(run)} LEFT`, `FOUND ${run.foundCount} / ${run.found.length}`, '#06d6a0', '#10301f');
  drawTimeBar(ctx, game);
}

/** Bottom bar: hint buttons, flicker/lens toggles and progress pips. */
export function drawPlayBar(ctx, game) {
  const run = game.run;
  const buttons = [];
  ctx.save();
  ctx.fillStyle = '#141428';
  ctx.fillRect(0, 656, VIEW_W, 144);
  ctx.restore();
  const hintDefs = [
    { kind: 'pulse', label: 'PULSE HINT', key: 'H' },
    { kind: 'reveal', label: 'REVEAL ONE', key: 'R' },
    { kind: 'freeze', label: 'FREEZE 10s', key: 'T' },
  ];
  hintDefs.forEach((hint, i) => {
    const rect = drawButton(ctx, 24 + i * 208, 666, 196, 52, `${hint.label} ×${run.hints[hint.kind]}`, `Press ${hint.key}`, run.hints[hint.kind] > 0);
    buttons.push({ ...rect, action: 'hint', value: hint.kind });
  });
  const flick = drawButton(ctx, 664, 666, 196, 52, game.flicker ? 'FLICKER ON' : 'FLICKER', 'Hold Space or F', game.flicker);
  buttons.push({ ...flick, action: 'flicker' });
  const lens = drawButton(ctx, 872, 666, 196, 52, game.lens ? '3x LENS ON' : '3x LENS', 'Move mouse · + / -', game.lens);
  buttons.push({ ...lens, action: 'lens' });
  const pause = drawButton(ctx, 1080, 666, 176, 52, 'PAUSE', 'Esc', false);
  buttons.push({ ...pause, action: 'pause' });

  drawProgressPips(ctx, run.found, 44, 744, 30);
  const challenge = challengeFor(run.sceneIndex);
  ctx.save();
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`Challenge: clear in ${challenge.seconds}s at 90% accuracy for +300 · Wrong tap: -5s & combo reset · Streaks earn Pulse hints`, 24, 772);
  ctx.fillText('Click either panel · Arrows + Enter mark · Space/F flicker-compare · H pulse · R reveal · T freeze · Esc pause', 24, 790);
  ctx.restore();
  return buttons;
}

/** Floating "FOUND +200" text rising from a fresh find, on both panels. */
export function drawFloatTexts(ctx, game) {
  if (!game.floatTexts) return;
  const rects = game.flicker ? [FLICKER_PANEL] : [PANEL_LEFT, PANEL_RIGHT];
  for (const float of game.floatTexts) {
    for (const rect of rects) {
      const sx = rect.x + (float.x / PANEL_W) * rect.w;
      const sy = rect.y + (float.y / PANEL_H) * rect.h - float.age * 0.9;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - float.age / 70);
      ctx.font = `900 30px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#2b2b3d';
      ctx.strokeText(float.text, sx, sy);
      ctx.fillStyle = '#ffd166';
      ctx.fillText(float.text, sx, sy);
      ctx.restore();
    }
  }
}

/** The play screen: HUD, twin panels (or one flickering panel), lens and bar. */
export function drawPlay(ctx, game) {
  ctx.fillStyle = verticalGradient(ctx, 0, VIEW_H, '#1b1e3a', '#141428');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHud(ctx, game);
  const run = game.run;
  const marks = {
    found: run.found,
    freshId: game.freshId,
    pulseQuadrant: run.pulseQuadrant,
    pulseUntilTick: run.pulseUntilTick,
    revealId: run.revealId,
    revealUntilTick: run.revealUntilTick,
    missMark: game.missMark,
  };
  if (game.flicker) {
    const showRight = Math.floor(game.tick / 22) % 2 === 1;
    paintPanelAt(ctx, FLICKER_PANEL, game.scene, showRight ? 'R' : 'L', game.tick, marks, showRight ? 'DOPPEL' : 'ORIGINAL');
    drawChip(ctx, 540, 624, 'FLICKER-COMPARE · changes pop!', '#ef476f', '#ffffff');
  } else {
    paintPanelAt(ctx, PANEL_LEFT, game.scene, 'L', game.tick, marks, 'ORIGINAL');
    paintPanelAt(ctx, PANEL_RIGHT, game.scene, 'R', game.tick, marks, 'DOPPEL');
  }
  if (game.lens && !game.flicker) {
    for (const rect of [PANEL_LEFT, PANEL_RIGHT]) {
      ctx.save();
      ctx.translate(rect.x, rect.y);
      ctx.scale(rect.w / PANEL_W, rect.h / PANEL_H);
      drawSyncLens(ctx, game.scene, rect === PANEL_LEFT ? 'L' : 'R', game.tick, game.cursor.x, game.cursor.y, marks);
      ctx.restore();
    }
  }
  if (!game.lens && game.keyboardCursor) {
    for (const rect of [PANEL_LEFT, PANEL_RIGHT]) {
      const cx = rect.x + (game.cursor.x / PANEL_W) * rect.w;
      const cy = rect.y + (game.cursor.y / PANEL_H) * rect.h;
      ctx.save();
      ctx.strokeStyle = '#4cc9f0';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.moveTo(cx - 24, cy);
      ctx.lineTo(cx + 24, cy);
      ctx.moveTo(cx, cy - 24);
      ctx.lineTo(cx, cy + 24);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Particle bursts ride panel coordinates, mirrored on both panels.
  const particleRects = game.flicker ? [FLICKER_PANEL] : [PANEL_LEFT, PANEL_RIGHT];
  for (const rect of particleRects) {
    ctx.save();
    ctx.translate(rect.x, rect.y);
    ctx.scale(rect.w / PANEL_W, rect.h / PANEL_H);
    drawParticles(ctx, game.particles);
    ctx.restore();
  }
  drawFloatTexts(ctx, game);
  if (game.message && game.tick < game.message.untilTick) {
    ctx.save();
    ctx.font = `900 27px ${FONT}`;
    const bannerW = ctx.measureText(game.message.text).width + 44;
    ctx.fillStyle = 'rgba(20,20,40,0.85)';
    roundRect(ctx, VIEW_W / 2 - bannerW / 2, 140, bannerW, 44, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(game.message.text, VIEW_W / 2, 163);
    ctx.restore();
  }
  return drawPlayBar(ctx, game);
}

/** Pause overlay with resume, restart and quit. */
export function drawPause(ctx, game) {
  drawPlay(ctx, game);
  ctx.save();
  ctx.fillStyle = 'rgba(10,10,24,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW_W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = `19px ${FONT}`;
  ctx.fillText('The dioramas hold their breath…', VIEW_W / 2, 340);
  ctx.restore();
  const buttons = [];
  buttons.push({ ...drawButton(ctx, 440, 380, 400, 60, 'RESUME', 'Esc', true), action: 'resume' });
  buttons.push({ ...drawButton(ctx, 440, 456, 400, 60, 'RESTART WORLD', '', false), action: 'restart' });
  buttons.push({ ...drawButton(ctx, 440, 532, 400, 60, 'QUIT TO COVER', '', false), action: 'cover' });
  return buttons;
}

/** How-to-play screen: goal, tools, scoring, mutations and keys. */
export function drawHelp(ctx, game) {
  ctx.fillStyle = verticalGradient(ctx, 0, VIEW_H, '#141428', '#232946');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 52px ${FONT}`;
  ctx.fillText('HOW TO PLAY', VIEW_W / 2, 74);
  ctx.restore();
  const lines = [
    ['GOAL', 'Two near-identical layered dioramas sit side by side. Click every sneaky change before the clock dies — recolours, vanished lanterns, flipped sails, swapped sign numbers, new hats, stretched shadows.'],
    ['16 MUTATIONS', 'Recolour, Vanish, Appear, Shift, Resize, Flip, Pattern, Sign Trick, Face Swap, Shadow, Count, Lit Windows, Accessory, Reflection, Glow and Direction. The Hunt Journal profiles them all.'],
    ['FLICKER-COMPARE', 'Hold Space (or press F) and the two pictures alternate in one frame. Anything that jumps is a difference. The strongest spotting tool ever made.'],
    ['3x SYNC LENS', 'Toggle the lens (+ / -) and a magnifier follows your cursor on BOTH panels at once, locked to the same spot, so clock hands and sign words read clearly.'],
    ['HINTS', 'Pulse (H) lights the quadrant hiding a change. Reveal (R) rings one change. Freeze (T) stops the clock for 10 seconds. Fast streaks earn extra Pulses.'],
    ['SCORING', 'Each find banks 100 × your combo multiplier (up to x5). A wrong tap costs 5 seconds and resets the combo. Clear fast and clean for S grade, 3 stars and +300 challenge bonus.'],
    ['MODES & KEYS', 'Campaign: 18 worlds, 54 stars, Sneaky meters. Blitz 90, Zen, Daily Seeds 1-30. Arrows move the twin cursor · Enter marks · Space/F flicker · H/R/T hints · Esc pause.'],
  ];
  lines.forEach(([title, body], i) => {
    const y = 108 + i * 84;
    ctx.save();
    ctx.fillStyle = '#2e3357';
    roundRect(ctx, 90, y, 1100, 72, 12);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = `900 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(title, 116, y + 27);
    ctx.fillStyle = '#ffffff';
    ctx.font = `16px ${FONT}`;
    wrapText(ctx, body, 116, y + 51, 1050, 20);
    ctx.restore();
  });
  void game;
  return [{ ...drawButton(ctx, 480, 706, 320, 56, 'BACK', '', true), action: 'cover' }];
}

/** Simple word wrap for help copy. */
export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

const nextPreviewCache = new Map();

/** Cached preview scene for the world after this one (win-screen teaser). */
export function nextWorldPreview(sceneIndex) {
  const nextIndex = (sceneIndex + 1) % SCENES.length;
  if (!nextPreviewCache.has(nextIndex)) nextPreviewCache.set(nextIndex, buildScene(nextIndex));
  return nextPreviewCache.get(nextIndex);
}

/** Results screen: grade, stars, score breakdown, achievements, next world. */
export function drawWin(ctx, game) {
  ctx.fillStyle = verticalGradient(ctx, 0, VIEW_H, '#141428', '#3b2d5e');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawConfetti(ctx, game.tick, 56);
  const run = game.run;
  const timeRatio = run.mode === 'zen' ? 0.5 : run.timeLeftTicks / Math.max(1, run.tick + run.timeLeftTicks);
  const grade = gradeFor(run.accuracy, timeRatio);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = run.won ? '#ffd166' : '#ef476f';
  ctx.font = `900 62px ${FONT}`;
  ctx.fillText(run.won ? 'WORLD CLEARED!' : 'TIME UP!', VIEW_W / 2, 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(`${game.scene.theme.name} · Found ${run.foundCount} of ${run.found.length} · Accuracy ${Math.round(run.accuracy * 100)}% · Sneaky ${sneakyDots(run.sceneIndex)}`, VIEW_W / 2, 106);
  ctx.restore();

  const marks = { found: run.found, freshId: -1, pulseQuadrant: -1, pulseUntilTick: -1, revealId: -1, revealUntilTick: -1, missMark: null };
  paintPanelAt(ctx, { x: 36, y: 126, w: 430, h: 388 }, game.scene, 'L', game.tick, marks, 'ORIGINAL');
  paintPanelAt(ctx, { x: 814, y: 126, w: 430, h: 388 }, game.scene, 'R', game.tick, marks, 'DOPPEL');

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e3357';
  roundRect(ctx, 492, 136, 296, 368, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 110px ${FONT}`;
  ctx.fillText(grade, 640, 252);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GRADE', 640, 292);
  ctx.font = `38px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${'★'.repeat(game.lastStars)}${'☆'.repeat(3 - game.lastStars)}`, 640, 340);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#06d6a0';
  ctx.fillText(run.beatChallenge ? 'CHALLENGE BEATEN +300' : `Challenge: ${challengeFor(run.sceneIndex).seconds}s @ 90%`, 640, 376);
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(`Best streak ${run.bestStreak} · Combo x${run.combo}`, 640, 404);
  ctx.fillText(`Mistakes ${run.mistakes} · Hints ${run.hintsUsed}`, 640, 428);
  ctx.fillText(`Time left ${formatClock(run.timeLeftTicks)}`, 640, 452);
  ctx.restore();

  const bonus = run.bonus || { timeBonus: 0, accuracyBonus: 0, challengeBonus: 0 };
  const findsScore = run.score - bonus.timeBonus - bonus.accuracyBonus - bonus.challengeBonus;
  ctx.save();
  ctx.fillStyle = '#141428';
  roundRect(ctx, 36, 530, 1208, 92, 14);
  ctx.fill();
  ctx.strokeStyle = '#4a4f7a';
  ctx.stroke();
  const columns = [
    ['FINDS & COMBOS', `+${findsScore}`],
    ['TIME BONUS', `+${bonus.timeBonus}`],
    ['ACCURACY BONUS', `+${bonus.accuracyBonus}`],
    ['CHALLENGE', `+${bonus.challengeBonus}`],
    ['TOTAL SCORE', String(run.score)],
  ];
  columns.forEach(([label, value], i) => {
    const cx = 156 + i * 242;
    ctx.textAlign = 'center';
    ctx.fillStyle = i === 4 ? '#ffd166' : '#ffffff';
    ctx.font = `900 ${i === 4 ? 30 : 24}px ${FONT}`;
    ctx.fillText(value, cx, 572);
    ctx.font = `bold 12.5px ${FONT}`;
    ctx.fillStyle = '#cfd3ff';
    ctx.fillText(label, cx, 598);
  });
  ctx.restore();

  const next = nextWorldPreview(run.sceneIndex);
  const nextMarks = { found: next.diffs.map(() => false), freshId: -1, pulseQuadrant: -1, pulseUntilTick: -1, revealId: -1, revealUntilTick: -1, missMark: null };
  paintPanelAt(ctx, { x: 36, y: 636, w: 132, h: 119 }, next, 'L', game.tick, nextMarks, '');
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 15px ${FONT}`;
  ctx.fillText('NEXT WORLD', 182, 656);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(`${next.theme.name}`, 182, 682);
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `13.5px ${FONT}`;
  ctx.fillText(`${next.diffs.length} differences · Sneaky ${sneakyDots(next.sceneIndex)}`, 182, 704);
  ctx.fillText(next.theme.tag, 182, 724);
  ctx.restore();

  const earned = game.lastAchievements.map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean);
  ctx.save();
  ctx.fillStyle = '#06d6a0';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(earned.length ? `🏆 ${earned.map((a) => a.name).join('   🏆 ')}` : 'No new achievements — hunt cleaner for Eagle Eye!', 36, 776);
  ctx.restore();

  const buttons = [];
  buttons.push({ ...drawButton(ctx, 520, 640, 230, 56, 'NEXT WORLD ▶', '', true), action: 'next' });
  buttons.push({ ...drawButton(ctx, 762, 640, 230, 56, 'REPLAY', '', false), action: 'restart' });
  buttons.push({ ...drawButton(ctx, 1004, 640, 230, 56, 'WORLD MAP', '', false), action: 'map' });
  return buttons;
}
