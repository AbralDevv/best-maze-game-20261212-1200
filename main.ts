// main.ts — Hedgewright's hand-in program (Node 22, standard library only).
// The game is the static site in game/ beside this file: a daylight chalk &
// tide maze that plays offline in a desktop browser. This program copies
// game/ and screenshots/ to the output directory (/output in the grader,
// MAKEFUN_OUTPUT_DIR elsewhere), checks the four screenshots against the
// gate (JPEG, at most 256 KiB, long side at most 1280, short side at least
// 480) and writes dossier.json with the vendored make.fun library.
// Two runs over the same tree produce byte-identical output: nothing here
// reads a clock, a random source or the network.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts        # then open http://localhost:8080 to play

import { cpSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition, mirrored so a local run refuses
// exactly what the grader would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Reads width/height from a JPEG's start-of-frame segment, or null. */
function jpegSize(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1]!;
    const length = bytes.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return null;
}

function checkScreenshots(dir: string): string[] {
  const problems: string[] = [];
  const names = readdirSync(dir).filter((name) => !name.startsWith('.')).sort();
  if (names.length < 3 || names.length > 4) {
    problems.push(`screenshots/ holds ${names.length} files, the gate wants 3 or 4`);
  }
  for (const name of names) {
    const path = join(dir, name);
    const bytes = readFileSync(path);
    if (bytes.length > 262144) problems.push(`screenshots/${name} is ${bytes.length} bytes (max 262144)`);
    const size = jpegSize(bytes);
    if (!size) problems.push(`screenshots/${name} is not a readable JPEG`);
    else {
      const longSide = Math.max(size.width, size.height);
      const shortSide = Math.min(size.width, size.height);
      if (longSide > 1280) problems.push(`screenshots/${name} long side ${longSide} exceeds 1280`);
      if (shortSide < 480) problems.push(`screenshots/${name} short side ${shortSide} is under 480`);
    }
    void statSync(path);
  }
  return problems;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const problems = checkScreenshots(join(out, 'screenshots'));
if (problems.length) {
  console.error(`main.ts: screenshot gate failed:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log('main.ts: game/, screenshots/ and dossier.json written to', out);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
