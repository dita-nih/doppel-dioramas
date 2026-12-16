// Screenshot staging behind ?shot=cover|wipe|lens|win.
// Each scene drives the real rules to a fixed tick, so the frame is exactly
// what a player mid-hunt would see, and the same query always renders alike:
// the cover is a live lighthouse hunt with four rings, six hiding and the
// beam trick still visible; wipe splits the Sunset Express mid-slide with
// the car-count difference cut in two; the lens magnifies the giant balloon
// recolour; the win frame banks an S grade with the stamp collected.
import { buildScene } from './scenes.js';
import { createRun, finishRun, markAt, useHint } from './state.js';

/** Parse the shot query into staging instructions. */
export function shotParams(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (!shot) return null;
  return {
    shot,
    sceneIndex: Math.max(0, Math.min(19, Number(params.get('scene') || 0) || 0)),
    found: Math.max(0, Number(params.get('found') || 4) || 0),
  };
}

/** Mark the given difference ids found through the real scoring path. */
export function stageFinds(game, ids, tickStep = 120) {
  const run = game.run;
  run.tick = 60;
  for (const id of ids) {
    const diff = game.scene.diffs[id];
    if (!diff || run.found[id]) continue;
    run.tick += tickStep;
    markAt(run, game.scene, diff.x, diff.y);
    game.freshId = diff.id;
  }
  return run;
}

/**
 * Stage the cover hunt on Lighthouse Point: four quiet differences ringed,
 * six still hiding — including the giant beam trick (diff 0, the hero's
 * signature), which must read at thumbnail size.
 */
export function stageCoverRun(game) {
  const scene = game.coverScene;
  const run = createRun(scene, 'campaign', scene.sceneIndex);
  game.coverRun = run;
  const quietKinds = ['pattern', 'face', 'count', 'glow', 'accessory', 'shadow', 'reflection', 'lit-window'];
  const quiet = scene.diffs.filter((d) => quietKinds.includes(d.kind)).map((d) => d.id);
  const rest = scene.diffs.map((d) => d.id).filter((id) => id !== 0 && !quiet.includes(id));
  const picks = [...quiet, ...rest].slice(0, 4);
  run.tick = 60;
  for (const id of picks) {
    const diff = scene.diffs[id];
    run.tick += 150;
    markAt(run, scene, diff.x, diff.y);
    game.coverFreshId = diff.id;
  }
  run.tick = 660;
  run.timeLeftTicks = 84 * 60;
  return run;
}

/** Deterministic particle burst frozen mid-flight for the wipe screenshot. */
export function stageBurst(game, diff, age) {
  const colors = ['#ffd166', '#06d6a0', '#4cc9f0', '#ef476f', '#ffffff'];
  game.particles = [];
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2;
    game.particles.push({
      x: diff.x, y: diff.y - 16,
      vx: Math.cos(angle) * (1.6 + (i % 3) * 0.6),
      vy: Math.sin(angle) * 1.8 - 0.9,
      age: age + (i % 4),
      color: colors[i % colors.length],
    });
  }
  game.floatTexts = [{ text: `FOUND +${100 * game.run.combo}`, x: diff.x, y: diff.y - 34, age: 12 }];
}

/** Vertical lens offset so the magnifier centres on the readable part. */
export function lensOffsetFor(scene, diff) {
  const object = scene.objects[diff.objectIndex];
  if (!object) return -20;
  if (object.kind === 'hero') return -34;
  if (object.kind === 'sign') return -46;
  if (object.kind === 'house') return -40;
  return -22;
}

/** The best lens target: the hero's giant signature trick, framed by the 3x crop. */
export function pickLensTarget(scene) {
  return scene.diffs.find((d) => d.objectIndex === scene.heroIndex) || scene.diffs[0];
}

/** The wipe target: the hero diff the slider should split in two. */
export function pickWipeTarget(scene) {
  return scene.diffs.find((d) => d.objectIndex === scene.heroIndex) || scene.diffs[0];
}

/** Set the whole game object to the requested screenshot scene. */
export function stageShot(game, params) {
  game.shotMode = true;
  game.tick = 300;
  game.mode = 'campaign';
  game.flicker = false;
  game.lens = false;
  game.wipeOn = false;
  game.wipeX = 0.5;
  game.keyboardCursor = false;
  game.missMark = null;
  game.message = null;
  game.particles = [];
  game.floatTexts = [];
  game.coverScene = buildScene(0);
  stageCoverRun(game);

  if (params.shot === 'cover') {
    game.screen = 'cover';
    game.sceneIndex = 0;
    game.scene = game.coverScene;
    game.run = game.coverRun;
    return game;
  }

  game.sceneIndex = params.sceneIndex;
  game.scene = buildScene(params.sceneIndex);
  game.run = createRun(game.scene, 'campaign', params.sceneIndex);

  if (params.shot === 'wipe') {
    game.screen = 'play';
    const target = pickWipeTarget(game.scene);
    const others = game.scene.diffs.filter((d) => d.id !== target.id).slice(0, 4).map((d) => d.id);
    stageFinds(game, others, 120);
    game.run.tick = 110 * 60;
    game.run.timeLeftTicks = 37 * 60;
    game.run.wipeUsed = true;
    game.wipeOn = true;
    game.wipeX = Math.max(0.2, Math.min(0.8, target.x / 560));
    useHint(game.run, game.scene, 'pulse');
    game.run.pulseUntilTick = 99999;
    const fresh = game.scene.diffs.filter((d) => game.run.found[d.id] && d.y >= 180).pop() || game.scene.diffs[game.freshId];
    game.freshId = fresh.id;
    stageBurst(game, fresh, 9);
    return game;
  }
  if (params.shot === 'play') {
    game.screen = 'play';
    stageFinds(game, [0, 1, 2, 3], 120);
    game.run.tick = 110 * 60;
    game.run.timeLeftTicks = 37 * 60;
    useHint(game.run, game.scene, 'pulse');
    game.run.pulseUntilTick = 99999;
    const fresh = game.scene.diffs[game.freshId];
    stageBurst(game, fresh, 9);
    return game;
  }
  if (params.shot === 'lens') {
    game.screen = 'play';
    const target = pickLensTarget(game.scene);
    const others = game.scene.diffs.filter((d) => d.id !== target.id).slice(0, 3).map((d) => d.id);
    stageFinds(game, others, 150);
    game.run.timeLeftTicks = 96 * 60;
    game.lens = true;
    game.cursor = { x: target.x, y: target.y + lensOffsetFor(game.scene, target) };
    game.message = null;
    return game;
  }
  if (params.shot === 'flicker') {
    game.screen = 'play';
    stageFinds(game, [0, 1, 2, 3, 4], 120);
    game.flicker = true;
    game.tick = 322;
    return game;
  }
  if (params.shot === 'win') {
    game.screen = 'win';
    stageFinds(game, game.scene.diffs.map((d) => d.id), 90);
    game.run.timeLeftTicks = 100 * 60;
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
