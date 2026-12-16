// Screenshot staging behind ?shot=cover|play|lens|win.
// Each scene drives the real rules to a fixed tick, so the frame is exactly
// what a player mid-hunt would see, and the same query always renders alike:
// the cover is a live hunt with five rings and seven hiding, play shows a
// 0:37 clock with a streak-4 burst, the lens magnifies a clock trick, and
// the win frame banks an S grade with the next world previewed.
import { buildScene } from './scenes.js';
import { createRun, finishRun, markAt, useHint } from './state.js';

/** Parse the shot query into staging instructions. */
export function shotParams(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (!shot) return null;
  return {
    shot,
    sceneIndex: Math.max(0, Math.min(17, Number(params.get('scene') || 0) || 0)),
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
 * Stage the cover hunt: five differences ringed, the loudest tricks
 * (recolour, vanish, sign text, direction) still hiding for the viewer.
 */
export function stageCoverRun(game) {
  const scene = game.coverScene;
  const run = createRun(scene, 'campaign', scene.sceneIndex);
  game.coverRun = run;
  const quietKinds = ['pattern', 'face', 'count', 'glow', 'accessory', 'shadow', 'reflection', 'lit-window'];
  const loudKinds = ['recolor', 'vanish', 'text', 'direction', 'flip', 'resize', 'appear', 'shift'];
  const quiet = scene.diffs.filter((d) => quietKinds.includes(d.kind)).map((d) => d.id);
  const loud = scene.diffs.filter((d) => loudKinds.includes(d.kind)).map((d) => d.id);
  const picks = [...quiet, ...loud].slice(0, 5);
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

/** Deterministic particle burst frozen mid-flight for the play screenshot. */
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
  const s = object.scale;
  if (object.kind === 'clock') return -Math.round(72 * s);
  if (object.kind === 'sign') return -Math.round(46 * s);
  if (object.kind === 'building' || object.kind === 'shelf') return -Math.round(52 * s);
  if (object.kind === 'telescope') return -Math.round(58 * s);
  return -22;
}

/** The best lens target: a central clock or telescope trick the 3x crop frames. */
export function pickLensTarget(scene) {
  const central = (d) => d.x >= 110 && d.x <= 450 && d.y >= 140 && d.y <= 430;
  const byKind = (kind, objectKinds) => scene.diffs.find(
    (d) => central(d) && d.kind === kind && objectKinds.includes(scene.objects[d.objectIndex].kind),
  );
  const onObject = (objectKinds) => scene.diffs.find(
    (d) => central(d) && objectKinds.includes(scene.objects[d.objectIndex].kind),
  );
  return byKind('direction', ['clock'])
    || byKind('text', ['clock'])
    || byKind('direction', ['telescope', 'sign'])
    || byKind('text', ['sign', 'building'])
    || byKind('direction', ['boat', 'vehicle'])
    || onObject(['clock', 'telescope', 'sign'])
    || scene.diffs.find((d) => central(d))
    || scene.diffs[0];
}

/** Set the whole game object to the requested screenshot scene. */
export function stageShot(game, params) {
  game.shotMode = true;
  game.tick = 300;
  game.mode = 'campaign';
  game.flicker = false;
  game.lens = false;
  game.keyboardCursor = false;
  game.missMark = null;
  game.message = null;
  game.particles = [];
  game.floatTexts = [];
  game.coverScene = buildScene(5);
  stageCoverRun(game);

  if (params.shot === 'cover') {
    game.screen = 'cover';
    game.sceneIndex = 5;
    game.scene = game.coverScene;
    game.run = game.coverRun;
    return game;
  }

  game.sceneIndex = params.sceneIndex;
  game.scene = buildScene(params.sceneIndex);
  game.run = createRun(game.scene, 'campaign', params.sceneIndex);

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
