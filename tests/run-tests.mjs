// Postcard Twins verification suite: twenty-postcard integrity, twenty
// mutation detectability, hit-testing, scoring rules, wipe-compare state,
// cover/lens/wipe staging, journal totals, determinism and the hand-in
// dossier. Run: node tests/run-tests.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PANEL_H, PANEL_W, SCENES, buildScene, challengeFor, diffAt, quadrantOf,
  sneakyFor, timeLimitFor, totalDifferences, totalStamps, totalStars,
} from '../game/src/scenes.js';
import { MUTATION_IDS, applyMutation, canMutate, mutationsFor } from '../game/src/mutations.js';
import {
  ACHIEVEMENTS, achievementsFor, comboMultiplier, createRun, dailySceneIndex,
  gradeFor, markAt, remainingCount, tickRun, useHint,
} from '../game/src/state.js';
import { journalTotals } from '../game/src/journal.js';
import { clearedWorldCount, collectedStamps, isWorldLocked } from '../game/src/worldmap.js';
import { pickLensTarget, pickWipeTarget, shotParams, stageCoverRun, stageShot } from '../game/src/shots.js';
import { panelPointAt, wipePositionAt, onWipeHandle } from '../game/src/input.js';
import { PANEL_LEFT, WIPE_PANEL } from '../game/src/screens.js';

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

// 1. Route shape: 20 postcards, 270 differences, 60 stars, 20 stamps.
check('20 scenes declared', SCENES.length === 20, `got ${SCENES.length}`);
check('total differences = 270', totalDifferences() === 270, `got ${totalDifferences()}`);
check('total differences >= 260', totalDifferences() >= 260);
check('total stars = 60', totalStars() === 60, `got ${totalStars()}`);
check('total stamps = 20', totalStamps() === 20, `got ${totalStamps()}`);
check('20 mutation kinds declared', MUTATION_IDS.length === 20, MUTATION_IDS.join(','));
check('new mutation kinds present', ['beam', 'silhouette', 'stamp', 'weather'].every((k) => MUTATION_IDS.includes(k)));
check('20 distinct heroes', new Set(SCENES.map((s) => s.hero)).size === 20);
check('palettes stay tight (5 colours)', SCENES.every((s) => s.accents.length === 5));
check('diffs escalate 10 to 15', SCENES[0].diffs === 10 && SCENES[19].diffs === 15);
check('diffs never decrease', SCENES.every((s, i) => i === 0 || s.diffs >= SCENES[i - 1].diffs));
check('sneaky meter spans 1..5', sneakyFor(0) === 1 && sneakyFor(19) === 5);
check('challenge targets sane', SCENES.every((_, i) => challengeFor(i).seconds >= 70 && challengeFor(i).accuracy === 0.9));
check('time limits sane', SCENES.every((_, i) => timeLimitFor(i) >= 100));
check('daily seed wraps over 20 postcards', dailySceneIndex(1) === 0 && dailySceneIndex(21) === 0 && dailySceneIndex(30) === 9);
check('10 achievements declared', ACHIEVEMENTS.length === 10);

// 2. Every postcard: one giant hero, few big props, valid detectable diffs.
const campaignKinds = new Set();
for (let i = 0; i < SCENES.length; i += 1) {
  const scene = buildScene(i);
  check(`scene ${i} diff count`, scene.diffs.length === SCENES[i].diffs, `got ${scene.diffs.length}`);
  check(`scene ${i} object count 14-18`, scene.objects.length >= 14 && scene.objects.length <= 18, `got ${scene.objects.length}`);
  check(`scene ${i} has exactly one hero`, scene.objects.filter((o) => o.kind === 'hero').length === 1);
  const heroDiff = scene.diffs.find((d) => d.objectIndex === scene.heroIndex);
  check(`scene ${i} hero hosts signature mutation`, heroDiff && heroDiff.kind === SCENES[i].heroDiff, heroDiff && heroDiff.kind);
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
  check(`scene ${i} uses >= 10 mutation kinds`, kindsUsed.size >= 10, [...kindsUsed].join(','));
  const objectIds = scene.diffs.map((d) => d.objectIndex);
  check(`scene ${i} diffs on distinct objects`, new Set(objectIds).size === objectIds.length);
}
check('campaign covers all 20 mutation kinds', campaignKinds.size === 20, [...campaignKinds].join(','));
check('hero can perform >= 18 mutations', mutationsFor('hero').length >= 18, `${mutationsFor('hero').length}`);

// 3. Determinism: same seed builds the same postcard twice.
const a = JSON.stringify(buildScene(7));
const b = JSON.stringify(buildScene(7));
check('buildScene deterministic', a === b);
check('daily seed reshuffles layout', JSON.stringify(buildScene(7, 3)) !== a);
check('daily seed deterministic', JSON.stringify(buildScene(7, 3)) === JSON.stringify(buildScene(7, 3)));

// 4. Rules: scoring, combo, penalty, hints, grades, achievements.
const scene0 = buildScene(0);
const run = createRun(scene0, 'campaign', 0);
check('run starts with 10 remaining', remainingCount(run) === 10);
const d0 = scene0.diffs[0];
const hit = markAt(run, scene0, d0.x, d0.y);
check('tap on diff centre hits', hit.hit === true && hit.gained === 100);
const miss = markAt(run, scene0, 4, 4);
check('tap on empty corner misses', miss.hit === false);
check('miss costs 5 seconds', run.timeLeftTicks === timeLimitFor(0) * 60 - 300, `${run.timeLeftTicks}`);
check('miss breaks combo', run.combo === 1 && run.streak === 0);
check('combo ladder x1..x5', comboMultiplier(1) === 1 && comboMultiplier(3) === 2 && comboMultiplier(6) === 4 && comboMultiplier(9) === 5);
check('grade S for perfect fast run', gradeFor(1, 0.9) === 'S');
check('grade C for sloppy run', gradeFor(0.5, 0.1) === 'C');
const pulse = useHint(run, scene0, 'pulse');
check('pulse hint lights a quadrant', pulse.ok && pulse.quadrant === quadrantOf(scene0.diffs[1].x, scene0.diffs[1].y));
const reveal = useHint(run, scene0, 'reveal');
check('reveal hint rings a diff', reveal.ok && reveal.diffId === scene0.diffs[1].id);
const before = run.timeLeftTicks;
tickRun(run);
check('tick drains the clock', run.timeLeftTicks === before - 1);
useHint(run, scene0, 'freeze');
const frozenAt = run.timeLeftTicks;
tickRun(run);
check('freeze holds the clock', run.timeLeftTicks === frozenAt);
const winRun = createRun(scene0, 'campaign', 0);
for (const d of scene0.diffs) markAt(winRun, scene0, d.x, d.y);
check('finding all diffs wins', winRun.won === true && winRun.finished === true);
check('perfect run earns eagle-eye', achievementsFor(winRun).includes('eagle-eye'));
check('perfect run earns no-hint-hero', achievementsFor(winRun).includes('no-hint-hero'));
winRun.wipeUsed = true;
check('wipe run earns wipe-master', achievementsFor(winRun).includes('wipe-master'));
const zenRun = createRun(scene0, 'zen', 0);
for (const d of scene0.diffs) markAt(zenRun, scene0, d.x, d.y);
check('zen run earns zen-hunter', achievementsFor(zenRun).includes('zen-hunter'));

// 5. Wipe-Compare state: slider mapping, handle hit-test, panel mapping.
const fakeGame = {
  wipeOn: true, wipeX: 0.5, flicker: false,
  progress: { stars: SCENES.map((_, i) => (i < 3 ? 3 : 0)), best: SCENES.map(() => 0), unlocked: 3, achievements: ['eagle-eye'] },
};
check('wipe position maps panel centre', Math.abs(wipePositionAt(fakeGame, WIPE_PANEL.x + WIPE_PANEL.w / 2, WIPE_PANEL.y + 10) - 0.5) < 0.01);
check('wipe position clamps at edges', wipePositionAt(fakeGame, WIPE_PANEL.x, WIPE_PANEL.y + 10) >= 0.04);
check('wipe position null outside panel', wipePositionAt(fakeGame, 10, 10) === null);
check('wipe handle hit-test', onWipeHandle(fakeGame, WIPE_PANEL.x + WIPE_PANEL.w / 2, WIPE_PANEL.y + WIPE_PANEL.h / 2) === true);
check('wipe handle misses far point', onWipeHandle(fakeGame, WIPE_PANEL.x + 20, WIPE_PANEL.y + 20) === false);
const wipePoint = panelPointAt(fakeGame, WIPE_PANEL.x + WIPE_PANEL.w / 2, WIPE_PANEL.y + WIPE_PANEL.h / 2);
check('wipe panel point centres', wipePoint && Math.abs(wipePoint.x - PANEL_W / 2) < 2 && Math.abs(wipePoint.y - PANEL_H / 2) < 2);
fakeGame.wipeOn = false;
const twinPoint = panelPointAt(fakeGame, PANEL_LEFT.x + 10, PANEL_LEFT.y + 10);
check('twin panel point maps', twinPoint && twinPoint.x > 0 && twinPoint.x < 40);

// 6. Screenshot staging: cover 4 found / 6 left with beam hiding, targets.
function freshGame() {
  return {
    screen: 'cover', tick: 0, mode: 'campaign', sceneIndex: 0, dailyDay: 16,
    scene: buildScene(0), coverScene: buildScene(0), coverRun: null, coverFreshId: -1,
    run: null, flicker: false, wipeOn: false, wipeX: 0.5, lens: false,
    keyboardCursor: false, cursor: { x: 280, y: 220 }, freshId: -1, missMark: null,
    message: null, particles: [], floatTexts: [], buttons: [],
    progress: { stars: SCENES.map(() => 0), best: SCENES.map(() => 0), unlocked: 0, achievements: [] },
    lastStars: 0, lastAchievements: [], blitzCleared: 0, shotMode: false,
  };
}
const coverGame = freshGame();
stageCoverRun(coverGame);
check('cover stages 4 found', coverGame.coverRun.foundCount === 4, `${coverGame.coverRun.foundCount}`);
check('cover leaves 6 hiding', remainingCount(coverGame.coverRun) === 6);
check('cover beam diff still hiding', coverGame.coverRun.found[0] === false && coverGame.coverScene.diffs[0].kind === 'beam');
check('cover scene is Lighthouse Point', coverGame.coverScene.theme.id === 'lighthouse');
const lensTarget = pickLensTarget(buildScene(3));
check('lens target is balloon hero recolour', lensTarget.kind === 'recolor' && lensTarget.objectIndex === buildScene(3).heroIndex);
const wipeTarget = pickWipeTarget(buildScene(2));
check('wipe target is train hero count', wipeTarget.kind === 'count' && wipeTarget.objectIndex === buildScene(2).heroIndex);
const wipeGame = freshGame();
stageShot(wipeGame, shotParams('?shot=wipe&scene=2'));
check('wipe shot enables wipe', wipeGame.wipeOn === true && wipeGame.screen === 'play');
check('wipe shot slider splits hero diff', Math.abs(wipeGame.wipeX - wipeTarget.x / PANEL_W) < 0.02, `${wipeGame.wipeX}`);
check('wipe shot marks wipeUsed', wipeGame.run.wipeUsed === true);
check('wipe shot timer under pressure', wipeGame.run.timeLeftTicks === 37 * 60);
const lensGame = freshGame();
stageShot(lensGame, shotParams('?shot=lens&scene=3'));
check('lens shot enables lens on hero', lensGame.lens === true && Math.abs(lensGame.cursor.x - lensTarget.x) < 1);
const winGame = freshGame();
stageShot(winGame, shotParams('?shot=win&scene=0'));
check('win shot finishes won with 3 stars', winGame.run.won === true && winGame.lastStars === 3);
check('win shot banks stamp progress', winGame.progress.stars[0] === 3);

// 7. Journal + route totals.
const totals = journalTotals(fakeGame);
check('journal totals add up', totals.stars === 9 && totals.cleared === 3 && totals.scenes === 20 && totals.differences === 270 && totals.stamps === 3 && totals.maxStamps === 20 && totals.maxAchievements === 10 && totals.mutations === 20,
  JSON.stringify(totals));
check('route lock follows progress', isWorldLocked(fakeGame, 4) === true && isWorldLocked(fakeGame, 3) === false);
check('cleared count matches stars', clearedWorldCount(fakeGame) === 3);
check('stamps collected matches cleared', collectedStamps(fakeGame) === 3);

// 8. Gate rules: no wall-clock, no unseeded randomness, no web references.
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
check('vendor library present', existsSync(join(repo, 'vendor', 'makefun-game.ts')));
const mainTs = readFileSync(join(repo, 'main.ts'), 'utf8');
check('main.ts builds dossier via buildDossier', mainTs.includes('buildDossier'));
check('main.ts guarantees outputs', mainTs.includes('missing output'));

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
console.log(`INFO game source text = ${sourceBytes} bytes`);

// 9. Screenshots: four frames, each within the byte cap, shots.json in sync.
const shotsDir = join(repo, 'screenshots');
const shotFiles = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n)) : [];
check('4 screenshots present', shotFiles.length === 4, `got ${shotFiles.length}`);
for (const name of shotFiles) {
  const size = statSync(join(shotsDir, name)).size;
  check(`screenshot ${name} within cap`, size <= 262144, `${size} bytes`);
  console.log(`INFO screenshot ${name} = ${size} bytes`);
}
const shotsJson = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
check('shots.json lists wipe + lens states', shotsJson.some((s) => s.query.includes('shot=wipe')) && shotsJson.some((s) => s.query.includes('shot=lens')) && shotsJson.some((s) => s.query.includes('shot=cover')) && shotsJson.some((s) => s.query.includes('shot=win')));
check('shots.json names match files', shotsJson.every((s) => shotFiles.includes(s.name)));

// 10. Dossier: two hand-in runs write identical bytes under the cap.
if (shotFiles.length >= 3) {
  const hashes = [];
  for (let runIndex = 0; runIndex < 2; runIndex += 1) {
    const outDir = mkdtempSync(join(tmpdir(), 'postcard-out-'));
    execFileSync('node', ['main.ts'], { cwd: repo, env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir }, stdio: 'pipe' });
    const dossier = readFileSync(join(outDir, 'dossier.json'));
    hashes.push(createHash('sha256').update(dossier).digest('hex'));
    check(`dossier run ${runIndex + 1} under cap`, dossier.length <= 1572864, `${dossier.length} bytes`);
    console.log(`INFO dossier run ${runIndex + 1} = ${dossier.length} bytes`);
    check(`dossier run ${runIndex + 1} carries the game`, existsSync(join(outDir, 'game', 'index.html')) && existsSync(join(outDir, 'game', 'src', 'mutations.js')));
  }
  check('dossier byte-identical across runs', hashes[0] === hashes[1], hashes.join(' vs '));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
