import { TUNING } from '../config/tuning';

export interface FuseConfig {
  fuseMs: number;
  revolutions: number;
  ticksPerRevolution: number;
}

export interface FuseState {
  /** Radians, 0 = 12 o'clock, increasing clockwise. Advances in discrete ticks. */
  handAngle: number;
  /** Tick index within the current revolution (0 = 12 o'clock). */
  tick: number;
  /** Total ticks elapsed since the bomb spawned. */
  totalTicks: number;
  revolutionsCompleted: number;
  exploded: boolean;
}

/**
 * The bomb's clock hand starts at 12 and ticks clockwise. The bomb explodes
 * when the hand returns to 12 after the configured number of full
 * revolutions (2 by default), never at the first pass over 12.
 */
export function bombFuse(elapsedMs: number, cfg: FuseConfig = TUNING.bomb): FuseState {
  const ticksTotalToExplode = cfg.revolutions * cfg.ticksPerRevolution;
  const raw = (Math.max(0, elapsedMs) * ticksTotalToExplode) / cfg.fuseMs;
  // Small epsilon so exact boundaries (e.g. 6000 ms) land on the tick.
  const totalTicks = Math.min(ticksTotalToExplode, Math.floor(raw + 1e-9));
  const revolutionsCompleted = Math.floor(totalTicks / cfg.ticksPerRevolution);
  const tick = totalTicks % cfg.ticksPerRevolution;
  return {
    handAngle: (tick / cfg.ticksPerRevolution) * Math.PI * 2,
    tick,
    totalTicks,
    revolutionsCompleted,
    exploded: revolutionsCompleted >= cfg.revolutions,
  };
}
