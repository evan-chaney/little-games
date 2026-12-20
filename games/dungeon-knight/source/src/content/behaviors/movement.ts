import { distance } from '../../logic/geometry';
import { behaviors } from './registry';
import { num } from './types';

/** Random strolling while not aggroed. */
behaviors.register({
  id: 'wander',
  create(params) {
    const speedMul = num(params, 'speedMul', 0.5);
    let until = 0;
    let dx = 0;
    let dy = 0;
    return {
      update(enemy, world) {
        if (enemy.aggro || enemy.isBusy(world.timeMs)) return;
        if (world.timeMs >= until) {
          until = world.timeMs + 900 + world.random() * 1300;
          if (world.random() < 0.3) {
            dx = 0;
            dy = 0;
          } else {
            const a = world.random() * Math.PI * 2;
            dx = Math.cos(a);
            dy = Math.sin(a);
          }
        }
        const s = enemy.speedNow() * speedMul;
        enemy.desired.set(dx * s, dy * s);
        if (dx || dy) enemy.playAnim('walk');
      },
    };
  },
});

/** Walk straight toward the player once they are in range (same room). */
behaviors.register({
  id: 'chase',
  create(params) {
    const aggroRange = num(params, 'aggroRange', 80);
    const stop = num(params, 'stopDistance', 12);
    return {
      update(enemy, world) {
        const p = world.player;
        const inRoom = p.alive && p.roomIndex === enemy.roomIndex;
        const d = distance(enemy, p);
        if (!inRoom) enemy.aggro = false;
        else if (d <= aggroRange) enemy.aggro = true;
        if (!enemy.aggro || enemy.isBusy(world.timeMs)) return;
        if (d > stop) {
          const s = enemy.speedNow();
          enemy.desired.set(((p.x - enemy.x) / d) * s, ((p.y - enemy.y) / d) * s);
          enemy.playAnim('walk');
        }
      },
    };
  },
});

/** Chase in bursts with brief pauses (spiders). */
behaviors.register({
  id: 'skitter',
  create(params) {
    const aggroRange = num(params, 'aggroRange', 96);
    const moveMs = num(params, 'moveMs', 450);
    const pauseMs = num(params, 'pauseMs', 250);
    let phaseEnd = 0;
    let moving = true;
    let jitter = 0;
    return {
      update(enemy, world) {
        const p = world.player;
        const inRoom = p.alive && p.roomIndex === enemy.roomIndex;
        const d = distance(enemy, p);
        if (!inRoom) enemy.aggro = false;
        else if (d <= aggroRange) enemy.aggro = true;
        if (!enemy.aggro || enemy.isBusy(world.timeMs)) return;
        if (world.timeMs >= phaseEnd) {
          moving = !moving;
          phaseEnd = world.timeMs + (moving ? moveMs : pauseMs) * (0.7 + world.random() * 0.6);
          jitter = (world.random() - 0.5) * 1.1;
        }
        if (moving && d > 6) {
          const a = Math.atan2(p.y - enemy.y, p.x - enemy.x) + jitter;
          const s = enemy.speedNow();
          enemy.desired.set(Math.cos(a) * s, Math.sin(a) * s);
          enemy.playAnim('walk');
        } else {
          enemy.heading = Math.atan2(p.y - enemy.y, p.x - enemy.x);
        }
      },
    };
  },
});

/** Follow a fixed loop of waypoints (tile offsets from the spawn point). */
behaviors.register({
  id: 'patrol',
  create(params, enemy) {
    const raw = (enemy.spawnParams.waypoints ?? params.waypoints ?? [[0, 0]]) as [number, number][];
    const pts = raw.map(([c, r]) => ({ x: enemy.spawnPoint.x + c * 16, y: enemy.spawnPoint.y + r * 16 }));
    let i = 0;
    let giveUpAt = -1;
    return {
      update(e, world) {
        const target = pts[i];
        const d = distance(e, target);
        // Move on when the waypoint is reached, or if a wall keeps it out of reach.
        if (giveUpAt < 0) giveUpAt = world.timeMs + (d / Math.max(1, e.speedNow())) * 2000 + 1000;
        if (d < 2 || world.timeMs > giveUpAt) {
          i = (i + 1) % pts.length;
          giveUpAt = -1;
          return;
        }
        const s = e.speedNow();
        e.desired.set(((target.x - e.x) / d) * s, ((target.y - e.y) / d) * s);
      },
    };
  },
});
