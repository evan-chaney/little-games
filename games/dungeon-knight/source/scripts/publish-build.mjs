// Copies the fresh Vite build (source/dist) into the committed, prebuilt
// game folder one level up (games/dungeon-knight/).
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, '..', 'dist');
const out = resolve(here, '..', '..');
cpSync(dist, out, { recursive: true });
rmSync(dist, { recursive: true, force: true });
console.log(`Published build to ${out}`);
