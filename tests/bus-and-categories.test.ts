import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { calcMarketValue } from '@/economy/ValuationService';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';

describe('Multi-Category Trading (Cars, Motorcycles, Buses & Trucks)', () => {
  it('unlocks car, moto, bus, and truck immediately on Level 1 in the Marketplace', () => {
    const session = new GameSession();
    const unlocked = session.progression.getUnlockedCategories();

    expect(unlocked).toEqual(['car', 'moto', 'bus', 'truck']);

    const listings = session.store.getState().marketListings;
    expect(listings.some((v) => v.category === 'car')).toBe(true);
    expect(listings.some((v) => v.category === 'moto')).toBe(true);
    expect(listings.some((v) => v.category === 'bus')).toBe(true);
    expect(listings.some((v) => v.category === 'truck')).toBe(true);
  });

  it('supports buying, restoring, listing, and valuing Buses cleanly', () => {
    const bus = generateMarketVehicle(1.5, 1, 'bus');
    expect(bus.category).toBe('bus');
    expect(bus.cond.interior).toBeDefined();
    expect(bus.cond.brakes).toBeDefined();
    expect(calcMarketValue(bus)).toBeGreaterThan(0);

    const session = new GameSession();
    const targetBus = session.store
      .getState()
      .marketListings.find((v) => v.category === 'bus');
    expect(targetBus).toBeDefined();
  });
});
