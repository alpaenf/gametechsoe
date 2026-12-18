import type {
  GameDifficulty,
  GameMode,
  GameSettings,
  GameState,
  TransactionRecord,
} from '@/core/Types';

export interface SaveSlotMetadata {
  slotId: string;
  updatedAt: number;
  day: number;
  balance: number;
  businessLevel: number;
  schemaVersion: number;
  gameMode?: GameMode;
  difficulty?: GameDifficulty;
  showroomName?: string;
}

/**
 * Storage abstraction allowing IndexedDB for web MVP and SQLite for Capacitor Android
 * without modifying gameplay or economy code.
 */
export interface GameStorageRepository {
  init(): Promise<void>;
  hasSave(slotId?: string): Promise<boolean>;
  loadSave(slotId?: string): Promise<GameState | null>;
  saveGame(state: GameState, slotId?: string): Promise<void>;
  deleteSave(slotId?: string): Promise<void>;
  listSaves(): Promise<SaveSlotMetadata[]>;
  queryTransactions?(filter: {
    day?: number;
    type?: TransactionRecord['type'];
    limit?: number;
  }): Promise<TransactionRecord[]>;
}

/**
 * Lightweight key-value preferences port (Capacitor Preferences or localStorage fallback).
 */
export interface PreferencesRepository {
  loadSettings(): Promise<Partial<GameSettings> | null>;
  saveSettings(settings: GameSettings): Promise<void>;
}
