/**
 * Every balance / feel number in the game lives here ([TUNABLE] in the GDD).
 * Content definitions reference these values, so balancing never touches logic.
 */
export const TUNING = {
  display: {
    /** Logical canvas size in pixels (one room + the HUD strip). */
    width: 256,
    height: 176,
    hudHeight: 16,
  },
  tileSize: 16,
  room: {
    cols: 16,
    rows: 10,
    /** Camera slide between rooms (rooms mode). */
    slideMs: 250,
  },
  player: {
    maxLives: 10,
    startLives: 10,
    armorCharges: 3,
    /** Armor shows the "damaged" sprite at or below this many charges. */
    armorDamagedAt: 1,
    speed: 80,
    shieldSpeedMul: 0.5,
    invulnMs: 1000,
    hitKnockback: 120,
    hitKnockbackMs: 120,
    body: { w: 10, h: 8, offX: 3, offY: 7 },
    walkFrameMs: 140,
  },
  sword: {
    totalMs: 350,
    activeStartMs: 30,
    activeEndMs: 160,
    reach: 20,
    arcDeg: 120,
    baseDamage: 1,
    knockback: 150,
  },
  shield: {
    blockArcDeg: 120,
  },
  enemy: {
    hitFlashMs: 90,
    knockbackMs: 140,
  },
  zombie: {
    hp: 2,
    speed: 25,
    wanderSpeedMul: 0.5,
    aggroRange: 88,
    attackRange: 16,
    reach: 18,
    windupMs: 450,
    cooldownMs: 900,
  },
  spider: {
    hp: 1,
    speed: 55,
    aggroRange: 104,
    moveMs: 450,
    pauseMs: 260,
    lungeRange: 34,
    lungeWindupMs: 240,
    lungeSpeed: 170,
    lungeMs: 220,
    biteRadius: 12,
    cooldownMs: 950,
  },
  mecha: {
    hp: 10,
    speed: 22,
    bombIntervalMs: 4000,
    bayOpenMs: 500,
    maxBombs: 3,
  },
  bomb: {
    speed: 20,
    fuseMs: 6000,
    revolutions: 2,
    ticksPerRevolution: 12,
    radius: 40,
    /** Bombs stop approaching at this distance so they never sit on the player. */
    stopDistance: 11,
    shakeMs: 260,
    shakeIntensity: 0.02,
  },
  /** The burning fuse a sword hit knocks off a bomb. */
  fuse: {
    speed: 150,
    range: 56,
    damage: 1,
    hitRadius: 5,
  },
  pickups: {
    heartRestore: 3,
  },
  enchant: {
    sharpnessPerLevel: 1,
    reflectDamage: 1,
    reflectKnockback: 190,
  },
  rules: {
    /** GDD open question, designer's answer: the sword defuses bombs. */
    swordDefusesBombs: true,
    /** GDD open question, designer's answer: explosions never hurt enemies. */
    bombsDamageEnemies: false,
  },
  camera: {
    followLerp: 0.15,
    /** Open-map mode: rooms within this margin of the view are simulated. */
    activeMargin: 32,
  },
  touch: {
    tapMaxMs: 260,
    tapMaxMove: 14,
    joystickRadius: 22,
    deadZone: 0.18,
    hintMs: 6000,
  },
  ui: {
    popupMs: 1700,
    deathDelayMs: 900,
    /** Red edge arrows point at enemies once this many or fewer remain. */
    indicatorMaxEnemies: 3,
    /** Distance of the arrows from the view edge, in pixels. */
    indicatorInset: 6,
  },
} as const;

export type Tuning = typeof TUNING;
