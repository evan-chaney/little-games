import Phaser from 'phaser';
import { TUNING } from '../../config/tuning';
import { makeAttack } from '../../core/registries';
import { behindPoint, golemPhase } from '../../logic/frostBoss';
import { distance } from '../../logic/geometry';
import { behaviors } from './registry';
import { num } from './types';

/**
 * Ice wraith: drifts toward the knight (hittable), fades out (untouchable),
 * reappears behind them, pauses so they can react, then claws.
 */
behaviors.register({
  id: 'phase',
  create(params, enemy) {
    const W = TUNING.wraith;
    const aggroRange = num(params, 'aggroRange', W.aggroRange);
    const driftMs = num(params, 'driftMs', W.driftMs);
    const fadeMs = num(params, 'fadeMs', W.fadeMs);
    const telegraphMs = num(params, 'telegraphMs', W.telegraphMs);
    const reach = num(params, 'clawReach', W.clawReach);
    const attackId = enemy.def.attack ?? 'wraithClaw';
    let state: 'drift' | 'fade' | 'telegraph' = 'drift';
    let until = 0;
    const show = (e: typeof enemy, visible: boolean) => {
      e.untargetable = !visible;
      // A faded wraith passes through everything.
      (e.body as Phaser.Physics.Arcade.Body).checkCollision.none = !visible;
      e.scene.tweens.killTweensOf(e);
      e.scene.tweens.add({ targets: e, alpha: visible ? 0.9 : 0, duration: visible ? 160 : 260 });
    };
    enemy.setAlpha(0.9);
    return {
      update(e, world) {
        const p = world.player;
        const now = world.timeMs;
        const inRoom = p.alive && p.roomIndex === e.roomIndex;
        const d = distance(e, p);
        if (!inRoom) {
          e.aggro = false;
          if (state !== 'drift') {
            state = 'drift';
            show(e, true);
          }
        } else if (d <= aggroRange) e.aggro = true;
        if (!e.aggro) return;
        if (until === 0) until = now + driftMs * (0.5 + world.random() * 0.5);

        if (state === 'drift') {
          const s = e.speedNow();
          if (d > 10) e.desired.set(((p.x - e.x) / d) * s, ((p.y - e.y) / d) * s);
          e.playAnim('walk');
          if (now >= until) {
            state = 'fade';
            until = now + fadeMs;
            show(e, false);
            world.bus.emit('wraithFaded', { at: e.center() });
          }
          return;
        }
        e.desired.set(0, 0);
        if (state === 'fade') {
          if (now < until) return;
          const spot = behindPoint(p, p.facingAngle, TUNING.wraith.behindDistance, (q) =>
            world.isFloorAt(q.x, q.y) && e.bounds.contains(q.x, q.y),
          );
          if (spot) e.setPosition(spot.x, spot.y);
          (e.body as Phaser.Physics.Arcade.Body).updateFromGameObject();
          state = 'telegraph';
          until = now + telegraphMs;
          e.busyUntil = until;
          show(e, true);
          e.setFlipX(p.x < e.x);
          e.playAnim('attack');
          world.bus.emit('wraithAppeared', { at: e.center() });
          return;
        }
        // Telegraph done: claw if still in reach.
        if (now >= until) {
          if (p.alive && distance(e, p) <= reach) world.attackPlayer(makeAttack(attackId, e.center()), e);
          state = 'drift';
          until = now + driftMs * (0.8 + world.random() * 0.4);
          e.playAnim('walk');
        }
      },
      destroy() {
        enemy.scene?.tweens.killTweensOf(enemy);
      },
    };
  },
});

/**
 * The Frost Golem: plods after the knight, winds up a slam, then a
 * shockwave that chills and cracks the ice. It is armoured except while
 * stuck after a slam. Losing health shatters the arena's outer rings.
 */
behaviors.register({
  id: 'golem',
  create(_params, enemy) {
    const G = TUNING.golem;
    let state: 'walk' | 'windup' | 'stunned' = 'walk';
    let until = 0;
    let phaseSeen = 0;
    enemy.armored = true;
    return {
      update(e, world) {
        const p = world.player;
        const now = world.timeMs;
        if (!p.alive || p.roomIndex !== e.roomIndex) {
          e.desired.set(0, 0);
          return;
        }
        e.aggro = true;
        const phase = golemPhase(e.hp, e.def.hp);
        while (phaseSeen < phase) {
          world.shatterRing(e.roomIndex, phaseSeen);
          phaseSeen++;
        }
        if (until === 0) until = now + G.walkMs[phase];

        if (state === 'walk') {
          const d = distance(e, p);
          const s = e.speedNow();
          if (d > 18) e.desired.set(((p.x - e.x) / d) * s, ((p.y - e.y) / d) * s);
          e.playAnim('walk');
          if (now >= until) {
            state = 'windup';
            until = now + G.windupMs;
            e.desired.set(0, 0);
            e.playAnim('attack');
            world.bus.emit('golemWindup', { at: e.center() });
          }
          return;
        }
        e.desired.set(0, 0);
        if (state === 'windup') {
          if (now < until) return;
          const at = { x: e.x, y: e.y + 10 };
          world.bus.emit('golemSlam', { at, radius: G.slamRadius });
          if (p.alive && distance(at, p) <= G.slamRadius) world.attackPlayer(makeAttack('golemSlam', at), e);
          world.crackIceAround(at.x, at.y, G.crackRadius);
          state = 'stunned';
          until = now + G.stunMs;
          e.armored = false;
          e.playAnim('idle');
          return;
        }
        if (now >= until) {
          state = 'walk';
          until = now + G.walkMs[golemPhase(e.hp, e.def.hp)];
          e.armored = true;
        }
      },
    };
  },
});
