import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { TransactionType } from '@/core/Types';
import { formatIDR } from '@/utils/format';
import { LedgerService } from './LedgerService';

export const MAX_EMERGENCY_LOAN = 30_000_000;

/**
 * Centralized cashflow manager enforcing non-negative balance invariants and emergency credit.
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

  takeEmergencyLoan(rawAmount: number): boolean {
    const amount = Math.round(rawAmount / 500_000) * 500_000;
    const state = this.store.getState();
    const limit = state.difficulty === 'hard' ? 20_000_000 : MAX_EMERGENCY_LOAN;
    if (!Number.isFinite(amount) || amount <= 0) return false;
    if (state.loanDebt + amount > limit) {
      this.bus.emit('toast:show', {
        message: `Batas pinjaman modal darurat maksimal ${formatIDR(limit)}!`,
        level: 'error',
      });
      return false;
    }

    this.store.update((draft) => {
      draft.loanDebt += amount;
    }, 'economy:loan_drawn');
    this.earn(amount, 'Pinjaman Modal Darurat Bank', 'capital');
    this.bus.emit('toast:show', {
      message: `Dana darurat ${formatIDR(amount)} cair ke kas showroom.`,
      level: 'info',
    });
    return true;
  }

  repayLoan(rawAmount?: number): boolean {
    const state = this.store.getState();
    if (state.loanDebt <= 0) return false;
    const desired = rawAmount !== undefined ? Math.min(rawAmount, state.loanDebt) : state.loanDebt;
    const amount = Math.max(0, Math.round(desired / 500_000) * 500_000 || state.loanDebt);
    if (amount <= 0) return false;

    if (!this.spend(amount, 'Pelunasan Pinjaman Bank', 'expense')) {
      return false;
    }
    this.store.update((draft) => {
      draft.loanDebt = Math.max(0, draft.loanDebt - amount);
    }, 'economy:loan_repaid');
    this.bus.emit('toast:show', {
      message: `Cicilan pinjaman ${formatIDR(amount)} berhasil dibayar!`,
      level: 'success',
    });
    return true;
  }
}
