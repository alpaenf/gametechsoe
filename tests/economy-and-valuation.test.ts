import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { createBaseState } from '@/core/GameStore';
import {
  calcMarketValue,
  calcOverallCondition,
  getConditionLabel,
} from '@/economy/ValuationService';

describe('Economy & Valuation Services', () => {
  it('enforces non-negative balance and invalid transaction guards', () => {
    const session = new GameSession();
    const initial = session.store.getState().balance;
    expect(initial).toBe(100_000_000);

    expect(session.economy.spend(0, 'Invalid Zero')).toBe(false);
    expect(session.economy.spend(-500_000, 'Invalid Negative')).toBe(false);
    expect(session.economy.spend(200_000_000, 'Too Expensive')).toBe(false);
    expect(session.store.getState().balance).toBe(100_000_000);

    expect(session.economy.spend(15_000_000, 'Beli Peralatan', 'upgrade')).toBe(true);
    expect(session.store.getState().balance).toBe(85_000_000);
    expect(session.store.getState().totalExpenses).toBe(15_000_000);

    expect(session.economy.earn(25_000_000, 'Penjualan Unit', 'sale')).toBe(true);
    expect(session.store.getState().balance).toBe(110_000_000);
    expect(session.store.getState().totalRevenue).toBe(25_000_000);
  });

  it('hires staff for free and charges daily payroll even when it overdraws', () => {
    const session = new GameSession(createBaseState({ startingBalance: 100_000 }));

    expect(session.staff.hireStaff('staff_mechanic')).toBe(true);
    expect(session.store.getState().balance).toBe(100_000);

    session.advanceDay();

    expect(session.store.getState().balance).toBe(-150_000);
    expect(session.store.getState().transactions.some((tx) => tx.label.includes('Gaji Karyawan'))).toBe(true);
    expect(session.economy.spend(1, 'Pembelian setelah overdraft')).toBe(false);
  });

  it('offers bank loans with daily interest and supports repayment', () => {
    const session = new GameSession();

    expect(session.economy.takeBankLoan(10_000_000, 'express')).toBe(true);
    expect(session.store.getState().loanDebt).toBe(10_000_000);
    expect(session.store.getState().loanInterestRate).toBe(0.016);
    expect(session.economy.accrueLoanInterest()).toBe(160_000);
    expect(session.store.getState().loanDebt).toBe(10_160_000);

    session.store.update((draft) => {
      draft.loanDaysRemaining = 0;
    }, 'test:loan_overdue');
    expect(session.economy.accrueLoanInterest()).toBe(240_000);
    expect(session.economy.repayLoan(5_000_000)).toBe(true);
    expect(session.store.getState().loanDebt).toBe(5_400_000);
  });

  it('retains full transaction history beyond 60 records', () => {
    const session = new GameSession();
    for (let i = 0; i < 65; i++) {
      session.economy.spend(100_000, `Biaya #${i + 1}`, 'expense');
    }
    // 1 capital tx + 65 expense txs
    expect(session.store.getState().transactions.length).toBe(66);
  });

  it('calculates category-weighted condition and PRD condition labels', () => {
    const overallCar = calcOverallCondition(
      {
        engine: 100,
        transmission: 100,
        tires: 100,
        body: 100,
        interior: 100,
        electrical: 100,
        paint: 100,
        clean: 100,
      },
      'car',
    );
    expect(overallCar).toBe(100);
    expect(getConditionLabel(92)).toBe('Excellent');
    expect(getConditionLabel(75)).toBe('Good');
    expect(getConditionLabel(55)).toBe('Fair');
    expect(getConditionLabel(35)).toBe('Poor');
    expect(getConditionLabel(20)).toBe('Critical');

    const lowTruck = calcMarketValue({
      baseValue: 200_000_000,
      year: 2020,
      category: 'truck',
      cond: {
        engine: 20,
        transmission: 20,
        brakes: 20,
        tires: 20,
        chassis: 20,
        hydraulic: 20,
        body: 20,
        paint: 20,
        clean: 20,
      },
    });
    const mintTruck = calcMarketValue({
      baseValue: 200_000_000,
      year: 2020,
      category: 'truck',
      cond: {
        engine: 98,
        transmission: 98,
        brakes: 98,
        tires: 98,
        chassis: 98,
        hydraulic: 98,
        body: 98,
        paint: 100,
        clean: 100,
      },
    });
    expect(mintTruck).toBeGreaterThan(lowTruck * 2);
  });
});
