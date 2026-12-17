import { describe, expect, it } from 'vitest';
import {
  animateCharacterWalk,
  createCharacterRig,
} from '@/world/CharacterMesh';
import {
  PLAYER_RADIUS,
  resolveCircleCollisions,
} from '@/world/PlayerController';
import {
  buildCompactDealershipWorld,
  WORLD_BOUNDS,
} from '@/world/WorldBuilder';

describe('Walkable 3D Dealership World & Character Controller', () => {
  it('creates compact hub zones, parking slots, and expandable showroom structures', () => {
    const world = buildCompactDealershipWorld();
    expect(world.workshopSpots.length).toBe(6);
    expect(world.showroomSpots.length).toBe(6);
    expect(world.marketSpots.length).toBe(8);
    expect(world.staticColliders.length).toBeGreaterThan(5);
    expect(world.trafficSignals.length).toBe(8);
    expect(world.animatedShutters.length).toBeGreaterThan(0);
    expect(world.showroomEmptyLotGroup.visible).toBe(true);
    expect(world.showroomBuiltBuildingGroup.visible).toBe(false);
  });

  it('resolves player collision against walls and world bounds cleanly', () => {
    const world = buildCompactDealershipWorld();
    // Try pushing beyond maxX world bound
    const outOfBounds = resolveCircleCollisions(
      100,
      0,
      PLAYER_RADIUS,
      world.staticColliders,
      WORLD_BOUNDS,
    );
    expect(outOfBounds.x).toBeLessThanOrEqual(WORLD_BOUNDS.maxX - PLAYER_RADIUS);

    // Try walking straight into back garage wall (z = -15.0)
    const wallHit = resolveCircleCollisions(
      -12.5,
      -15.0,
      PLAYER_RADIUS,
      world.staticColliders,
      WORLD_BOUNDS,
    );
    expect(Math.abs(wallHit.z - -15.0)).toBeGreaterThanOrEqual(0.25);
  });

  it('animates character limbs during walking and relaxes on idle', () => {
    const rig = createCharacterRig({ shirtColor: 0xf59e0b });
    animateCharacterWalk(rig, 1.0, 0.25);
    expect(rig.leftLeg.rotation.x).not.toBe(0);
    expect(rig.rightLeg.rotation.x).toBeCloseTo(-rig.leftLeg.rotation.x, 5);
  });
});
