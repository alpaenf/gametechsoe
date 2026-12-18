import type {
  GameDifficulty,
  GameMode,
  GameState,
  TransactionRecord,
} from '@/core/Types';
import { validateAndMigrateSave } from './SaveValidator';
import type { GameStorageRepository, SaveSlotMetadata } from './StoragePort';

const DB_NAME = 'automotive_empire_db';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const STORE_BACKUPS = 'backups';
export const DEFAULT_SAVE_SLOT = 'autosave';
export const FREE_MODE_SAVE_SLOT = 'autosave_free';
export const MANUAL_SAVE_SLOT = 'manual_1';
export const LEGACY_LOCALSTORAGE_KEY = 'automotive_empire_save_v1';

export function getAutoSaveSlotForMode(mode: GameMode): string {
  return mode === 'free' ? FREE_MODE_SAVE_SLOT : DEFAULT_SAVE_SLOT;
}

interface StoredSaveRecord {
  slotId: string;
  updatedAt: number;
  day: number;
  balance: number;
  businessLevel: number;
  schemaVersion: number;
  gameMode?: GameMode;
  difficulty?: GameDifficulty;
  showroomName?: string;
  payload: GameState;
}

/**
 * Local IndexedDB implementation of GameStorageRepository with validation,
 * automatic backup snapshots before overwrite, and legacy localStorage migration.
 */
export class IndexedDbStorage implements GameStorageRepository {
  private readonly idb: IDBFactory | undefined;
  private db: IDBDatabase | null = null;

  constructor(idbFactory?: IDBFactory) {
    this.idb =
      idbFactory ??
      (typeof globalThis !== 'undefined' ? globalThis.indexedDB : undefined);
  }

  async init(): Promise<void> {
    if (this.db || !this.idb) return;

    this.db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = this.idb!.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(STORE_SAVES)) {
          database.createObjectStore(STORE_SAVES, { keyPath: 'slotId' });
        }
        if (!database.objectStoreNames.contains(STORE_BACKUPS)) {
          database.createObjectStore(STORE_BACKUPS, { keyPath: 'slotId' });
        }
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Gagal membuka IndexedDB.'));
    });
  }

  private async ensureDb(): Promise<IDBDatabase | null> {
    if (!this.db && this.idb) {
      await this.init();
    }
    return this.db;
  }

  private readRecord(
    storeName: string,
    slotId: string,
  ): Promise<StoredSaveRecord | undefined> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        resolve(undefined);
        return;
      }
      const tx = this.db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(slotId);
      req.onsuccess = () => resolve(req.result as StoredSaveRecord | undefined);
      req.onerror = () => reject(req.error);
    });
  }

  async hasSave(slotId = DEFAULT_SAVE_SLOT): Promise<boolean> {
    try {
      await this.ensureDb();
      const rec = await this.readRecord(STORE_SAVES, slotId);
      return validateAndMigrateSave(rec?.payload) !== null;
    } catch {
      return false;
    }
  }

  async loadSave(slotId = DEFAULT_SAVE_SLOT): Promise<GameState | null> {
    try {
      await this.ensureDb();
      const primary = await this.readRecord(STORE_SAVES, slotId);
      const validPrimary = validateAndMigrateSave(primary?.payload);
      if (validPrimary) return validPrimary;

      // Fallback to automatic backup if primary slot was corrupted
      const backup = await this.readRecord(STORE_BACKUPS, slotId);
      return validateAndMigrateSave(backup?.payload);
    } catch {
      return null;
    }
  }

  async saveGame(state: GameState, slotId = DEFAULT_SAVE_SLOT): Promise<void> {
    const validated = validateAndMigrateSave(state);
    if (!validated) {
      throw new Error('Save data gagal validasi sehingga tidak ditulis.');
    }

    const db = await this.ensureDb();
    if (!db) return;

    const existing = await this.readRecord(STORE_SAVES, slotId);
    const nextRecord: StoredSaveRecord = {
      slotId,
      updatedAt: Date.now(),
      day: validated.day,
      balance: validated.balance,
      businessLevel: validated.businessLevel,
      schemaVersion: validated.schemaVersion,
      gameMode: validated.gameMode,
      difficulty: validated.difficulty,
      showroomName: validated.showroomName,
      payload: structuredClone(validated),
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_SAVES, STORE_BACKUPS], 'readwrite');
      if (existing && validateAndMigrateSave(existing.payload)) {
        tx.objectStore(STORE_BACKUPS).put(existing);
      }
      tx.objectStore(STORE_SAVES).put(nextRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Gagal menulis ke IndexedDB.'));
    });
  }

  async deleteSave(slotId = DEFAULT_SAVE_SLOT): Promise<void> {
    const db = await this.ensureDb();
    if (!db) return;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_SAVES, STORE_BACKUPS], 'readwrite');
      tx.objectStore(STORE_SAVES).delete(slotId);
      tx.objectStore(STORE_BACKUPS).delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async listSaves(): Promise<SaveSlotMetadata[]> {
    const db = await this.ensureDb();
    if (!db) return [];

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SAVES, 'readonly');
      const req = tx.objectStore(STORE_SAVES).getAll();
      req.onsuccess = () => {
        const list = (req.result as StoredSaveRecord[]) ?? [];
        resolve(
          list.map((r) => ({
            slotId: r.slotId,
            updatedAt: r.updatedAt,
            day: r.day,
            balance: r.balance,
            businessLevel: r.businessLevel,
            schemaVersion: r.schemaVersion,
            gameMode: r.gameMode ?? r.payload?.gameMode ?? 'mission',
            difficulty: r.difficulty ?? r.payload?.difficulty ?? 'easy',
            showroomName: r.showroomName ?? r.payload?.showroomName,
          })),
        );
      };
      req.onerror = () => reject(req.error);
    });
  }

  async queryTransactions(filter: {
    day?: number;
    type?: TransactionRecord['type'];
    limit?: number;
  }): Promise<TransactionRecord[]> {
    const state = await this.loadSave(DEFAULT_SAVE_SLOT);
    if (!state) return [];

    let list = state.transactions;
    if (filter.day !== undefined) {
      list = list.filter((tx) => tx.day === filter.day);
    }
    if (filter.type !== undefined) {
      list = list.filter((tx) => tx.type === filter.type);
    }
    if (filter.limit !== undefined && filter.limit > 0) {
      list = list.slice(0, filter.limit);
    }
    return list;
  }

  async migrateFromLegacyLocalStorage(): Promise<boolean> {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return false;
      if (await this.hasSave(DEFAULT_SAVE_SLOT)) return false;

      const rawStr = window.localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
      if (!rawStr) return false;

      const parsed: unknown = JSON.parse(rawStr);
      const migrated = validateAndMigrateSave(parsed);
      if (!migrated) return false;

      await this.saveGame(migrated, DEFAULT_SAVE_SLOT);
      return true;
    } catch {
      return false;
    }
  }
}
