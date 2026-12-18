import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import {
  DEFAULT_SAVE_SLOT,
  IndexedDbStorage,
  MANUAL_SAVE_SLOT,
} from '@/storage/IndexedDbStorage';
import { validateAndMigrateSave } from '@/storage/SaveValidator';

function createMemoryIdbFactory(): {
  factory: IDBFactory;
  stores: Map<string, Map<string, unknown>>;
} {
  const stores = new Map<string, Map<string, unknown>>([
    ['saves', new Map()],
    ['backups', new Map()],
  ]);

  const makeReq = <T>(exec: () => T) => {
    const req: Record<string, unknown> = {
      result: undefined,
      error: null,
      onsuccess: null,
      onerror: null,
    };
    queueMicrotask(() => {
      try {
        req.result = exec();
        (req.onsuccess as ((ev: unknown) => void) | null)?.({});
      } catch (err) {
        req.error = err;
        (req.onerror as ((ev: unknown) => void) | null)?.({});
      }
    });
    return req as unknown as IDBRequest<T>;
  };

  const db = {
    objectStoreNames: {
      contains: (name: string) => stores.has(name),
    },
    createObjectStore: (name: string) => {
      if (!stores.has(name)) stores.set(name, new Map());
    },
    transaction: (storeNames: string | string[]) => {
      const names = Array.isArray(storeNames) ? storeNames : [storeNames];
      const tx: Record<string, unknown> = {
        oncomplete: null,
        onerror: null,
        objectStore: (name: string) => {
          const map = stores.get(name)!;
          return {
            get: (key: string) => makeReq(() => map.get(key)),
            getAll: () => makeReq(() => Array.from(map.values())),
            put: (val: { slotId: string }) =>
              makeReq(() => {
                map.set(val.slotId, val);
                return val.slotId;
              }),
            delete: (key: string) =>
              makeReq(() => {
                map.delete(key);
              }),
          };
        },
      };
      void names;
      queueMicrotask(() => {
        queueMicrotask(() => {
          (tx.oncomplete as (() => void) | null)?.();
        });
      });
      return tx as unknown as IDBTransaction;
    },
  };

  const factory = {
    open: () => {
      const req: Record<string, unknown> = {
        result: db,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };
      queueMicrotask(() => {
        (req.onupgradeneeded as (() => void) | null)?.();
        (req.onsuccess as (() => void) | null)?.();
      });
      return req as unknown as IDBOpenDBRequest;
    },
  };

  return { factory: factory as unknown as IDBFactory, stores };
}

describe('Storage Validation, Legacy Migration & IndexedDB', () => {
  it('rejects corrupted save payloads and migrates legacy HTML prototype saves', () => {
    expect(validateAndMigrateSave(null)).toBeNull();
    expect(validateAndMigrateSave({ balance: 1000, day: 0 })).toBeNull();

    const legacyPayload = {
      day: 4,
      balance: 82_500_000,
      totalProfit: 12_000_000,
      vehiclesSold: 1,
      reputation: 2.1,
      vehicles: [
        {
          id: 'veh_1',
          type: 'scooter',
          category: 'moto',
          label: 'Scooter',
          name: 'Vespa Vario 160',
          year: 2021,
          mileage: 18000,
          baseValue: 26_000_000,
          color: '#2563eb',
          finish: 'gloss',
          cond: { engine: 70, tires: 80, body: 75, paint: 90, clean: 85 },
          location: 'workshop',
          purchasePrice: 17_000_000,
          invested: 17_000_000,
          askingPrice: 22_000_000,
          listed: false,
        },
      ],
      marketListings: [],
      spareparts: { engine_part: 2 },
      tools: ['impact_kit'],
      upgrades: [],
      staff: ['staff_mechanic', 'staff_sales'],
      offers: [],
      transactions: [{ day: 4, label: 'Beli Motor', amount: -17_000_000, type: 'purchase' }],
      dailyStats: [{ day: 4, revenue: 0, expenses: 17_000_000, profit: -17_000_000, balance: 82_500_000 }],
      settings: { lowQuality: true, sound: false, autoSpin: true },
    };

    const migrated = validateAndMigrateSave(legacyPayload);
    expect(migrated).not.toBeNull();
    expect(migrated?.schemaVersion).toBe(2);
    expect(migrated?.businessLevel).toBe(2); // inferred from moto ownership
    expect(migrated?.settings.quality).toBe('low');
    expect(migrated?.settings.sound).toBe(false);
    expect(migrated?.playerProfile).toEqual({
      name: 'Pemain',
      gender: 'male',
      character: 'street',
    });
    expect(migrated?.vehicles[0]?.cond.brakes).toBeDefined();
    expect(migrated?.vehicles[0]?.cond.chain).toBeDefined();
    expect(migrated?.staffProgress.staff_mechanic).toEqual({
      experience: 0,
      morale: 100,
      trainingLevel: 0,
    });
  });

  it('preserves a negative cash balance and loan terms from a valid save', () => {
    const state = new GameSession().store.getState();
    const migrated = validateAndMigrateSave({
      ...state,
      balance: -250_000,
      loanDebt: 5_000_000,
      loanInterestRate: 0.01,
      loanDaysRemaining: 6,
    });

    expect(migrated?.balance).toBe(-250_000);
    expect(migrated?.loanDebt).toBe(5_000_000);
    expect(migrated?.loanInterestRate).toBe(0.01);
    expect(migrated?.loanDaysRemaining).toBe(6);
  });

  it('validates and preserves editable player profiles', () => {
    const state = new GameSession().store.getState();
    const migrated = validateAndMigrateSave({
      ...state,
      staff: ['staff_mechanic'],
      staffProgress: {
        staff_mechanic: { experience: 35, morale: 73, trainingLevel: 2 },
      },
      playerProfile: {
        name: '  Rani  ',
        gender: 'female',
        character: 'mechanic',
      },
    });

    expect(migrated?.playerProfile).toEqual({
      name: 'Rani',
      gender: 'female',
      character: 'mechanic',
    });
    expect(migrated?.staffProgress.staff_mechanic).toEqual({
      experience: 35,
      morale: 73,
      trainingLevel: 2,
    });
  });

  it('saves, loads, lists, queries transactions, and falls back to backup on primary corruption', async () => {
    const { factory, stores } = createMemoryIdbFactory();
    const storage = new IndexedDbStorage(factory);
    await storage.init();

    const session = new GameSession();
    session.economy.spend(1_500_000, 'Tes Pengeluaran', 'expense');
    const state1 = session.store.getState();

    await storage.saveGame(state1, DEFAULT_SAVE_SLOT);
    expect(await storage.hasSave(DEFAULT_SAVE_SLOT)).toBe(true);

    // Save a second snapshot so backup holds state1
    session.advanceDay();
    await storage.saveGame(session.store.getState(), DEFAULT_SAVE_SLOT);
    await storage.saveGame(session.store.getState(), MANUAL_SAVE_SLOT);

    const saves = await storage.listSaves();
    expect(saves.length).toBe(2);

    const txs = await storage.queryTransactions({ type: 'expense' });
    expect(txs.length).toBe(1);

    // Corrupt primary autosave slot -> loadSave should recover state1 from backup store
    stores.get('saves')?.set(DEFAULT_SAVE_SLOT, {
      slotId: DEFAULT_SAVE_SLOT,
      payload: { balance: -999, day: 0 },
    });
    const recovered = await storage.loadSave(DEFAULT_SAVE_SLOT);
    expect(recovered).not.toBeNull();
    expect(recovered?.day).toBe(1);

    await storage.deleteSave(MANUAL_SAVE_SLOT);
    expect(await storage.hasSave(MANUAL_SAVE_SLOT)).toBe(false);
  });
});
