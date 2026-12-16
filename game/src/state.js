// Run rules for Postcard Twins: scoring, combos, hints, grades and achievements.
// Pure logic over tick counts (60 ticks = 1 second) — no clocks, no DOM.
import { challengeFor, diffAt, quadrantOf, timeLimitFor } from './scenes.js';

export const TICKS_PER_SECOND = 60;
export const WRONG_CLICK_PENALTY_TICKS = 5 * TICKS_PER_SECOND;
export const FAST_FIND_TICKS = 5 * TICKS_PER_SECOND;
export const FREEZE_TICKS = 10 * TICKS_PER_SECOND;
export const BLITZ_CLEAR_BONUS_TICKS = 10 * TICKS_PER_SECOND;

/** Daily mode: the seed day (1-30) also picks which postcard is on duty. */
export function dailySceneIndex(day) {
  return ((Math.max(1, Math.min(30, day)) - 1) % 20);
}

export const MODES = [
  { id: 'campaign', name: 'Campaign', blurb: '20 postcards, 60 stars & stamps' },
  { id: 'blitz', name: 'Blitz 90', blurb: '90 seconds, postcard after postcard' },
  { id: 'zen', name: 'Zen', blurb: 'No timer, pure hunting' },
  { id: 'daily', name: 'Daily Seed', blurb: 'A fresh layout for days 1-30' },
];

/** Combo multiplier for a streak of fast finds: x1 up to x5. */
export function comboMultiplier(streak) {
  if (streak <= 1) return 1;
  return Math.min(5, 1 + Math.floor((streak - 1) / 2) + (streak >= 6 ? 1 : 0));
}

/** Letter grade from accuracy and the share of the clock left unused. */
export function gradeFor(accuracy, timeRatio) {
  const value = accuracy * 0.7 + Math.max(0, Math.min(1, timeRatio)) * 0.3;
  if (value >= 0.92) return 'S';
  if (value >= 0.8) return 'A';
  if (value >= 0.62) return 'B';
  return 'C';
}

/** Campaign stars (1-3) for a finished run. */
export function starsFor(run) {
  if (!run.finished) return 0;
  let stars = 1;
  if (run.accuracy >= 0.85) stars = 2;
  if (run.accuracy >= 0.95 && run.mistakes === 0) stars = 3;
  if (run.beatChallenge) stars = 3;
  return stars;
}

/** Start a run of one scene in one mode. */
export function createRun(scene, mode, sceneIndex) {
  const limitSeconds = mode === 'blitz' ? 90 : mode === 'zen' ? 0 : timeLimitFor(sceneIndex);
  return {
    mode,
    sceneIndex,
    found: scene.diffs.map(() => false),
    foundCount: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    combo: 1,
    mistakes: 0,
    taps: 0,
    hintsUsed: 0,
    hints: { pulse: 2, reveal: 1, freeze: 1 },
    tick: 0,
    lastFindTick: -FAST_FIND_TICKS,
    timeLeftTicks: limitSeconds * TICKS_PER_SECOND,
    freezeLeftTicks: 0,
    pulseQuadrant: -1,
    pulseUntilTick: -1,
    revealId: -1,
    revealUntilTick: -1,
    finished: false,
    won: false,
    wipeUsed: false,
    accuracy: 1,
    beatChallenge: false,
    events: [],
  };
}

/** Differences still hiding in this run. */
export function remainingCount(run) {
  return run.found.length - run.foundCount;
}

/** Advance the run clock by one tick; returns 'timeout' when the clock dies. */
export function tickRun(run) {
  if (run.finished) return null;
  run.tick += 1;
  if (run.freezeLeftTicks > 0) {
    run.freezeLeftTicks -= 1;
  } else if (run.mode !== 'zen') {
    run.timeLeftTicks -= 1;
    if (run.timeLeftTicks <= 0) {
      run.timeLeftTicks = 0;
      finishRun(run, false);
      return 'timeout';
    }
  }
  return null;
}

/** Close a run and settle accuracy, challenge and score bonuses. */
export function finishRun(run, won) {
  if (run.finished) return run;
  run.finished = true;
  run.won = won;
  run.accuracy = run.taps === 0 ? 1 : run.foundCount / run.taps;
  const challenge = challengeFor(run.sceneIndex);
  const secondsUsed = run.tick / TICKS_PER_SECOND;
  run.beatChallenge = won && secondsUsed <= challenge.seconds && run.accuracy >= challenge.accuracy;
  if (won) {
    const timeBonus = run.mode === 'zen' ? 0 : Math.round(run.timeLeftTicks / TICKS_PER_SECOND) * 10;
    const accuracyBonus = Math.round(run.accuracy * 200);
    const challengeBonus = run.beatChallenge ? 300 : 0;
    run.score += timeBonus + accuracyBonus + challengeBonus;
    run.bonus = { timeBonus, accuracyBonus, challengeBonus };
  }
  return run;
}

/**
 * Judge a tap at panel coordinates. A hit banks base points times the combo
 * multiplier; a miss costs five seconds and breaks the streak.
 */
export function markAt(run, scene, x, y) {
  if (run.finished) return { hit: false, reason: 'finished' };
  run.taps += 1;
  const diff = diffAt(scene, x, y);
  if (diff && !run.found[diff.id]) {
    run.found[diff.id] = true;
    run.foundCount += 1;
    run.streak = run.tick - run.lastFindTick <= FAST_FIND_TICKS ? run.streak + 1 : 1;
    run.lastFindTick = run.tick;
    run.bestStreak = Math.max(run.bestStreak, run.streak);
    run.combo = comboMultiplier(run.streak);
    const gained = 100 * run.combo;
    run.score += gained;
    if (run.streak > 0 && run.streak % 4 === 0) run.hints.pulse += 1;
    run.events.push({ type: 'find', diffId: diff.id, x: diff.x, y: diff.y, gained, tick: run.tick });
    if (remainingCount(run) === 0) finishRun(run, true);
    return { hit: true, diffId: diff.id, gained, combo: run.combo };
  }
  run.mistakes += 1;
  run.streak = 0;
  run.combo = 1;
  if (run.mode !== 'zen') run.timeLeftTicks = Math.max(0, run.timeLeftTicks - WRONG_CLICK_PENALTY_TICKS);
  run.events.push({ type: 'miss', x, y, tick: run.tick });
  if (run.mode !== 'zen' && run.timeLeftTicks <= 0) finishRun(run, false);
  return { hit: false, reason: diff ? 'already-found' : 'miss' };
}

/** Spend a hint: pulse a quadrant, reveal one difference, or freeze the clock. */
export function useHint(run, scene, kind) {
  if (run.finished || run.hints[kind] <= 0) return { ok: false };
  const next = scene.diffs.find((d) => !run.found[d.id]);
  if (!next && kind !== 'freeze') return { ok: false };
  run.hints[kind] -= 1;
  run.hintsUsed += 1;
  if (kind === 'pulse') {
    run.pulseQuadrant = quadrantOf(next.x, next.y);
    run.pulseUntilTick = run.tick + 3 * TICKS_PER_SECOND;
    return { ok: true, quadrant: run.pulseQuadrant };
  }
  if (kind === 'reveal') {
    run.revealId = next.id;
    run.revealUntilTick = run.tick + 3 * TICKS_PER_SECOND;
    return { ok: true, diffId: next.id };
  }
  run.freezeLeftTicks += FREEZE_TICKS;
  return { ok: true, frozenSeconds: 10 };
}

/** Achievements a finished run earns, by id. */
export function achievementsFor(run) {
  const earned = [];
  if (run.won && run.mistakes === 0) earned.push('eagle-eye');
  if (run.won && run.hintsUsed === 0) earned.push('no-hint-hero');
  if (run.won && run.beatChallenge) earned.push('speedster');
  if (run.bestStreak >= 6) earned.push('combo-king');
  if (run.won && run.mode === 'blitz') earned.push('blitz-runner');
  if (run.won && run.sceneIndex >= 16) earned.push('sneaky-master');
  if (run.won && run.foundCount >= 14) earned.push('deep-hunter');
  if (run.won && run.wipeUsed) earned.push('wipe-master');
  if (run.won && run.mode === 'zen') earned.push('zen-hunter');
  return earned;
}

export const ACHIEVEMENTS = [
  { id: 'eagle-eye', name: 'Eagle Eye', blurb: 'Clear a postcard with zero mistakes' },
  { id: 'no-hint-hero', name: 'No-Hint Hero', blurb: 'Clear a postcard without hints' },
  { id: 'speedster', name: 'Speedster', blurb: 'Beat a level challenge target' },
  { id: 'combo-king', name: 'Combo King', blurb: 'Chain six fast finds' },
  { id: 'blitz-runner', name: 'Blitz Runner', blurb: 'Clear a postcard in Blitz 90' },
  { id: 'sneaky-master', name: 'Sneaky Master', blurb: 'Clear a Sneaky-5 postcard' },
  { id: 'deep-hunter', name: 'Deep Hunter', blurb: 'Find 14 differences in one hunt' },
  { id: 'wipe-master', name: 'Wipe Master', blurb: 'Clear a postcard with Wipe-Compare' },
  { id: 'zen-hunter', name: 'Zen Hunter', blurb: 'Clear a postcard in Zen mode' },
  { id: 'world-tour', name: 'Stamp Album', blurb: 'Collect all twenty postcard stamps' },
];
