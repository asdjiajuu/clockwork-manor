// THE CLOCKWORK MANOR — dossier hand-in (round 2, handwritten).
//
// This script stages the finished game into an output directory and asks
// the vendored make.fun library to write the entry dossier
// (makefun/dossier/v1). It only uses the Node standard library plus the
// vendored library. It never touches the network and never spawns
// another program.
//
// What lands in the output directory:
//   game/         a copy of the game's files
//   screenshots/  a copy of the four staged renders, when present
//   dossier.json  the dossier, built by buildDossier
//
// If the dossier cannot be built because a render is missing, a small
// fallback dossier is written instead and the script still exits 0.
// Any other failure exits non-zero.

import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildDossier,
  canonicalJson,
  DossierError,
} from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

// The folder holding this script is the entry root. The game's files
// are always addressed from here, never from the working directory,
// so the script works no matter where it is launched from.
const entryRoot = path.dirname(fileURLToPath(import.meta.url));

// Where the staged files and the dossier go: the environment's
// output directory when set, otherwise /output. Always absolute,
// so a relative value cannot depend on the working directory.
function resolveOutDir(): string {
  const raw = (process.env.MAKEFUN_OUTPUT_DIR || "").trim();
  return path.resolve(raw === "" ? "/output" : raw);
}

const outDir = resolveOutDir();
const dossierPath = path.join(outDir, "dossier.json");

// The four renders buildDossier expects, in name order. The first one
// becomes the dossier cover.
const expectedShots = [
  "1-start.jpg",
  "2-library.jpg",
  "3-garden.jpg",
  "4-victory.jpg",
];

// The caps the scorer holds this entry to.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Make a directory (creating parents as needed) and pin its mode.
// Only for directories this script creates itself.
function ensureDir(dir: string, mode: number): void {
  mkdirSync(dir, { recursive: true });
  chmodSync(dir, mode);
}

// Stage the entry: copy game/ over, prepare screenshots/ at 0755,
// and copy the staged renders over when the folder exists. The mode
// is set again after the copy so the copied folder cannot change it.
// Returns the staged screenshots directory.
function stageEntry(targetDir: string, root: string): string {
  const gameSrc = path.join(root, "game");
  if (!existsSync(gameSrc) || !statSync(gameSrc).isDirectory()) {
    throw new Error(`stage: game/ directory not found in entry: ${gameSrc}`);
  }
  const shotsDir = path.join(targetDir, "screenshots");
  mkdirSync(targetDir, { recursive: true });
  cpSync(gameSrc, path.join(targetDir, "game"), {
    recursive: true,
  });
  ensureDir(shotsDir, 0o755);
  const shotsSrcDir = path.join(root, "screenshots");
  if (existsSync(shotsSrcDir)) {
    cpSync(shotsSrcDir, shotsDir, { recursive: true });
  }
  chmodSync(shotsDir, 0o755);
  return shotsDir;
}

const shotsOutDir = stageEntry(outDir, entryRoot);

// Which of the expected renders are absent from a directory.
function missingShots(dir: string): string[] {
  return expectedShots.filter((name) => !existsSync(path.join(dir, name)));
}

// Write a fallback dossier that records the missing renders, at 0644.
function writeFallbackDossier(targetPath: string, missing: string[]): void {
  const fallback = {
    schema: "makefun/dossier/v1",
    cover: 0,
    text: "## Game\n\n本环境没有截图：没有 Chrome，没能截图。\n",
    images: [],
    skippedScreenshots: missing.map((name) => ({
      name,
      reason: "本环境没有 Chrome、没能截图",
    })),
  };
  writeFileSync(targetPath, canonicalJson(fallback));
  chmodSync(targetPath, 0o644);
}

// Build the dossier. buildDossier hands back its canonical JSON
// bytes; they go straight into dossier.json at 0644.
try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);
} catch (err) {
  if (err instanceof DossierError) {
    // A missing render is a known degraded case: hand in a fallback
    // dossier that says so, and still exit 0.
    const missing = missingShots(shotsOutDir);
    if (missing.length > 0) {
      writeFallbackDossier(dossierPath, missing);
      console.error(
        `dossier: ${missing.length} screenshot(s) missing (${missing.join(", ")}); wrote fallback dossier`,
      );
    } else {
      console.error(`dossier: ${err.message}`);
      process.exit(1);
    }
  } else {
    throw err;
  }
}
