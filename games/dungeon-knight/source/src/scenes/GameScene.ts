import Phaser from 'phaser';
import { ensureTexture, safePlay } from '../art';
import { EDGE, FLOOR_VARIANTS, SOLID_TILE_INDICES, TILE } from '../art/tiles';
import { wireAudio } from '../audio/wireAudio';
import { TUNING } from '../config/tuning';
import { DEFAULT_LEVEL_ID, levelNumber, levels } from '../content/levels';
import { EventBus } from '../core/events';
import { enemies as enemyDefs, items, makeAttack, tiles as tileDefs } from '../core/registries';
import { loadSettings, type CameraMode } from '../core/settings';
import type { AttackProps, PlayerState, Vec2 } from '../core/types';
import type { World } from '../core/world';
import { Bomb } from '../entities/Bomb';
import { Enemy } from '../entities/Enemy';
import { Fuse } from '../entities/Fuse';
import { Player } from '../entities/Player';
import { Chest, Door, KeyPickup, createTorch } from '../entities/Props';
import { InputManager } from '../input/InputState';
import { KeyboardControls } from '../input/KeyboardControls';
import { TouchControls } from '../input/TouchControls';
import { groupAdjacent, parseLevel, roomAt, tileAt } from '../level/LevelLoader';
import type { ParsedLevel, Spawn } from '../level/types';
import { resolveAttack } from '../logic/damage';
import { swordDamage } from '../logic/enchantments';
import { distance, inArc } from '../logic/geometry';
import { edgeIndicator, showEnemyIndicators } from '../logic/indicator';
import { addKey, createInitialPlayerState, useKey } from '../logic/player';
import { isLevelCleared } from '../logic/winCondition';
import type { HudScene } from './HudScene';

export interface GameSceneData {
  levelId?: string;
  /** Stats and items carried in from the previous level (omit for a fresh knight). */
  playerState?: PlayerState;
}

const T = TUNING.tileSize;

export class GameScene extends Phaser.Scene implements World {
  bus!: EventBus;
  level!: ParsedLevel;
  levelId = DEFAULT_LEVEL_ID;
  /** The state the knight entered this level with (used by Retry / Restart). */
  entryState?: PlayerState;
  knight!: Player;
  touch!: TouchControls;
  enemies: Enemy[] = [];
  bombs: Bomb[] = [];
  fuses: Fuse[] = [];
  doors: Door[] = [];
  timeMs = 0;
  cameraMode: CameraMode = 'rooms';
  currentRoom = -1;
  finished = false;
  private inputMgr!: InputManager;
  private transitioning = false;
  private activeRooms = new Set<number>();
  private roomRects: Phaser.Geom.Rectangle[] = [];
  private interiorRects: Phaser.Geom.Rectangle[] = [];
  private enemyGroup!: Phaser.Physics.Arcade.Group;
  private enemyArrows: Phaser.GameObjects.Image[] = [];
  private wallLayer!: Phaser.Tilemaps.TilemapLayer;
  private cleanup: (() => void)[] = [];
  private readonly playerView = { x: 0, y: 0, roomIndex: -1, alive: true };

  constructor() {
    super('Game');
  }

  get player(): World['player'] {
    return this.playerView;
  }

  init(data: GameSceneData): void {
    this.levelId = data?.levelId && levels.has(data.levelId) ? data.levelId : DEFAULT_LEVEL_ID;
    this.entryState = data?.playerState ? { ...data.playerState, statusEffects: [] } : undefined;
    this.enemies = [];
    this.bombs = [];
    this.fuses = [];
    this.doors = [];
    this.timeMs = 0;
    this.finished = false;
    this.transitioning = false;
    this.currentRoom = -1;
    this.cleanup = [];
  }

  create(): void {
    this.level = parseLevel(levels.get(this.levelId), T);
    this.bus = new EventBus();
    this.cleanup.push(wireAudio(this.bus));
    this.roomRects = this.level.rooms.map((r) => new Phaser.Geom.Rectangle(r.x, r.y, r.w, r.h));
    this.interiorRects = this.level.rooms.map((r) => new Phaser.Geom.Rectangle(r.x + T, r.y + T, r.w - 2 * T, r.h - 2 * T));

    this.buildTilemap();
    this.physics.world.setBounds(0, 0, this.level.cols * T, this.level.rows * T);
    this.enemyGroup = this.physics.add.group();
    this.spawnEntities();

    // Camera + mood.
    const cam = this.cameras.main;
    cam.setViewport(0, TUNING.display.hudHeight, TUNING.display.width, TUNING.display.height - TUNING.display.hudHeight);
    cam.setRoundPixels(true);
    cam.setBackgroundColor('#0b0b12');
    this.add.image(0, 0, ensureTexture(this, 'vignette', 256, 160)).setOrigin(0).setScrollFactor(0).setDepth(9000);
    this.enemyArrows = [];
    for (let i = 0; i < TUNING.ui.indicatorMaxEnemies; i++) {
      this.enemyArrows.push(
        this.add.image(0, 0, ensureTexture(this, 'hud_enemy_arrow', 9, 9)).setScrollFactor(0).setDepth(9100).setVisible(false),
      );
    }
    this.currentRoom = roomAt(this.level, this.knight.x, this.knight.y);
    this.setCameraMode(loadSettings().cameraMode);

    // Input.
    this.touch = new TouchControls(this);
    this.inputMgr = new InputManager([new KeyboardControls(this), this.touch]);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.teardown());
    this.scene.launch('Hud', { game: this });
    this.syncPlayerView();
    this.updateActiveRooms();
    this.emitState();
    this.bus.emit('roomEntered', { roomIndex: this.currentRoom });
  }

  /* ------------------------------------------------------------------ setup */

  private buildTilemap(): void {
    const { cols, rows } = this.level;
    const solidAt = (c: number, r: number) => {
      const id = tileAt(this.level, c, r);
      return id === undefined || tileDefs.get(id).solid;
    };
    const data: number[][] = [];
    for (let r = 0; r < rows; r++) {
      const row: number[] = [];
      for (let c = 0; c < cols; c++) {
        const id = tileAt(this.level, c, r)!;
        if (id === 'void') row.push(TILE.void);
        else if (tileDefs.get(id).solid) {
          if (!solidAt(c, r + 1)) row.push(TILE.wallFace);
          else {
            const mask =
              (solidAt(c, r - 1) ? 0 : EDGE.north) | (solidAt(c + 1, r) ? 0 : EDGE.east) | (solidAt(c - 1, r) ? 0 : EDGE.west);
            row.push(mask ? TILE.wallTopEdges + mask : TILE.wallTop);
          }
        }
        else row.push(((c * 7 + r * 13 + ((c * r) % 5)) % FLOOR_VARIANTS) as number);
      }
      data.push(row);
    }
    const map = this.make.tilemap({ data, tileWidth: T, tileHeight: T });
    ensureTexture(this, 'tiles', 16 * (TILE.wallTopEdges + 8), 16, '#262c3b');
    const tileset = map.addTilesetImage('tiles', 'tiles', T, T, 0, 0)!;
    this.wallLayer = map.createLayer(0, tileset, 0, 0)!;
    this.wallLayer.setCollision(SOLID_TILE_INDICES);
    this.wallLayer.setDepth(-100);
  }

  private spawnEntities(): void {
    const byKind = (k: string) => this.level.spawns.filter((s) => s.kind === k);
    const playerSpawn = byKind('player')[0] ?? this.level.spawns[0];
    this.knight = new Player(this, playerSpawn.x, playerSpawn.y, this.entryState ?? createInitialPlayerState());
    this.physics.add.collider(this.knight, this.wallLayer);

    for (const s of byKind('torch')) createTorch(this, s);

    for (const s of byKind('enemy')) this.spawnEnemy(s);
    this.physics.add.collider(this.enemyGroup, this.wallLayer);
    this.physics.add.collider(this.enemyGroup, this.enemyGroup);
    this.physics.add.collider(this.knight, this.enemyGroup, undefined, (_k, e) => (e as Enemy).def.solid === true);

    const keys = byKind('key').map((s) => new KeyPickup(this, s));
    this.physics.add.overlap(this.knight, keys, (_k, key) => this.pickUpKey(key as KeyPickup));

    const chests = byKind('chest').map((s) => new Chest(this, s));
    this.physics.add.collider(this.knight, chests, (_k, c) => this.tryOpenChest(c as Chest));

    this.doors = groupAdjacent(byKind('door')).map((g) => new Door(this, g));
    this.physics.add.collider(
      this.knight,
      this.doors.flatMap((d) => d.tiles),
      (_k, t) => this.tryOpenDoor((t as Phaser.GameObjects.GameObject).getData('door') as Door),
    );
  }

  private spawnEnemy(s: Spawn): void {
    const def = enemyDefs.tryGet(s.params.enemy as string);
    if (!def) {
      console.warn(`[level] unknown enemy "${String(s.params.enemy)}"`);
      return;
    }
    // Big enemies are centred on their spawn tile's top-left block.
    const x = s.x + (def.size[0] - T) / 2;
    const y = s.y + (def.size[1] - T) / 2;
    const e = new Enemy(this, def, x, y, s.roomIndex, this.interiorRects[s.roomIndex], s.params, s.uid);
    this.enemies.push(e);
    this.enemyGroup.add(e);
    const body = e.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    if (def.solid) body.setImmovable(true);
  }

  private teardown(): void {
    this.inputMgr?.destroy();
    for (const fn of this.cleanup) fn();
    this.cleanup = [];
    this.bus?.clear();
    this.scene.stop('Hud');
  }

  /* --------------------------------------------------------------- camera */

  setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    const cam = this.cameras.main;
    if (mode === 'open') {
      cam.setBounds(0, 0, this.level.cols * T, this.level.rows * T);
      cam.startFollow(this.knight, true, TUNING.camera.followLerp, TUNING.camera.followLerp);
    } else {
      cam.stopFollow();
      cam.removeBounds();
      const r = this.level.rooms[Math.max(0, this.currentRoom)];
      cam.setScroll(r.x, r.y);
    }
    this.updateActiveRooms();
  }

  private startRoomTransition(to: number): void {
    const from = this.level.rooms[this.currentRoom];
    const r = this.level.rooms[to];
    this.currentRoom = to;
    this.transitioning = true;
    this.physics.pause();
    for (const e of this.enemies) e.freeze();
    const dx = from ? Math.sign(r.slotCol - from.slotCol) : 0;
    const dy = from ? Math.sign(r.slotRow - from.slotRow) : 0;
    this.tweens.add({
      targets: this.knight,
      x: this.knight.x + dx * 10,
      y: this.knight.y + dy * 10,
      duration: TUNING.room.slideMs,
    });
    this.tweens.add({
      targets: this.cameras.main,
      scrollX: r.x,
      scrollY: r.y,
      duration: TUNING.room.slideMs,
      ease: 'Sine.inOut',
      onComplete: () => {
        this.transitioning = false;
        this.physics.resume();
        (this.knight.body as Phaser.Physics.Arcade.Body).updateFromGameObject();
        this.updateActiveRooms();
        this.bus.emit('roomEntered', { roomIndex: to });
      },
    });
  }

  /** Only entities in the current room (rooms) or near the view (open) are simulated. */
  private updateActiveRooms(): void {
    this.activeRooms.clear();
    if (this.cameraMode === 'rooms') {
      if (this.currentRoom >= 0) this.activeRooms.add(this.currentRoom);
      return;
    }
    const v = this.cameras.main.worldView;
    const m = TUNING.camera.activeMargin;
    const view = new Phaser.Geom.Rectangle(v.x - m, v.y - m, v.width + 2 * m, v.height + 2 * m);
    this.roomRects.forEach((r, i) => {
      if (Phaser.Geom.Intersects.RectangleToRectangle(view, r)) this.activeRooms.add(i);
    });
  }

  /* ---------------------------------------------------------------- loop */

  override update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50);
    const input = this.inputMgr.update();
    this.updateEnemyArrows();
    if (input.pausePressed && !this.finished) {
      (this.scene.get('Hud') as HudScene | null)?.openPause();
      return;
    }
    if (this.transitioning) {
      this.syncPlayerView();
      return;
    }
    this.timeMs += dt;

    if (this.knight.tick(input, dt, this.timeMs)) this.bus.emit('swordSwing', {});
    this.syncPlayerView();

    const room = this.playerView.roomIndex;
    if (room >= 0 && room !== this.currentRoom && this.knight.alive) {
      if (this.cameraMode === 'rooms') {
        this.startRoomTransition(room);
        return;
      }
      this.currentRoom = room;
      this.bus.emit('roomEntered', { roomIndex: room });
    }
    if (this.cameraMode === 'open') this.updateActiveRooms();

    for (const e of this.enemies) {
      if (this.activeRooms.has(e.roomIndex)) e.tick(this, dt);
      else e.freeze();
    }
    if (this.knight.swordActive) this.resolveSwordHits();
    this.updateBombs(dt);
    this.updateFuses(dt);
    this.removeDeadEnemies();
  }

  /** Red edge arrows toward each off-screen enemy once only a few remain. */
  private updateEnemyArrows(): void {
    const alive = this.enemies.filter((e) => !e.dead);
    const show = !this.finished && showEnemyIndicators(alive.length, TUNING.ui.indicatorMaxEnemies);
    const view = this.cameras.main.worldView;
    const alpha = 0.7 + 0.3 * Math.sin(this.time.now / 150);
    this.enemyArrows.forEach((arrow, i) => {
      const e = show ? alive[i] : undefined;
      const at = e && edgeIndicator(view, e.center(), TUNING.ui.indicatorInset);
      arrow.setVisible(!!at);
      if (at) arrow.setPosition(Math.round(at.x), Math.round(at.y)).setRotation(at.angle).setAlpha(alpha);
    });
  }

  private syncPlayerView(): void {
    this.playerView.x = this.knight.x;
    this.playerView.y = this.knight.y;
    this.playerView.alive = this.knight.alive;
    this.playerView.roomIndex = roomAt(this.level, this.knight.x, this.knight.y);
  }

  /* -------------------------------------------------------------- combat */

  private resolveSwordHits(): void {
    const k = this.knight;
    const pc = k.center();
    const fa = k.facingAngle;
    const { reach, arcDeg } = TUNING.sword;
    const hits = (target: Vec2, radius: number) => {
      const d = distance(pc, target);
      return d - radius <= reach && (inArc(pc, fa, target, arcDeg) || d <= radius + 4);
    };
    for (const e of this.enemies) {
      if (e.dead || k.swingHits.has(e) || !this.activeRooms.has(e.roomIndex)) continue;
      if (hits(e.center(), e.def.hitRadius)) {
        k.swingHits.add(e);
        e.takeDamage(swordDamage(k.playerState), pc, TUNING.sword.knockback, this);
      }
    }
    if (!TUNING.rules.swordDefusesBombs) return;
    for (const b of this.bombs) {
      if (b.done || b.defused || k.swingHits.has(b)) continue;
      if (hits(b.center(), 6)) {
        k.swingHits.add(b);
        this.defuseBomb(b, fa);
      }
    }
  }

  attackPlayer(attack: AttackProps, attacker: Enemy | null): void {
    const k = this.knight;
    if (!k.alive || this.finished) return;
    const { newState, events } = resolveAttack(k.playerState, attack, {
      position: k.center(),
      facing: k.facing,
      shieldUp: k.shieldUp,
    });
    k.playerState = newState;
    let lifeLost = 0;
    let armorLost = 0;
    let died = false;
    const shieldPos = { x: k.x + Math.cos(k.facingAngle) * 7, y: k.y + 2 + Math.sin(k.facingAngle) * 7 };
    for (const ev of events) {
      switch (ev.type) {
        case 'blocked':
          this.bus.emit('blocked', { at: shieldPos });
          this.fx('spark', shieldPos.x, shieldPos.y, 0xffffff);
          break;
        case 'reflected':
          this.bus.emit('reflected', { at: shieldPos });
          this.fx('spark', shieldPos.x, shieldPos.y, 0x6fb8ff, 1.6);
          if (attacker && !attacker.dead) attacker.takeDamage(ev.damage, k.center(), ev.knockback, this);
          break;
        case 'armorDamaged':
          armorLost += ev.amount;
          break;
        case 'lifeLost':
          lifeLost += ev.amount;
          break;
        case 'playerDied':
          died = true;
          break;
        default:
          break;
      }
    }
    if (lifeLost || armorLost) {
      this.bus.emit('playerDamaged', { lifeLost, armorLost, source: attack.source });
      k.knockback(attack.source, this.timeMs);
      this.cameras.main.shake(90, 0.008);
    }
    this.emitState();
    if (died) this.onPlayerDied();
  }

  /* --------------------------------------------------------------- bombs */

  spawnBomb(x: number, y: number, roomIndex: number): void {
    this.bombs.push(new Bomb(this, x, y, roomIndex, this.interiorRects[roomIndex]));
    this.bus.emit('bombDropped', { at: { x, y } });
  }

  countBombs(roomIndex: number): number {
    return this.bombs.filter((b) => !b.done && !b.defused && b.roomIndex === roomIndex).length;
  }

  random(): number {
    return Math.random();
  }

  private updateBombs(dt: number): void {
    for (const b of this.bombs) {
      if (!this.activeRooms.has(b.roomIndex)) continue;
      if (b.tick(this, dt) === 'exploded') this.explode(b);
    }
    this.bombs = this.bombs.filter((b) => {
      if (b.done) b.destroy();
      return !b.done;
    });
  }

  private explode(b: Bomb): void {
    const at = b.center();
    const radius = TUNING.bomb.radius;
    const boom = this.add.sprite(at.x, at.y, ensureTexture(this, 'explosion', 64, 64, '#f59a2b')).setDepth(8000);
    boom.setScale((radius * 2) / 60);
    safePlay(boom, 'explosion');
    boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
    this.time.delayedCall(600, () => boom.active && boom.destroy());
    const flash = this.add
      .image(at.x, at.y, ensureTexture(this, 'glow', 64, 64))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xffd25e)
      .setScale(2.4)
      .setDepth(8001);
    this.tweens.add({ targets: flash, alpha: 0, scale: 3, duration: 350, onComplete: () => flash.destroy() });
    const particles = this.add.particles(at.x, at.y, ensureTexture(this, 'dot', 2, 2), {
      speed: { min: 30, max: 120 },
      lifespan: { min: 250, max: 600 },
      tint: [0xffd25e, 0xf59a2b, 0xd9581c, 0x5a6680],
      scale: { start: 1, end: 0 },
      quantity: 24,
      emitting: false,
    });
    particles.setDepth(8002);
    particles.explode(24);
    this.time.delayedCall(700, () => particles.destroy());
    this.cameras.main.shake(TUNING.bomb.shakeMs, TUNING.bomb.shakeIntensity);
    this.bus.emit('bombExploded', { at, radius });

    if (this.knight.alive && distance(this.knight.center(), at) <= radius) {
      this.attackPlayer(makeAttack('bombExplosion', at), null);
    }
    if (TUNING.rules.bombsDamageEnemies) {
      for (const e of this.enemies) {
        if (!e.dead && distance(e.center(), at) <= radius + e.def.hitRadius) e.takeDamage(1, at, 120, this);
      }
    }
  }

  private defuseBomb(b: Bomb, angle: number): void {
    b.defuse(this.timeMs);
    this.bus.emit('bombDefused', { at: b.center() });
    this.fx('spark', b.x, b.y - 6, 0xffd25e, 0.8);
    this.fuses.push(new Fuse(this, b.x, b.y - 6, angle, b.roomIndex));
  }

  private updateFuses(dt: number): void {
    for (const f of this.fuses) {
      f.step(dt);
      const id = tileAt(this.level, Math.floor(f.x / T), Math.floor(f.y / T));
      if (!id || tileDefs.get(id).solid) f.done = true;
      if (f.done) continue;
      for (const e of this.enemies) {
        if (e.dead || e.roomIndex !== f.roomIndex) continue;
        if (distance(e.center(), f) <= e.def.hitRadius + TUNING.fuse.hitRadius) {
          e.takeDamage(TUNING.fuse.damage, f, 90, this);
          f.done = true;
          break;
        }
      }
    }
    this.fuses = this.fuses.filter((f) => {
      if (f.done) {
        this.fx('poof', f.x, f.y, 0xffd25e, 0.5);
        f.destroy();
      }
      return !f.done;
    });
  }

  /* ------------------------------------------------------------- pickups */

  private pickUpKey(key: KeyPickup): void {
    if (!key.active) return;
    const at = { x: key.x, y: key.y };
    key.destroy();
    this.knight.playerState = addKey(this.knight.playerState, key.keyType);
    this.bus.emit('keyPicked', { keyType: key.keyType, at });
    this.fx('spark', at.x, at.y, 0xffe27a);
    this.emitState();
  }

  private tryOpenChest(chest: Chest): void {
    if (chest.opened || !this.knight.alive) return;
    let state = this.knight.playerState;
    if (chest.requires) {
      const next = useKey(state, chest.requires);
      if (!next) {
        if (this.timeMs >= chest.lockedFeedbackUntil) {
          chest.lockedFeedbackUntil = this.timeMs + 900;
          this.bus.emit('chestLocked', { at: { x: chest.x, y: chest.y } });
          this.tweens.add({ targets: chest, x: chest.x + 1, duration: 40, yoyo: true, repeat: 3 });
          const icon = this.add.image(chest.x, chest.y - 13, ensureTexture(this, 'hud_key', 7, 7)).setDepth(8500);
          this.tweens.add({ targets: icon, y: icon.y - 3, alpha: 0, delay: 500, duration: 400, onComplete: () => icon.destroy() });
        }
        return;
      }
      state = next;
    }
    chest.opened = true;
    chest.setFrame(1);
    const item = items.get(chest.contains);
    this.knight.playerState = item.onPickup(state);
    this.bus.emit('chestOpened', { itemId: item.id, itemName: item.name, at: { x: chest.x, y: chest.y } });
    const icon = this.add.image(chest.x, chest.y - 6, ensureTexture(this, item.icon)).setDepth(8500);
    this.tweens.add({ targets: icon, y: chest.y - 20, duration: 500, ease: 'Quad.out' });
    this.tweens.add({ targets: icon, alpha: 0, delay: 1000, duration: 300, onComplete: () => icon.destroy() });
    this.emitState();
  }

  private tryOpenDoor(door: Door | undefined): void {
    if (!door || door.open) return;
    if (door.requires) {
      const next = useKey(this.knight.playerState, door.requires);
      if (!next) return;
      this.knight.playerState = next;
      this.emitState();
    }
    door.openNow();
    this.bus.emit('doorOpened', { at: door.center() });
  }

  /* --------------------------------------------------------- win / lose */

  private removeDeadEnemies(): void {
    const dead = this.enemies.filter((e) => e.dead);
    if (dead.length === 0) return;
    this.enemies = this.enemies.filter((e) => !e.dead);
    for (const e of dead) {
      const at = e.center();
      this.fx('poof', at.x, at.y, 0xffffff, e.def.size[0] / 16);
      e.destroy();
      this.bus.emit('enemyKilled', { enemyId: e.def.id, at, remaining: this.enemies.length });
    }
    if (isLevelCleared(this.enemies.length) && !this.finished) {
      this.finished = true;
      this.bus.emit('levelCleared', { levelId: this.levelId, timeMs: this.timeMs });
      const playerState = { ...this.knight.playerState, statusEffects: [] };
      this.time.delayedCall(1400, () =>
        this.scene.start('Victory', { levelId: this.levelId, timeMs: this.timeMs, playerState }),
      );
    }
  }

  private onPlayerDied(): void {
    if (this.finished) return;
    this.finished = true;
    this.fx('poof', this.knight.x, this.knight.y, 0xd8283c, 1.5);
    this.knight.die();
    this.bus.emit('playerDied', {});
    this.time.delayedCall(TUNING.ui.deathDelayMs, () =>
      this.scene.start('GameOver', { levelId: this.levelId, playerState: this.entryState }),
    );
  }

  /* ------------------------------------------------------------- helpers */

  emitState(): void {
    this.bus.emit('playerStateChanged', { state: this.knight.playerState });
  }

  get levelTitle(): string {
    return `Level ${levelNumber(this.levelId)}: ${this.level.name}`;
  }

  get enemiesRemaining(): number {
    return this.enemies.filter((e) => !e.dead).length;
  }

  private fx(anim: 'spark' | 'poof', x: number, y: number, tint: number, scale = 1): void {
    const s = this.add.sprite(x, y, ensureTexture(this, anim)).setDepth(8600).setTint(tint).setScale(scale);
    safePlay(s, anim, false);
    s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
    this.time.delayedCall(800, () => s.active && s.destroy());
  }
}
