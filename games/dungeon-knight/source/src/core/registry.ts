/** Tiny string-keyed registry used for all content (enemies, items, ...). */
export interface Registry<T extends { id: string }> {
  register(def: T): T;
  get(id: string): T;
  tryGet(id: string): T | undefined;
  has(id: string): boolean;
  all(): T[];
}

export function createRegistry<T extends { id: string }>(kind: string): Registry<T> {
  const map = new Map<string, T>();
  return {
    register(def) {
      if (map.has(def.id)) {
        console.warn(`[registry] ${kind} "${def.id}" registered twice; replacing.`);
      }
      map.set(def.id, def);
      return def;
    },
    get(id) {
      const def = map.get(id);
      if (!def) throw new Error(`Unknown ${kind}: "${id}"`);
      return def;
    },
    tryGet: (id) => map.get(id),
    has: (id) => map.has(id),
    all: () => [...map.values()],
  };
}
