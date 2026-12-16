import * as THREE from 'three';
import { clamp } from '@/utils/format';

export type CameraViewMode = 'third_person' | 'first_person';

/**
 * Mobile-first simulator camera supporting smooth Third-Person follow and First-Person
 * eye-level mode, driven by touch swipe on the right side of the viewport.
 */
export class SimulatorCamera {
  readonly camera: THREE.PerspectiveCamera;
  private readonly dom: HTMLElement;
  private readonly activePointers = new Map<number, { x: number; y: number }>();

  mode: CameraViewMode = 'third_person';
  yaw = Math.PI;
  pitch = 0.24;
  followDistance = 4.6;

  private targetYaw = Math.PI;
  private targetPitch = 0.24;
  private readonly currentPos = new THREE.Vector3(-8.5, 2.5, 4.0);
  private readonly currentLook = new THREE.Vector3(-8.5, 1.2, -0.5);
  private readonly scratchPos = new THREE.Vector3();
  private readonly scratchLook = new THREE.Vector3();

  private readonly onPointerDownBound: (e: PointerEvent) => void;
  private readonly onPointerMoveBound: (e: PointerEvent) => void;
  private readonly onPointerUpBound: (e: PointerEvent) => void;
  private readonly onWheelBound: (e: WheelEvent) => void;

  constructor(camera: THREE.PerspectiveCamera, dom: HTMLElement) {
    this.camera = camera;
    this.dom = dom;

    this.onPointerDownBound = (e) => {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    this.onPointerMoveBound = (e) => {
      const prev = this.activePointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      this.targetYaw -= dx * 0.0065;
      const maxPitch = this.mode === 'first_person' ? 0.65 : 0.78;
      const minPitch = this.mode === 'first_person' ? -0.55 : -0.15;
      this.targetPitch = clamp(this.targetPitch + dy * 0.005, minPitch, maxPitch);
    };
    this.onPointerUpBound = (e) => {
      this.activePointers.delete(e.pointerId);
    };
    this.onWheelBound = (e) => {
      if (this.mode === 'third_person') {
        this.followDistance = clamp(
          this.followDistance + e.deltaY * 0.003,
          2.6,
          7.5,
        );
      }
    };

    this.dom.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
    this.dom.addEventListener('wheel', this.onWheelBound, { passive: true });
  }

  toggleMode(): CameraViewMode {
    this.mode =
      this.mode === 'third_person' ? 'first_person' : 'third_person';
    this.targetPitch = this.mode === 'first_person' ? 0.14 : 0.24;
    return this.mode;
  }

  setMode(mode: CameraViewMode): void {
    this.mode = mode;
    this.targetPitch = mode === 'first_person' ? 0.14 : 0.24;
  }

  step(dt: number, playerPos: THREE.Vector3): void {
    const smooth = 1 - Math.exp(-dt * 14);
    this.yaw += (this.targetYaw - this.yaw) * smooth;
    this.pitch += (this.targetPitch - this.pitch) * smooth;

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);

    if (this.mode === 'first_person') {
      const eyeY = playerPos.y + 1.56;
      this.scratchPos.set(playerPos.x, eyeY, playerPos.z);
      const lookY = eyeY - Math.sin(this.pitch) * 4;
      this.scratchLook.set(
        playerPos.x + fwdX * 4,
        lookY,
        playerPos.z + fwdZ * 4,
      );

      this.currentPos.lerp(this.scratchPos, 1 - Math.exp(-dt * 20));
      this.currentLook.lerp(this.scratchLook, 1 - Math.exp(-dt * 20));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLook);
      return;
    }

    const horizDist = Math.cos(this.pitch) * this.followDistance;
    const heightOffset = 1.45 + Math.sin(this.pitch) * this.followDistance;
    this.scratchPos.set(
      playerPos.x - fwdX * horizDist,
      Math.max(0.75, playerPos.y + heightOffset),
      playerPos.z - fwdZ * horizDist,
    );
    this.scratchLook.set(
      playerPos.x + fwdX * 1.2,
      playerPos.y + 1.25,
      playerPos.z + fwdZ * 1.2,
    );

    this.currentPos.lerp(this.scratchPos, 1 - Math.exp(-dt * 14));
    this.currentLook.lerp(this.scratchLook, 1 - Math.exp(-dt * 14));
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  stepDriving(
    dt: number,
    vehiclePos: THREE.Vector3,
    vehicleHeading: number,
    cockpitOffset?: THREE.Vector3,
  ): void {
    const smooth = 1 - Math.exp(-dt * 12);
    // Blend yaw behind vehicle unless user recently swiped manually
    if (this.activePointers.size === 0) {
      const desiredBehindYaw = vehicleHeading + Math.PI;
      let diff = desiredBehindYaw - this.targetYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.targetYaw += diff * Math.min(1, dt * 3.5);
    }

    this.yaw += (this.targetYaw - this.yaw) * smooth;
    this.pitch += (this.targetPitch - this.pitch) * smooth;

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);

    if (this.mode === 'first_person') {
      const sinH = Math.sin(vehicleHeading);
      const cosH = Math.cos(vehicleHeading);
      const lx = cockpitOffset?.x ?? -0.36;
      const ly = cockpitOffset?.y ?? 1.24;
      const lz = cockpitOffset?.z ?? 0.02;
      const worldX = vehiclePos.x + lx * cosH + lz * sinH;
      const worldZ = vehiclePos.z - lx * sinH + lz * cosH;

      this.scratchPos.set(worldX, vehiclePos.y + ly, worldZ);
      this.scratchLook.set(
        worldX + fwdX * 8,
        vehiclePos.y + ly - 0.45 - Math.sin(this.pitch) * 4.5,
        worldZ + fwdZ * 8,
      );
      this.currentPos.lerp(this.scratchPos, 1 - Math.exp(-dt * 26));
      this.currentLook.lerp(this.scratchLook, 1 - Math.exp(-dt * 26));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLook);
      return;
    }

    const driveDist = Math.max(5.6, this.followDistance + 1.4);
    const horizDist = Math.cos(this.pitch) * driveDist;
    const heightOffset = 1.95 + Math.sin(this.pitch) * driveDist;
    this.scratchPos.set(
      vehiclePos.x - fwdX * horizDist,
      Math.max(1.1, vehiclePos.y + heightOffset),
      vehiclePos.z - fwdZ * horizDist,
    );
    this.scratchLook.set(
      vehiclePos.x + fwdX * 2.0,
      vehiclePos.y + 1.1,
      vehiclePos.z + fwdZ * 2.0,
    );

    this.currentPos.lerp(this.scratchPos, 1 - Math.exp(-dt * 12));
    this.currentLook.lerp(this.scratchLook, 1 - Math.exp(-dt * 12));
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);
  }

  dispose(): void {
    this.dom.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    this.dom.removeEventListener('wheel', this.onWheelBound);
  }
}
