/** The MVP win condition: every enemy (mecha included) is dead. */
export function isLevelCleared(enemiesRemaining: number): boolean {
  return enemiesRemaining <= 0;
}

export function isPlayerDead(lives: number): boolean {
  return lives <= 0;
}
