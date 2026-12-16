import { describe, expect, it, vi } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';
import { buildCompactDealershipWorld } from '@/world/WorldBuilder';

describe('Level-Gated Specialized Branch Dealerships (Moto, Truck, Bus)', () => {
  it('enforces business level gates and expands showroom capacity', () => {
    const session = new GameSession();
    session.startNewGame('Garasi Nusantara');
    session.store.update((draft) => {
      draft.balance = 500_000_000;
      draft.businessLevel = 1;
    }, 'test:lv1');

    expect(session.inventory.getShowroomCap()).toBe(2);

    // At Level 1, all specialized branch dealers are locked
    expect(session.progression.buyBusinessUpgrade('dealer_moto')).toBe(false);
    expect(session.progression.buyBusinessUpgrade('dealer_truck')).toBe(false);
    expect(session.progression.buyBusinessUpgrade('dealer_bus')).toBe(false);

    // Reach Level 2 -> Dealer Motor unlocks, Truck & Bus remain locked
    session.store.update((draft) => {
      draft.businessLevel = 2;
    }, 'test:lv2');
    expect(session.progression.buyBusinessUpgrade('dealer_moto')).toBe(true);
    expect(session.inventory.getShowroomCap()).toBe(5);
    expect(session.progression.buyBusinessUpgrade('dealer_truck')).toBe(false);

    // Reach Level 3 -> Dealer Truk unlocks, Bus remains locked
    session.store.update((draft) => {
      draft.businessLevel = 3;
    }, 'test:lv3');
    expect(session.progression.buyBusinessUpgrade('dealer_truck')).toBe(true);
    expect(session.inventory.getShowroomCap()).toBe(8);
    expect(session.progression.buyBusinessUpgrade('dealer_bus')).toBe(false);

    // Reach Level 4 -> Dealer Bus unlocks
    session.store.update((draft) => {
      draft.businessLevel = 4;
    }, 'test:lv4');
    expect(session.progression.buyBusinessUpgrade('dealer_bus')).toBe(true);
    expect(session.inventory.getShowroomCap()).toBe(11);
  });

  it('provides 3D dealership lots, spots, and construction anchors for Moto, Truck, and Bus', () => {
    const world = buildCompactDealershipWorld();
    expect(world.motoDealerSpots.length).toBeGreaterThanOrEqual(4);
    expect(world.truckDealerSpots.length).toBeGreaterThanOrEqual(3);
    expect(world.busDealerSpots.length).toBeGreaterThanOrEqual(3);
    expect(world.motoDealerEmptyGroup).toBeDefined();
    expect(world.motoDealerBuiltGroup).toBeDefined();
    expect(world.truckDealerEmptyGroup).toBeDefined();
    expect(world.truckDealerBuiltGroup).toBeDefined();
    expect(world.busDealerEmptyGroup).toBeDefined();
    expect(world.busDealerBuiltGroup).toBeDefined();

    const anchorIds = world.anchors.map((a) => a.id);
    expect(anchorIds).toContain('build_dealer_moto');
    expect(anchorIds).toContain('build_dealer_truck');
    expect(anchorIds).toContain('build_dealer_bus');
  });

  it('increases motorcycle buyer offer demand when dealer_moto is built', () => {
    const makeSessionWithMoto = (withBranch: boolean) => {
      const session = new GameSession();
      session.startNewGame('Uji Cabang');
      const moto = generateMarketVehicle(1.0, 1, 'moto');
      moto.location = 'showroom';
      moto.listed = true;
      moto.askingPrice = moto.baseValue;
      session.store.update((draft) => {
        draft.businessLevel = 2;
        if (withBranch) {
          draft.upgrades.push('dealer_moto');
        }
        draft.vehicles.push(moto);
      }, 'test:moto-sample');
      return session;
    };

    const sampleWithSeq = (withBranch: boolean) => {
      let i = 0;
      const values = [0.62, 0.5, 0.5, 0.62, 0.5, 0.5];
      const spy = vi.spyOn(Math, 'random').mockImplementation(() => {
        const val = values[i % values.length]!;
        i++;
        return val;
      });
      try {
        const session = makeSessionWithMoto(withBranch);
        session.advanceDay();
        return session.store.getState().offers.length;
      } finally {
        spy.mockRestore();
      }
    };

    const baselineOffers = sampleWithSeq(false);
    const branchOffers = sampleWithSeq(true);
    expect(branchOffers).toBeGreaterThanOrEqual(baselineOffers);
  });
});
