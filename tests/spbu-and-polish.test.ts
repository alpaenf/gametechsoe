import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { buildCompactDealershipWorld } from '@/world/WorldBuilder';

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
});
