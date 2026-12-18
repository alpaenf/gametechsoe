import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { buildJunkyardTowRoute } from '@/scenes/WorldSceneManager';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';
import {
  buildCompactDealershipWorld,
  TOW_TRUCK_HOME_SPOT,
} from '@/world/WorldBuilder';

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

  it('builds 2 indoor hydraulic lift bays, 6 expanded open terrace queue slots, and Tow Truck group', () => {
    const world = buildCompactDealershipWorld();
    expect(world.workshopLiftArms.length).toBe(2);
    expect(world.workshopLiftArms[0]!.bayX).toBe(-13.5);
    expect(world.workshopLiftArms[0]!.bayZ).toBe(-11.0);
    expect(world.workshopLiftArms[1]!.bayX).toBe(-7.5);
    expect(world.workshopLiftArms[1]!.bayZ).toBe(-11.0);
    expect(world.workshopLiftSpots.length).toBe(2);
    expect(world.workshopTerraceSpots.length).toBe(6);
    expect(world.towTruckGroup).toBeDefined();
    expect(world.towTruckGroup.children.length).toBeGreaterThan(0);
  });

  it('queues newly purchased vehicles on the open terrace and caps indoor service lifts at 2', () => {
    const session = new GameSession();
    session.startNewGame('Antrean Bengkel', 'free');
    session.store.update((draft) => {
      draft.balance = 500_000_000;
      draft.upgrades.push('garage_1', 'garage_2');
    }, 'test:fund_garage');

    const cheapIds = session.store
      .getState()
      .marketListings.slice(0, 3)
      .map((v) => v.id);
    const bought = cheapIds.map((id) => session.marketplace.buyVehicle(id)!);
    expect(bought.length).toBe(3);

    // All 3 newly purchased units start on the Open Terrace Queue, 0 inside indoor bays
    expect(session.workshop.getIndoorBayVehicles().length).toBe(0);
    expect(session.workshop.getTerraceQueueVehicles().length).toBe(3);

    // Starting repair pulls unit #1 and unit #2 into the 2 indoor lift bays
    expect(session.workshop.repairComponent(bought[0]!.id, 'clean')).toBe(true);
    expect(session.workshop.repairComponent(bought[1]!.id, 'clean')).toBe(true);
    expect(session.workshop.getIndoorBayVehicles().length).toBe(2);
    expect(session.workshop.getTerraceQueueVehicles().length).toBe(1);

    // Unit #3 waits in terrace queue while both indoor lifts are occupied
    expect(session.workshop.repairComponent(bought[2]!.id, 'clean')).toBe(false);

    // Moving unit #1 back to the open terrace frees a lift bay so unit #3 can enter & repair
    expect(session.workshop.moveVehicleWorkshopZone(bought[0]!.id, 'terrace')).toBe(true);
    expect(session.workshop.getIndoorBayVehicles().length).toBe(1);
    expect(session.workshop.repairComponent(bought[2]!.id, 'clean')).toBe(true);
    expect(session.workshop.getIndoorBayVehicles().length).toBe(2);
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

    // Verify HD 3D Tow Truck parked in front of Bengkel, articulated doors/hood/lights/rig, and road route
    const world = buildCompactDealershipWorld();
    expect(TOW_TRUCK_HOME_SPOT.z).toBe(-3.5);
    expect(world.towTruckGroup.position.x).toBe(TOW_TRUCK_HOME_SPOT.x);
    expect(world.towTruckGroup.position.z).toBe(TOW_TRUCK_HOME_SPOT.z);
    expect(world.towTruckGroup.userData.cabDriverGroup).toBeDefined();
    expect(world.towTruckGroup.userData.rig).toBeDefined();
    expect(world.towTruckGroup.userData.rig.hasDoors).toBe(true);
    expect(world.towTruckGroup.userData.rig.hasHood).toBe(true);
    expect(world.towTruckGroup.userData.rig.leftDoorPivot).not.toBeNull();
    expect(world.towTruckGroup.userData.rig.rightDoorPivot).not.toBeNull();
    expect(world.towTruckGroup.userData.rig.speedNeedlePivot).not.toBeNull();
    expect(world.towTruckGroup.userData.rig.steerWheelPivot).not.toBeNull();
    expect(Array.isArray(world.towTruckGroup.userData.towWheels)).toBe(true);
    expect(world.towTruckGroup.userData.towWheels.length).toBe(4);
    expect(Array.isArray(world.towTruckGroup.userData.towStrobes)).toBe(true);
    const route = buildJunkyardTowRoute(world.junkyardSpots[0]);
    expect(route.length).toBeGreaterThanOrEqual(5);
    expect(route[route.length - 1]).toEqual({ x: -12.3, z: -3.3 });
  });
});
