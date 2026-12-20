import Phaser from 'phaser';
import { ensureTexture } from '../../art';
import { TUNING } from '../../config/tuning';
import { makeAttack } from '../../core/registries';
import { distance } from '../../logic/geometry';
import {
  type Cell,
  type SerpentState,
  createSerpent,
  serpentStepMs,
  serpentTarget,
  stepSerpent,
} from '../../logic/serpent';
import { behaviors } from './registry';
import { num } from './types';

const T = TUNING.tileSize;

/**
 * The serpent boss: moves tile by tile like Snake, its body boxing the
 * player in. Touching any part hurts; only the head can be wounded.
 * The enemy sprite is the head; this behaviour owns the body sprites.
 */
behaviors.register({
  id: 'serpent',
  create(params, enemy) {
    const S = TUNING.serpent;
    const length = num(params, 'length', S.length);
    const radius = num(params, 'segmentRadius', S.segmentRadius);
    const attackId = enemy.def.attack ?? 'serpentBite';
    const toCell = (x: number, y: number): Cell => ({ c: Math.floor(x / T), r: Math.floor(y / T) });
    const toPx = (cell: Cell) => ({ x: cell.c * T + T / 2, y: cell.r * T + T / 2 });
    let state: SerpentState = createSerpent(toCell(enemy.x, enemy.y), length);
    let prev: Cell[] = state.cells.map((c) => ({ ...c }));
    let progress = 1;
    const scene = enemy.scene;
    const tex = ensureTexture(scene, 'serpent_body', 16, 16, '#2f5a2a');
    const segments: Phaser.GameObjects.Sprite[] = Array.from({ length }, (_, i) =>
      scene.add.sprite(enemy.x, enemy.y, tex, i === length - 1 ? 1 : 0),
    );
    // Snap the head to its tile centre.
    const start = toPx(state.cells[0]);
    enemy.setPosition(start.x, start.y);

    const place = () => {
      const t = Phaser.Math.Easing.Sine.InOut(Math.min(1, progress));
      const at = state.cells.map((cell, i) => {
        const a = toPx(prev[i]);
        const b = toPx(cell);
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      });
      enemy.setPosition(at[0].x, at[0].y);
      const ahead = (i: number) => at[Math.max(0, i - 1)];
      segments.forEach((seg, i) => {
        const p = at[i + 1];
        const q = ahead(i + 1);
        seg.setPosition(p.x, p.y);
        if (q.x !== p.x || q.y !== p.y) seg.setRotation(Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2);
        seg.setDepth(p.y + 4);
        if (enemy.isTinted) seg.setTintFill(0xffffff);
        else seg.clearTint();
      });
      const d = state.dir;
      enemy.setRotation([Math.PI / 2, Math.PI, -Math.PI / 2, 0][d]);
      enemy.armoredParts = at.slice(1);
      return at;
    };

    return {
      update(e, world, dtMs) {
        const p = world.player;
        e.desired.set(0, 0);
        if (!p.alive || p.roomIndex !== e.roomIndex) {
          place();
          return;
        }
        e.aggro = true;
        const stepMs = serpentStepMs(e.hp, e.def.hp, S.stepMsSlow, S.stepMsFast);
        progress += dtMs / stepMs;
        if (progress >= 1) {
          progress = 0;
          prev = state.cells.map((c) => ({ ...c }));
          const b = e.bounds;
          const inRoom = (cell: Cell) =>
            cell.c * T >= b.left && (cell.c + 1) * T <= b.right && cell.r * T >= b.top && (cell.r + 1) * T <= b.bottom;
          const isFree = (cell: Cell) => inRoom(cell) && world.isFloorAt(cell.c * T + T / 2, cell.r * T + T / 2);
          const target = serpentTarget(state, toCell(p.x, p.y), S);
          state = stepSerpent(state, target, isFree, () => world.random());
          // A reversal swaps head and tail: tween each segment from its mirrored spot.
          const adjacent = (from: Cell[]) =>
            state.cells.every((c, i) => Math.abs(c.c - from[i].c) + Math.abs(c.r - from[i].r) <= 1);
          if (!adjacent(prev)) {
            const mirrored = [...prev].reverse();
            prev = adjacent(mirrored) ? mirrored : state.cells.map((c) => ({ ...c }));
          }
        }
        const at = place();
        // The whole body is solid and hurts to touch.
        for (const part of at) {
          if (distance(part, p) <= radius + 6) world.attackPlayer(makeAttack(attackId, part), e);
          world.blockPlayer(part, radius, e.bounds);
        }
      },
      destroy() {
        for (const s of segments) {
          if (!s.scene) continue;
          const poof = s.scene.add.sprite(s.x, s.y, ensureTexture(s.scene, 'poof')).setDepth(8600).setTint(0x5f9a3c);
          poof.play('poof');
          poof.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => poof.destroy());
          s.destroy();
        }
      },
    };
  },
});
