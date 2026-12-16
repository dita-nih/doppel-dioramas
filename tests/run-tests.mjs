// Doppel Dioramas verification suite: difference integrity, hit-testing,
// scoring rules, determinism and the hand-in dossier. Run: node tests/run-tests.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PANEL_H, PANEL_W, SCENES, buildScene, diffAt, quadrantOf, totalDifferences } from '../game/src/scenes.js';
import { achievementsFor, comboMultiplier, createRun, gradeFor, markAt, remainingCount, tickRun, useHint } from '../game/src/state.js';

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

// 1. Declared difference counts hold, and the campaign totals 124.
check('total differences = 124', totalDifferences() === 124, `got ${totalDifferences()}`);
check('12 scenes declared', SCENES.length === 12);

const FACE_KINDS = ['person', 'animal'];
const TEXT_KINDS = ['sign', 'building', 'stall', 'shelf'];
for (let i = 0; i < SCENES.length; i += 1) {
  const scene = buildScene(i);
  check(`scene ${i} diff count`, scene.diffs.length === SCENES[i].diffs, `got ${scene.diffs.length}`);
  check(`scene ${i} object density >= 48`, scene.objects.length >= 48, `got ${scene.objects.length}`);
  let coordsOk = true;
  let kindsOk = true;
  let hitsOk = true;
  for (const diff of scene.diffs) {
    if (!(diff.x >= 0 && diff.x <= PANEL_W && diff.y >= 0 && diff.y <= PANEL_H && diff.r >= 18)) coordsOk = false;
    const object = scene.objects[diff.objectIndex];
    if (diff.kind === 'face' && !FACE_KINDS.includes(object.kind)) kindsOk = false;
    if (diff.kind === 'text' && (!TEXT_KINDS.includes(object.kind) || object.signAlt === object.sign)) kindsOk = false;
    if (diff.kind === 'appear' && !diff.extra) kindsOk = false;
    const hit = diffAt(scene, diff.x, diff.y);
    if (!hit) hitsOk = false;
  }
  check(`scene ${i} diff coords valid`, coordsOk);
  check(`scene ${i} diff kinds visible`, kindsOk);
  check(`scene ${i} hit-test finds every diff centre`, hitsOk);
  const kindsUsed = new Set(scene.diffs.map((d) => d.kind));
  check(`scene ${i} uses >= 7 diff kinds`, kindsUsed.size >= 7, [...kindsUsed].join(','));
}

// 2. Daily seeds reshuffle deterministically.
const dailyA = buildScene(3, 17);
const dailyB = buildScene(3, 17);
check('daily seed deterministic', JSON.stringify(dailyA.diffs) === JSON.stringify(dailyB.diffs));
const dailyC = buildScene(3, 18);
check('daily seed varies layout', JSON.stringify(dailyA.objects) !== JSON.stringify(dailyC.objects));

// 3. Scoring: combo ladder, wrong-click penalty, hints, grades, achievements.
check('combo x1 at streak 1', comboMultiplier(1) === 1);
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

// Zen never times out.
const zenRun = createRun(scene0, 'zen', 0);
for (let i = 0; i < 20000; i += 1) tickRun(zenRun);
check('zen run never times out', zenRun.finished === false);

// 4. No wall-clock or unseeded randomness anywhere in the entry.
function scanTree(dir) {
  let hits = [];
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, name.name);
    if (name.isDirectory()) hits = hits.concat(scanTree(path));
    else if (/\.(js|mjs|ts|html)$/.test(name.name)) {
      const text = readFileSync(path, 'utf8');
      if (/Date\.now|Math\.random|performance\.now|new Date\(/.test(text)) hits.push(path);
    }
  }
  return hits;
}
const clockHits = [...scanTree(join(repo, 'game')), ...(existsSync(join(repo, 'main.ts')) ? scanTree(repo).filter((p) => p.endsWith('main.ts')) : [])];
check('no Date.now/Math.random in entry', clockHits.length === 0, clockHits.join(', '));

// 5. Dossier: two hand-in runs write identical bytes (needs screenshots/).
const shotsDir = join(repo, 'screenshots');
const shotCount = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n)).length : 0;
check('3-4 screenshots present', shotCount >= 3 && shotCount <= 4, `got ${shotCount}`);
if (shotCount >= 3) {
  const hashes = [];
  for (let runIndex = 0; runIndex < 2; runIndex += 1) {
    const outDir = mkdtempSync(join(tmpdir(), 'doppel-out-'));
    execFileSync('node', ['main.ts'], { cwd: repo, env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir }, stdio: 'pipe' });
    const dossier = readFileSync(join(outDir, 'dossier.json'));
    hashes.push(createHash('sha256').update(dossier).digest('hex'));
    check(`dossier run ${runIndex + 1} under cap`, dossier.length <= 1572864, `${dossier.length} bytes`);
  }
  check('dossier byte-identical across runs', hashes[0] === hashes[1], hashes.join(' vs '));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
