/** Persisted user settings. localStorage can throw (private mode), so wrap it. */
export type CameraMode = 'rooms' | 'open';

export interface Settings {
  cameraMode: CameraMode;
  muted: boolean;
}

const KEY = 'little-games:dungeon-knight:settings';
const DEFAULTS: Settings = { cameraMode: 'rooms', muted: false };

let cache: Settings | null = null;

export function loadSettings(): Settings {
  if (cache) return cache;
  let loaded: Partial<Settings> = {};
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (raw) loaded = JSON.parse(raw) as Partial<Settings>;
  } catch {
    /* ignore */
  }
  cache = {
    cameraMode: loaded.cameraMode === 'open' ? 'open' : 'rooms',
    muted: loaded.muted === true,
  };
  return cache;
}

export function saveSettings(patch: Partial<Settings>): Settings {
  cache = { ...loadSettings(), ...patch };
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* ignore */
  }
  return cache;
}

export { DEFAULTS as DEFAULT_SETTINGS };
