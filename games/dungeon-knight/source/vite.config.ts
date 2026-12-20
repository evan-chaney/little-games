import { defineConfig } from 'vitest/config';

// `npm run build` builds into ./dist, then scripts/publish-build.mjs copies it
// one folder up (games/dungeon-knight/), next to game.json, where the site
// serves it as plain prebuilt static files.
export default defineConfig({
  base: './',
  build: {
    assetsDir: 'assets',
    chunkSizeWarningLimit: 2000,
    target: 'es2020',
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
