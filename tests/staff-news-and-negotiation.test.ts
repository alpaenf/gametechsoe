import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { rollDailyMarketEvent } from '@/systems/DailyNewsService';
import {
  animateCharacterNegotiation,
  createCharacterRig,
} from '@/world/CharacterMesh';

describe('Staff Recruitment, Daily News Events & Negotiation Animations', () => {
  it('gates staff recruitment to Level 3+ and applies mechanic & sales bonuses', () => {
    const session = new GameSession();
    expect(session.staff.hireStaff('staff_mechanic')).toBe(false);

    session.store.update((draft) => {
      draft.businessLevel = 3;
      draft.balance = 250_000_000;
    }, 'test:level3');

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
