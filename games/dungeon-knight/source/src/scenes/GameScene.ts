import Phaser from 'phaser';
import { ensureTexture, safePlay } from '../art';
import { EDGE, FLOOR_VARIANTS, SOLID_TILE_INDICES, TILE, TILE_FRAME_COUNT, tilesetKey } from '../art/tiles';
import { wireAudio } from '../audio/wireAudio';
import { TUNING } from '../config/tuning';
import { DEFAULT_LEVEL_ID, levelNumber, levels } from '../content/levels';
import { EventBus } from '../core/events';
import { enemies as enemyDefs, items, makeAttack, tiles as tileDefs } from '../core/registries';
import { loadSettings, type CameraMode } from '../core/settings';
import type { AttackProps, PlayerState, Vec2 } from '../core/types';
import type { ArrowSpec, World } from '../core/world';
import { ARROW_SPARK, Arrow } from '../entities/Arrow';
import { Bomb } from '../entities/Bomb';
import { Enemy } from '../entities/Enemy';
import { Fuse } from '../entities/Fuse';
import { Player } from '../entities/Player';
import { Brazier, Chest, Door, KeyPickup, createTorch } from '../entities/Props';
import { doorLanes, ringTiles } from '../logic/frostBoss';
import { isWarm, type HeatSource } from '../logic/heat';
import { CHILL, hasEffect, removeEffect } from '../logic/statusEffects';
import { InputManager } from '../input/InputState';
import { KeyboardControls } from '../input/KeyboardControls';
import { TouchControls } from '../input/TouchControls';
import { groupAdjacent, parseLevel, roomAt, setTileAt, tileAt } from '../level/LevelLoader';
import { createCrackedIce, updateCrackedIce, type CrackedIceState } from '../logic/crackedIce';
import type { ParsedLevel, Spawn } from '../level/types';
import { applyDirectLifeLoss, resolveAttack, type DamageEvent } from '../logic/damage';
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
  arrows: Arrow[] = [];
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
  private crackedIce: CrackedIceState = createCrackedIce();
  /** Broken cracked-ice tiles and what they were, for the stranding safety net. */
  private brokenIce = new Map<string, string>();
  /** Ice the golem's slam cracked; once broken it refreezes (key -> time). */
  private slamCracked = new Set<string>();
  private refreezeAt = new Map<string, number>();
  private heat: HeatSource[] = [];
  private readonly playerView = { x: 0, y: 0, roomIndex: -1, alive: true, facingAngle: 0 };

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
    this.arrows = [];
    this.doors = [];
    this.timeMs = 0;
    this.finished = false;
    this.transitioning = false;
    this.currentRoom = -1;
    this.cleanup = [];
    this.crackedIce = createCrackedIce();
    this.brokenIce = new Map();
    this.slamCracked = new Set();
    this.refreezeAt = new Map();
    this.heat = [];
  }

  create(): void {
    this.level = parseLevel(levels.get(this.levelId), T);
    this.bus = new EventBus();
    this.cleanup.push(wireAudio(this.bus));
    this.bus.on('golemSlam', (e) => this.slamFx(e.at, e.radius));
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
    const frost = this.level.theme === 'frost';
    const vignette = frost ? 'vignette_frost' : 'vignette';
    this.add.image(0, 0, ensureTexture(this, vignette, 256, 160)).setOrigin(0).setScrollFactor(0).setDepth(9000);
    if (frost) this.addSnowfall();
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

  private lookAt(c: number, r: number): string {
    const id = tileAt(this.level, c, r);
    if (id === undefined) return 'void';
    const def = tileDefs.get(id);
    return def.look ?? (def.solid ? 'wall' : 'floor');
  }

  /** Tileset frame for one cell; walls auto-tile against their neighbours. */
  private frameAt(c: number, r: number): number {
    const wallish = (cc: number, rr: number) => {
      const l = this.lookAt(cc, rr);
      return l === 'wall' || l === 'void';
    };
    switch (this.lookAt(c, r)) {
      case 'void':
        return TILE.void;
      case 'water':
        return TILE.water;
      case 'ice':
        return (c + r) % 3 === 0 ? TILE.ice1 : TILE.ice0;
      case 'crackedIce':
        return this.crackedIce.cracking.has(`${c},${r}`) ? TILE.crackingIce : TILE.crackedIce;
      case 'wall': {
        if (!wallish(c, r + 1)) return TILE.wallFace;
        const mask = (wallish(c, r - 1) ? 0 : EDGE.north) | (wallish(c + 1, r) ? 0 : EDGE.east) | (wallish(c - 1, r) ? 0 : EDGE.west);
        return mask ? TILE.wallTopEdges + mask : TILE.wallTop;
      }
      default:
        return (c * 7 + r * 13 + ((c * r) % 5)) % FLOOR_VARIANTS;
    }
  }

  private buildTilemap(): void {
    const { cols, rows } = this.level;
    const data: number[][] = [];
    for (let r = 0; r < rows; r++) {
      const row: number[] = [];
      for (let c = 0; c < cols; c++) row.push(this.frameAt(c, r));
      data.push(row);
    }
    const map = this.make.tilemap({ data, tileWidth: T, tileHeight: T });
    const key = tilesetKey(this.level.theme);
    ensureTexture(this, key, 16 * TILE_FRAME_COUNT, 16, '#262c3b');
    const tileset = map.addTilesetImage(key, key, T, T, 0, 0)!;
    this.wallLayer = map.createLayer(0, tileset, 0, 0)!;
    this.wallLayer.setCollision(SOLID_TILE_INDICES);
    this.wallLayer.setDepth(-100);
  }

  private spawnEntities(): void {
    const byKind = (k: string) => this.level.spawns.filter((s) => s.kind === k);
    const playerSpawn = byKind('player')[0] ?? this.level.spawns[0];
    this.knight = new Player(this, playerSpawn.x, playerSpawn.y, this.entryState ?? createInitialPlayerState());
    this.physics.add.collider(this.knight, this.wallLayer);

    for (const s of byKind('torch')) {
      createTorch(this, s);
      this.heat.push({ x: s.x, y: s.y + 8, radius: TUNING.chill.torchRadius });
    }
    const braziers = byKind('brazier').map((s) => new Brazier(this, s));
    this.physics.add.collider(this.knight, braziers);
    this.physics.add.collider(this.enemyGroup, braziers);
    for (const b of braziers) this.heat.push({ x: b.x, y: b.y, radius: TUNING.chill.brazierRadius });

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

  private spawnEnemy(s: Spawn): Enemy | null {
    const def = enemyDefs.tryGet(s.params.enemy as string);
    if (!def) {
      console.warn(`[level] unknown enemy "${String(s.params.enemy)}"`);
      return null;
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
    return e;
  }

  /** A slime bursting into smaller slimes that fly apart. */
  private splitEnemy(parent: Enemy): void {
    const split = parent.def.splitInto;
    if (!split) return;
    for (let i = 0; i < split.count; i++) {
      const a = (i / split.count) * Math.PI * 2 + this.random() * 0.8;
      const child = this.spawnEnemy({
        kind: 'enemy',
        col: Math.floor(parent.x / T),
        row: Math.floor(parent.y / T),
        x: parent.x + Math.cos(a) * 3,
        y: parent.y + Math.sin(a) * 3,
        roomIndex: parent.roomIndex,
        params: { enemy: split.enemy },
        uid: `${parent.uid}/${i}`,
      });
      if (!child) continue;
      child.aggro = true;
      // The swing that popped the parent must not also pop the children.
      this.knight.swingHits.add(child);
      child.shove(a, 110, this.timeMs);
    }
  }

  /** Light snow drifting across the view (frost levels). */
  private addSnowfall(): void {
    const { width } = TUNING.display;
    const snow = this.add.particles(0, 0, ensureTexture(this, 'snowflake', 3, 3), {
      x: { min: -20, max: width + 20 },
      y: -4,
      lifespan: 7000,
      speedY: { min: 10, max: 22 },
      speedX: { min: -8, max: 4 },
      scale: { min: 0.5, max: 1 },
      alpha: { start: 0.8, end: 0.2 },
      frequency: 260,
      quantity: 1,
    });
    snow.setScrollFactor(0).setDepth(8900);
    // Start with snow already falling rather than an empty sky.
    snow.fastForward(6000);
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

    this.knight.onIce = this.isSlipperyAt(this.knight.x, this.knight.y + 5);
    if (this.knight.tick(input, dt, this.timeMs)) this.bus.emit('swordSwing', {});
    this.applyEffectDamage();
    this.warmUp();
    this.updateCrackedIce();
    this.updateRefreeze();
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
    this.updateArrows(dt);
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
    this.playerView.facingAngle = this.knight.facingAngle;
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
      if (e.dead || e.untargetable || k.swingHits.has(e) || !this.activeRooms.has(e.roomIndex)) continue;
      if (hits(e.center(), e.def.hitRadius)) {
        k.swingHits.add(e);
        if (e.armored) {
          e.flash(this.timeMs);
          const at = { x: (pc.x + e.x) / 2, y: (pc.y + e.y) / 2 };
          this.bus.emit('blocked', { at });
          this.fx('spark', at.x, at.y, 0xc8e6ff);
        } else {
          e.takeDamage(swordDamage(k.playerState), pc, TUNING.sword.knockback, this);
        }
        continue;
      }
      // Armoured body parts (the serpent's coils): the blade clangs off.
      const part = e.armoredParts.find((p) => hits(p, TUNING.serpent.segmentRadius));
      if (part) {
        k.swingHits.add(e);
        e.flash(this.timeMs);
        this.bus.emit('blocked', { at: part });
        this.fx('spark', part.x, part.y, 0xffffff);
      }
    }
    // The sword knocks arrows out of the air.
    for (const a of this.arrows) {
      if (a.done || !hits(a, 5)) continue;
      a.done = true;
      this.bus.emit('blocked', { at: { x: a.x, y: a.y } });
      this.fx('spark', a.x, a.y, ARROW_SPARK[a.style], 0.7);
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
    const wasChilled = hasEffect(k.playerState.statusEffects, CHILL);
    k.playerState = newState;
    if (!wasChilled && hasEffect(newState.statusEffects, CHILL)) {
      this.bus.emit('chilled', { at: k.center() });
      this.fx('poof', k.x, k.y, 0xa8d8ff, 0.9);
    }
    this.handleDamageEvents(events, attack.source, attacker, true);
  }

  /** Torches and braziers cure Chill. */
  private warmUp(): void {
    const k = this.knight;
    if (!k.alive || !hasEffect(k.playerState.statusEffects, CHILL)) return;
    if (!isWarm(k.center(), this.heat)) return;
    k.playerState = { ...k.playerState, statusEffects: removeEffect(k.playerState.statusEffects, CHILL) };
    this.bus.emit('warmed', { at: k.center() });
    this.fx('spark', k.x, k.y - 4, 0xf59a2b, 0.8);
    this.emitState();
  }

  /** Wither and other damage-over-time effects. */
  private applyEffectDamage(): void {
    const k = this.knight;
    const amount = k.pendingEffectDamage;
    k.pendingEffectDamage = 0;
    if (amount <= 0 || !k.alive || this.finished) return;
    const { newState, events } = applyDirectLifeLoss(k.playerState, amount);
    k.playerState = newState;
    this.bus.emit('witherTick', { at: k.center() });
    this.fx('poof', k.x, k.y - 4, 0x6a4a8a, 0.8);
    this.handleDamageEvents(events, k.center(), null, false);
  }

  private handleDamageEvents(events: DamageEvent[], source: Vec2, attacker: Enemy | null, knockback: boolean): void {
    const k = this.knight;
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
      this.bus.emit('playerDamaged', { lifeLost, armorLost, source });
      if (knockback) {
        k.knockback(source, this.timeMs);
        this.cameras.main.shake(90, 0.008);
      }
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

  /* -------------------------------------------------------------- arrows */

  spawnArrow(spec: ArrowSpec): void {
    const room = spec.shooter.roomIndex;
    this.arrows.push(new Arrow(this, spec.x, spec.y, spec.angle, spec.speed, spec.attackId, spec.shooter, room, spec.style));
    this.bus.emit('arrowFired', { at: { x: spec.x, y: spec.y } });
  }

  isSlipperyAt(x: number, y: number): boolean {
    const id = tileAt(this.level, Math.floor(x / T), Math.floor(y / T));
    return id !== undefined && tileDefs.get(id).slippery === true;
  }

  /** Cracked ice under the knight: cracks when they step off, breaks soon after. */
  private updateCrackedIce(): void {
    const k = this.knight;
    const c = Math.floor(k.x / T);
    const r = Math.floor((k.y + 5) / T);
    const id = tileAt(this.level, c, r);
    const under = k.alive && id && tileDefs.get(id).breaksInto ? `${c},${r}` : null;
    if (!under && this.crackedIce.stepped.size === 0 && this.crackedIce.cracking.size === 0) return;
    const { started, broken } = updateCrackedIce(this.crackedIce, under, this.timeMs, TUNING.crackedIce.crackMs);
    for (const key of started) {
      const [cc, rr] = key.split(',').map(Number);
      this.wallLayer.putTileAt(this.frameAt(cc, rr), cc, rr);
      this.bus.emit('iceCracked', { at: { x: cc * T + T / 2, y: rr * T + T / 2 } });
    }
    for (const key of broken) {
      const [cc, rr] = key.split(',').map(Number);
      const from = tileAt(this.level, cc, rr)!;
      const into = tileDefs.get(from).breaksInto!;
      this.brokenIce.set(key, from);
      this.replaceTile(cc, rr, into);
      if (this.slamCracked.delete(key)) this.refreezeAt.set(key, this.timeMs + TUNING.golem.refreezeMs);
      const at = { x: cc * T + T / 2, y: rr * T + T / 2 };
      this.bus.emit('iceBroken', { at });
      this.fx('poof', at.x, at.y, 0xc8e6ff, 1.1);
    }
    // Safety net: never leave the knight stranded on a lone tile. If every
    // neighbour is solid, refreeze one that broke.
    if (under && broken.length) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      if (dirs.every(([dc, dr]) => !this.isFloorAt((c + dc) * T + 1, (r + dr) * T + 1))) {
        for (const [dc, dr] of dirs) {
          const key = `${c + dc},${r + dr}`;
          const was = this.brokenIce.get(key);
          if (!was) continue;
          this.brokenIce.delete(key);
          this.replaceTile(c + dc, r + dr, was);
          break;
        }
      }
    }
  }

  /** Water from slam-cracked ice freezes over again. */
  private updateRefreeze(): void {
    if (this.refreezeAt.size === 0) return;
    for (const [key, at] of this.refreezeAt) {
      if (this.timeMs < at) continue;
      this.refreezeAt.delete(key);
      const [c, r] = key.split(',').map(Number);
      if (tileAt(this.level, c, r) !== 'water') continue;
      this.replaceTile(c, r, 'ice');
      this.fx('poof', c * T + T / 2, r * T + T / 2, 0xe6f2ff, 0.7);
    }
  }

  crackIceAround(x: number, y: number, radius: number): void {
    const c0 = Math.floor((x - radius) / T);
    const c1 = Math.floor((x + radius) / T);
    const r0 = Math.floor((y - radius) / T);
    const r1 = Math.floor((y + radius) / T);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (Math.hypot(c * T + T / 2 - x, r * T + T / 2 - y) > radius) continue;
        if (tileAt(this.level, c, r) !== 'ice') continue;
        this.slamCracked.add(`${c},${r}`);
        this.replaceTile(c, r, 'crackedIce');
      }
    }
  }

  shatterRing(roomIndex: number, ring: number): void {
    const room = this.level.rooms[roomIndex];
    if (!room) return;
    const c0 = room.x / T + 1;
    const r0 = room.y / T + 1;
    const c1 = (room.x + room.w) / T - 2;
    const r1 = (room.y + room.h) / T - 2;
    const k = this.knight;
    const kc = Math.floor(k.x / T);
    const kr = Math.floor((k.y + 5) / T);
    const occupied = (c: number, r: number) => {
      if (Math.abs(c - kc) <= 1 && Math.abs(r - kr) <= 1) return true;
      const tile = new Phaser.Geom.Rectangle(c * T, r * T, T, T);
      return this.enemies.some((e) => {
        if (e.dead || e.roomIndex !== roomIndex) return false;
        const b = e.body as Phaser.Physics.Arcade.Body;
        return Phaser.Geom.Intersects.RectangleToRectangle(tile, new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height));
      });
    };
    const doors = this.level.spawns
      .filter((s) => s.kind === 'door' && s.roomIndex === roomIndex)
      .map((s) => ({ c: s.col, r: s.row }));
    const lanes = doorLanes(c0, r0, c1, r1, doors);
    let broke = 0;
    for (const { c, r } of ringTiles(c0, r0, c1, r1, ring)) {
      const id = tileAt(this.level, c, r);
      const key = `${c},${r}`;
      if (!id || tileDefs.get(id).solid || lanes.has(key) || occupied(c, r)) continue;
      this.slamCracked.delete(key);
      this.refreezeAt.delete(key);
      this.replaceTile(c, r, 'water');
      broke++;
      if (broke % 3 === 0) this.fx('poof', c * T + T / 2, r * T + T / 2, 0xc8e6ff, 1);
    }
    this.bus.emit('iceBroken', { at: { x: room.x + room.w / 2, y: room.y + room.h / 2 } });
    this.cameras.main.shake(400, 0.012);
  }

  private slamFx(at: Vec2, radius: number): void {
    this.cameras.main.shake(220, 0.016);
    const ring = this.add.circle(at.x, at.y, 4).setStrokeStyle(2, 0xc8e6ff, 0.9).setDepth(8400);
    this.tweens.add({
      targets: ring,
      radius,
      alpha: 0,
      duration: 320,
      onUpdate: () => ring.setStrokeStyle(2, 0xc8e6ff, ring.alpha),
      onComplete: () => ring.destroy(),
    });
    this.fx('poof', at.x, at.y, 0xe6f2ff, 2);
  }

  private replaceTile(c: number, r: number, id: string): void {
    setTileAt(this.level, c, r, id);
    this.wallLayer.putTileAt(this.frameAt(c, r), c, r);
  }

  isFloorAt(x: number, y: number): boolean {
    const id = tileAt(this.level, Math.floor(x / T), Math.floor(y / T));
    return id !== undefined && !tileDefs.get(id).solid;
  }

  blockPlayer(center: Vec2, radius: number, bounds: { left: number; right: number; top: number; bottom: number }): void {
    const k = this.knight;
    if (!k.alive) return;
    const min = radius + 5;
    const dx = k.x - center.x;
    const dy = k.y - center.y;
    const d = Math.hypot(dx, dy);
    if (d >= min) return;
    const a = d < 0.01 ? this.random() * Math.PI * 2 : Math.atan2(dy, dx);
    // Never shove the knight into a wall or out through the room's doors.
    const nx = Phaser.Math.Clamp(center.x + Math.cos(a) * min, bounds.left + 6, bounds.right - 6);
    const ny = Phaser.Math.Clamp(center.y + Math.sin(a) * min, bounds.top + 4, bounds.bottom - 8);
    if (!this.isFloorAt(nx, ny + 4)) return;
    k.setPosition(nx, ny);
    (k.body as Phaser.Physics.Arcade.Body).updateFromGameObject();
  }

  private updateArrows(dt: number): void {
    const k = this.knight;
    for (const a of this.arrows) {
      if (a.done) continue;
      if (!this.activeRooms.has(a.roomIndex)) {
        a.done = true;
        continue;
      }
      a.step(dt);
      const tip = a.tip();
      if (!this.isFloorAt(tip.x, tip.y)) {
        a.done = true;
        this.fx('spark', tip.x, tip.y, ARROW_SPARK[a.style], 0.5);
        continue;
      }
      if (k.alive && distance(tip, k.center()) <= TUNING.arrow.hitRadius) {
        a.done = true;
        this.attackPlayer(makeAttack(a.attackId, { x: a.x, y: a.y }), a.shooter.dead ? null : a.shooter);
      }
    }
    this.arrows = this.arrows.filter((a) => {
      if (a.done) a.destroy();
      return !a.done;
    });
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
        if (!e.dead && !e.untargetable && !e.armored && distance(e.center(), at) <= radius + e.def.hitRadius) e.takeDamage(1, at, 120, this);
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
        if (e.dead || e.untargetable || e.armored || e.roomIndex !== f.roomIndex) continue;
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
      if (e.def.splitInto) {
        this.splitEnemy(e);
        this.bus.emit('enemySplit', { enemyId: e.def.id, at });
      }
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

  /** The boss in the knight's room, for the HUD's named health bar. */
  get activeBoss(): Enemy | null {
    return this.enemies.find((e) => e.def.boss && !e.dead && e.roomIndex === this.currentRoom) ?? null;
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
