import Phaser from 'phaser';
import { ensureTexture } from '../art';
import { sfx } from '../audio/sfx';
import { TUNING } from '../config/tuning';
import { saveSettings } from '../core/settings';
import type { PlayerState } from '../core/types';
import { enchantmentLevel } from '../logic/enchantments';
import { CHILL, WITHER, hasEffect } from '../logic/statusEffects';
import { keyCount } from '../logic/player';
import { pixelButton, pixelText, type Button } from '../ui/text';
import type { GameScene } from './GameScene';

/** HUD strip, item popups, touch joystick/hints and the pause menu. */
export class HudScene extends Phaser.Scene {
  private gameScene!: GameScene;
  private hearts: Phaser.GameObjects.Image[] = [];
  private plates: Phaser.GameObjects.Image[] = [];
  private keyText!: ReturnType<typeof pixelText>;
  private enemyText!: ReturnType<typeof pixelText>;
  private enchantText!: ReturnType<typeof pixelText>;
  private witherIcon!: Phaser.GameObjects.Image;
  private chillIcon!: Phaser.GameObjects.Image;
  private bossBar!: Phaser.GameObjects.Graphics;
  private bossName!: ReturnType<typeof pixelText>;
  private bossAnnounced = false;
  private banner?: Phaser.GameObjects.Container;
  private joystick!: Phaser.GameObjects.Graphics;
  private popup?: Phaser.GameObjects.Container;
  private pauseLayer?: Phaser.GameObjects.Container;
  private hintLayer?: Phaser.GameObjects.Container;
  private touchHintShown = false;
  private muteBtn!: Phaser.GameObjects.Image;
  private offs: (() => void)[] = [];

  constructor() {
    super('Hud');
  }

  init(data: { game: GameScene }): void {
    this.gameScene = data.game;
    this.hearts = [];
    this.plates = [];
    this.offs = [];
    this.popup = undefined;
    this.pauseLayer = undefined;
    this.hintLayer = undefined;
    this.touchHintShown = false;
    this.bossAnnounced = false;
    this.banner = undefined;
  }

  create(): void {
    const { width, hudHeight } = TUNING.display;
    this.add.rectangle(0, 0, width, hudHeight, 0x08080c).setOrigin(0);
    this.add.rectangle(0, hudHeight - 1, width, 1, 0x262c3b).setOrigin(0);

    for (let i = 0; i < TUNING.player.maxLives; i++) {
      this.hearts.push(this.add.image(3 + i * 8, 4, ensureTexture(this, 'hud_heart', 7, 7), 0).setOrigin(0));
    }
    for (let i = 0; i < TUNING.player.armorCharges; i++) {
      this.plates.push(this.add.image(86 + i * 8, 4, ensureTexture(this, 'hud_armor', 7, 7), 0).setOrigin(0));
    }
    this.add.image(114, 4, ensureTexture(this, 'hud_key', 7, 7)).setOrigin(0);
    this.keyText = pixelText(this, 123, 5, 'x0', { originX: 0, originY: 0, color: 0xffe27a });
    this.add.image(140, 4, ensureTexture(this, 'hud_skull', 7, 7)).setOrigin(0);
    this.enemyText = pixelText(this, 149, 5, '0', { originX: 0, originY: 0 });
    this.enchantText = pixelText(this, 166, 5, '', { originX: 0, originY: 0, color: 0xb36bff });
    this.witherIcon = this.add.image(203, 4, ensureTexture(this, 'hud_wither', 7, 7)).setOrigin(0).setVisible(false);
    this.chillIcon = this.add.image(212, 4, ensureTexture(this, 'hud_chill', 7, 7)).setOrigin(0).setVisible(false);

    // Named boss health bar, just under the HUD strip.
    this.bossBar = this.add.graphics().setDepth(50);
    this.bossName = pixelText(this, width / 2, hudHeight + 4, '', { originX: 0.5, originY: 0, color: 0xf2f0e6 })
      .setDepth(51)
      .setVisible(false);

    this.muteBtn = this.add
      .image(width - 29, 2, ensureTexture(this, 'hud_buttons', 12, 12), sfx.muted ? 2 : 1)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => {
        sfx.unlock();
        this.muteBtn.setFrame(sfx.toggleMute() ? 2 : 1);
      });
    this.add
      .image(width - 15, 2, ensureTexture(this, 'hud_buttons', 12, 12), 0)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.openPause());

    this.joystick = this.add.graphics().setDepth(100);

    const bus = this.gameScene.bus;
    this.offs.push(
      bus.on('playerStateChanged', (e) => this.refresh(e.state)),
      bus.on('enemyKilled', (e) => this.enemyText.setText(String(e.remaining))),
      bus.on('chestOpened', (e) => this.showPopup(e.itemName, e.itemId)),
      bus.on('keyPicked', () => this.showPopup('Gold key', 'key')),
      bus.on('levelCleared', () => this.showBanner('All enemies defeated!', 0xffe27a)),
      bus.on('roomEntered', () => {
        const boss = this.gameScene.activeBoss;
        if (boss && !this.bossAnnounced) {
          this.bossAnnounced = true;
          this.showBanner(`The ${boss.def.name} awakens!`, 0xd8283c);
        }
      }),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.offs.forEach((off) => off()));

    this.refresh(this.gameScene.knight.playerState);
    this.enemyText.setText(String(this.gameScene.enemiesRemaining));
    this.showBanner(`${this.gameScene.levelTitle}: defeat every enemy!`, 0xf2f0e6);
    this.showHints(this.isTouchDevice());

    const kb = this.input.keyboard;
    kb?.on('keydown-ESC', () => this.pauseLayer && this.closePause());
    kb?.on('keydown-P', () => this.pauseLayer && this.closePause());
  }

  private isTouchDevice(): boolean {
    return typeof navigator !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 0 && matchMedia?.('(pointer: coarse)').matches;
  }

  private refresh(state: PlayerState): void {
    this.hearts.forEach((h, i) => h.setFrame(i < state.lives ? 0 : 1).setVisible(i < state.maxLives));
    this.plates.forEach((p, i) => p.setFrame(i < state.armorCharges ? 0 : 1));
    this.keyText.setText(`x${keyCount(state)}`);
    const tags: string[] = [];
    const sharp = enchantmentLevel(state, 'sharpness');
    if (sharp) tags.push(`S${sharp}`);
    const blast = enchantmentLevel(state, 'blastProtection');
    if (blast) tags.push(`B${blast}`);
    const refl = enchantmentLevel(state, 'reflect');
    if (refl) tags.push(`R${refl}`);
    this.enchantText.setText(tags.join(' '));
  }

  override update(): void {
    this.drawBossBar();
    const effects = this.gameScene.knight?.playerState.statusEffects ?? [];
    const withered = hasEffect(effects, WITHER);
    this.witherIcon.setVisible(withered && Math.floor(this.time.now / 250) % 4 !== 0);
    const chill = effects.find((e) => e.id === CHILL);
    // Steady while fresh; blinks in its last second.
    this.chillIcon.setVisible(!!chill && (chill.remainingMs > 1000 || Math.floor(this.time.now / 120) % 2 === 0));

    // Floating joystick.
    const g = this.joystick;
    g.clear();
    const touch = this.gameScene.touch;
    if (!touch) return;
    const j = touch.joystick;
    if (j.active) {
      // The touch may start on the letterbox bars; draw the stick on the canvas.
      const r = TUNING.touch.joystickRadius;
      const { width, height, hudHeight } = TUNING.display;
      const bx = Phaser.Math.Clamp(j.baseX, r + 2, width / 2 - r);
      const by = Phaser.Math.Clamp(j.baseY, hudHeight + r + 2, height - r - 2);
      const kx = bx + (j.knobX - j.baseX);
      const ky = by + (j.knobY - j.baseY);
      g.lineStyle(1, 0xf2f0e6, 0.35).strokeCircle(bx, by, r);
      g.fillStyle(0xf2f0e6, 0.12).fillCircle(bx, by, r);
      g.fillStyle(0xf2f0e6, 0.45).fillCircle(kx, ky, 7);
    }
    if (touch.used && !this.touchHintShown) this.showHints(true);
  }

  private drawBossBar(): void {
    const g = this.bossBar;
    g.clear();
    const boss = this.gameScene.activeBoss;
    this.bossName.setVisible(!!boss);
    if (!boss) return;
    const { width, hudHeight } = TUNING.display;
    const w = 160;
    const x = Math.round((width - w) / 2);
    const y = hudHeight + 11;
    this.bossName.setText(boss.def.name.toUpperCase());
    g.fillStyle(0x08080c, 0.85).fillRect(x - 2, hudHeight + 2, w + 4, 15);
    g.fillStyle(0x7a1020, 1).fillRect(x, y, w, 4);
    g.fillStyle(0xd8283c, 1).fillRect(x, y, Math.max(0, Math.round((w * boss.hp) / boss.def.hp)), 4);
    g.fillStyle(0xf2f0e6, 0.35).fillRect(x, y, Math.max(0, Math.round((w * boss.hp) / boss.def.hp)), 1);
  }

  /* ----------------------------------------------------------- overlays */

  private showHints(touch: boolean): void {
    if (touch) this.touchHintShown = true;
    this.hintLayer?.destroy();
    const { width, height } = TUNING.display;
    const items: Phaser.GameObjects.GameObject[] = [];
    if (touch) {
      items.push(
        this.add.rectangle(width / 2, height - 1, 1, 30, 0xffffff, 0.08).setOrigin(0.5, 1),
        pixelText(this, width / 4, height - 18, 'Hold + drag: move', { color: 0xf2f0e6 }),
        pixelText(this, (width * 3) / 4, height - 22, 'Tap: sword', { color: 0xf2f0e6 }),
        pixelText(this, (width * 3) / 4, height - 13, 'Two fingers: shield', { color: 0xf2f0e6 }),
      );
    } else {
      items.push(
        pixelText(this, width / 2, height - 14, 'WASD/arrows move   Space/click sword   Shift/right-click shield', {
          color: 0xf2f0e6,
        }),
      );
    }
    const layer = this.add.container(0, 0, items).setAlpha(0.8).setDepth(50);
    this.hintLayer = layer;
    this.tweens.add({ targets: layer, alpha: 0, delay: TUNING.touch.hintMs, duration: 600, onComplete: () => layer.destroy() });
  }

  private showBanner(text: string, color: number): void {
    const { width } = TUNING.display;
    // One banner at a time, and below the boss bar when one is showing.
    this.banner?.destroy();
    const y = this.gameScene.activeBoss ? 42 : 34;
    const t = pixelText(this, width / 2, y, text, { color });
    const bg = this.add.rectangle(width / 2, y, t.width + 10, 11, 0x08080c, 0.75);
    const c = this.add.container(0, 0, [bg, t]).setDepth(60);
    this.banner = c;
    this.tweens.add({
      targets: c,
      alpha: 0,
      delay: 2200,
      duration: 500,
      onComplete: () => {
        c.destroy();
        if (this.banner === c) this.banner = undefined;
      },
    });
  }

  showPopup(name: string, itemId: string): void {
    this.popup?.destroy();
    const { width, height, hudHeight } = TUNING.display;
    const cy = hudHeight + (height - hudHeight) / 2 + 40;
    const iconKey = itemId === 'key' ? 'key' : `icon_${{ heart: 'heart', armorRepair: 'armor', sharpnessBook: 'sharpness', blastProtectionBook: 'blast', reflectBook: 'reflect' }[itemId] ?? 'heart'}`;
    const label = pixelText(this, 10, 1, name, { originX: 0, color: 0xffe27a });
    const w = label.width + 30;
    const bg = this.add.rectangle(0, 0, w, 20, 0x08080c, 0.85).setStrokeStyle(1, 0xd4a12a);
    const icon = this.add.image(-w / 2 + 11, 0, ensureTexture(this, iconKey), 0);
    label.setX(-w / 2 + 21);
    const c = this.add.container(width / 2, cy, [bg, icon, label]).setDepth(70).setScale(0.6);
    this.popup = c;
    this.tweens.add({ targets: c, scale: 1, duration: 140, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: TUNING.ui.popupMs, duration: 300, onComplete: () => c.destroy() });
  }

  openPause(): void {
    if (this.pauseLayer || this.gameScene.finished) return;
    this.scene.pause('Game');
    const { width, height } = TUNING.display;
    const dim = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setInteractive();
    const title = pixelText(this, width / 2, 34, 'Paused', { scale: 2, color: 0xffe27a });
    const settings = () => this.gameScene.cameraMode;
    let cam: Button;
    let snd: Button;
    const resume = pixelButton(this, width / 2, 62, 'Resume', () => this.closePause());
    const restart = pixelButton(this, width / 2, 78, 'Restart', () => {
      this.closePause(false);
      this.gameScene.scene.restart({ levelId: this.gameScene.levelId, playerState: this.gameScene.entryState });
    });
    cam = pixelButton(this, width / 2, 94, `Camera: ${settings() === 'rooms' ? 'Rooms' : 'Open map'}`, () => {
      const mode = settings() === 'rooms' ? 'open' : 'rooms';
      saveSettings({ cameraMode: mode });
      this.gameScene.setCameraMode(mode);
      cam.setLabel(`Camera: ${mode === 'rooms' ? 'Rooms' : 'Open map'}`);
    });
    snd = pixelButton(this, width / 2, 110, `Sound: ${sfx.muted ? 'Off' : 'On'}`, () => {
      const muted = sfx.toggleMute();
      snd.setLabel(`Sound: ${muted ? 'Off' : 'On'}`);
      this.muteBtn.setFrame(muted ? 2 : 1);
    });
    const menu = pixelButton(this, width / 2, 126, 'Main menu', () => {
      this.closePause(false);
      this.gameScene.scene.start('Menu');
    });
    this.pauseLayer = this.add
      .container(0, 0, [dim, title, resume.container, restart.container, cam.container, snd.container, menu.container])
      .setDepth(200);
  }

  closePause(resume = true): void {
    this.pauseLayer?.destroy();
    this.pauseLayer = undefined;
    if (resume) this.scene.resume('Game');
  }
}
