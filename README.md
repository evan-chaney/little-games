# little-games

All my little games, served as a static site on GitHub Pages.

**Play them here: https://evan-chaney.github.io/little-games/**

The root page (`index.html`) lists every game in [`games/games.json`](games/games.json).
Each game lives in its own folder under `games/` as **prebuilt static files**, so
games can be written with any tools or language as long as they build to plain
HTML/JS/CSS.

```
index.html            game selection page
site/                 selection page script + styles
games/
  games.json          the list of games shown on the selection page
  dungeon-knight/     prebuilt game (index.html, assets/, thumbnail.png)
    source/           its TypeScript + Phaser source (not deployed)
.github/workflows/deploy.yml
```

## Adding a game

1. Put the game's built files in `games/<id>/` with an `index.html` at the top.
   Use relative asset paths (e.g. Vite `base: './'`) so it works under the repo sub-path.
2. Optionally add a `games/<id>/thumbnail.png` (about 16:11).
3. Add an entry to `games/games.json`:

   ```json
   {
     "id": "my-game",
     "title": "My Game",
     "description": "One or two sentences.",
     "path": "games/my-game/",
     "thumbnail": "games/my-game/thumbnail.png",
     "tags": ["puzzle"]
   }
   ```

If the game's source should live in this repo too, put it in `games/<id>/source/`.
That folder is excluded from the deployed site. If it has a `package.json`, CI runs
`npm ci`, `npm test` and `npm run typecheck` (when present) there, and warns if the
committed build looks out of date.

## Running locally

Serve the repo root with any static server (the selection page fetches `games/games.json`,
so opening the file directly will not work):

```sh
python3 -m http.server 8000
# open http://localhost:8000/
```

## Deploying

`.github/workflows/deploy.yml` runs on every push to `main`: it tests the game sources,
then publishes the site to GitHub Pages. In the repo settings, set
**Pages → Build and deployment → Source** to **GitHub Actions** (one-time setup).

## Games

- **Dungeon Knight**: a top-down action game for touch and keyboard.
  See [`games/dungeon-knight/source/README.md`](games/dungeon-knight/source/README.md).
- **MineRush**: browser mining game (single `index.html`), imported from its own repo with history.
- **PinBot Defense**: tower defense with robots that shoot pins (single file, fonts self-hosted). See [`games/pinbot-defense/README.md`](games/pinbot-defense/README.md).
- **Volcano Siege**: phone-first isometric volcano strategy game. Design doc: [`games/volcano-siege/docs/GDD.md`](games/volcano-siege/docs/GDD.md).
- **Split**: drag-and-drop puzzle.
- **Volcano Lab**: volcano cutaway toy.
- **Woojibi's Lab**: combine-and-react prototype.
- **Elevator Rush**: elevator dispatch game (landscape; keys 1-4, S for speed).
- **Ancient Shores**: 3D prototype (stage 2); three.js r128 is vendored in `games/ancient-shores/vendor/`.
