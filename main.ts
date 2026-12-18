// main.ts — hand-in program for Lanternfall Duel (make.fun best-card-game).
// Copies game/ and screenshots/ from this repository into the output directory
// and writes dossier.json with the kit's buildDossier, byte for byte.
// Runs on Node 22+ standard library only; MAKEFUN_OUTPUT_DIR stands in for /output.

import { chmodSync, copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTree(fromDir: string, toDir: string): number {
  mkdirSync(toDir, { recursive: true });
  chmodSync(toDir, 0o755);
  let copied = 0;
  const entries = readdirSync(fromDir).sort();
  for (const entry of entries) {
    const from = join(fromDir, entry);
    const to = join(toDir, entry);
    if (statSync(from).isDirectory()) {
      copied += copyTree(from, to);
    } else {
      copyFileSync(from, to);
      chmodSync(to, 0o644);
      copied += 1;
    }
  }
  return copied;
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  const gameFiles = copyTree(join(repoDir, "game"), join(outputDir, "game"));
  const shotFiles = copyTree(join(repoDir, "screenshots"), join(outputDir, "screenshots"));
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  chmodSync(join(outputDir, "dossier.json"), 0o644);
  console.log(
    `Lanternfall Duel handed in: ${gameFiles} game files, ${shotFiles} screenshots, ` +
    `dossier ${dossier.length} bytes -> ${relative(process.cwd(), outputDir) || outputDir}`,
  );
}

main();
