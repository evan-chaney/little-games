// Removes the previous build output (../index.html and ../assets) so the
// committed, prebuilt game folder never accumulates stale hashed bundles.
// Everything else in the parent folder (game.json, thumbnail, source/) is kept.
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '..', '..');
for (const name of ['index.html', 'assets']) {
  rmSync(resolve(out, name), { recursive: true, force: true });
}
rmSync(resolve(here, '..', 'dist'), { recursive: true, force: true });
