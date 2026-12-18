import { describe, expect, it } from 'vitest';
import { DayNightCycle } from '@/world/DayNightCycle';
import { PLAYER_RADIUS, resolveCircleCollisions } from '@/world/PlayerController';
import {
  buildCompactDealershipWorld,
  PLAYER_HOME_SPOT,
  WORLD_BOUNDS,
} from '@/world/WorldBuilder';

describe('Player Private Home, Bedroom Spawn & Dawn Reset', () => {
  it('builds a walk-in Player Home with home_bed anchor and open front doorway', () => {
    const world = buildCompactDealershipWorld();

    expect(world.playerHomeSpot).toEqual(PLAYER_HOME_SPOT);
    const homeAnchor = world.anchors.find((a) => a.id === 'home_bed');
    expect(homeAnchor).toBeDefined();

    // Ensure player standing at home spawn can walk straight South through the doorway (x = 48.0, z = -37.8)
    let px = PLAYER_HOME_SPOT.x;
    let pz = PLAYER_HOME_SPOT.z;
    for (let step = 0; step < 30; step++) {
      const next = resolveCircleCollisions(
        px + (48.0 - px) * 0.25,
        pz + 0.35,
        PLAYER_RADIUS,
        world.staticColliders,
        WORLD_BOUNDS,
      );
      px = next.x;
      pz = next.z;
    }

    // Player should successfully exit past the doorway wall (z > -37.8) onto the front porch/street!
    expect(pz).toBeGreaterThan(-36.5);
  });

  it('supports early-morning dawn wake-up time configuration in DayNightCycle', () => {
    const cycle = new DayNightCycle();
    cycle.resetMorning(6.5);
    const snap = cycle.getSnapshot();
    expect(snap.phase).toBe('Pagi');
    expect(snap.formattedTime).toBe('06:30');
    expect(snap.isNight).toBe(false);
  });
});
