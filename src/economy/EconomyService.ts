import type { EventBus } from '@/core/EventBus';
import type { GameStore } from '@/core/GameStore';
import type { TransactionType } from '@/core/Types';
import { formatIDR } from '@/utils/format';
import { LedgerService } from './LedgerService';

export const MAX_EMERGENCY_LOAN = 30_000_000;

export const BANK_LOAN_PRODUCTS = [
  { id: 'express', name: 'Kredit Cepat', dailyRate: 0.016, termDays: 7, maxAmount: 80_000_000 },
  { id: 'business', name: 'Modal Usaha', dailyRate: 0.01, termDays: 14, maxAmount: 200_000_000 },
  { id: 'expansion', name: 'Dana Ekspansi', dailyRate: 0.0065, termDays: 30, maxAmount: 500_000_000 },
] as const;

export type BankLoanProductId = (typeof BANK_LOAN_PRODUCTS)[number]['id'];

/**
 * Centralized cashflow manager for ordinary spending, payroll overdrafts, and bank credit.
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

  chargeDailyPayroll(amount: number, label: string): boolean {
    if (!Number.isFinite(amount) || amount <= 0) return false;

    let txRecord = null as ReturnType<LedgerService['record']> | null;
    this.store.update((draft) => {
      draft.balance -= amount;
      txRecord = this.ledger.record(label, -amount, 'expense');
    }, 'economy:payroll');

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

  takeBankLoan(rawAmount: number, productId: BankLoanProductId): boolean {
    const product = BANK_LOAN_PRODUCTS.find((item) => item.id === productId);
    const amount = Math.floor(rawAmount / 500_000) * 500_000;
    const state = this.store.getState();
    if (!product || !Number.isFinite(amount) || amount <= 0) return false;
    if (state.loanDebt > 0) {
      this.bus.emit('toast:show', {
        message: 'Lunasi pinjaman aktif sebelum mengajukan pinjaman baru.',
        level: 'error',
      });
      return false;
    }
    if (amount > product.maxAmount) {
      this.bus.emit('toast:show', {
        message: `Plafon ${product.name} maksimal ${formatIDR(product.maxAmount)}.`,
        level: 'error',
      });
      return false;
    }

    this.store.update((draft) => {
      draft.loanDebt = amount;
      draft.loanInterestRate = product.dailyRate;
      draft.loanDaysRemaining = product.termDays;
    }, 'economy:loan_drawn');
    this.earn(amount, `Pinjaman Bank Sentral · ${product.name}`, 'capital');
    this.bus.emit('toast:show', {
      message: `${formatIDR(amount)} cair dari Bank Sentral dengan bunga ${(product.dailyRate * 100).toFixed(2)}% per hari selama ${product.termDays} hari.`,
      level: 'info',
    });
    return true;
  }

  takeEmergencyLoan(rawAmount: number): boolean {
    const state = this.store.getState();
    const limit = state.difficulty === 'hard' ? 20_000_000 : MAX_EMERGENCY_LOAN;
    const amount = Math.min(Math.round(rawAmount / 500_000) * 500_000, limit);
    return this.takeBankLoan(amount, 'express');
  }

  accrueLoanInterest(): number {
    const state = this.store.getState();
    if (state.loanDebt <= 0 || state.loanInterestRate <= 0) return 0;

    const lateMultiplier = state.loanDaysRemaining > 0 ? 1 : 1.5;
    const interest = Math.max(
      10_000,
      Math.round((state.loanDebt * state.loanInterestRate * lateMultiplier) / 10_000) * 10_000,
    );
    let txRecord = null as ReturnType<LedgerService['record']> | null;
    this.store.update((draft) => {
      draft.loanDebt += interest;
      draft.loanDaysRemaining = Math.max(0, draft.loanDaysRemaining - 1);
      txRecord = this.ledger.record('Bunga Pinjaman Bank Sentral', -interest, 'expense');
    }, 'economy:loan_interest');
    if (txRecord) {
      this.bus.emit('economy:transaction', {
        transaction: txRecord,
        balance: this.store.getState().balance,
      });
    }
    return interest;
  }

  repayLoan(rawAmount?: number): boolean {
    const state = this.store.getState();
    if (state.loanDebt <= 0) return false;
    const amount = rawAmount === undefined
      ? state.loanDebt
      : Math.min(state.loanDebt, Math.floor(rawAmount / 500_000) * 500_000);
    if (!Number.isFinite(amount) || amount <= 0) return false;

    if (!this.spend(amount, 'Pelunasan Pinjaman Bank', 'expense')) {
      return false;
    }
    this.store.update((draft) => {
      draft.loanDebt = Math.max(0, draft.loanDebt - amount);
      if (draft.loanDebt === 0) {
        draft.loanInterestRate = 0;
        draft.loanDaysRemaining = 0;
      }
    }, 'economy:loan_repaid');
    this.bus.emit('toast:show', {
      message: `Cicilan pinjaman ${formatIDR(amount)} berhasil dibayar!`,
      level: 'success',
    });
    return true;
  }
}
