// Doppel Dioramas II verification suite: eighteen-world integrity, sixteen
// mutation detectability, hit-testing, scoring rules, journal totals,
// determinism and the hand-in dossier. Run: node tests/run-tests.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PANEL_H, PANEL_W, SCENES, buildScene, challengeFor, diffAt, quadrantOf,
  sneakyFor, timeLimitFor, totalDifferences, totalStars,
} from '../game/src/scenes.js';
import { MUTATION_IDS, applyMutation, canMutate, mutationsFor } from '../game/src/mutations.js';
import {
  achievementsFor, comboMultiplier, createRun, dailySceneIndex, gradeFor,
  markAt, remainingCount, tickRun, useHint,
} from '../game/src/state.js';
import { journalTotals } from '../game/src/journal.js';
import { clearedWorldCount, isWorldLocked } from '../game/src/worldmap.js';
import { pickLensTarget, stageCoverRun } from '../game/src/shots.js';

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
let passed = 0;
let failed = 0;

function check(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log(`PASS ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

// 1. Campaign shape: 18 worlds, 224 differences, 54 stars, 10→15 escalation.
check('18 scenes declared', SCENES.length === 18, `got ${SCENES.length}`);
check('total differences = 224', totalDifferences() === 224, `got ${totalDifferences()}`);
check('total differences >= 200', totalDifferences() >= 200);
check('total stars = 54', totalStars() === 54, `got ${totalStars()}`);
check('16 mutation kinds declared', MUTATION_IDS.length === 16, MUTATION_IDS.join(','));
check('diffs escalate 10 to 15', SCENES[0].diffs === 10 && SCENES[17].diffs === 15);
check('diffs never decrease', SCENES.every((s, i) => i === 0 || s.diffs >= SCENES[i - 1].diffs));
check('sneaky meter spans 1..5', sneakyFor(0) === 1 && sneakyFor(17) === 5);
check('challenge targets sane', SCENES.every((_, i) => challengeFor(i).seconds >= 70 && challengeFor(i).accuracy === 0.9));
check('time limits sane', SCENES.every((_, i) => timeLimitFor(i) >= 100));
check('daily seed wraps over 18 worlds', dailySceneIndex(1) === 0 && dailySceneIndex(19) === 0 && dailySceneIndex(30) === 11);

// 2. Every world: counts, spacing, capability and detectability of each diff.
const campaignKinds = new Set();
for (let i = 0; i < SCENES.length; i += 1) {
  const scene = buildScene(i);
  check(`scene ${i} diff count`, scene.diffs.length === SCENES[i].diffs, `got ${scene.diffs.length}`);
  check(`scene ${i} object count = 36`, scene.objects.length === 36, `got ${scene.objects.length}`);
  let coordsOk = true;
  let kindsOk = true;
  let hitsOk = true;
  let detectableOk = true;
  for (const diff of scene.diffs) {
    campaignKinds.add(diff.kind);
    if (!(diff.x >= 0 && diff.x <= PANEL_W && diff.y >= 0 && diff.y <= PANEL_H && diff.r >= 30)) coordsOk = false;
    const object = scene.objects[diff.objectIndex];
    if (!canMutate(object.kind, diff.kind)) kindsOk = false;
    if (diff.kind === 'text' && object.signAlt === object.sign) kindsOk = false;
    if (diff.kind === 'appear' && !diff.extra) kindsOk = false;
    if (!diffAt(scene, diff.x, diff.y)) hitsOk = false;
    if (diff.kind !== 'appear') {
      const left = applyMutation(object, diff, 'L');
      const right = applyMutation(object, diff, 'R');
      const changed = Object.keys(left).some((key) => JSON.stringify(left[key]) !== JSON.stringify(right[key]));
      if (!changed) detectableOk = false;
    }
  }
  check(`scene ${i} diff coords valid`, coordsOk);
  check(`scene ${i} diff kinds capable`, kindsOk);
  check(`scene ${i} hit-test finds every diff centre`, hitsOk);
  check(`scene ${i} every mutation changes the view`, detectableOk);
  const kindsUsed = new Set(scene.diffs.map((d) => d.kind));
  check(`scene ${i} uses >= 9 mutation kinds`, kindsUsed.size >= 9, [...kindsUsed].join(','));
}
check('campaign covers all 16 mutations', campaignKinds.size === 16, [...campaignKinds].join(','));
check('every object family has mutations', ['person', 'clock', 'boat', 'sign', 'lamp', 'tree'].every((k) => mutationsFor(k).length >= 8));

// 3. Daily seeds reshuffle deterministically.
const dailyA = buildScene(3, 17);
const dailyB = buildScene(3, 17);
check('daily seed deterministic', JSON.stringify(dailyA.diffs) === JSON.stringify(dailyB.diffs));
const dailyC = buildScene(3, 18);
check('daily seed varies layout', JSON.stringify(dailyA.objects) !== JSON.stringify(dailyC.objects));
check('scene build deterministic', JSON.stringify(buildScene(17).objects) === JSON.stringify(buildScene(17).objects));

// 4. Scoring: combo ladder, wrong-click penalty, hints, grades, achievements.
check('combo x1 at streak 1', comboMultiplier(1) === 1);
check('combo x2 at streak 4 (FOUND +200)', comboMultiplier(4) === 2);
check('combo reaches x5', comboMultiplier(9) === 5);
check('grade S for clean fast run', gradeFor(1, 0.9) === 'S');
check('grade C for sloppy run', gradeFor(0.4, 0.05) === 'C');
check('quadrant bottom-right = 3', quadrantOf(400, 300) === 3);

const scene0 = buildScene(0);
const run = createRun(scene0, 'campaign', 0);
const first = scene0.diffs[0];
const hitResult = markAt(run, scene0, first.x, first.y);
check('tap on diff hits', hitResult.hit === true && hitResult.gained === 100);
check('remaining drops', remainingCount(run) === scene0.diffs.length - 1);
const timeBefore = run.timeLeftTicks;
const missResult = markAt(run, scene0, 4, 4);
check('tap on empty corner misses', missResult.hit === false);
check('miss costs 5 seconds', timeBefore - run.timeLeftTicks === 300, `delta ${timeBefore - run.timeLeftTicks}`);
check('miss resets combo', run.combo === 1 && run.streak === 0);
const pulse = useHint(run, scene0, 'pulse');
check('pulse hint spends and points', pulse.ok === true && run.hints.pulse === 1 && pulse.quadrant === quadrantOf(scene0.diffs[1].x, scene0.diffs[1].y));
const reveal = useHint(run, scene0, 'reveal');
check('reveal hint targets next diff', reveal.ok === true && reveal.diffId === scene0.diffs[1].id);
const freeze = useHint(run, scene0, 'freeze');
const frozenTime = run.timeLeftTicks;
tickRun(run);
check('freeze holds the clock', freeze.ok === true && run.timeLeftTicks === frozenTime);

// Clearing a scene wins and earns the clean-run achievements.
const cleanRun = createRun(scene0, 'campaign', 0);
for (const diff of scene0.diffs) {
  cleanRun.tick += 60;
  markAt(cleanRun, scene0, diff.x, diff.y);
}
check('clearing all diffs wins', cleanRun.finished === true && cleanRun.won === true);
check('clean run accuracy 1', cleanRun.accuracy === 1);
const earned = achievementsFor(cleanRun);
check('eagle-eye earned', earned.includes('eagle-eye'));
check('no-hint-hero earned', earned.includes('no-hint-hero'));
check('win score includes bonuses', cleanRun.score > scene0.diffs.length * 100);

// Sneaky-5 clear earns Sneaky Master and Deep Hunter.
const scene17 = buildScene(17);
const deepRun = createRun(scene17, 'campaign', 17);
for (const diff of scene17.diffs) {
  deepRun.tick += 60;
  markAt(deepRun, scene17, diff.x, diff.y);
}
const deepEarned = achievementsFor(deepRun);
check('sneaky-master earned on world 18', deepEarned.includes('sneaky-master'));
check('deep-hunter earned at 15 finds', deepEarned.includes('deep-hunter'));

// Zen never times out.
const zenRun = createRun(scene0, 'zen', 0);
for (let i = 0; i < 20000; i += 1) tickRun(zenRun);
check('zen run never times out', zenRun.finished === false);

// 5. Cover staging and lens targeting (screenshot contracts).
const coverGame = { coverScene: buildScene(5), coverFreshId: -1 };
const coverRun = stageCoverRun(coverGame);
check('cover hunt finds 5 of 12', coverRun.foundCount === 5 && coverRun.found.length === 12, `found ${coverRun.foundCount}/${coverRun.found.length}`);
check('cover hunt leaves 7 hiding', remainingCount(coverRun) === 7);
const lensTarget = pickLensTarget(scene17);
check('lens target is the telescope direction trick', lensTarget.kind === 'direction' && scene17.objects[lensTarget.objectIndex].kind === 'telescope', `${lensTarget.kind}@${scene17.objects[lensTarget.objectIndex].kind}`);

// 6. Journal and world map bookkeeping.
const fakeGame = { progress: { stars: SCENES.map((_, i) => (i < 3 ? 3 : 0)), best: SCENES.map(() => 0), unlocked: 3, achievements: ['eagle-eye'] } };
const totals = journalTotals(fakeGame);
check('journal totals add up', totals.stars === 9 && totals.cleared === 3 && totals.worlds === 18 && totals.differences === 224 && totals.achievementsTotal === 8);
check('world lock follows progress', isWorldLocked(fakeGame, 4) === true && isWorldLocked(fakeGame, 3) === false);
check('cleared count matches stars', clearedWorldCount(fakeGame) === 3);

// 7. Gate rules: no wall-clock, no unseeded randomness, no web references.
function scanTree(dir, pattern) {
  let hits = [];
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, name.name);
    if (name.isDirectory()) hits = hits.concat(scanTree(path, pattern));
    else if (/\.(js|mjs|ts|html|css)$/.test(name.name)) {
      const text = readFileSync(path, 'utf8');
      if (pattern.test(text)) hits.push(path);
    }
  }
  return hits;
}
const clockHits = scanTree(join(repo, 'game'), /Date\.now|Math\.random|performance\.now|new Date\(/);
check('no Date.now/Math.random in game', clockHits.length === 0, clockHits.join(', '));
const webHits = scanTree(join(repo, 'game'), /https?:\/\//);
check('no http/https references in game', webHits.length === 0, webHits.join(', '));
const license = readFileSync(join(repo, 'LICENSE'), 'utf8');
check('LICENSE carries SPDX MIT line', license.includes('SPDX-License-Identifier: MIT'));
check('main.ts sits at repo root', existsSync(join(repo, 'main.ts')));

// Game source text stays under the 163840-byte dossier cap.
function textBytes(dir) {
  let total = 0;
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, name.name);
    if (name.isDirectory()) total += textBytes(path);
    else if (/\.(js|html|css)$/.test(name.name)) total += statSync(path).size;
  }
  return total;
}
const sourceBytes = textBytes(join(repo, 'game'));
check('game source text under cap', sourceBytes < 163840, `${sourceBytes} bytes`);

// 8. Screenshots: four frames, each within the byte cap.
const shotsDir = join(repo, 'screenshots');
const shotFiles = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n)) : [];
check('4 screenshots present', shotFiles.length === 4, `got ${shotFiles.length}`);
for (const name of shotFiles) {
  const size = statSync(join(shotsDir, name)).size;
  check(`screenshot ${name} within cap`, size <= 262144, `${size} bytes`);
}

// 9. Dossier: two hand-in runs write identical bytes under the cap.
if (shotFiles.length >= 3) {
  const hashes = [];
  for (let runIndex = 0; runIndex < 2; runIndex += 1) {
    const outDir = mkdtempSync(join(tmpdir(), 'doppel-out-'));
    execFileSync('node', ['main.ts'], { cwd: repo, env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir }, stdio: 'pipe' });
    const dossier = readFileSync(join(outDir, 'dossier.json'));
    hashes.push(createHash('sha256').update(dossier).digest('hex'));
    check(`dossier run ${runIndex + 1} under cap`, dossier.length <= 1572864, `${dossier.length} bytes`);
    check(`dossier run ${runIndex + 1} carries the game`, existsSync(join(outDir, 'game', 'index.html')) && existsSync(join(outDir, 'game', 'src', 'mutations.js')));
  }
  check('dossier byte-identical across runs', hashes[0] === hashes[1], hashes.join(' vs '));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
