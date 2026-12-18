import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { TOW_TRUCK_FUEL_ID } from '@/workshop/WorkshopService';
import { VehicleDriveController } from '@/world/VehicleDriveController';
import { buildCompactDealershipWorld, WORLD_BOUNDS } from '@/world/WorldBuilder';

describe('SPBU Quick Service & Map Anchors Polish', () => {
  it('registers SPBU anchor and clerk spot cleanly in the expanded world', () => {
    const world = buildCompactDealershipWorld();
    const spbuAnchor = world.anchors.find((a) => a.id === 'spbu_wash');
    expect(spbuAnchor).toBeDefined();
    expect(world.spbuClerkSpot).toBeDefined();
  });

  it('supports SPBU quick wash and nitrogen tuneup on owned vehicles', () => {
    const session = new GameSession();
    const listing = session.store.getState().marketListings[0]!;
    const bought = session.marketplace.buyVehicle(listing.id)!;

    session.store.update((draft) => {
      const v = draft.vehicles.find((x) => x.id === bought.id);
      if (!v) return;
      v.cond.clean = 45;
      v.cond.tires = 60;
      v.cond.engine = 70;
    }, 'test:dirty_wear');

    const balAfterBuy = session.store.getState().balance;

    // Wash restores clean to 100 for Rp 150.000
    expect(session.workshop.quickSpbuService(bought.id, 'wash')).toBe(true);
    let updated = session.store.getState().vehicles.find((x) => x.id === bought.id)!;
    expect(updated.cond.clean).toBe(100);
    expect(session.store.getState().balance).toBe(balAfterBuy - 150_000);

    // Tune-up boosts tires (+12) and engine (+8) for Rp 350.000
    expect(session.workshop.quickSpbuService(bought.id, 'tuneup')).toBe(true);
    updated = session.store.getState().vehicles.find((x) => x.id === bought.id)!;
    expect(updated.cond.tires).toBe(72);
    expect(updated.cond.engine).toBe(78);
    expect(session.store.getState().balance).toBe(balAfterBuy - 500_000);
  });

  it('supports affordable fuel refilling for vehicles and Mobil Derek plus empty-tank limp speed', () => {
    const session = new GameSession();
    const listing = session.store.getState().marketListings[0]!;
    const bought = session.marketplace.buyVehicle(listing.id)!;

    session.store.updateSilent((draft) => {
      const v = draft.vehicles.find((x) => x.id === bought.id);
      if (v) v.fuel = 40;
    });

    const quote = session.workshop.getRefuelQuote(bought.id)!;
    expect(quote.currentFuel).toBe(40);
    expect(quote.missingPct).toBe(60);
    expect(quote.cost).toBeGreaterThanOrEqual(5_000);
    expect(quote.cost).toBeLessThanOrEqual(130_000);

    const balBefore = session.store.getState().balance;
    expect(session.workshop.refuelVehicle(bought.id)).toBe(true);
    expect(session.store.getState().vehicles.find((v) => v.id === bought.id)?.fuel).toBe(100);
    expect(session.store.getState().balance).toBe(balBefore - quote.cost);
    expect(session.workshop.refuelVehicle(bought.id)).toBe(false);

    // Mobil Derek fuel refilling
    session.store.updateSilent((draft) => {
      draft.balance = 150_000_000;
    });
    expect(session.progression.buyBusinessUpgrade('tow_truck')).toBe(true);
    session.store.updateSilent((draft) => {
      draft.towTruckFuel = 50;
    });
    const towQuote = session.workshop.getRefuelQuote(TOW_TRUCK_FUEL_ID)!;
    expect(towQuote.isTowTruck).toBe(true);
    expect(towQuote.cost).toBe(55_000);
    expect(session.workshop.refuelVehicle(TOW_TRUCK_FUEL_ID)).toBe(true);
    expect(session.store.getState().towTruckFuel).toBe(100);

    // Empty-tank limp mode caps speed to <= 3.6 m/s so player can limp to SPBU
    const drive = new VehicleDriveController();
    drive.enterVehicle(bought, 0, 0, 0);
    drive.setFuelEmpty(true);
    drive.setTouchControls({ throttle: 1, steer: 0 });
    for (let i = 0; i < 60; i++) {
      drive.step(0.05, [], WORLD_BOUNDS);
    }
    expect(drive.speed).toBeLessThanOrEqual(3.6);
    drive.dispose();
  });
});
