import type { ArrowStyle } from '../../core/world';
import { distance } from '../../logic/geometry';
import { behaviors } from './registry';
import { num } from './types';

/** Keep a comfortable shooting distance: back off, close in, or strafe (skeletons). */
behaviors.register({
  id: 'kite',
  create(params) {
    const aggroRange = num(params, 'aggroRange', 140);
    const minRange = num(params, 'minRange', 44);
    const maxRange = num(params, 'maxRange', 96);
    let strafe = 1;
    let flipAt = 0;
    return {
      update(e, world) {
        const p = world.player;
        const inRoom = p.alive && p.roomIndex === e.roomIndex;
        const d = distance(e, p);
        if (!inRoom) e.aggro = false;
        else if (d <= aggroRange) e.aggro = true;
        if (!e.aggro || e.isBusy(world.timeMs) || d < 1) return;
        if (world.timeMs >= flipAt) {
          strafe = world.random() < 0.5 ? -1 : 1;
          flipAt = world.timeMs + 900 + world.random() * 900;
        }
        const ux = (p.x - e.x) / d;
        const uy = (p.y - e.y) / d;
        const s = e.speedNow();
        if (d < minRange) e.desired.set(-ux * s, -uy * s);
        else if (d > maxRange) e.desired.set(ux * s, uy * s);
        else e.desired.set(-uy * strafe * s * 0.6, ux * strafe * s * 0.6);
        e.playAnim('walk');
      },
    };
  },
});

/** Draw the bow (telegraphed), then loose an arrow at where the player was. */
behaviors.register({
  id: 'shootArrow',
  create(params, enemy) {
    const drawMs = num(params, 'drawMs', 650);
    const cooldownMs = num(params, 'cooldownMs', 1700);
    const speed = num(params, 'arrowSpeed', 120);
    const style = (params.arrowStyle as ArrowStyle | undefined) ?? 'plain';
    const attackId = enemy.def.attack ?? 'arrowShot';
    let drawing = false;
    let releaseAt = 0;
    let readyAt = 0;
    let aim = 0;
    return {
      update(e, world) {
        const p = world.player;
        const now = world.timeMs;
        if (drawing) {
          e.desired.set(0, 0);
          if (now >= releaseAt) {
            drawing = false;
            readyAt = now + cooldownMs * (0.8 + world.random() * 0.4);
            if (p.alive && p.roomIndex === e.roomIndex) {
              world.spawnArrow({
                x: e.x + Math.cos(aim) * 6,
                y: e.y + 1 + Math.sin(aim) * 6,
                angle: aim,
                speed,
                attackId,
                shooter: e,
                style,
              });
            }
            e.playAnim('walk');
          }
          return;
        }
        if (readyAt === 0) readyAt = now + 600 + world.random() * 800;
        if (!e.aggro || now < readyAt || !p.alive || p.roomIndex !== e.roomIndex) return;
        drawing = true;
        aim = Math.atan2(p.y - e.y, p.x - e.x);
        e.setFlipX(Math.cos(aim) < 0);
        releaseAt = now + drawMs;
        e.busyUntil = releaseAt + 100;
        e.desired.set(0, 0);
        e.playAnim('attack');
      },
    };
  },
});
