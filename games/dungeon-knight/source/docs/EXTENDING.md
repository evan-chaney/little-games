# Extending Dungeon Knight

The game is built so that new content is mostly **data**. All gameplay numbers live in
`src/config/tuning.ts`. Outcome rules live in `src/logic/` and have no Phaser imports,
so they can be unit tested.

Cross-system communication goes through the typed event bus (`src/core/events.ts`).
The HUD, audio, effects and the win condition subscribe to events, and gameplay code
never calls them directly.

---

## Add an enemy

1. Draw a sprite in `src/art/enemies.ts` (or a new file called from `src/art/index.ts`) and
   add its animations in `createAnimations`. If you skip this step, the enemy shows as a
   coloured rectangle rather than crashing the game.
2. Create `src/content/enemies/skeleton.ts`:

   ```ts
   import { enemies } from '../../core/registries';

   enemies.register({
     id: 'skeleton',
     name: 'Skeleton',
     hp: 3,
     speed: 35,
     size: [16, 16],
     body: [10, 8, 3, 7],
     sprite: 'skeleton',
     anims: { walk: 'skeleton_walk', attack: 'skeleton_attack' },
     facing: 'flip',
     hitRadius: 7,
     attack: 'boneClub',            // id in the attacks registry (see below)
     behaviors: [
       'wander',
       { id: 'chase', params: { aggroRange: 100, stopDistance: 12 } },
       { id: 'meleeAttack', params: { range: 14, reach: 18, windupMs: 300, cooldownMs: 700 } },
     ],
   });
   ```

3. Import it from `src/content/enemies/index.ts`.
4. Add a legend glyph (e.g. `X: { tile: 'floor', spawn: { kind: 'enemy', params: { enemy: 'skeleton' } } }`)
   in `src/content/levels/legend.ts` and place it in a level.

The new enemy needs no changes to the Player, the GameScene or the damage code.

### Add an attack

Attacks are plain `AttackProps` templates in `src/content/attacks/index.ts`. The damage
pipeline only reads these properties and never checks which enemy attacked.
This is how you make an attack that goes through the shield:

```ts
attacks.register({
  id: 'boneClub',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: false,      // ignores the shield
  reflectable: false,
  tags: ['melee'],
});
```

### Add a behaviour

Behaviours are small modules registered in `src/content/behaviors/`. Each one gets the
enemy, the `World` interface and the frame time. It writes `enemy.desired` (the velocity
it wants) and can call `world.attackPlayer(...)` or `world.spawnBomb(...)`.

```ts
behaviors.register({
  id: 'flee',
  create(params) {
    const range = num(params, 'range', 48);
    return {
      update(enemy, world) {
        const p = world.player;
        const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
        if (d < range && d > 0) {
          const s = enemy.speedNow();
          enemy.desired.set(((enemy.x - p.x) / d) * s, ((enemy.y - p.y) / d) * s);
        }
      },
    };
  },
});
```

Behaviours run in the order they are listed. A behaviour that is mid-attack sets
`enemy.busyUntil`, and movement behaviours yield until that time passes.

---

## Add an enchantment

Enchantments are rule objects with optional hooks. Register one in
`src/content/enchantments/index.ts`:

```ts
enchantments.register({
  id: 'fireResistance',
  name: 'Fire Resistance',
  slot: 'armor',
  maxLevel: 2,
  color: 0xd9581c,
  modifyIncomingAttack: (attack, level) =>
    attack.tags.includes('fire') ? { ...attack, lifeDamage: Math.max(0, attack.lifeDamage - level) } : attack,
});
```

The available hooks are `modifySwordDamage`, `modifyIncomingAttack` and `onBlock`
(which returns extra damage events, as Reflect does). Then add an item that grants it,
as described in the next section. Add a unit test in `tests/damage.test.ts`.

---

## Add an item

Items are registered in `src/content/items/index.ts`. Each one has a pure `onPickup(state)`
that returns the new `PlayerState`:

```ts
items.register({
  id: 'fireResistanceBook',
  name: 'Armor: Fire Resistance',
  icon: 'icon_blast',                 // texture key for the popup
  onPickup: (s) => addEnchantment(s, 'armor', 'fireResistance'),
});
```

Put it in a chest by adding a legend glyph:
`'6': { tile: 'floor', spawn: { kind: 'chest', params: { contains: 'fireResistanceBook', requires: 'gold' } } }`.
The `requires` field is the key type the chest consumes, so a new key type such as
`'silver'` only needs new `K`-style legend entries with `params: { keyType: 'silver' }`.
Doors accept the same `requires` field.

---

## Add a level

Levels are data (`LevelDef` in `src/level/types.ts`). A level is a grid of room slots,
where each room is `roomRows` strings of `roomCols` glyphs, and a legend that maps each
glyph to a tile id and an optional spawn.

```ts
// src/content/levels/catacombs.ts
export const CATACOMBS: LevelDef = {
  id: 'catacombs',
  name: 'The Catacombs',
  roomCols: TUNING.room.cols,
  roomRows: TUNING.room.rows,
  voidTile: 'void',
  legend: STANDARD_LEGEND,
  rooms: [
    [ROOM_A, ROOM_B],
    [null,   ROOM_C],
  ],
};
```

Register it in `src/content/levels/index.ts` (`levels.register(CATACOMBS)`) and start it with
`scene.start('Game', { levelId: 'catacombs' })`. A level-select screen only needs to list
`levels.all()`.

Rules:
- Two rooms connect through `D` tiles placed on both sides of their shared wall, at the
  same position. Adjacent door tiles are grouped into one door, and all of them open together.
- Exactly one `P` (player start).
- `tests/level.test.ts` checks rows and columns, glyphs, door pairing and reachability.
  Copy its checks for a new level.

---

## Add an input action

1. Add a field to `InputState` in `src/input/InputState.ts` (e.g. `useItemPressed: boolean`)
   and reset it in `InputManager.update()`.
2. Bind it in each device: for example `E` in `KeyboardControls.poll()`, and a gesture or
   on-screen button in `TouchControls.poll()`. A gamepad would be another `InputDevice`
   passed to the `InputManager` in `GameScene.create()`.
3. Read it in `Player.tick()` (the Player never reads devices directly).

---

## Status effects

`src/logic/statusEffects.ts` stores timed effects (`{ id, remainingMs, modifiers }`) on both
the player and enemies. Invulnerability frames use this system (`INVULNERABLE`). To add poison
or slow, push an effect with `addEffect(...)`. `speedMultiplier()` already applies
`modifiers.speedMul`, and other modifiers can be read in the same way.

## Saves

`PlayerState` and `ProgressState` (`src/core/types.ts`) are plain serializable objects with a
`version` field. Saving is `JSON.stringify` of a `ProgressState`. Bump `version` and add a
migration when the shape changes.
