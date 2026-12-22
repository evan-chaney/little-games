import type { EventBus } from '../core/events';
import { sfx } from './sfx';

/** Audio is just another event-bus subscriber. Returns an unsubscribe function. */
export function wireAudio(bus: EventBus): () => void {
  const offs = [
    bus.on('swordSwing', () => sfx.play('swing')),
    bus.on('enemyHit', () => sfx.play('hit')),
    bus.on('enemyKilled', () => sfx.play('enemyDie')),
    bus.on('blocked', () => sfx.play('clang')),
    bus.on('reflected', () => sfx.play('reflect')),
    bus.on('playerDamaged', (e) => sfx.play(e.lifeLost > 0 ? 'hurt' : 'armor')),
    bus.on('bombTick', () => sfx.play('tick')),
    bus.on('bombDropped', () => sfx.play('drop')),
    bus.on('bombExploded', () => sfx.play('explosion')),
    bus.on('bombDefused', () => sfx.play('defuse')),
    bus.on('arrowFired', () => sfx.play('bow')),
    bus.on('witherTick', () => sfx.play('wither')),
    bus.on('iceCracked', () => sfx.play('crack')),
    bus.on('iceBroken', () => sfx.play('shatter')),
    bus.on('enemySplit', () => sfx.play('squish')),
    bus.on('chilled', () => sfx.play('chill')),
    bus.on('warmed', () => sfx.play('warm')),
    bus.on('wraithFaded', () => sfx.play('fade')),
    bus.on('wraithAppeared', () => sfx.play('appear')),
    bus.on('golemWindup', () => sfx.play('rumble')),
    bus.on('golemSlam', () => sfx.play('slam')),
    bus.on('keyPicked', () => sfx.play('key')),
    bus.on('chestOpened', () => sfx.play('chest')),
    bus.on('chestLocked', () => sfx.play('locked')),
    bus.on('doorOpened', () => sfx.play('door')),
    bus.on('levelCleared', () => sfx.play('victory')),
    bus.on('playerDied', () => sfx.play('gameover')),
  ];
  return () => offs.forEach((off) => off());
}
