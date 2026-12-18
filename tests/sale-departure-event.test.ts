import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';

describe('Customer sale departure event', () => {
  it('emits buyer and vehicle details before the sale removes showroom stock', () => {
    const session = new GameSession();
    const listing = session.store
      .getState()
      .marketListings.slice()
      .sort((a, b) => a.askingPrice - b.askingPrice)[0]!;
    const vehicle = session.marketplace.buyVehicle(listing.id);

    expect(vehicle).not.toBeNull();
    expect(session.inventory.moveVehicleLocation(vehicle!.id, 'showroom')).toBe(true);
    const offer = session.showroom.generateOfferForVehicle(vehicle!, true);
    expect(offer).not.toBeNull();

    let eventPayload: {
      offerId: string;
      vehicleId: string;
      customerName: string;
    } | null = null;
    session.bus.on('negotiation:deal', (payload) => {
      eventPayload = payload;
      expect(
        session.store.getState().vehicles.some((item) => item.id === vehicle!.id),
      ).toBe(true);
    });

    expect(session.negotiation.acceptOffer(offer!.id)).toBe(true);
    expect(eventPayload).toEqual({
      offerId: offer!.id,
      vehicleId: vehicle!.id,
      customerName: offer!.customerName,
    });
    expect(
      session.store.getState().vehicles.some((item) => item.id === vehicle!.id),
    ).toBe(false);
  });
});
