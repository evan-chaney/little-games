/**
 * Cracked ice: a tile the knight has stood on starts cracking the moment
 * they step off it, and breaks `crackMs` later. It never breaks under the
 * knight's feet. Pure bookkeeping keyed by "col,row".
 */
export interface CrackedIceState {
  /** Tiles the knight is standing on or has stood on and not yet left. */
  stepped: Set<string>;
  /** Tile -> time it breaks. */
  cracking: Map<string, number>;
}

export function createCrackedIce(): CrackedIceState {
  return { stepped: new Set(), cracking: new Map() };
}

export interface CrackedIceUpdate {
  /** Tiles that just started cracking (show the cracked frame). */
  started: string[];
  /** Tiles that break this frame. */
  broken: string[];
}

/**
 * `under` is the cracked-ice tile under the knight's feet, or null.
 * Mutates `state` and reports what changed.
 */
export function updateCrackedIce(
  state: CrackedIceState,
  under: string | null,
  now: number,
  crackMs: number,
): CrackedIceUpdate {
  const started: string[] = [];
  const broken: string[] = [];
  for (const key of [...state.stepped]) {
    if (key !== under) {
      state.stepped.delete(key);
      if (!state.cracking.has(key)) {
        state.cracking.set(key, now + crackMs);
        started.push(key);
      }
    }
  }
  if (under !== null) state.stepped.add(under);
  for (const [key, at] of state.cracking) {
    if (now >= at && key !== under) {
      state.cracking.delete(key);
      broken.push(key);
    }
  }
  return { started, broken };
}
