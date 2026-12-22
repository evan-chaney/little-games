# Dungeon Knight

A top-down action game. You are a knight in a crypt, and you win each level by defeating
every enemy. Act I has four levels: The Crypt (7 rooms), The Catacombs (12), The Deep Vault
(15, with two mechas) and The Serpent's Lair (17, with skeleton archers, black skeletons
whose flaming arrows wither you, and the Giant Serpent boss). Act II, The Frozen Depths, has
The Frost Gate (10 rooms of slippery ice and splitting frost slimes), The Shattered Halls
(12, with cracked ice that breaks behind you), The Rime Vault (14, with frost archers whose
arrows chill you, braziers to thaw at and ice wraiths that strike from behind) and The
Golem's Hollow (16, ending at the Frost Golem). All are playable from the level select.
Winning a level and choosing "Next level" carries your lives, armor, keys and enchantments
into the next one. It runs in the browser on phones (touch) and desktop
(keyboard and mouse).
TypeScript, Phaser 3 (Arcade physics) and Vite. All art and sound are generated in code.

## Controls

| | Touch | Desktop |
|---|---|---|
| Move | Hold anywhere on the left half and drag (floating joystick) | WASD / arrow keys |
| Sword | Tap the right half | Space / left click |
| Shield (hold) | Two fingers on the right half | Shift / right click |
| Pause | Pause button (top right) | Esc / P |

A sword hit **defuses** a bomb: the burning fuse flies off in the swing
direction and damages the first enemy it touches. Explosions never hurt enemies.

## Develop

```sh
npm install
npm run dev        # dev server with hot reload
npm test           # unit tests for the pure logic (Vitest)
npm run typecheck
npm run build      # builds, then copies the result to ../ (the folder the site serves)
```

Commit the rebuilt `../index.html` and `../assets/` after changing the source:
the site deploys the committed build. CI warns if it looks stale.

Open `index.html?play` (or `?play=catacombs`, `?play=vault`) to skip the menu. When debugging, `window.__dungeonKnight` is the Phaser game.

## Layout

```
src/
  main.ts              Phaser config
  config/tuning.ts     every tunable number
  scenes/              Boot, Menu, Game, Hud (HUD + pause), GameOver/Victory
  logic/               pure rules (no Phaser): damage, armor, enchantments, bombFuse, statusEffects, ...
  content/             data registries: enemies, items, enchantments, attacks, tiles, behaviors, levels
  core/                event bus, registries, settings, shared types, World interface
  entities/            Player, Enemy (one data-driven class), Bomb, Fuse, Chest, Key, Door, Torch
  input/               InputState + KeyboardControls + TouchControls
  art/                 palette, pixel font and procedural sprite generators
  level/               level format types + generic LevelLoader
  audio/               procedural Web Audio sound effects, wired through the event bus
tests/                 Vitest unit tests
docs/EXTENDING.md      how to add enemies, enchantments, items, levels and input actions
```

## Design decisions

- **Camera modes:** "Rooms" (Zelda-style screen slides) or "Open map" (smooth
  follow). You can toggle it from the main menu or the pause menu, and the choice is saved in `localStorage`.
- **Doors:** a door opens when you walk into it. Enemies never leave their room.
- **Shield:** blocks attacks from the front 120°. While it is raised you move at half speed and can't swing.
- **Orientation:** both landscape and portrait work. Landscape is the main target.
- Everything else follows the design document's defaults. All numbers are in `src/config/tuning.ts`.
