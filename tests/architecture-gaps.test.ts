import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import {
  DEFAULT_SAVE_SLOT,
  FREE_MODE_SAVE_SLOT,
  getAutoSaveSlotForMode,
} from '@/storage/IndexedDbStorage';
import { validateAndMigrateSave } from '@/storage/SaveValidator';
import { STAFF_ROLES } from '@/systems/StaffService';

describe('Architecture Gap Fixes (Save Slots, Mode Bypass, Loan/Rent & Mission Counters)', () => {
  it('routes autosave slots separately by game mode and preserves new fields in SaveValidator', () => {
    expect(getAutoSaveSlotForMode('free')).toBe(FREE_MODE_SAVE_SLOT);
    expect(getAutoSaveSlotForMode('mission')).toBe(DEFAULT_SAVE_SLOT);

    const session = new GameSession();
    session.startNewGame({
      showroomName: 'Free Garage',
      gameMode: 'free',
      difficulty: 'hard',
      startingBalance: 250_000_000,
    });
    session.economy.takeEmergencyLoan(10_000_000);

    const raw = JSON.parse(JSON.stringify(session.store.getState())) as Record<string, unknown>;
    const migrated = validateAndMigrateSave(raw);
    expect(migrated).not.toBeNull();
    expect(migrated?.gameMode).toBe('free');
    expect(migrated?.difficulty).toBe('hard');
    expect(migrated?.loanDebt).toBe(10_000_000);
    expect(migrated?.missionProgress.repairsCompleted).toBe(0);
  });

  it('unlocks all 8 staff roles, all catalog tiers, and all branch dealers at Lv.1 in free mode', () => {
    const session = new GameSession();
    session.startNewGame({
      showroomName: 'Sandbox Hub',
      gameMode: 'free',
      startingBalance: 800_000_000,
    });

    expect(session.progression.getEffectiveCatalogLevel()).toBe(5);
    expect(session.progression.buyBusinessUpgrade('dealer_moto')).toBe(true);
    expect(session.progression.buyBusinessUpgrade('dealer_bus')).toBe(true);

    for (const role of STAFF_ROLES) {
      expect(session.staff.hireStaff(role.id)).toBe(true);
    }
    expect(session.store.getState().staff.length).toBe(STAFF_ROLES.length);
  });

  it('charges daily operating rent & loan interest in mission+hard and supports loan repayment', () => {
    const session = new GameSession();
    session.startNewGame({
      showroomName: 'Hard Career',
      gameMode: 'mission',
      difficulty: 'hard',
      startingBalance: 80_000_000,
    });

    expect(session.getDailyOperatingRent()).toBe(500_000);
    expect(session.economy.takeEmergencyLoan(10_000_000)).toBe(true);
    expect(session.economy.takeEmergencyLoan(20_000_000)).toBe(false); // hard cap 20jt
    expect(session.store.getState().loanDebt).toBe(10_000_000);

    const balBefore = session.store.getState().balance;
    session.advanceDay();
    expect(session.store.getState().balance).toBe(balBefore - 500_000);
    expect(session.store.getState().loanDebt).toBe(10_160_000); // Kredit Cepat adds 1.6% per day

    expect(session.economy.repayLoan()).toBe(true);
    expect(session.store.getState().loanDebt).toBe(0);
  });

  it('tracks real action missionProgress counters across repair, paint, junkyard & COD', () => {
    const session = new GameSession();
    session.store.update((d) => {
      d.balance = 300_000_000;
    }, 'test:budget');
    session.progression.buyBusinessUpgrade('tow_truck');

    const junk = session.store.getState().junkyardListings![0]!;
    const boughtJunk = session.junkyard.buyJunkyardVehicle(junk.id)!;
    expect(session.store.getState().missionProgress.junkyardBought).toBe(1);

    expect(session.workshop.repairComponent(boughtJunk.id, 'paint', { color: '#ef4444' })).toBe(true);
    expect(session.store.getState().missionProgress.repairsCompleted).toBe(1);
    expect(session.store.getState().missionProgress.repaintsCompleted).toBe(1);

    const codItem = session.store.getState().socialListings![0]!;
    expect(session.socialCod.completeCodPurchase(codItem.id)).not.toBeNull();
    expect(session.store.getState().missionProgress.socialCodCompleted).toBe(1);
  });
});
