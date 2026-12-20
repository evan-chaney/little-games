import { createRegistry } from '../../core/registry';
import type { LevelDef } from '../../level/types';
import { CRYPT } from './crypt';

export const levels = createRegistry<LevelDef>('level');
levels.register(CRYPT);

export const DEFAULT_LEVEL_ID = CRYPT.id;
