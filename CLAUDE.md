# little-games

A static site of small browser games, served from GitHub Pages at `/little-games/`. `README.md` has the full add-a-game steps; this file is the short version plus the rules that are easy to get wrong.

## Layout
- `index.html` + `site/`: the game selector. It reads `games/games.json`. Adding a game never needs a change here.
- `games/<id>/index.html`: the playable game. `<id>` is lowercase-kebab-case.
- `games/<id>/thumbnail.png`: 512x352 (16:11). Crop a screenshot of the start screen or gameplay.
- `games/<id>/source/`: optional. Use it when a game has a build step or tests (see `dungeon-knight`). A single-file game can just be `index.html`; either is fine.
- Every game needs a `games/games.json` entry (id, title, description, path, thumbnail, tags) and one line under **Games** in `README.md`.
- Games with `source/package.json` get `npm ci`, `npm test` and `npm run typecheck` in CI. The committed build is what gets deployed, so rebuild and commit it. Never hand-edit a generated build (e.g. `dungeon-knight/assets/`); edit `source/` and rebuild.

## Static-site rules
- Relative paths only. The site lives under `/little-games/`, so `/foo.js` breaks.
- No third-party requests at runtime: vendor libraries (`vendor/`) and self-host fonts (`fonts/`). No CDNs, no Google Fonts.
- Prefix `localStorage` keys with the game id (e.g. `split_progress`). All `evan-chaney.github.io` project pages share one origin.
- Start audio only after a user gesture.
- Don't put the owner's name or email in committed files (design-doc bylines, comments, metadata).

## Quality bar for every game
- Works on phone (touch) and desktop (mouse and keyboard) by default. A game may be one platform only (e.g. Elevator Rush is landscape) but say so in its README line.
- Has a start screen and a way to restart or return to it.
- Loads with no page errors and no failed network requests.

## Verifying changes
- Serve the repo root (`python3 -m http.server 8000`) and load each changed game in headless Chromium (Playwright is installed). Check for page errors and failed requests, then play it with the mouse and keyboard.
- You can't verify real touch input or phone layout here. Say so, and leave that to the owner.

## Git and GitHub
- Develop on a `claude/...` branch, open draft PRs, and reference issues with `Refs #N`. Don't merge, and don't close issues the owner hasn't verified.
- Don't change other repos, archive repos or change repo settings without asking.
- To import another repo, use `git subtree add --prefix=games/<id>` so history is kept.
