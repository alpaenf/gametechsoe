import { describe, expect, it } from 'vitest';
import { PLAYER_BIDDER_NAME } from '@/auction/AuctionService';
import { GameSession } from '@/core/GameSession';
import { buildCompactDealershipWorld } from '@/world/WorldBuilder';

describe('Residential Neighborhood & Seized-Asset Auction Systems', () => {
  it('populates neighborhood homes and supports owner bargaining & purchase', () => {
    const session = new GameSession();
    const state = session.store.getState();

    expect(state.neighborhoodListings.length).toBe(3);
    const listing = state.neighborhoodListings[0]!;
    if (state.balance < listing.minAcceptable + 10_000_000) {
      session.store.updateSilent((draft) => {
        draft.balance = listing.minAcceptable + 10_000_000;
      });
    }
    const initialBal = session.store.getState().balance;

    // Reject invalid offer <= 0
    expect(session.neighborhood.submitBuyOffer(listing.id, 0).status).toBe(
      'invalid',
    );

    // Lowball below minAcceptable triggers counter/stepped-down asking price
    const lowOffer = Math.max(1_000_000, listing.minAcceptable - 3_000_000);
    const counterRes = session.neighborhood.submitBuyOffer(listing.id, lowOffer);
    expect(counterRes.status).toBe('countered');

    // Offer >= minAcceptable closes the deal and sends vehicle to workshop
    const dealPrice = listing.minAcceptable;
    const boughtRes = session.neighborhood.submitBuyOffer(listing.id, dealPrice);
    expect(boughtRes.status).toBe('bought');
    if (boughtRes.status === 'bought') {
      expect(boughtRes.vehicle.location).toBe('workshop');
      expect(session.store.getState().balance).toBe(initialBal - dealPrice);
    }
  });

  it('runs seized official asset auctions with NPC competition and winner settlement', () => {
    const session = new GameSession();
    const state = session.store.getState();

    expect(state.auctionLots.length).toBe(2);
    const lot = state.auctionLots[0]!;
    const initialBal = state.balance;

    // Player places opening bid
    const bidRes = session.auction.placePlayerBid(lot.id, 1_000_000);
    expect(bidRes.status).toBe('leading');
    expect(lot.highestBidder).toBe(PLAYER_BIDDER_NAME);

    // NPC tries to outbid if within npcMaxBid
    const npcBid = session.auction.tryNpcCounterBid(lot.id);
    if (npcBid) {
      expect(lot.highestBidder).toBe(lot.npcRivalName);
      // Player outbids NPC back to lead
      const rebid = session.auction.placePlayerBid(lot.id, 1_000_000);
      expect(rebid.status).toBe('leading');
    }

    // Force finalize when player is leading (or simulate bid exceeding balance)
    const outcome = session.auction.finalizeAuction(lot.id);
    expect(outcome?.status).toBe('won');
    if (outcome?.status === 'won') {
      expect(outcome.vehicle.location).toBe('workshop');
      expect(session.store.getState().balance).toBe(
        initialBal - outcome.finalBid,
      );
    }
  });

  it('builds physical world spots for 3 residential houses and 2 auction stages', () => {
    const world = buildCompactDealershipWorld();
    expect(world.neighborhoodCarSpots.length).toBe(3);
    expect(world.auctionCarSpots.length).toBe(2);
  });
});
