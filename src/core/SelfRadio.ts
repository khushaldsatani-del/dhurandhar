/**
 * Self Radio: the player's own audio files, stored in this browser (IndexedDB).
 * Nothing is uploaded anywhere; files never leave the player's computer.
 */
export interface Song {
  id: string;
  name: string;
  blob: Blob;
}

const DB = 'dhurandhar-radio';
const STORE = 'songs';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const SelfRadio = {
  async list(): Promise<Song[]> {
    try {
      const db = await open();
      return await new Promise((resolve) => {
        const req = db.transaction(STORE).objectStore(STORE).getAll();
        req.onsuccess = () => resolve(req.result as Song[]);
        req.onerror = () => resolve([]);
      });
    } catch {
      return [];
    }
  },

  async add(files: FileList | File[]): Promise<number> {
    const db = await open();
    const tx = db.transaction(STORE, 'readwrite');
    let n = 0;
    for (const f of Array.from(files)) {
      if (!f.type.startsWith('audio/')) continue;
      tx.objectStore(STORE).put({ id: `${f.name}-${f.size}`, name: f.name.replace(/\.[^.]+$/, ''), blob: f });
      n++;
    }
    await new Promise((r) => (tx.oncomplete = r));
    return n;
  },

  async clear(): Promise<void> {
    const db = await open();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    await new Promise((r) => (tx.oncomplete = r));
  },

  /** Ask the player to pick audio files (must be called from a key press or click). */
  pick(): Promise<number> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'audio/*';
      input.multiple = true;
      input.onchange = async () => resolve(input.files ? await SelfRadio.add(input.files) : 0);
      input.click();
    });
  },
};
