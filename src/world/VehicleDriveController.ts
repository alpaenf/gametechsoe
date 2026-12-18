import * as THREE from 'three';
import type { Vehicle } from '@/core/Types';
import { clamp } from '@/utils/format';
import { resolveCircleCollisions } from './PlayerController';
import type { AABB2D } from './WorldBuilder';

export interface DriveInputs {
  throttle: number; // -1..1 (1 = forward, -1 = reverse/brake)
  steer: number; // -1..1 (-1 = left, 1 = right)
}

/**
 * Lightweight arcade driving physics for owned cars, motorcycles, and trucks inside the 3D hub.
 * Vehicle acceleration scales with engine & tire condition for gameplay consequence.
 */
export class VehicleDriveController {
  activeVehicleId: string | null = null;
  readonly position = new THREE.Vector3();
  heading = 0; // radians, 0 faces +Z
  speed = 0; // m/s
  currentSteer = 0; // -1..1 for animated steering wheel & bike lean
  braking = false;
  reversing = false;
  maxSpeed = 16;
  fuelEmpty = false;

  private throttleInput = 0;
  private steerInput = 0;
  private readonly keys = new Set<string>();
  private collisionRadius = 1.65;
  private accelRate = 9.5;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onBlurBound: () => void;
  private readonly onVisibilityBound: () => void;

  constructor() {
    this.onKeyDownBound = (e) => {
      this.keys.add(e.code);
    };
    this.onKeyUpBound = (e) => {
      this.keys.delete(e.code);
    };
    this.onBlurBound = () => {
      this.keys.clear();
      this.throttleInput = 0;
      this.steerInput = 0;
    };
    this.onVisibilityBound = () => {
      if (document.hidden) this.onBlurBound();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.onKeyDownBound);
      window.addEventListener('keyup', this.onKeyUpBound);
      window.addEventListener('blur', this.onBlurBound);
      document.addEventListener('visibilitychange', this.onVisibilityBound);
    }
  }

  enterVehicle(
    vehicle: Vehicle,
    x: number,
    z: number,
    ry: number,
  ): void {
    this.activeVehicleId = vehicle.id;
    this.position.set(x, 0.04, z);
    this.heading = ry;
    this.speed = 0;
    this.braking = false;
    this.reversing = false;

    const engineFactor = 0.55 + (vehicle.cond.engine / 100) * 0.55;
    const tireFactor = 0.75 + (vehicle.cond.tires / 100) * 0.35;
    const baseMax =
      vehicle.category === 'moto'
        ? 18.5
        : vehicle.category === 'bus'
          ? 13.0
          : vehicle.category === 'truck'
            ? 12.5
            : 16.5;

    this.maxSpeed = baseMax * engineFactor * tireFactor;
    this.accelRate =
      (vehicle.category === 'truck' || vehicle.category === 'bus' ? 7.2 : 10.5) *
      engineFactor;
    this.collisionRadius =
      vehicle.category === 'moto'
        ? 0.85
        : vehicle.category === 'truck' || vehicle.category === 'bus'
          ? 2.05
          : 1.55;
  }

  exitVehicle(): { exitX: number; exitZ: number } {
    const sideX = Math.cos(this.heading) * (this.collisionRadius + 0.75);
    const sideZ = -Math.sin(this.heading) * (this.collisionRadius + 0.75);
    const out = {
      exitX: this.position.x + sideX,
      exitZ: this.position.z + sideZ,
    };
    this.activeVehicleId = null;
    this.speed = 0;
    this.currentSteer = 0;
    this.braking = false;
    this.reversing = false;
    this.throttleInput = 0;
    this.steerInput = 0;
    return out;
  }

  setTouchControls(inputs: Partial<DriveInputs>): void {
    if (inputs.throttle !== undefined) this.throttleInput = inputs.throttle;
    if (inputs.steer !== undefined) this.steerInput = inputs.steer;
  }

  setFuelEmpty(empty: boolean): void {
    this.fuelEmpty = empty;
  }

  step(
    dt: number,
    colliders: readonly AABB2D[],
    bounds: AABB2D,
  ): void {
    if (!this.activeVehicleId) return;

    let thr = this.throttleInput;
    let str = this.steerInput;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) thr += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) thr -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) str -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) str += 1;
    if (this.keys.has('Space')) {
      this.speed *= Math.max(0, 1 - dt * 8);
    }

    thr = clamp(thr, -1, 1);
    str = clamp(str, -1, 1);
    this.braking = this.keys.has('Space') || (thr < -0.05 && this.speed > 0.5);
    this.reversing = thr < -0.05 && this.speed <= 0.5;
    this.currentSteer += (str - this.currentSteer) * Math.min(1, dt * 10);

    if (thr > 0.05) {
      this.speed += thr * this.accelRate * dt;
    } else if (thr < -0.05) {
      if (this.speed > 0.5) {
        this.speed -= 14 * dt; // braking
      } else {
        this.speed += thr * (this.accelRate * 0.55) * dt; // reverse
      }
    } else {
      // Natural rolling drag
      this.speed *= Math.max(0, 1 - dt * 2.4);
      if (Math.abs(this.speed) < 0.06) this.speed = 0;
    }

    this.speed = clamp(this.speed, -this.maxSpeed * 0.42, this.maxSpeed);
    if (this.fuelEmpty) {
      // Reserve limp speed (~13 km/h) so player can always limp to SPBU instead of soft-locking
      this.speed = clamp(this.speed, -2.5, 3.6);
    }

    // Steering proportional to forward/reverse speed
    if (Math.abs(this.speed) > 0.25 && Math.abs(str) > 0.05) {
      const dirSign = this.speed >= 0 ? 1 : -1;
      const turnRate = 2.35 * clamp(Math.abs(this.speed) / 6, 0.35, 1.0);
      this.heading -= str * dirSign * turnRate * dt;
    }

    const vx = Math.sin(this.heading) * this.speed * dt;
    const vz = Math.cos(this.heading) * this.speed * dt;

    const prevX = this.position.x;
    const prevZ = this.position.z;
    const resolved = resolveCircleCollisions(
      prevX + vx,
      prevZ + vz,
      this.collisionRadius,
      colliders,
      bounds,
    );

    // Dampen speed if hitting a solid wall
    const actualMove = Math.hypot(resolved.x - prevX, resolved.z - prevZ);
    const intendedMove = Math.hypot(vx, vz);
    if (intendedMove > 0.01 && actualMove < intendedMove * 0.45) {
      this.speed *= 0.25;
    }

    this.position.x = resolved.x;
    this.position.z = resolved.z;
  }

  dispose(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.onKeyDownBound);
      window.removeEventListener('keyup', this.onKeyUpBound);
      window.removeEventListener('blur', this.onBlurBound);
      document.removeEventListener('visibilitychange', this.onVisibilityBound);
    }
  }
}
