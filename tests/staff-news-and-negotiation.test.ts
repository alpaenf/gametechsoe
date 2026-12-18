import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { rollDailyMarketEvent } from '@/systems/DailyNewsService';
import {
  animateCharacterNegotiation,
  createCharacterRig,
} from '@/world/CharacterMesh';

describe('Staff Recruitment, Daily News Events & Negotiation Animations', () => {
  it('allows hiring mechanic & sales staff at Level 1 without level lock and applies bonuses', () => {
    const session = new GameSession();
    session.store.update((draft) => {
      draft.businessLevel = 1;
      draft.balance = 250_000_000;
    }, 'test:level1-hire');

    const listing = session.store.getState().marketListings[0]!;
    const car = session.marketplace.buyVehicle(listing.id)!;
    const laborBefore = session.workshop.getRepairQuote(car, 'engine').laborCost;

    expect(session.staff.hireStaff('staff_mechanic')).toBe(true);
    expect(session.staff.getMechanicLaborDiscount()).toBe(0.12);
    const laborAfter = session.workshop.getRepairQuote(car, 'engine').laborCost;
    expect(laborAfter).toBeLessThan(laborBefore);

    expect(session.staff.hireStaff('staff_sales')).toBe(true);
    expect(session.staff.getSalesOfferBonus().chanceBoost).toBe(0.15);
  });

  it('applies each role bonus, daily wages, and a trained lounge-supported team', () => {
    const session = new GameSession();
    session.store.update((draft) => {
      draft.businessLevel = 3;
      draft.balance = 400_000_000;
    }, 'test:staff-budget');

    const vehicle = session.store.getState().marketListings[0]!;
    const cleanQuoteBefore = session.workshop.getRepairQuote(vehicle, 'clean');
    const partPriceBefore = session.spareparts.getEffectivePartPrice(2_000_000);
    const staffIds = [
      'staff_mechanic',
      'staff_sales',
      'staff_detailer',
      'staff_accountant',
      'staff_stock_manager',
      'staff_driver',
      'staff_photographer',
      'staff_security',
    ] as const;
    staffIds.forEach((id) => expect(session.staff.hireStaff(id)).toBe(true));

    expect(session.staff.getDetailingLaborDiscount()).toBe(0.18);
    expect(session.workshop.getRepairQuote(vehicle, 'clean').laborCost).toBeLessThan(
      cleanQuoteBefore.laborCost,
    );
    expect(session.spareparts.getEffectivePartPrice(2_000_000)).toBeLessThan(
      partPriceBefore,
    );
    expect(session.staff.getOfferChanceBonus()).toBeCloseTo(0.19);
    expect(session.staff.getOfferWillingnessBonus()).toBeCloseTo(0.1);
    expect(session.staff.getDailyPayroll()).toBe(1_390_000);

    const mechanicDiscount = session.staff.getMechanicLaborDiscount();
    expect(session.staff.trainStaff('staff_mechanic')).toBe(true);
    expect(session.staff.getProgress('staff_mechanic').trainingLevel).toBe(1);
    expect(session.staff.getMechanicLaborDiscount()).toBeGreaterThan(mechanicDiscount);
    expect(session.staff.trainStaff('staff_mechanic')).toBe(true);
    expect(session.staff.trainStaff('staff_mechanic')).toBe(true);
    expect(session.staff.trainStaff('staff_mechanic')).toBe(false);

    expect(session.staff.buyTeamLounge()).toBe(true);
    const advance = session.advanceDay();
    const state = session.store.getState();
    const payroll = state.transactions.find((tx) => tx.label.startsWith('Gaji Karyawan ('));
    expect(payroll?.amount).toBe(-1_390_000);
    expect(advance.previousDaySummary.expenses).toBeGreaterThanOrEqual(1_390_000);
    expect(state.staffProgress.staff_mechanic).toMatchObject({
      experience: 1,
      morale: 100,
      trainingLevel: 3,
    });
  });

  it('rewards completed work and lets a paid detailer maintain the dirtiest showroom vehicle', () => {
    const session = new GameSession();
    const listing = session.store.getState().marketListings[0]!;
    session.store.update((draft) => {
      draft.balance = 100_000_000;
      draft.vehicles.push({
        ...listing,
        id: 'staff-detailer-test-car',
        location: 'showroom',
        cond: { ...listing.cond, clean: 32 },
      });
    }, 'test:detailer-vehicle');
    expect(session.staff.hireStaff('staff_detailer')).toBe(true);

    session.staff.recordWork('staff_detailer');
    expect(session.staff.getProgress('staff_detailer').experience).toBe(1);
    expect(session.staff.recordWork('staff_mechanic')).toBeUndefined();
    expect(session.staff.getProgress('staff_mechanic').experience).toBe(0);

    const result = session.staff.processWorkDay();
    const maintained = session.store
      .getState()
      .vehicles.find((vehicle) => vehicle.id === 'staff-detailer-test-car');
    expect(result.paid).toBe(true);
    expect(maintained?.cond.clean).toBe(36);
    expect(session.staff.getProgress('staff_detailer')).toMatchObject({
      experience: 2,
      morale: 98,
    });
  });

  it('charges payroll and records staff experience when cash overdrafts', () => {
    const session = new GameSession();
    expect(session.staff.hireStaff('staff_mechanic')).toBe(true);
    session.store.update((draft) => {
      draft.balance = 0;
    }, 'test:empty-cash');

    const result = session.staff.processWorkDay();
    expect(result.paid).toBe(true);
    expect(result.wages).toBe(250_000);
    expect(session.store.getState().balance).toBe(-250_000);
    expect(session.store.getState().transactions.some((tx) => tx.label.startsWith('Gaji Karyawan ('))).toBe(true);
    expect(session.staff.getProgress('staff_mechanic')).toMatchObject({
      experience: 1,
      morale: 98,
    });
  });

  it('rolls daily market events and returns previous day summary on advanceDay', () => {
    const session = new GameSession();
    const ev = rollDailyMarketEvent();
    expect(ev.headline.length).toBeGreaterThan(5);

    session.store.update((draft) => {
      draft.dailyEvent = {
        headline: 'Promo',
        detail: 'Diskon 15%',
        effect: 'parts_discount',
      };
    }, 'test:promo');
    expect(session.spareparts.getEffectivePartPrice(2_000_000)).toBe(1_700_000);

    const summary = session.advanceDay();
    expect(summary.day).toBe(2);
    expect(summary.previousDaySummary.day).toBe(1);
    expect(session.store.getState().dailyEvent.headline).toBeTruthy();
  });

  it('animates NPC negotiation moods (talking, happy, annoyed) without NaN rotations', () => {
    const rig = createCharacterRig({ shirtColor: 0x3b82f6 });
    animateCharacterNegotiation(rig, 'talking', 1.2);
    expect(Number.isFinite(rig.rightArm.rotation.x)).toBe(true);

    animateCharacterNegotiation(rig, 'happy', 1.5);
    expect(rig.rightArm.rotation.x).toBeLessThan(-1.5);

    animateCharacterNegotiation(rig, 'annoyed', 0.25);
    expect(Number.isFinite(rig.head.rotation.y)).toBe(true);
  });
});
