import { tiles } from '../../core/registries';

tiles.register({ id: 'floor', solid: false });
tiles.register({ id: 'wall', solid: true });
tiles.register({ id: 'void', solid: true, look: 'void' });
// Act II: the Frozen Depths.
tiles.register({ id: 'ice', solid: false, look: 'ice', slippery: true });
tiles.register({ id: 'crackedIce', solid: false, look: 'crackedIce', slippery: true, breaksInto: 'water' });
/** Open water (broken ice). Blocks movement like a wall. */
tiles.register({ id: 'water', solid: true, look: 'water' });
