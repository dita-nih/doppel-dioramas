// Postcard Twins boot and main loop: owns the game object, advances ticks,
// routes input to the rules in state.js and paints through screens.js.
import { buildScene, SCENES } from './scenes.js';
import { BLITZ_CLEAR_BONUS_TICKS, achievementsFor, createRun, dailySceneIndex, starsFor, tickRun, markAt, useHint } from './state.js';
import { VIEW_H, VIEW_W, drawCover, drawHelp, drawJournal, drawMap, drawPause, drawPlay, drawWin } from './screens.js';
import { buttonAt, eventPoint, moveCursor, onWipeHandle, panelPointAt, wipePositionAt } from './input.js';
import { initAudio, playClickSound, playFindSound, playLoseSound, playMissSound, playWinSound } from './audio.js';
import { shotParams, stageCoverRun, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusLine = document.getElementById('status');

/** Load campaign progress, tolerating storage that refuses. */
export function loadProgress() {
  const fallback = { stars: SCENES.map(() => 0), best: SCENES.map(() => 0), unlocked: 0, achievements: [] };
  try {
    const raw = window.localStorage.getItem('postcard-twins-progress');
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const merged = { ...fallback, ...parsed };
    // Pad older saves up to twenty postcards.
    merged.stars = SCENES.map((_, i) => merged.stars[i] || 0);
    merged.best = SCENES.map((_, i) => merged.best[i] || 0);
    merged.unlocked = Math.min(SCENES.length - 1, merged.unlocked || 0);
    return merged;
  } catch {
    return fallback;
  }
}

/** Save campaign progress, tolerating storage that refuses. */
export function saveProgress(progress) {
  try {
    window.localStorage.setItem('postcard-twins-progress', JSON.stringify(progress));
  } catch {
    // Progress simply lasts for this visit.
  }
}

/** Fresh game object at the cover screen. */
export function createGame() {
  const progress = loadProgress();
  return {
    screen: 'cover',
    tick: 0,
    mode: 'campaign',
    sceneIndex: Math.min(progress.unlocked, SCENES.length - 1),
    dailyDay: 16,
    scene: buildScene(0),
    coverScene: buildScene(0),
    coverRun: null,
    coverFreshId: -1,
    run: null,
    flicker: false,
    flickerHeld: false,
    wipeOn: false,
    wipeX: 0.5,
    draggingWipe: false,
    lens: false,
    keyboardCursor: false,
    cursor: { x: 280, y: 220 },
    freshId: -1,
    missMark: null,
    message: null,
    particles: [],
    floatTexts: [],
    buttons: [],
    progress,
    lastStars: 0,
    lastAchievements: [],
    blitzCleared: 0,
    shotMode: false,
  };
}

const game = createGame();
game.run = createRun(game.scene, game.mode, game.sceneIndex);
stageCoverRun(game);

/** Announce a line to screen readers and the message banner. */
export function announce(text, bannerTicks) {
  if (statusLine) statusLine.textContent = text;
  if (bannerTicks) game.message = { text, untilTick: game.tick + bannerTicks };
}

/** Start (or restart) the current world in the current mode. */
export function startRun() {
  const seed = game.mode === 'daily' ? game.dailyDay : undefined;
  game.scene = buildScene(game.sceneIndex, seed);
  game.run = createRun(game.scene, game.mode, game.sceneIndex);
  game.freshId = -1;
  game.missMark = null;
  game.particles = [];
  game.floatTexts = [];
  game.flicker = false;
  game.wipeOn = false;
  game.wipeX = 0.5;
  game.screen = 'play';
  announce(`${game.scene.theme.name}: find ${game.scene.diffs.length} differences.`, 150);
}

/** Sparkle burst at a panel point, mirrored on both panels. */
export function burstParticles(x, y) {
  const colors = ['#ffd166', '#06d6a0', '#4cc9f0', '#ef476f', '#ffffff'];
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2;
    game.particles.push({
      x, y: y - 16,
      vx: Math.cos(angle) * (1.6 + (i % 3) * 0.6),
      vy: Math.sin(angle) * 1.8 - 0.9,
      age: 0,
      color: colors[i % colors.length],
    });
  }
}

/** Settle a finished run into progress, stars and achievements. */
export function settleRun() {
  const run = game.run;
  game.lastStars = starsFor(run);
  game.lastAchievements = achievementsFor(run);
  if (run.won && game.mode === 'campaign') {
    game.progress.stars[run.sceneIndex] = Math.max(game.progress.stars[run.sceneIndex] || 0, game.lastStars);
    game.progress.best[run.sceneIndex] = Math.max(game.progress.best[run.sceneIndex] || 0, run.score);
    game.progress.unlocked = Math.min(SCENES.length - 1, Math.max(game.progress.unlocked, run.sceneIndex + 1));
    if (game.progress.stars.every((s) => s > 0) && !game.progress.achievements.includes('world-tour')) {
      game.progress.achievements.push('world-tour');
      game.lastAchievements.push('world-tour');
    }
  }
  for (const id of game.lastAchievements) {
    if (!game.progress.achievements.includes(id)) game.progress.achievements.push(id);
  }
  saveProgress(game.progress);
  if (run.won) playWinSound(); else playLoseSound();
  announce(run.won ? `Postcard complete! Score ${run.score}.` : 'Time up!');
  game.screen = 'win';
}

/** Judge a tap at panel coordinates through the scoring rules. */
export function tapPanel(x, y) {
  if (game.screen !== 'play' || !game.run || game.run.finished) return;
  const result = markAt(game.run, game.scene, x, y);
  if (result.hit) {
    game.freshId = result.diffId;
    const diff = game.scene.diffs[result.diffId];
    burstParticles(diff.x, diff.y);
    game.floatTexts.push({ text: `FOUND +${result.gained}`, x: diff.x, y: diff.y - 34, age: 0 });
    playFindSound(result.combo);
    announce(`Found! +${result.gained} · ${game.run.found.length - game.run.foundCount} left.`, 110);
    if (game.run.finished) {
      if (game.mode === 'blitz' && game.run.won) {
        game.blitzCleared += 1;
        const carried = game.run.timeLeftTicks + BLITZ_CLEAR_BONUS_TICKS;
        game.sceneIndex = (game.sceneIndex + 1) % SCENES.length;
        startRun();
        game.run.timeLeftTicks = carried;
        announce(`Blitz postcard cleared! +10s · ${game.blitzCleared} postcards down.`, 150);
        return;
      }
      settleRun();
    }
  } else {
    game.missMark = { x, y, tick: game.tick };
    playMissSound();
    announce('Not a difference. -5 seconds.', 90);
    if (game.run.finished) settleRun();
  }
}

/** Spend a hint and narrate what it did. */
export function spendHint(kind) {
  const result = useHint(game.run, game.scene, kind);
  if (!result.ok) {
    announce('No hint of that kind left.', 90);
    return;
  }
  playClickSound();
  if (kind === 'pulse') announce('Pulse hint: the lit quadrant hides a change.', 150);
  if (kind === 'reveal') announce('Reveal hint: one change is ringed in blue.', 150);
  if (kind === 'freeze') announce('Clock frozen for 10 seconds.', 150);
}

/** Route a button action. */
export function handleAction(button) {
  playClickSound();
  const { action, value } = button;
  if (action === 'mode') { game.mode = value; announce(`${value} mode selected.`); }
  if (action === 'play') startRun();
  if (action === 'map') game.screen = 'map';
  if (action === 'journal') game.screen = 'journal';
  if (action === 'help') game.screen = 'help';
  if (action === 'cover') game.screen = 'cover';
  if (action === 'level') { game.sceneIndex = value; game.mode = 'campaign'; startRun(); }
  if (action === 'hint') spendHint(value);
  if (action === 'flicker') { game.flicker = !game.flicker; if (game.flicker) game.wipeOn = false; }
  if (action === 'wipe') {
    game.wipeOn = !game.wipeOn;
    if (game.wipeOn) { game.flicker = false; if (game.run) game.run.wipeUsed = true; }
    announce(game.wipeOn ? 'Wipe-Compare on: drag the slider to split A and B.' : 'Wipe-Compare off.', 130);
  }
  if (action === 'lens') game.lens = !game.lens;
  if (action === 'pause') game.screen = 'pause';
  if (action === 'resume') game.screen = 'play';
  if (action === 'restart') startRun();
  if (action === 'next') {
    game.sceneIndex = (game.sceneIndex + 1) % SCENES.length;
    if (game.mode === 'daily') game.dailyDay = (game.dailyDay % 30) + 1;
    startRun();
  }
}

/** Pointer press: buttons first, then panel taps. */
export function onPointerDown(event) {
  initAudio();
  const point = eventPoint(canvas, event);
  const button = buttonAt(game.buttons, point.x, point.y);
  if (button) {
    handleAction(button);
    return;
  }
  if (game.screen === 'play' && onWipeHandle(game, point.x, point.y)) {
    game.draggingWipe = true;
    const pos = wipePositionAt(game, point.x, point.y);
    if (pos !== null) game.wipeX = pos;
    return;
  }
  if (game.screen === 'play') {
    const panel = panelPointAt(game, point.x, point.y);
    if (panel) {
      game.cursor = { x: panel.x, y: panel.y };
      tapPanel(panel.x, panel.y);
    }
  }
}

/** Pointer move: the wipe slider, sync lens and keyboard cursor follow. */
export function onPointerMove(event) {
  const point = eventPoint(canvas, event);
  if (game.draggingWipe) {
    const pos = wipePositionAt(game, point.x, point.y);
    if (pos !== null) game.wipeX = pos;
    return;
  }
  const panel = panelPointAt(game, point.x, point.y);
  if (panel) {
    game.cursor = { x: panel.x, y: panel.y };
    game.keyboardCursor = false;
  }
}

/** Pointer release: the wipe drag ends. */
export function onPointerUp() {
  game.draggingWipe = false;
}

/** Keyboard controls for the whole game. */
export function onKeyDown(event) {
  initAudio();
  const key = event.key;
  if (key === 'Escape') {
    if (game.screen === 'play') game.screen = 'pause';
    else if (game.screen === 'pause') game.screen = 'play';
    else game.screen = 'cover';
    return;
  }
  if (game.screen !== 'play') {
    if (key === 'Enter' && game.screen === 'cover') startRun();
    if (game.screen === 'cover' && game.mode === 'daily' && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      game.dailyDay = Math.max(1, Math.min(30, game.dailyDay + (key === 'ArrowRight' ? 1 : -1)));
      game.sceneIndex = dailySceneIndex(game.dailyDay);
      announce(`Daily Seed day ${game.dailyDay}: ${SCENES[game.sceneIndex].name}.`);
    }
    return;
  }
  const step = event.shiftKey ? 26 : 12;
  if (key === 'ArrowLeft') moveCursor(game, -step, 0);
  else if (key === 'ArrowRight') moveCursor(game, step, 0);
  else if (key === 'ArrowUp') moveCursor(game, 0, -step);
  else if (key === 'ArrowDown') moveCursor(game, 0, step);
  else if (key === 'Enter') tapPanel(game.cursor.x, game.cursor.y);
  else if (key === ' ' || key.toLowerCase() === 'f') { game.flickerHeld = true; game.flicker = true; event.preventDefault(); }
  else if (key.toLowerCase() === 'w') handleAction({ action: 'wipe' });
  else if (key === '[') { game.wipeX = Math.max(0.04, game.wipeX - 0.05); if (game.run) game.run.wipeUsed = true; }
  else if (key === ']') { game.wipeX = Math.min(0.96, game.wipeX + 0.05); if (game.run) game.run.wipeUsed = true; }
  else if (key.toLowerCase() === 'h') spendHint('pulse');
  else if (key.toLowerCase() === 'r') spendHint('reveal');
  else if (key.toLowerCase() === 't') spendHint('freeze');
  else if (key === '+' || key === '=') game.lens = true;
  else if (key === '-' || key === '_') game.lens = false;
}

/** Releasing Space ends the held flicker. */
export function onKeyUp(event) {
  if ((event.key === ' ' || event.key.toLowerCase() === 'f') && game.flickerHeld) {
    game.flickerHeld = false;
    game.flicker = false;
  }
}

/** Advance one tick of simulation (frozen in screenshot mode). */
export function stepGame() {
  if (game.shotMode) return;
  game.tick += 1;
  for (const particle of game.particles) particle.age += 1;
  game.particles = game.particles.filter((p) => p.age < 40);
  for (const float of game.floatTexts) float.age += 1;
  game.floatTexts = game.floatTexts.filter((f) => f.age < 70);
  if (game.screen === 'play' && game.run && !game.run.finished) {
    const event = tickRun(game.run);
    if (event === 'timeout') settleRun();
  }
}

/** Paint the current screen and refresh its button list. */
export function renderGame() {
  if (game.screen === 'cover') game.buttons = drawCover(ctx, game);
  else if (game.screen === 'map') game.buttons = drawMap(ctx, game);
  else if (game.screen === 'journal') game.buttons = drawJournal(ctx, game);
  else if (game.screen === 'help') game.buttons = drawHelp(ctx, game);
  else if (game.screen === 'pause') game.buttons = drawPause(ctx, game);
  else if (game.screen === 'win') game.buttons = drawWin(ctx, game);
  else game.buttons = drawPlay(ctx, game);
}

/** Main loop: fixed tick steps, then paint. */
export function loop() {
  stepGame();
  renderGame();
  requestAnimationFrame(loop);
}

const staged = shotParams(window.location.search);
if (staged) stageShot(game, staged);

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('touchstart', onPointerDown, { passive: true });
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
announce('Postcard Twins: spot the differences across 20 giant postcards.');
requestAnimationFrame(loop);
