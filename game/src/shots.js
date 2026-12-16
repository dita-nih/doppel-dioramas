// Screenshot staging behind ?shot=cover|play|lens|win.
// Each scene drives the real rules to a fixed tick, so the frame is exactly
// what a player mid-hunt would see, and the same query always renders alike.
import { buildScene } from './scenes.js';
import { createRun, finishRun, markAt } from './state.js';

/** Parse the shot query into staging instructions. */
export function shotParams(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (!shot) return null;
  return {
    shot,
    sceneIndex: Math.max(0, Math.min(11, Number(params.get('scene') || 0) || 0)),
    found: Math.max(0, Number(params.get('found') || 4) || 0),
  };
}

/** Mark the first `count` differences found through the real scoring path. */
export function stageFinds(game, count) {
  const run = game.run;
  run.tick = 60;
  for (let i = 0; i < count && i < game.scene.diffs.length; i += 1) {
    run.tick += 120;
    const diff = game.scene.diffs[i];
    markAt(run, game.scene, diff.x, diff.y);
    game.freshId = diff.id;
  }
  run.tick = 640;
  run.timeLeftTicks = Math.max(run.timeLeftTicks, 84 * 60);
}

/** Set the whole game object to the requested screenshot scene. */
export function stageShot(game, params) {
  game.shotMode = true;
  game.tick = 300;
  game.sceneIndex = params.sceneIndex;
  game.mode = 'campaign';
  game.scene = buildScene(params.sceneIndex);
  game.coverScene = buildScene(0);
  game.run = createRun(game.scene, 'campaign', params.sceneIndex);
  game.flicker = false;
  game.lens = false;
  game.keyboardCursor = false;
  game.missMark = null;
  game.message = null;
  game.particles = [];

  if (params.shot === 'cover') {
    game.screen = 'cover';
    return game;
  }
  if (params.shot === 'play') {
    game.screen = 'play';
    stageFinds(game, params.found);
    game.message = { text: `FOUND! +${100 * game.run.combo}`, untilTick: 99999 };
    return game;
  }
  if (params.shot === 'lens') {
    game.screen = 'play';
    stageFinds(game, 3);
    game.lens = true;
    const central = game.scene.diffs.filter((d) => d.x > 150 && d.x < 410 && d.y > 150 && d.y < 350);
    const target = central[0] || game.scene.diffs[4] || game.scene.diffs[0];
    game.cursor = { x: target.x, y: target.y - 10 };
    game.run.pulseQuadrant = 3;
    game.run.pulseUntilTick = 99999;
    game.message = { text: 'SYNC LENS 3x · PULSE HINT', untilTick: 99999 };
    return game;
  }
  if (params.shot === 'flicker') {
    game.screen = 'play';
    stageFinds(game, 5);
    game.flicker = true;
    game.tick = 322;
    return game;
  }
  if (params.shot === 'win') {
    game.screen = 'win';
    stageFinds(game, game.scene.diffs.length);
    finishRun(game.run, true);
    game.progress.stars[params.sceneIndex] = 3;
    game.progress.best[params.sceneIndex] = game.run.score;
    game.lastStars = 3;
    game.lastAchievements = ['eagle-eye', 'speedster', 'combo-king'];
    return game;
  }
  game.screen = 'cover';
  return game;
}
