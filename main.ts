// main.ts — deterministic dossier generator for
// "Postcards from the Twin Moons: Second Mailing".
//
// Reads the game's own scene data, audits it (exactly 10 differences per
// scene, every difference labelled, hit-areas inside the 800x600 postcard,
// no two hit-areas in a scene overlapping so heavily that one tap could
// match both), and writes dossier.json. Stdlib only, no network, no clock,
// no randomness: two runs produce identical bytes.
//
// Run: node main.ts   (Node >= 22 strips the types natively)

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
// @ts-ignore - plain JS module shared with the browser game
import { SCENES, TOTAL_DIFFS } from "./game/src/scenes.js";
// @ts-ignore - plain JS module shared with the browser game
import { diffsOf, W, H } from "./game/src/paint.js";

interface DiffInfo { kind: string; label: string; x: number; y: number; r: number }
interface SceneInfo {
  id: string; title: string; subtitle: string; backdrop: string;
  props: number; differences: number;
  kinds: Record<string, number>;
  diffLabels: string[];
}

const here: string = dirname(fileURLToPath(import.meta.url));

const problems: string[] = [];
const scenes: SceneInfo[] = [];
const kindTotals: Record<string, number> = {};

for (const scene of SCENES) {
  const diffs: DiffInfo[] = diffsOf(scene);
  if (diffs.length !== 10) {
    problems.push(`${scene.id}: expected 10 differences, found ${diffs.length}`);
  }
  const kinds: Record<string, number> = {};
  for (const d of diffs) {
    kinds[d.kind] = (kinds[d.kind] || 0) + 1;
    kindTotals[d.kind] = (kindTotals[d.kind] || 0) + 1;
    if (!d.label || d.label.length < 8) {
      problems.push(`${scene.id}: difference at (${d.x},${d.y}) has no usable label`);
    }
    if (d.x < 0 || d.x > W || d.y < 0 || d.y > H) {
      problems.push(`${scene.id}: hit-area centre (${d.x},${d.y}) outside ${W}x${H}`);
    }
    if (d.r < 34 || d.r > 130) {
      problems.push(`${scene.id}: hit-area radius ${d.r} outside sane range 34..130`);
    }
  }
  // No two hit-areas may be so close that a single tap is ambiguous:
  // centres must be at least 55% of the summed radii apart.
  for (let i = 0; i < diffs.length; i++) {
    for (let j = i + 1; j < diffs.length; j++) {
      const a = diffs[i], b = diffs[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < (a.r + b.r) * 0.55) {
        problems.push(
          `${scene.id}: hit-areas "${a.label}" and "${b.label}" overlap ambiguously ` +
          `(centres ${dist.toFixed(0)}px apart, radii ${a.r}+${b.r})`);
      }
    }
  }
  const sortedKinds: Record<string, number> = {};
  for (const k of Object.keys(kinds).sort()) sortedKinds[k] = kinds[k];
  scenes.push({
    id: scene.id,
    title: scene.title,
    subtitle: scene.subtitle,
    backdrop: scene.backdrop,
    props: scene.props.length,
    differences: diffs.length,
    kinds: sortedKinds,
    diffLabels: diffs.map((d) => d.label),
  });
}

if (SCENES.length !== 12) problems.push(`expected 12 scenes, found ${SCENES.length}`);
if (TOTAL_DIFFS !== 120) problems.push(`expected 120 differences, found ${TOTAL_DIFFS}`);

const sortedKindTotals: Record<string, number> = {};
for (const k of Object.keys(kindTotals).sort()) sortedKindTotals[k] = kindTotals[k];

// Fingerprint of the authored game sources, so the dossier is tied to the
// exact code that ships in the repo.
const sourceFiles: string[] = [
  "game/index.html", "game/style.css",
  "game/src/game.js", "game/src/paint.js", "game/src/scenes.js",
];
const sourceHashes: Record<string, string> = {};
let totalLines = 0;
for (const rel of sourceFiles) {
  const bytes = readFileSync(join(here, rel));
  sourceHashes[rel] = createHash("sha256").update(bytes).digest("hex");
  totalLines += bytes.toString("utf8").split("\n").length;
}

const dossier = {
  title: "Postcards from the Twin Moons: Second Mailing",
  genre: "spot-the-difference",
  postcardSize: { width: W, height: H },
  sceneCount: SCENES.length,
  differencesPerScene: 10,
  totalDifferences: TOTAL_DIFFS,
  totalProps: scenes.reduce((sum, s) => sum + s.props, 0),
  differenceKinds: sortedKindTotals,
  features: [
    "12 procedural canvas postcards, each painted twice from one painter",
    "120 differences across 9 kinds (colour, missing, added, text, moved, pattern, count, flip, size, detail)",
    "gallery campaign map with per-postcard stars and best scores",
    "hint system (3 per postcard, pulsing rings)",
    "magnifier lens (2.3x zoom following the pointer)",
    "full keyboard play (arrows + Enter, H hint, M magnifier, Esc back)",
    "timer, score, mistake feedback with shake and red X marks",
    "win screen listing every difference, next-postcard flow",
    "WebAudio sound effects, mutable, no audio assets",
    "localStorage progress, responsive layout, reduced-motion support",
    "zero external assets: no images, no fonts, no network",
  ],
  authoredSourceLines: totalLines,
  sourceSha256: sourceHashes,
  scenes,
  audit: {
    problems,
    ok: problems.length === 0,
  },
};

// Hand-in: copy game/ and screenshots/ to the output directory and write
// the judge's dossier.json there with the vendored make.fun library, so the
// gate's rebuild matches byte for byte. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, existsSync, mkdirSync } from "node:fs";
// @ts-ignore - vendored kit library, unchanged
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const outDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
cpSync(join(here, "game"), join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${(err as Error).message}`);
  process.exitCode = 1;
}

console.log("Postcards from the Twin Moons: Second Mailing — dossier");
console.log(`  scenes:            ${dossier.sceneCount}`);
console.log(`  differences:       ${dossier.totalDifferences} (${dossier.differencesPerScene} per scene)`);
console.log(`  painted props:     ${dossier.totalProps}`);
console.log(`  difference kinds:  ${Object.entries(sortedKindTotals).map(([k, v]) => `${k}=${v}`).join(", ")}`);
console.log(`  authored lines:    ${totalLines} (game sources)`);
console.log(`  audit:             ${problems.length === 0 ? "OK — no problems" : `${problems.length} PROBLEM(S)`}`);
for (const p of problems) console.log(`    ! ${p}`);
console.log(`  wrote:             ${join(outDir, "dossier.json")}`);
if (problems.length > 0) process.exitCode = 1;
