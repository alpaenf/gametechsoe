import type { GameStore } from '@/core/GameStore';
import type { TransactionRecord, TransactionType } from '@/core/Types';
import { uid } from '@/utils/format';

/**
 * Records full transaction ledger and daily cashflow summaries without discarding history.
 */
export class LedgerService {
  private readonly store: GameStore;

  constructor(store: GameStore) {
    this.store = store;
  }

  record(
    label: string,
    amount: number,
    type: TransactionType,
    vehicleId?: string,
  ): TransactionRecord {
    const state = this.store.getState();
    const tx: TransactionRecord = {
      id: uid('tx'),
      day: state.day,
      label,
      amount,
      type,
      vehicleId,
    };

    state.transactions.unshift(tx);

    let today = state.dailyStats.find((d) => d.day === state.day);
    if (!today) {
      today = {
        day: state.day,
        revenue: 0,
        expenses: 0,
        profit: 0,
        balance: state.balance,
      };
      state.dailyStats.push(today);
    }

    if (amount > 0 && type !== 'capital') {
      state.totalRevenue += amount;
      today.revenue += amount;
    } else if (amount < 0) {
      const abs = Math.abs(amount);
      state.totalExpenses += abs;
      today.expenses += abs;
    }

    today.profit = today.revenue - today.expenses;
    today.balance = state.balance;
    return tx;
  }
}
