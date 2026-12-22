import { createRegistry } from './registry';
import type { AttackProps, AttackTemplate, EquipmentSlotId, PlayerState } from './types';

/* ---------- Enchantments ---------- */

export type DamageEvent =
  | { type: 'ignored'; reason: 'invulnerable' }
  | { type: 'blocked' }
  | { type: 'reflected'; damage: number; knockback: number }
  | { type: 'armorDamaged'; amount: number; remaining: number }
  | { type: 'armorBroken' }
  | { type: 'lifeLost'; amount: number; remaining: number }
  | { type: 'playerDied' };

/** Enchantments are rule objects with optional hooks (no `if (type === ...)`). */
export interface EnchantmentDef {
  id: string;
  name: string;
  slot: EquipmentSlotId;
  maxLevel: number;
  /** Colour used for the gear's visual cue. */
  color: number;
  modifySwordDamage?(damage: number, level: number): number;
  modifyIncomingAttack?(attack: AttackProps, level: number, state: PlayerState): AttackProps;
  onBlock?(attack: AttackProps, level: number): DamageEvent[];
}

export const enchantments = createRegistry<EnchantmentDef>('enchantment');

/* ---------- Items ---------- */

export interface ItemDef {
  id: string;
  name: string;
  /** Texture key for the popup icon. */
  icon: string;
  /** Pure effect: returns the new player state. */
  onPickup(state: PlayerState): PlayerState;
}

export const items = createRegistry<ItemDef>('item');

/* ---------- Attacks ---------- */

export const attacks = createRegistry<AttackTemplate>('attack');

export function makeAttack(id: string, source: { x: number; y: number }): AttackProps {
  const { id: _id, ...rest } = attacks.get(id);
  void _id;
  const a: AttackProps = { ...rest, tags: [...rest.tags], source: { x: source.x, y: source.y } };
  if (rest.applies) a.applies = structuredClone(rest.applies);
  return a;
}

/* ---------- Enemies ---------- */

export interface BehaviorRef {
  id: string;
  params?: Record<string, unknown>;
}

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  speed: number;
  /** Sprite frame size [w, h]. */
  size: [number, number];
  /** Physics body [w, h, offsetX, offsetY] within the frame. */
  body: [number, number, number, number];
  /** Texture key from the art generator. */
  sprite: string;
  anims: { walk?: string; attack?: string; idle?: string };
  /** How the sprite turns toward its heading. */
  facing: 'flip' | 'rotate' | 'none';
  behaviors: Array<string | BehaviorRef>;
  /** Attack id from the attacks registry. */
  attack?: string;
  healthBar?: boolean;
  /** 0 = full knockback, 1 = immovable. */
  knockbackResist?: number;
  /** Blocks the player's movement (big enemies). */
  solid?: boolean;
  /** Radius used for sword / fuse hit tests. */
  hitRadius: number;
  /** Bosses get the named health bar at the top of the screen. */
  boss?: boolean;
  /** Hovers: ignores ice (the ice wraith). */
  floats?: boolean;
  /** On death, burst into `count` enemies of type `enemy` (the frost slime). */
  splitInto?: { enemy: string; count: number };
}

export const enemies = createRegistry<EnemyDef>('enemy');

/* ---------- Tiles ---------- */

/** How a tile is drawn; walls are auto-tiled from their neighbours. */
export type TileLook = 'floor' | 'wall' | 'void' | 'ice' | 'crackedIce' | 'water';

export interface TileDef {
  id: string;
  solid: boolean;
  /** Defaults to 'wall' for solid tiles and 'floor' for the rest. */
  look?: TileLook;
  /** Slippery: movement eases toward the wanted velocity instead of snapping (ice). */
  slippery?: boolean;
  /** Breaks once the player steps off it, turning into `breaksInto` (cracked ice). */
  breaksInto?: string;
}

export const tiles = createRegistry<TileDef>('tile');
