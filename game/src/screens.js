// Screen painters for Doppel Dioramas: cover poster, world map, play HUD,
// pause, help and the results breakdown. Layout constants live here so input
// hit-testing and painting always agree.
import { ACHIEVEMENTS, MODES, TICKS_PER_SECOND, gradeFor, remainingCount } from './state.js';
import { SCENES, challengeFor, totalDifferences } from './scenes.js';
import { drawPanel, drawPanelFrame, drawParticles, drawSyncLens, roundRect, verticalGradient } from './draw.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PANEL_LEFT = { x: 24, y: 112, w: 600, h: 470 };
export const PANEL_RIGHT = { x: 656, y: 112, w: 600, h: 470 };
export const FLICKER_PANEL = { x: 340, y: 112, w: 600, h: 470 };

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
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, sub ? y + h / 2 - 10 : y + h / 2);
  if (sub) {
    ctx.font = `13px ${FONT}`;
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
  ctx.scale(rect.w / 560, rect.h / 440);
  drawPanel(ctx, scene, side, tick, marks);
  ctx.restore();
  drawPanelFrame(ctx, rect.x, rect.y, rect.w, rect.h, label);
}

/** Confetti dots drifting on ticks, identical for every viewer. */
export function drawConfetti(ctx, tick, count) {
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#f78c6b', '#c77dff'];
  for (let i = 0; i < count; i += 1) {
    const x = (i * 137 + 41) % VIEW_W;
    const y = ((i * 89 + tick * (0.4 + (i % 5) * 0.08)) % VIEW_H);
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, y, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Cover poster: giant title, twin hero panels with gold rings, mode buttons. */
export function drawCover(ctx, game) {
  ctx.fillStyle = verticalGradient(ctx, 0, VIEW_H, '#141428', '#3b2d5e');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawConfetti(ctx, game.tick, 46);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 84px ${FONT}`;
  ctx.shadowColor = '#ef476f';
  ctx.shadowBlur = 0;
  ctx.fillText('DOPPEL DIORAMAS', VIEW_W / 2, 92);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 25px ${FONT}`;
  ctx.fillText('Spot every sneaky difference across 12 isometric worlds', VIEW_W / 2, 132);
  ctx.restore();

  const hero = game.coverScene;
  const marks = { found: hero.diffs.map((d) => d.id < 3), freshId: 2, pulseQuadrant: -1, pulseUntilTick: -1, revealId: -1, revealUntilTick: -1, missMark: null };
  paintPanelAt(ctx, { x: 36, y: 158, w: 576, h: 372 }, hero, 'L', game.tick, marks, 'ORIGINAL');
  paintPanelAt(ctx, { x: 668, y: 158, w: 576, h: 372 }, hero, 'R', game.tick, marks, 'DOPPEL');
  drawChip(ctx, 594, 322, `FIND ${hero.diffs.length}`, '#ef476f', '#ffffff');
  drawChip(ctx, 588, 354, `${totalDifferences()} TOTAL`, '#06d6a0', '#10301f');

  const buttons = [];
  MODES.forEach((mode, i) => {
    const rect = drawButton(ctx, 56 + i * 300, 552, 272, 62, mode.name.toUpperCase(), mode.blurb, game.mode === mode.id);
    buttons.push({ ...rect, action: 'mode', value: mode.id });
  });
  const playSub = game.mode === 'daily'
    ? `Seed day ${game.dailyDay} of 30 · ← → changes day`
    : `Level ${game.sceneIndex + 1}: ${SCENES[game.sceneIndex].name}`;
  const play = drawButton(ctx, 440, 632, 400, 64, 'PLAY  ▶', playSub, true);
  buttons.push({ ...play, action: 'play' });
  const map = drawButton(ctx, 56, 632, 272, 64, 'WORLD MAP', 'Stars & unlocks', false);
  buttons.push({ ...map, action: 'map' });
  const help = drawButton(ctx, 952, 632, 272, 64, 'HOW TO PLAY', 'Keys, hints & scoring', false);
  buttons.push({ ...help, action: 'help' });

  let cx = 56;
  const chips = ['FLICKER-COMPARE', '3x SYNC LENS', 'COMBO x5', 'S-GRADE HUNTS', 'DAILY SEEDS 1-30', '12 WORLDS'];
  for (const chip of chips) cx += drawChip(ctx, cx, 716, chip, '#2e3357', '#ffd166') + 12;
  ctx.save();
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Click a difference on either panel · Arrows + Enter also work · F flickers · H hints · Esc pauses', VIEW_W / 2, 770);
  ctx.restore();
  return buttons;
}

/** World map: twelve level cards with stars, locks and challenge targets. */
export function drawMap(ctx, game) {
  ctx.fillStyle = verticalGradient(ctx, 0, VIEW_H, '#141428', '#232946');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawConfetti(ctx, game.tick, 24);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 52px ${FONT}`;
  ctx.fillText('WORLD MAP', VIEW_W / 2, 70);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillText(`Campaign stars: ${game.progress.stars.reduce((a, b) => a + b, 0)} / 36 · ${totalDifferences()} differences to hunt`, VIEW_W / 2, 104);
  ctx.restore();
  const buttons = [];
  SCENES.forEach((scene, i) => {
    const x = 48 + (i % 4) * 302;
    const y = 132 + Math.floor(i / 4) * 176;
    const locked = i > game.progress.unlocked;
    ctx.save();
    ctx.fillStyle = locked ? '#232336' : '#2e3357';
    roundRect(ctx, x, y, 278, 152, 14);
    ctx.fill();
    ctx.strokeStyle = i === game.sceneIndex ? '#ffd166' : '#4a4f7a';
    ctx.lineWidth = i === game.sceneIndex ? 3.4 : 1.6;
    ctx.stroke();
    ctx.fillStyle = locked ? '#8a8fa8' : '#ffffff';
    ctx.font = `bold 19px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${scene.name}`, x + 14, y + 30);
    ctx.font = `13.5px ${FONT}`;
    ctx.globalAlpha = 0.9;
    ctx.fillText(scene.tag, x + 14, y + 52);
    ctx.fillText(`${scene.diffs} differences · challenge ${challengeFor(i).seconds}s @ 90%`, x + 14, y + 74);
    ctx.globalAlpha = 1;
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = '#ffd166';
    const stars = game.progress.stars[i] || 0;
    ctx.fillText(locked ? '🔒 LOCKED' : `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`, x + 14, y + 112);
    if (game.progress.best[i]) {
      ctx.font = `13px ${FONT}`;
      ctx.fillStyle = '#cfd3ff';
      ctx.fillText(`Best ${game.progress.best[i]}`, x + 150, y + 112);
    }
    ctx.restore();
    if (!locked) buttons.push({ x, y, w: 278, h: 152, action: 'level', value: i });
  });
  const back = drawButton(ctx, 480, 692, 320, 56, 'BACK', '', true);
  buttons.push({ ...back, action: 'cover' });
  return buttons;
}

/** Top HUD: clock, score, combo meter, remaining counter and mode. */
export function drawHud(ctx, game) {
  const run = game.run;
  ctx.save();
  ctx.fillStyle = '#141428';
  ctx.fillRect(0, 0, VIEW_W, 100);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('DOPPEL DIORAMAS', 24, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(`${game.scene.theme.name} · ${MODES.find((m) => m.id === run.mode).name}${run.mode === 'daily' ? ` · Seed ${game.dailyDay}` : ''}`, 24, 62);
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `13.5px ${FONT}`;
  ctx.fillText(game.scene.theme.tag, 24, 84);

  const danger = run.mode !== 'zen' && run.timeLeftTicks < 20 * TICKS_PER_SECOND && !run.finished;
  ctx.fillStyle = danger && Math.floor(game.tick / 18) % 2 === 0 ? '#ef476f' : '#2e3357';
  roundRect(ctx, 520, 12, 150, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(run.mode === 'zen' ? '∞ ZEN' : formatClock(run.timeLeftTicks), 595, 39);
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText(run.freezeLeftTicks > 0 ? 'FROZEN ❄' : 'TIME LEFT', 595, 56);

  ctx.fillStyle = '#2e3357';
  roundRect(ctx, 686, 12, 170, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 28px ${FONT}`;
  ctx.fillText(String(run.score), 771, 37);
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SCORE', 771, 56);

  ctx.fillStyle = run.combo >= 4 ? '#ef476f' : '#2e3357';
  roundRect(ctx, 872, 12, 150, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 28px ${FONT}`;
  ctx.fillText(`x${run.combo}`, 947, 37);
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText(`COMBO · STREAK ${run.streak}`, 947, 56);

  ctx.fillStyle = '#06d6a0';
  roundRect(ctx, 1038, 12, 218, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#10301f';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText(`${remainingCount(run)} LEFT`, 1147, 39);
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText(`FOUND ${run.foundCount} / ${run.found.length}`, 1147, 56);
  ctx.restore();
}

/** Bottom bar: hint buttons, flicker/lens toggles and progress pips. */
export function drawPlayBar(ctx, game) {
  const run = game.run;
  const buttons = [];
  ctx.save();
  ctx.fillStyle = '#141428';
  ctx.fillRect(0, 594, VIEW_W, 206);
  const hintDefs = [
    { kind: 'pulse', label: 'PULSE HINT', key: 'H' },
    { kind: 'reveal', label: 'REVEAL ONE', key: 'R' },
    { kind: 'freeze', label: 'FREEZE 10s', key: 'T' },
  ];
  hintDefs.forEach((hint, i) => {
    const rect = drawButton(ctx, 24 + i * 216, 612, 200, 56, `${hint.label} ×${run.hints[hint.kind]}`, `Press ${hint.key}`, run.hints[hint.kind] > 0);
    buttons.push({ ...rect, action: 'hint', value: hint.kind });
  });
  const flick = drawButton(ctx, 680, 612, 200, 56, game.flicker ? 'FLICKER ON' : 'FLICKER', 'Hold Space or F', game.flicker);
  buttons.push({ ...flick, action: 'flicker' });
  const lens = drawButton(ctx, 896, 612, 200, 56, game.lens ? '3x LENS ON' : '3x LENS', 'Move mouse · + / -', game.lens);
  buttons.push({ ...lens, action: 'lens' });
  const pause = drawButton(ctx, 1112, 612, 144, 56, 'PAUSE', 'Esc', false);
  buttons.push({ ...pause, action: 'pause' });

  run.found.forEach((found, i) => {
    ctx.fillStyle = found ? '#06d6a0' : '#4a4f7a';
    ctx.beginPath();
    ctx.arc(44 + i * 30, 700, 10, 0, Math.PI * 2);
    ctx.fill();
    if (found) {
      ctx.strokeStyle = '#10301f';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(39 + i * 30, 700);
      ctx.lineTo(43 + i * 30, 704);
      ctx.lineTo(50 + i * 30, 695);
      ctx.stroke();
    }
  });
  const challenge = challengeFor(run.sceneIndex);
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `14.5px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`Challenge: clear in ${challenge.seconds}s at 90% accuracy for +300 · Wrong tap: -5s & combo reset · Streaks earn Pulse hints`, 24, 736);
  ctx.fillText('Click either panel · Arrows move the twin cursor · Enter marks · Space/F flicker-compare · H pulse · R reveal · T freeze · Esc pause', 24, 762);
  ctx.restore();
  return buttons;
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
    drawChip(ctx, 540, 596 - 34, 'FLICKER-COMPARE · changes pop!', '#ef476f', '#ffffff');
    ctx.save();
    ctx.fillStyle = '#cfd3ff';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('The two pictures alternate in one frame — anything that jumps is a difference.', VIEW_W / 2, 600);
    ctx.restore();
  } else {
    paintPanelAt(ctx, PANEL_LEFT, game.scene, 'L', game.tick, marks, 'ORIGINAL');
    paintPanelAt(ctx, PANEL_RIGHT, game.scene, 'R', game.tick, marks, 'DOPPEL');
  }
  if (game.lens && !game.flicker) {
    const rects = [PANEL_LEFT, PANEL_RIGHT];
    for (const rect of rects) {
      ctx.save();
      ctx.translate(rect.x, rect.y);
      ctx.scale(rect.w / 560, rect.h / 440);
      drawSyncLens(ctx, game.scene, rect === PANEL_LEFT ? 'L' : 'R', game.tick, game.cursor.x, game.cursor.y, marks);
      ctx.restore();
    }
  }
  if (!game.lens && game.keyboardCursor) {
    for (const rect of [PANEL_LEFT, PANEL_RIGHT]) {
      const cx = rect.x + (game.cursor.x / 560) * rect.w;
      const cy = rect.y + (game.cursor.y / 440) * rect.h;
      ctx.save();
      ctx.strokeStyle = '#4cc9f0';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.moveTo(cx - 22, cy);
      ctx.lineTo(cx + 22, cy);
      ctx.moveTo(cx, cy - 22);
      ctx.lineTo(cx, cy + 22);
      ctx.stroke();
      ctx.restore();
    }
  }
  drawParticles(ctx, game.particles);
  if (game.message && game.tick < game.message.untilTick) {
    ctx.save();
    ctx.font = `900 28px ${FONT}`;
    const bannerW = ctx.measureText(game.message.text).width + 44;
    ctx.fillStyle = 'rgba(20,20,40,0.82)';
    roundRect(ctx, VIEW_W / 2 - bannerW / 2, 150, bannerW, 44, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(game.message.text, VIEW_W / 2, 173);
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

/** How-to-play screen: goal, tools, scoring and keys. */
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
    ['GOAL', 'Two near-identical dioramas sit side by side. Click every sneaky change — recolours, vanished objects, flipped sails, new faces, swapped sign numbers — before the clock dies.'],
    ['FLICKER-COMPARE', 'Hold Space (or press F) and the two pictures alternate in one frame. Anything that jumps is a difference. The strongest spotting tool ever made.'],
    ['3x SYNC LENS', 'Toggle the lens (+ / -) and a magnifier follows your cursor on BOTH panels at once, locked to the same spot.'],
    ['HINTS', 'Pulse (H) lights the quadrant hiding a change. Reveal (R) rings one change. Freeze (T) stops the clock for 10 seconds. Fast streaks earn extra Pulses.'],
    ['SCORING', 'Each find banks 100 × your combo multiplier (up to x5). A wrong tap costs 5 seconds and resets the combo. Clear fast and clean for S grade, 3 stars and +300 challenge bonus.'],
    ['MODES', 'Campaign: 12 worlds with stars and unlocks. Blitz 90: clear world after world against one clock. Zen: no timer. Daily Seed: pick days 1-30 for a fresh layout.'],
    ['KEYS', 'Arrows move the twin cursor · Enter marks · Space/F flicker · H/R/T hints · + / - lens · Esc pause. Mouse and touch work on both panels.'],
  ];
  lines.forEach(([title, body], i) => {
    const y = 116 + i * 84;
    ctx.save();
    ctx.fillStyle = '#2e3357';
    roundRect(ctx, 90, y, 1100, 70, 12);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = `900 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(title, 116, y + 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = `16.5px ${FONT}`;
    wrapText(ctx, body, 116, y + 50, 1050, 20);
    ctx.restore();
  });
  void game;
  return [{ ...drawButton(ctx, 480, 714, 320, 56, 'BACK', '', true), action: 'cover' }];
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

/** Results screen: grade, stars, score breakdown, achievements and twin panels. */
export function drawWin(ctx, game) {
  ctx.fillStyle = verticalGradient(ctx, 0, VIEW_H, '#141428', '#3b2d5e');
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawConfetti(ctx, game.tick, 60);
  const run = game.run;
  const timeRatio = run.mode === 'zen' ? 0.5 : run.timeLeftTicks / Math.max(1, run.tick + run.timeLeftTicks);
  const grade = gradeFor(run.accuracy, timeRatio);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = run.won ? '#ffd166' : '#ef476f';
  ctx.font = `900 66px ${FONT}`;
  ctx.fillText(run.won ? 'WORLD CLEARED!' : 'TIME UP!', VIEW_W / 2, 84);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 21px ${FONT}`;
  ctx.fillText(`${game.scene.theme.name} · Found ${run.foundCount} of ${run.found.length} · Accuracy ${Math.round(run.accuracy * 100)}%`, VIEW_W / 2, 120);
  ctx.restore();

  const marks = { found: run.found, freshId: -1, pulseQuadrant: -1, pulseUntilTick: -1, revealId: -1, revealUntilTick: -1, missMark: null };
  paintPanelAt(ctx, { x: 36, y: 140, w: 470, h: 300 }, game.scene, 'L', game.tick, marks, 'ORIGINAL');
  paintPanelAt(ctx, { x: 774, y: 140, w: 470, h: 300 }, game.scene, 'R', game.tick, marks, 'DOPPEL');

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e3357';
  roundRect(ctx, 540, 150, 200, 280, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 92px ${FONT}`;
  ctx.fillText(grade, 640, 258);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GRADE', 640, 292);
  ctx.font = `34px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${'★'.repeat(game.lastStars)}${'☆'.repeat(3 - game.lastStars)}`, 640, 336);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#cfd3ff';
  ctx.fillText(run.beatChallenge ? 'CHALLENGE BEATEN +300' : `Challenge: ${challengeFor(run.sceneIndex).seconds}s @ 90%`, 640, 368);
  ctx.font = `bold 13.5px ${FONT}`;
  ctx.fillText(`Best streak ${run.bestStreak}`, 640, 392);
  ctx.fillText(`Mistakes ${run.mistakes} · Hints ${run.hintsUsed}`, 640, 412);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#141428';
  roundRect(ctx, 36, 462, 1208, 128, 14);
  ctx.fill();
  ctx.strokeStyle = '#4a4f7a';
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${run.score}`, 60, 500);
  ctx.fillStyle = '#ffffff';
  ctx.font = `17px ${FONT}`;
  const bonus = run.bonus || { timeBonus: 0, accuracyBonus: 0, challengeBonus: 0 };
  ctx.fillText(`Finds & combos + time bonus ${bonus.timeBonus} + accuracy bonus ${bonus.accuracyBonus} + challenge ${bonus.challengeBonus} · Hints used ${run.hintsUsed}`, 60, 532);
  const earned = game.lastAchievements.map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean);
  ctx.fillStyle = '#06d6a0';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(earned.length ? `Achievements: ${earned.map((a) => `🏆 ${a.name}`).join('   ')}` : 'No new achievements this run — hunt cleaner for Eagle Eye!', 60, 564);
  ctx.restore();

  const buttons = [];
  buttons.push({ ...drawButton(ctx, 56, 622, 360, 62, 'NEXT WORLD ▶', '', true), action: 'next' });
  buttons.push({ ...drawButton(ctx, 460, 622, 360, 62, 'REPLAY WORLD', '', false), action: 'restart' });
  buttons.push({ ...drawButton(ctx, 864, 622, 360, 62, 'WORLD MAP', '', false), action: 'map' });
  ctx.save();
  ctx.fillStyle = '#cfd3ff';
  ctx.font = `14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Every gold ring above is a difference you caught. Replay for S grade, or chase the next diorama.', VIEW_W / 2, 730);
  ctx.restore();
  return buttons;
}
