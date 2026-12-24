#!/usr/bin/env node
// Copies the backend's packages/shared/src into packages/shared/src, so this
// repo builds on its own. The backend's copy is the real one: never edit
// packages/shared/src here.
//
//   pnpm sync:shared           copy it (the repos must sit side by side)
//   pnpm sync:shared --check   only report differences; exit 1 if any
import { cpSync, existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fromPkg = path.resolve(root, '../addsapp_BE/packages/shared');
const toPkg = path.join(root, 'packages/shared');
const from = path.join(fromPkg, 'src');
const to = path.join(toPkg, 'src');
const checkOnly = process.argv.includes('--check');

if (!existsSync(from)) {
  console.error(`Backend shared package not found at ${from}.\nPut addsapp_BE next to addsapp_FE.`);
  process.exit(2);
}

/** Relative paths of every file under dir. */
function list(dir, base = dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? list(full, base) : [path.relative(base, full)];
  });
}

const fromFiles = new Set(list(from));
const toFiles = new Set(list(to));
const added = [...fromFiles].filter((f) => !toFiles.has(f));
const removed = [...toFiles].filter((f) => !fromFiles.has(f));
const changed = [...fromFiles].filter(
  (f) => toFiles.has(f) && !readFileSync(path.join(from, f)).equals(readFileSync(path.join(to, f))),
);

const zodOf = (dir) => JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')).dependencies?.zod;
const zodFrom = zodOf(fromPkg);
const zodTo = zodOf(toPkg);
const zodNote =
  zodFrom === zodTo
    ? ''
    : `\nzod differs: backend ${zodFrom}, here ${zodTo}. Set "zod": "${zodFrom}" in packages/shared, packages/api and the apps, then pnpm install.`;

const lines = [
  ...added.map((f) => `  + ${f}`),
  ...changed.map((f) => `  ~ ${f}`),
  ...removed.map((f) => `  - ${f}`),
];

if (lines.length === 0) {
  console.log(`packages/shared/src is up to date with the backend.${zodNote}`);
  process.exit(0);
}

if (checkOnly) {
  console.log(`packages/shared/src is out of date (${lines.length} files):\n${lines.join('\n')}${zodNote}`);
  console.log('Run pnpm sync:shared to copy the backend version.');
  process.exit(1);
}

rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
console.log(`Copied the backend's shared package (${lines.length} files changed):\n${lines.join('\n')}${zodNote}`);
