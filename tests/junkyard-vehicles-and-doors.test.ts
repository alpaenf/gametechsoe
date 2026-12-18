import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { VEHICLE_TEMPLATES } from '@/data/vehicles.config';
import {
  VehicleMeshFactory,
  type VehiclePartsRig,
} from '@/scenes/VehicleMeshFactory';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';
import { PLAYER_RADIUS, resolveCircleCollisions } from '@/world/PlayerController';
import { buildCompactDealershipWorld, WORLD_BOUNDS } from '@/world/WorldBuilder';

describe('New Car Types, Multi-Door & Trunk Articulation, and Junkyard Surcharge', () => {
  it('supports LCGC, MPV, SUV, Pickup, and Double Cabin with 4 doors and trunks', () => {
    const factory = new VehicleMeshFactory();
    const types = VEHICLE_TEMPLATES.map((t) => t.type);
    expect(types).toContain('lcgc');
    expect(types).toContain('mpv');
    expect(types).toContain('suv');
    expect(types).toContain('pickup');
    expect(types).toContain('double_cabin');

    for (const carType of ['lcgc', 'mpv', 'suv', 'double_cabin', 'sedan'] as const) {
      const veh = generateMarketVehicle(2.0, 2, 'car');
      veh.type = carType;
      const mesh = factory.create(veh, false);
      const rig = mesh.userData.rig as VehiclePartsRig;

      expect(rig.hasDoors).toBe(true);
      expect(rig.hasRearDoors).toBe(true);
      expect(rig.rearLeftDoorPivot).not.toBeNull();
      expect(rig.rearRightDoorPivot).not.toBeNull();
      expect(rig.hasTrunk).toBe(true);
      expect(rig.trunkPivot).not.toBeNull();
    }

    const pu = generateMarketVehicle(2.0, 2, 'car');
    pu.type = 'pickup';
    const puRig = factory.create(pu, false).userData.rig as VehiclePartsRig;
    expect(puRig.hasTrunk).toBe(true);
    expect(puRig.trunkIsTailgate).toBe(true);

    factory.disposeShared();
  });

  it('builds Junkyard 3D spots inside bounds and charges +65% extra restoration cost', () => {
    const world = buildCompactDealershipWorld();
    expect(world.junkyardSpots.length).toBe(4);
    for (const s of world.junkyardSpots) {
      expect(s.x).toBeGreaterThan(WORLD_BOUNDS.minX);
      expect(s.x).toBeLessThan(WORLD_BOUNDS.maxX);
      expect(s.z).toBeGreaterThan(WORLD_BOUNDS.minZ);
      expect(s.z).toBeLessThan(WORLD_BOUNDS.maxZ);
    }

    const session = new GameSession();
    const junkList = session.store.getState().junkyardListings ?? [];
    expect(junkList.length).toBe(4);

    const lot = junkList[0]!;
    const normalCar = generateMarketVehicle(1.0, 1, lot.vehicle.category);
    normalCar.isJunkyard = false;
    const normalQuote = session.workshop.getRepairQuote(normalCar, 'engine');

    // Without owning Tow Truck (Mobil Derek), buying junkyard unit is blocked
    expect(session.junkyard.hasTowTruck()).toBe(false);
    expect(session.junkyard.buyJunkyardVehicle(lot.id)).toBeNull();

    // Purchase Mobil Derek upgrade -> unlocks towing from Lapak Rongsok
    session.store.update((draft) => {
      draft.balance = 150_000_000;
    }, 'test:tow-budget');
    expect(session.progression.buyBusinessUpgrade('tow_truck')).toBe(true);
    expect(session.junkyard.hasTowTruck()).toBe(true);

    const bought = session.junkyard.buyJunkyardVehicle(lot.id)!;
    expect(bought).not.toBeNull();
    expect(bought.isJunkyard).toBe(true);
    expect(bought.location).toBe('workshop');

    const junkQuote = session.workshop.getRepairQuote(bought, 'engine');
    expect(junkQuote.isJunkyardExtra).toBe(true);
    expect(junkQuote.laborCost).toBeGreaterThan(normalQuote.laborCost);

    // Verify new direct East Road Gate (-35, 57.75 -> West Blvd -26.5, 57.75) is unblocked
    const passGate = resolveCircleCollisions(
      -35.0,
      57.75,
      PLAYER_RADIUS,
      world.staticColliders,
      WORLD_BOUNDS,
    );
    expect(Math.hypot(passGate.x - -35.0, passGate.z - 57.75)).toBeLessThan(0.05);
  });
});
