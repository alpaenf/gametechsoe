import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { DEEP_INSPECTION_FEE } from '@/vehicles/InspectionService';

describe('Core Gameplay Loop & Progression', () => {
  it('starts at Level 1 with car, moto, bus, and truck unlocked and supports buy, inspect, repair, showroom, and sale', () => {
    const session = new GameSession();
    const state = session.store.getState();

    expect(state.businessLevel).toBe(1);
    expect(session.progression.getUnlockedCategories()).toEqual([
      'car',
      'moto',
      'bus',
      'truck',
    ]);
    expect(state.marketListings.some((v) => v.category === 'car')).toBe(true);

    const listing = state.marketListings[0]!;
    const balanceBeforeBuy = state.balance;

    // Hidden mechanical component before deep inspection
    const beforeInspect = session.inspection.getComponentViews(listing);
    const engineViewBefore = beforeInspect.find((c) => c.key === 'engine');
    expect(engineViewBefore?.revealed).toBe(false);
    expect(engineViewBefore?.value).toBeNull();

    // Deep inspect reveals all components
    expect(session.inspection.runDeepInspection(listing.id)).toBe(true);
    expect(session.store.getState().balance).toBe(
      balanceBeforeBuy - DEEP_INSPECTION_FEE,
    );
    const afterInspect = session.inspection.getComponentViews(listing);
    expect(afterInspect.every((c) => c.revealed && c.value !== null)).toBe(true);

    // Purchase vehicle & prevent double purchase
    const purchased = session.marketplace.buyVehicle(listing.id);
    expect(purchased).not.toBeNull();
    expect(session.marketplace.buyVehicle(listing.id)).toBeNull();
    expect(purchased?.location).toBe('workshop');

    // Repair engine using stock part (no emergency part cost)
    const engineBefore = purchased!.cond.engine;
    const stockBefore = session.spareparts.getStock('engine_part');
    const quote = session.workshop.getRepairQuote(purchased!, 'engine');
    expect(quote.hasPartInStock).toBe(true);
    expect(quote.partCost).toBe(0);

    expect(session.workshop.repairComponent(purchased!.id, 'engine')).toBe(true);
    expect(session.spareparts.getStock('engine_part')).toBe(stockBefore - 1);
    expect(purchased!.cond.engine).toBeGreaterThanOrEqual(engineBefore);

    // Battery boost updates engine and askingPrice consistently
    const priceBeforeBoost = purchased!.askingPrice;
    if (purchased!.cond.engine < 100) {
      expect(session.workshop.useBatteryBoost(purchased!.id)).toBe(true);
      expect(purchased!.askingPrice).toBeGreaterThanOrEqual(priceBeforeBoost);
    }

    // Move to showroom & generate offer
    expect(session.inventory.moveVehicleLocation(purchased!.id, 'showroom')).toBe(
      true,
    );
    const offer = session.showroom.generateOfferForVehicle(purchased!, true);
    expect(offer).not.toBeNull();

    // Reject zero / negative counter-offers
    expect(session.negotiation.submitCounterOffer(offer!.id, 0).status).toBe(
      'invalid',
    );
    expect(
      session.negotiation.submitCounterOffer(offer!.id, -5_000_000).status,
    ).toBe('invalid');

    // Accept offer & verify net profit and stats
    const invested = purchased!.invested;
    const balBeforeSale = session.store.getState().balance;
    expect(session.negotiation.acceptOffer(offer!.id)).toBe(true);
    expect(session.store.getState().balance).toBe(
      balBeforeSale + offer!.offerPrice,
    );
    expect(session.store.getState().totalProfit).toBe(
      offer!.offerPrice - invested,
    );
    expect(session.store.getState().vehiclesSold).toBe(1);
    expect(session.store.getState().vehicles.length).toBe(0);
  });

  it('unlocks Level 2 (Growing Dealer + motorcycles) when progression thresholds are met', () => {
    const session = new GameSession();
    session.store.update((draft) => {
      draft.vehiclesSold = 2;
      draft.reputation = 1.9;
      draft.totalProfit = 16_000_000;
    }, 'test:seed_level2');

    const promoted = session.progression.evaluateLevelUp();
    expect(promoted?.level).toBe(2);
    expect(session.progression.getUnlockedCategories()).toEqual(['car', 'moto', 'bus', 'truck']);

    session.advanceDay();
    const hasMoto = session.store
      .getState()
      .marketListings.some((v) => v.category === 'moto');
    expect(hasMoto).toBe(true);
  });
});
