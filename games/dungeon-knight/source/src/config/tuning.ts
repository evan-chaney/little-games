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
  skeleton: {
    hp: 2,
    speed: 30,
    aggroRange: 150,
    /** Keeps between these distances from the player while aiming. */
    minRange: 44,
    maxRange: 96,
    drawMs: 650,
    cooldownMs: 1700,
    arrowSpeed: 120,
  },
  blackSkeleton: {
    hp: 3,
    speed: 28,
    aggroRange: 150,
    minRange: 52,
    maxRange: 104,
    drawMs: 800,
    cooldownMs: 2400,
    arrowSpeed: 100,
  },
  arrow: {
    hitRadius: 6,
    /** Arrows vanish after this distance even if nothing stops them. */
    range: 260,
  },
  wither: {
    durationMs: 6000,
    intervalMs: 2000,
    lifeDamage: 1,
  },
  serpent: {
    hp: 16,
    /** Body segments behind the head. */
    length: 11,
    /** ms per tile at full health and when nearly dead (it speeds up). */
    stepMsSlow: 300,
    stepMsFast: 190,
    /** Steps spent chasing straight at the player before circling to coil. */
    chaseSteps: 6,
    coilSteps: 10,
    /** Radius (tiles) of the coil around the player. */
    coilRadius: 2.5,
    segmentRadius: 7,
  },
  ice: {
    /**
     * On ice, velocity closes this fraction-per-time-constant toward the wanted
     * velocity (ms). Larger = slipperier. Normal floor is instant.
     */
    glideMs: 420,
    /** Speed below which a sliding body stops dead (avoids endless creep). */
    stopSpeed: 4,
  },
  crackedIce: {
    /** After the knight steps off, the tile shows cracks for this long, then breaks. */
    crackMs: 450,
  },
  chill: {
    durationMs: 5000,
    speedMul: 0.6,
    /** A lit torch or brazier this close (px, centre to centre) cures Chill. */
    torchRadius: 26,
    brazierRadius: 30,
  },
  frostArcher: {
    hp: 2,
    speed: 30,
    aggroRange: 150,
    minRange: 48,
    maxRange: 100,
    drawMs: 700,
    cooldownMs: 2000,
    arrowSpeed: 115,
  },
  wraith: {
    hp: 2,
    speed: 22,
    aggroRange: 120,
    /** Visible and drifting toward the player (can be hit). */
    driftMs: 2200,
    /** Faded out: untouchable. */
    fadeMs: 1500,
    /** Reappears this far behind the knight. */
    behindDistance: 22,
    /** Visible pause before the claw (can be hit). */
    telegraphMs: 450,
    clawReach: 20,
  },
  golem: {
    hp: 12,
    speed: 18,
    /** Walk time between slams in each phase (full, <= 2/3 hp, <= 1/3 hp). */
    walkMs: [2600, 2000, 1500],
    windupMs: 800,
    /** Shockwave radius (px) and how far the ice cracks around it. */
    slamRadius: 40,
    crackRadius: 28,
    /** Stuck after a slam: the only time the sword hurts it. */
    stunMs: 1500,
    /** Ice the slam cracked refreezes this long after it breaks, so the arena never runs out. */
    refreezeMs: 6000,
  },
  slime: {
    hp: 2,
    speed: 0,
    aggroRange: 110,
    /** Crouch before a hop, the hop itself, then a rest. */
    windupMs: 320,
    hopMs: 260,
    hopSpeed: 95,
    restMs: 520,
    biteRadius: 11,
    /** The big slime splits into this many small ones. */
    splitCount: 2,
    smallHp: 1,
    smallHopSpeed: 110,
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
