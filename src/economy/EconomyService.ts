import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { TransactionType } from '@/core/Types';
import { formatIDR } from '@/utils/format';
import { LedgerService } from './LedgerService';

/**
 * Centralized cashflow manager enforcing non-negative balance invariants.
 */
export class EconomyService {
  private readonly store: GameStore;
  private readonly bus: EventBus;
  private readonly ledger: LedgerService;

  constructor(store: GameStore, bus: EventBus, ledger: LedgerService) {
    this.store = store;
    this.bus = bus;
    this.ledger = ledger;
  }

  canAfford(amount: number): boolean {
    if (!Number.isFinite(amount) || amount < 0) return false;
    return this.store.getState().balance >= amount;
  }

  spend(
    amount: number,
    label: string,
    type: TransactionType = 'expense',
    vehicleId?: string,
  ): boolean {
    if (!Number.isFinite(amount) || amount <= 0) {
      this.bus.emit('toast:show', {
        message: 'Nominal transaksi tidak valid.',
        level: 'error',
      });
      return false;
    }

    const state = this.store.getState();
    if (state.balance < amount) {
      this.bus.emit('toast:show', {
        message: `Saldo tidak cukup! Butuh ${formatIDR(amount)}.`,
        level: 'error',
      });
      return false;
    }

    let txRecord = null as ReturnType<LedgerService['record']> | null;
    this.store.update((draft) => {
      draft.balance -= amount;
      txRecord = this.ledger.record(label, -amount, type, vehicleId);
    }, `spend:${type}`);

    if (txRecord) {
      this.bus.emit('economy:transaction', {
        transaction: txRecord,
        balance: this.store.getState().balance,
      });
    }
    return true;
  }

  earn(
    amount: number,
    label: string,
    type: TransactionType = 'sale',
    vehicleId?: string,
  ): boolean {
    if (!Number.isFinite(amount) || amount <= 0) {
      return false;
    }

    let txRecord = null as ReturnType<LedgerService['record']> | null;
    this.store.update((draft) => {
      draft.balance += amount;
      txRecord = this.ledger.record(label, amount, type, vehicleId);
    }, `earn:${type}`);

    if (txRecord) {
      this.bus.emit('economy:transaction', {
        transaction: txRecord,
        balance: this.store.getState().balance,
      });
    }
    return true;
  }
}
