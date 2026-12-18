import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { SHOWROOM_EXTRA_SPOTS } from '@/scenes/EnvironmentBuilder';

describe('Full Business Loop Integration (Parts -> Workshop -> 6-Slot Showroom -> Negotiation)', () => {
  it('supports wholesale spareparts, tool discounts, repainting, and showroom negotiation flow', () => {
    const session = new GameSession();

    // Buy tool discount (Impact Kit = 15%) and wholesale paint + tires
    expect(session.spareparts.buyTool('impact_kit')).toBe(true);
    expect(session.spareparts.getToolDiscount()).toBe(0.15);
    expect(session.spareparts.buySparepart('paint_can', 2)).toBe(true);

    const listing = session.store
      .getState()
      .marketListings.slice()
      .sort((a, b) => a.askingPrice - b.askingPrice)[0]!;
    const bought = session.marketplace.buyVehicle(listing.id);
    expect(bought).not.toBeNull();

    // Repaint vehicle with Stealth Matte + custom color
    const paintStockBefore = session.spareparts.getStock('paint_can');
    expect(
      session.workshop.repairComponent(bought!.id, 'paint', {
        color: '#2563eb',
        finish: 'matte',
      }),
    ).toBe(true);
    expect(session.spareparts.getStock('paint_can')).toBe(paintStockBefore - 1);
    expect(bought!.color).toBe('#2563eb');
    expect(bought!.finish).toBe('matte');
    expect(bought!.cond.paint).toBe(100);

    // Move to showroom and test price slider bounds + counter negotiation
    expect(session.inventory.moveVehicleLocation(bought!.id, 'showroom')).toBe(true);
    expect(session.showroom.setAskingPrice(bought!.id, 500_000)).toBe(false);
    expect(session.showroom.setAskingPrice(bought!.id, bought!.askingPrice)).toBe(true);

    const offer = session.showroom.generateOfferForVehicle(bought!, true);
    expect(offer).not.toBeNull();

    // Counter way above maxWilling tests patience decrement and eventual walk away
    let walkedAway = false;
    for (let i = 0; i < 6; i++) {
      const res = session.negotiation.submitCounterOffer(
        offer!.id,
        offer!.maxWilling + 20_000_000,
      );
      if (res.status === 'walked_away') {
        walkedAway = true;
        break;
      }
    }
    expect(walkedAway).toBe(true);
    expect(
      session.store.getState().offers.some((o) => o.id === offer!.id),
    ).toBe(false);
  });

  it('matches max showroom upgrade capacity (6 units) with 3D spots (1 turntable + 5 spots)', () => {
    const session = new GameSession();
    session.store.update((draft) => {
      draft.balance = 500_000_000;
      draft.businessLevel = 5;
      draft.upgrades.push('showroom_2');
    }, 'test:max_showroom');

    expect(session.inventory.getShowroomCap()).toBe(6);
    expect(1 + SHOWROOM_EXTRA_SPOTS.length).toBe(6);
  });
});
