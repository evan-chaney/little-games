import { TUNING } from '../../config/tuning';
import { makeAttack } from '../../core/registries';
import { distance, inArc } from '../../logic/geometry';
import { behaviors } from './registry';
import { num } from './types';

/** Wind up, then hit whatever is in reach in front (zombies). */
behaviors.register({
  id: 'meleeAttack',
  create(params, enemy) {
    const range = num(params, 'range', 14);
    const reach = num(params, 'reach', 16);
    const windupMs = num(params, 'windupMs', 400);
    const cooldownMs = num(params, 'cooldownMs', 900);
    const attackId = enemy.def.attack ?? 'zombieHit';
    let state: 'idle' | 'windup' = 'idle';
    let strikeAt = 0;
    let readyAt = 0;
    let dir = 0;
    return {
      update(e, world) {
        const p = world.player;
        const now = world.timeMs;
        if (state === 'windup') {
          e.desired.set(0, 0);
          if (now >= strikeAt) {
            state = 'idle';
            readyAt = now + cooldownMs;
            if (p.alive && distance(e, p) <= reach + 6 && inArc(e, dir, p, 140)) {
              world.attackPlayer(makeAttack(attackId, e.center()), e);
            }
            e.playAnim('walk');
          }
          return;
        }
        if (!e.aggro || now < readyAt || !p.alive) return;
        if (distance(e, p) <= range) {
          state = 'windup';
          dir = Math.atan2(p.y - e.y, p.x - e.x);
          if (Math.abs(Math.cos(dir)) > 0.3) e.setFlipX(Math.cos(dir) < 0);
          strikeAt = now + windupMs;
          e.busyUntil = strikeAt + 120;
          e.desired.set(0, 0);
          e.playAnim('attack');
        }
      },
    };
  },
});

/** Short wind-up, then a quick dash that bites on contact (spiders). */
behaviors.register({
  id: 'lunge',
  create(params, enemy) {
    const range = num(params, 'range', 30);
    const windupMs = num(params, 'windupMs', 220);
    const speed = num(params, 'speed', 160);
    const durationMs = num(params, 'durationMs', 200);
    const biteRadius = num(params, 'biteRadius', 12);
    const cooldownMs = num(params, 'cooldownMs', 900);
    const attackId = enemy.def.attack ?? 'spiderBite';
    let state: 'idle' | 'windup' | 'dash' = 'idle';
    let until = 0;
    let readyAt = 0;
    let dir = 0;
    let bitten = false;
    return {
      update(e, world) {
        const p = world.player;
        const now = world.timeMs;
        if (state === 'windup') {
          e.desired.set(0, 0);
          e.heading = dir;
          if (now >= until) {
            state = 'dash';
            until = now + durationMs;
            bitten = false;
          }
          return;
        }
        if (state === 'dash') {
          e.desired.set(Math.cos(dir) * speed, Math.sin(dir) * speed);
          if (!bitten && p.alive && distance(e, p) <= biteRadius) {
            bitten = true;
            world.attackPlayer(makeAttack(attackId, e.center()), e);
          }
          if (now >= until) {
            state = 'idle';
            readyAt = now + cooldownMs;
            e.playAnim('walk');
          }
          return;
        }
        if (!e.aggro || now < readyAt || !p.alive) return;
        if (distance(e, p) <= range) {
          state = 'windup';
          dir = Math.atan2(p.y - e.y, p.x - e.x);
          until = now + windupMs;
          e.busyUntil = until + durationMs;
          e.playAnim('attack');
        }
      },
    };
  },
});

/** Drop a bomb on a timer while the player is in the room (mecha). */
behaviors.register({
  id: 'dropBomb',
  create(params) {
    const intervalMs = num(params, 'intervalMs', TUNING.mecha.bombIntervalMs);
    const maxBombs = num(params, 'maxBombs', TUNING.mecha.maxBombs);
    const bayOpenMs = num(params, 'bayOpenMs', 500);
    let nextAt = -1;
    let closeAt = 0;
    return {
      update(e, world) {
        const now = world.timeMs;
        const p = world.player;
        if (closeAt && now >= closeAt) {
          closeAt = 0;
          e.playAnim('walk');
        }
        if (!p.alive || p.roomIndex !== e.roomIndex) {
          nextAt = -1;
          return;
        }
        if (nextAt < 0) nextAt = now + intervalMs;
        if (now < nextAt) return;
        nextAt = now + intervalMs;
        if (world.countBombs(e.roomIndex) >= maxBombs) return;
        e.playAnim('attack');
        closeAt = now + bayOpenMs;
        world.spawnBomb(e.x, e.y + 10, e.roomIndex);
      },
    };
  },
});

/**
 * Hop toward the player: crouch, spring, rest (frost slimes). Bites once
 * per hop on contact. Unaggroed slimes make small aimless hops.
 */
behaviors.register({
  id: 'hop',
  create(params, enemy) {
    const aggroRange = num(params, 'aggroRange', 110);
    const windupMs = num(params, 'windupMs', 320);
    const hopMs = num(params, 'hopMs', 260);
    const hopSpeed = num(params, 'hopSpeed', 95);
    const restMs = num(params, 'restMs', 520);
    const biteRadius = num(params, 'biteRadius', 11);
    const attackId = enemy.def.attack ?? 'slimeBite';
    let state: 'rest' | 'windup' | 'hop' = 'rest';
    let until = 0;
    let dir = 0;
    let speedMul = 1;
    let bitten = false;
    return {
      update(e, world) {
        const p = world.player;
        const now = world.timeMs;
        const inRoom = p.alive && p.roomIndex === e.roomIndex;
        const d = distance(e, p);
        if (!inRoom) e.aggro = false;
        else if (d <= aggroRange) e.aggro = true;
        if (until === 0) until = now + world.random() * restMs * 2;

        if (state === 'hop') {
          e.desired.set(Math.cos(dir) * hopSpeed * speedMul, Math.sin(dir) * hopSpeed * speedMul);
          if (!bitten && e.aggro && p.alive && d <= biteRadius) {
            bitten = true;
            world.attackPlayer(makeAttack(attackId, e.center()), e);
          }
          if (now >= until) {
            state = 'rest';
            until = now + restMs * (0.8 + world.random() * 0.5) * (e.aggro ? 1 : 2);
            e.playAnim('idle');
          }
          return;
        }
        e.desired.set(0, 0);
        if (state === 'windup') {
          if (now >= until) {
            state = 'hop';
            until = now + hopMs;
            bitten = false;
            if (e.aggro) dir = Math.atan2(p.y - e.y, p.x - e.x);
            e.playAnim('walk');
          }
          return;
        }
        if (now < until) return;
        state = 'windup';
        until = now + windupMs;
        e.busyUntil = until + hopMs;
        if (e.aggro) {
          speedMul = 1;
        } else {
          speedMul = 0.4;
          dir = world.random() * Math.PI * 2;
        }
        e.playAnim('attack');
      },
    };
  },
});
