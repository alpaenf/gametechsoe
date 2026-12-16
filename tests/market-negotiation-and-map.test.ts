import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { buildCompactDealershipWorld, WORLD_BOUNDS } from '@/world/WorldBuilder';

describe('Expanded 2D Map & Market Car Seller Negotiation', () => {
  it('builds expanded multi-block world bounds and preserves all hub zones', () => {
    const world = buildCompactDealershipWorld();
    const width = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
    const depth = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;

    expect(width).toBeGreaterThanOrEqual(130);
    expect(depth).toBeGreaterThanOrEqual(100);
    expect(world.anchors.some((a) => a.id === 'market_booth')).toBe(true);
    expect(world.marketSpots.length).toBe(8);
  });

  it('allows haggling with car sellers in Marketplace via counter-offers and final deal', () => {
    const session = new GameSession();
    const state = session.store.getState();
    const target = state.marketListings[0]!;
    const startBal = state.balance;
    const neg = session.marketplace.getOrInitNegotiation(target.id)!;

    expect(neg.patience).toBe(3);

    // Invalid zero offer
    expect(session.marketplace.submitBuyOffer(target.id, 0).status).toBe('invalid');

    // Lowball below minAcceptable triggers seller counter-offer lowering askingPrice
    const lowOffer = Math.max(1_000_000, neg.minAcceptable - 4_000_000);
    const counter = session.marketplace.submitBuyOffer(target.id, lowOffer);
    expect(counter.status).toBe('countered');
    if (counter.status === 'countered') {
      expect(counter.newAskingPrice).toBeLessThan(neg.initialAskingPrice);
      expect(counter.patienceLeft).toBe(2);
    }

    // Acceptable offer buys the vehicle into the player's workshop at negotiated price
    const agreed = neg.minAcceptable;
    const deal = session.marketplace.submitBuyOffer(target.id, agreed);
    expect(deal.status).toBe('bought');
    if (deal.status === 'bought') {
      expect(deal.vehicle.location).toBe('workshop');
      expect(deal.vehicle.purchasePrice).toBe(agreed);
      expect(session.store.getState().balance).toBe(startBal - agreed);
    }
  });
});
