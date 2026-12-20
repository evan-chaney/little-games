/** Shared plain-data types. No Phaser imports here. */

export interface Vec2 {
  x: number;
  y: number;
}

export type Direction = 'up' | 'down' | 'left' | 'right';

/** Every damaging thing is described by one of these (GDD section 6). */
export interface AttackProps {
  /** Used for the block-arc check and knockback. */
  source: Vec2;
  /** Lives lost if nothing absorbs it. */
  lifeDamage: number;
  /** Armor charges removed; Infinity destroys all armor. */
  armorDamage: number;
  /** True: if armor takes the damage, no life is lost. */
  armorAbsorbsLife: boolean;
  /** False: ignores the shield. */
  blockable: boolean;
  /** True: can be reflected by the Reflect shield enchantment. */
  reflectable: boolean;
  /** Categories for future resistances: 'melee', 'explosion', 'fire', ... */
  tags: string[];
  /** Status effect applied when the attack lands (not blocked or ignored). */
  applies?: StatusEffect;
}

/** An attack without a position yet; content defines these. */
export type AttackTemplate = Omit<AttackProps, 'source'> & { id: string };

export interface StatusEffect {
  id: string;
  remainingMs: number;
  modifiers?: {
    speedMul?: number;
  };
  /** Damage over time: `lifeDamage` lives every `intervalMs` (ignores armor). */
  damage?: {
    lifeDamage: number;
    intervalMs: number;
    /** Time the effect has been running. */
    elapsedMs: number;
  };
}

export type EquipmentSlotId = 'weapon' | 'shield' | 'armor' | 'trinket';

export interface ItemInstance {
  itemId: string;
  /** enchantment id -> level */
  enchantments: Record<string, number>;
}

/** Serializable player state. `version` exists so saves can be added later. */
export interface PlayerState {
  version: 1;
  lives: number;
  maxLives: number;
  armorCharges: number;
  maxArmorCharges: number;
  /** key type -> count ('gold' in the MVP) */
  keys: Record<string, number>;
  equipment: Partial<Record<EquipmentSlotId, ItemInstance | null>>;
  statusEffects: StatusEffect[];
}

/** Serializable progress snapshot (save-game stub, unused in the MVP). */
export interface ProgressState {
  version: 1;
  levelId: string;
  player: PlayerState;
  openedChests: string[];
  killedEnemies: string[];
}
