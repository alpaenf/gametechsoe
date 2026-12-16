import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { DEFAULT_SHOWROOM_NAME } from '@/core/GameStore';
import { validateAndMigrateSave } from '@/storage/SaveValidator';

describe('Custom Showroom Naming & Multi-Tier Showroom Upgrades', () => {
  it('supports naming the showroom on new game, renaming, and preserving name in saves', () => {
    const session = new GameSession();
    session.startNewGame('  Garasi Nusantara Jaya  ');
    expect(session.store.getState().showroomName).toBe('Garasi Nusantara Jaya');

    session.startNewGame('   ');
    expect(session.store.getState().showroomName).toBe(DEFAULT_SHOWROOM_NAME);

    session.setShowroomName('Sultan Auto Gallery');
    expect(session.store.getState().showroomName).toBe('Sultan Auto Gallery');

    const validated = validateAndMigrateSave(session.store.getState());
    expect(validated?.showroomName).toBe('Sultan Auto Gallery');
  });

  it('upgrades showroom from Tier 1 (2 slots) to Tier 2 (4 slots) and Tier 3 VIP (6 slots)', () => {
    const session = new GameSession();
    session.store.update((draft) => {
      draft.balance = 200_000_000;
    }, 'test:funds');

    expect(session.inventory.getShowroomCap()).toBe(2);

    // Cannot jump straight to Tier 3 without Tier 2
    expect(session.progression.buyBusinessUpgrade('showroom_3')).toBe(false);

    // Tier 2: Glass Showroom
    expect(session.progression.buyBusinessUpgrade('showroom_2')).toBe(true);
    expect(session.inventory.getShowroomCap()).toBe(4);

    // Tier 3: Luxury VIP Showroom
    expect(session.progression.buyBusinessUpgrade('showroom_3')).toBe(true);
    expect(session.inventory.getShowroomCap()).toBe(6);
  });
});
