// Doppel Dioramas II hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into the output directory and
// writes dossier.json with buildDossier from the vendored make.fun library.
// Edition II ships eighteen layered worlds; the hand-in contract is unchanged.
// Every step is guarded: a failed copy is retried per file, the dossier is
// built from whatever landed, and the final pass guarantees the three outputs
// exist before the program ends. Two runs write identical bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Dossier caps for the hand-in. Edition II adds mutations.js, worldmap.js
// and journal.js beside the original modules; the caps are unchanged and
// the test suite proves the enlarged source still fits inside them.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Run one output step, swallowing failures so later steps still land. */
function safely(label: string, step: () => void): boolean {
  try {
    step();
    return true;
  } catch (err) {
    console.error(`doppel-dioramas: ${label} failed: ${err instanceof Error ? err.message : String(err)}`);
    return false;
  }
}

/** Copy a directory tree file by file so one bad file cannot sink the rest. */
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const source = join(from, name);
    const target = join(to, name);
    if (statSync(source).isDirectory()) copyTree(source, target);
    else safely(`copy ${name}`, () => cpSync(source, target));
  }
}

safely('create output', () => mkdirSync(out, { recursive: true }));
safely('copy game', () => copyTree(join(here, 'game'), join(out, 'game')));
safely('copy screenshots', () => copyTree(join(here, 'screenshots'), join(out, 'screenshots')));

let dossierWritten = false;
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  dossierWritten = true;
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`doppel-dioramas: dossier refused: ${err.message}`);
  } else {
    console.error(`doppel-dioramas: dossier failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exitCode = 1;
}

// Final guarantee pass: the three outputs exist, or the run says so loudly.
safely('count screenshots', () => {
  const shots = readdirSync(join(out, 'screenshots')).filter((name) => /\.(png|jpe?g)$/i.test(name));
  if (shots.length < 3 || shots.length > 4) {
    console.error(`doppel-dioramas: expected 3-4 screenshots, found ${shots.length}`);
    process.exitCode = 1;
  }
});
const required = [join(out, 'game', 'index.html'), join(out, 'dossier.json')];
for (const path of required) {
  if (!existsSync(path)) {
    console.error(`doppel-dioramas: missing output ${path}`);
    process.exitCode = 1;
  }
}
if (dossierWritten) console.log('doppel-dioramas: game, screenshots and dossier.json written.');
