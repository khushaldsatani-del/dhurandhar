/**
 * Global game state: current checkpoint + decision flags (see RULES §8).
 * Persisted to localStorage; every access is guarded because storage can be unavailable.
 */
export type FlagValue = string | number | boolean;

interface SaveData {
  version: 1;
  checkpoint: string;
  flags: Record<string, FlagValue>;
  savedAt: number;
}

const STORAGE_KEY = 'op-dhurandhar-save-v1';

class GameStateImpl {
  flags: Record<string, FlagValue> = {};
  checkpoint = '';

  setFlag(id: string, value: FlagValue = true): void {
    this.flags[id] = value;
    this.save();
  }

  getFlag<T extends FlagValue>(id: string): T | undefined {
    return this.flags[id] as T | undefined;
  }

  hasFlag(id: string): boolean {
    return id in this.flags;
  }

  /** Mark a scene as the resume point and persist. */
  setCheckpoint(sceneKey: string): void {
    this.checkpoint = sceneKey;
    this.save();
  }

  newGame(): void {
    this.flags = {};
    this.checkpoint = '';
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
  }

  save(): void {
    const data: SaveData = { version: 1, checkpoint: this.checkpoint, flags: this.flags, savedAt: Date.now() };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* storage unavailable: game still works, just no persistence */
    }
  }

  /** Returns true if a save with a checkpoint was found and loaded. */
  load(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as SaveData;
      if (data.version !== 1 || !data.checkpoint) return false;
      this.flags = data.flags ?? {};
      this.checkpoint = data.checkpoint;
      return true;
    } catch {
      return false;
    }
  }
}

export const GameState = new GameStateImpl();
