import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';
import { DayNightCycle } from '@/world/DayNightCycle';
import { VehicleDriveController } from '@/world/VehicleDriveController';
import { buildCompactDealershipWorld } from '@/world/WorldBuilder';

describe('Driving Physics & Day-Night Cycle', () => {
  it('progresses smoothly from morning through sunset to night and illuminates lamps', () => {
    const cycle = new DayNightCycle();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.01);

    const sun = new THREE.DirectionalLight(0xffffff, 1);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.1,
    });
    const headlight = new THREE.SpotLight(0xffffff, 0);

    expect(cycle.getSnapshot().phase).toBe('Pagi');
    expect(cycle.getSnapshot().isNight).toBe(false);

    // The seven-minute workday ends before the accelerated evening reaches night.
    const nightSnap = cycle.step(490, scene, sun, hemi, [bulbMat], headlight);
    expect(nightSnap.isNight).toBe(true);
    expect(nightSnap.phase).toBe('Malam');
    expect(bulbMat.emissiveIntensity).toBeGreaterThan(1.0);
    expect(headlight.intensity).toBeGreaterThan(2.0);

    cycle.resetMorning();
    expect(cycle.getSnapshot().phase).toBe('Pagi');
    expect(cycle.getSnapshot().isNight).toBe(false);
  });

  it('keeps business hours open for seven minutes and closes the full day after ten', () => {
    const cycle = new DayNightCycle();
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xffffff, 1);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1);
    let endedDays = 0;
    cycle.resetMorning(7);
    cycle.setOnDayEnd(() => endedDays++);

    const step = (seconds: number) => cycle.step(seconds, scene, sun, hemi, []);
    expect(step(7 * 60).formattedTime).toBe('18:00');
    expect(endedDays).toBe(0);
    expect(step(3 * 60).formattedTime).toBe('07:00');
    expect(endedDays).toBe(1);
  });

  it('drives owned vehicles with engine condition scaling, steering, collisions, and clean exit', () => {
    const world = buildCompactDealershipWorld();
    const drive = new VehicleDriveController();

    const car = generateMarketVehicle(2, 1, 'car');
    car.cond.engine = 95;
    car.cond.tires = 95;

    drive.enterVehicle(car, 0, 4.2, Math.PI / 2);
    expect(drive.activeVehicleId).toBe(car.id);

    drive.setTouchControls({ throttle: -1, steer: 0 });
    drive.step(0.05, world.staticColliders, world.worldBounds);
    expect(drive.reversing).toBe(true);

    drive.setTouchControls({ throttle: 1, steer: 0.5 });
    for (let i = 0; i < 30; i++) {
      drive.step(0.05, world.staticColliders, world.worldBounds);
    }

    expect(drive.speed).toBeGreaterThan(2.0);
    expect(drive.position.x).toBeGreaterThan(1.0);
    expect(drive.heading).not.toBe(Math.PI / 2);

    drive.setTouchControls({ throttle: -1, steer: 0 });
    drive.step(0.05, world.staticColliders, world.worldBounds);
    expect(drive.braking).toBe(true);

    const exit = drive.exitVehicle();
    expect(drive.activeVehicleId).toBeNull();
    expect(drive.speed).toBe(0);
    expect(Number.isFinite(exit.exitX)).toBe(true);
    drive.dispose();
  });
});
