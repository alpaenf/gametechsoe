import { describe, expect, it } from 'vitest';
import { GameSession } from '@/core/GameSession';
import { animateAnimal, createAnimalRig } from '@/world/AnimalMesh';
import { createCharacterRig } from '@/world/CharacterMesh';
import { buildCompactDealershipWorld, WORLD_BOUNDS } from '@/world/WorldBuilder';

describe('Expanded City, Animals, HD Humans & Medsos COD Marketplace', () => {
  it('expands the 3D metropolitan bounds and exposes 3 COD meetup spots inside bounds', () => {
    const world = buildCompactDealershipWorld();
    const width = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
    const depth = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;

    expect(width).toBeGreaterThanOrEqual(180);
    expect(depth).toBeGreaterThanOrEqual(155);
    expect(world.codSpots.length).toBe(3);

    for (const spot of world.codSpots) {
      expect(spot.x).toBeGreaterThan(WORLD_BOUNDS.minX);
      expect(spot.x).toBeLessThan(WORLD_BOUNDS.maxX);
      expect(spot.z).toBeGreaterThan(WORLD_BOUNDS.minZ);
      expect(spot.z).toBeLessThan(WORLD_BOUNDS.maxZ);
    }
  });

  it('creates and animates dogs, cats, and birds plus HD character rigs cleanly', () => {
    const dog = createAnimalRig('dog', 0xd97706);
    const cat = createAnimalRig('cat', 0xf97316);
    const bird = createAnimalRig('bird', 0x38bdf8);

    expect(dog.legs.length).toBe(4);
    expect(cat.legs.length).toBe(4);
    expect(bird.legs.length).toBe(2);

    animateAnimal(dog, 0.9, 1.25);
    animateAnimal(cat, 0.8, 2.5);
    animateAnimal(bird, 0.7, 3.0);

    expect(Number.isFinite(dog.legs[0]!.rotation.x)).toBe(true);
    expect(Number.isFinite(bird.tailOrWingA.rotation.z)).toBe(true);

    const hdPerson = createCharacterRig({
      gender: 'female',
      ageGroup: 'young',
      shirtColor: 0x2563eb,
      clothing: 'suit',
      hairStyle: 'ponytail',
    });
    expect(hdPerson.head.children.length).toBeGreaterThanOrEqual(14);
  });

  it('supports Medsos chat bargaining, COD scheduling, and 3D COD vehicle purchase', () => {
    const session = new GameSession();
    session.socialCod.ensureListingsPopulated();
    const state = session.store.getState();

    const listings = state.socialListings ?? [];
    expect(listings.length).toBeGreaterThanOrEqual(3);

    const first = listings[0]!;
    const startBal = state.balance;

    expect(session.socialCod.submitChatOffer(first.id, 0).status).toBe('invalid');

    const counterRes = session.socialCod.submitChatOffer(
      first.id,
      Math.max(1_000_000, first.minAcceptable - 3_000_000),
    );
    expect(counterRes.status).toBe('countered');

    const dealPrice = first.minAcceptable;
    const agreedRes = session.socialCod.submitChatOffer(first.id, dealPrice);
    expect(agreedRes.status).toBe('agreed');

    const updatedListing = (session.store.getState().socialListings ?? []).find(
      (s) => s.id === first.id,
    );
    expect(updatedListing?.codScheduled).toBe(true);
    expect(updatedListing?.agreedPrice).toBe(dealPrice);

    const bought = session.socialCod.completeCodPurchase(first.id);
    expect(bought).not.toBeNull();
    expect(bought?.location).toBe('workshop');
    expect(session.store.getState().balance).toBe(startBal - dealPrice);
    expect(
      (session.store.getState().socialListings ?? []).some(
        (s) => s.id === first.id,
      ),
    ).toBe(false);
  });
});
