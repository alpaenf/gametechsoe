import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';
import { buildCompactDealershipWorld } from '@/world/WorldBuilder';

describe('Online Car Shop, 2-Post Lifts, Terrace & Tow Truck Requirement', () => {
  it('lists showroom vehicles on Toko Online and generates walk-in online orders', () => {
    const session = new GameSession();
    session.startNewGame('Showroom Nusantara', 'free');

    const unit = generateMarketVehicle(2.0, 2, 'car');
    unit.location = 'showroom';
    unit.cond = {
      engine: 95,
      trans: 95,
      tires: 95,
      body: 95,
      interior: 95,
      electrical: 95,
      paint: 95,
      clean: 95,
    };

    session.store.update((draft) => {
      draft.vehicles.push(unit);
    }, 'test:add_showroom_unit');

    const customAsk = 145_000_000;
    const listedOk = session.showroom.setOnlineListing(unit.id, true, customAsk);
    expect(listedOk).toBe(true);

    const updated = session.store.getState().vehicles.find((v) => v.id === unit.id)!;
    expect(updated.listedOnline).toBe(true);
    expect(updated.askingPrice).toBe(customAsk);

    const onlineOffer = session.showroom.generateOnlineOfferForVehicle(updated);
    expect(onlineOffer).not.toBeNull();
    expect(onlineOffer!.isOnlineOrder).toBe(true);
    expect(onlineOffer!.vehicleId).toBe(unit.id);

    // Clear existing offers and verify advanceDay still produces online offers for listed cars
    session.store.update((draft) => {
      draft.offers = [];
    }, 'test:clear_offers');
    session.advanceDay();
    const nextOffers = session.store
      .getState()
      .offers.filter((o) => o.vehicleId === unit.id);
    expect(nextOffers.length).toBeGreaterThanOrEqual(1);
    expect(nextOffers.some((o) => o.isOnlineOrder)).toBe(true);
  });

  it('builds 2 hydraulic lift arms inside Workshop and 3D Tow Truck group', () => {
    const world = buildCompactDealershipWorld();
    expect(world.workshopLiftArms.length).toBe(2);
    expect(world.workshopLiftArms[0]!.bayX).toBe(-13.5);
    expect(world.workshopLiftArms[0]!.bayZ).toBe(-10.5);
    expect(world.workshopLiftArms[1]!.bayX).toBe(-7.5);
    expect(world.workshopLiftArms[1]!.bayZ).toBe(-10.5);
    expect(world.towTruckGroup).toBeDefined();
    expect(world.towTruckGroup.children.length).toBeGreaterThan(0);
  });

  it('gates junkyard purchases behind the Mobil Derek upgrade', () => {
    const session = new GameSession();
    session.startNewGame('Garasi Derek', 'mission', 'easy');

    const lots = session.store.getState().junkyardListings ?? [];
    expect(lots.length).toBeGreaterThan(0);
    const targetLot = lots[0]!;

    expect(session.junkyard.hasTowTruck()).toBe(false);
    expect(session.junkyard.buyJunkyardVehicle(targetLot.id)).toBeNull();

    const upgraded = session.progression.buyBusinessUpgrade('tow_truck');
    expect(upgraded).toBe(true);
    expect(session.junkyard.hasTowTruck()).toBe(true);

    const bought = session.junkyard.buyJunkyardVehicle(targetLot.id);
    expect(bought).not.toBeNull();
    expect(bought!.isJunkyard).toBe(true);
    expect(bought!.location).toBe('workshop');
  });
});
