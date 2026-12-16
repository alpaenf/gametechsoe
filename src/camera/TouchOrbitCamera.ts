import * as THREE from 'three';
import type { ComponentKey } from '@/core/Types';
import { clamp } from '@/utils/format';

export const MIN_CAMERA_RADIUS = 3.2;
export const MAX_CAMERA_RADIUS = 14.5;
export const MIN_CAMERA_PHI = 0.35;
export const MAX_CAMERA_PHI = 1.48;

export function computePinchDistance(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.hypot(dx, dy);
}

/**
 * Touch-first spherical orbit camera supporting 1-finger drag orbit,
 * 2-finger pinch-to-zoom, desktop mouse wheel, and smooth component focusing.
 */
export class TouchOrbitCamera {
  readonly camera: THREE.PerspectiveCamera;
  private readonly dom: HTMLElement;
  private readonly activePointers = new Map<number, { x: number; y: number }>();

  theta = 0.72;
  phi = 1.15;
  radius = 7.4;

  targetTheta = 0.72;
  targetPhi = 1.15;
  targetRadius = 7.4;

  lookAt = new THREE.Vector3(0, 0.9, 0);
  targetLookAt = new THREE.Vector3(0, 0.9, 0);
  autoSpin = true;

  private lastPinchDistance: number | null = null;
  private dirty = true;

  private readonly onPointerDownBound: (e: PointerEvent) => void;
  private readonly onPointerMoveBound: (e: PointerEvent) => void;
  private readonly onPointerUpBound: (e: PointerEvent) => void;
  private readonly onWheelBound: (e: WheelEvent) => void;

  constructor(camera: THREE.PerspectiveCamera, dom: HTMLElement) {
    this.camera = camera;
    this.dom = dom;

    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);
    this.onWheelBound = (e) => this.handleWheel(e);

    this.dom.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
    this.dom.addEventListener('wheel', this.onWheelBound, { passive: true });
  }

  private handlePointerDown(e: PointerEvent): void {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.autoSpin = false;

    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      if (pts[0] && pts[1]) {
        this.lastPinchDistance = computePinchDistance(pts[0], pts[1]);
      }
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    const prev = this.activePointers.get(e.pointerId);
    if (!prev) return;

    const next = { x: e.clientX, y: e.clientY };
    this.activePointers.set(e.pointerId, next);

    if (this.activePointers.size === 1) {
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      this.targetTheta -= dx * 0.008;
      this.targetPhi = clamp(
        this.targetPhi - dy * 0.007,
        MIN_CAMERA_PHI,
        MAX_CAMERA_PHI,
      );
      this.dirty = true;
    } else if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      if (pts[0] && pts[1]) {
        const dist = computePinchDistance(pts[0], pts[1]);
        if (this.lastPinchDistance !== null && dist > 0) {
          const delta = this.lastPinchDistance - dist;
          this.targetRadius = clamp(
            this.targetRadius + delta * 0.02,
            MIN_CAMERA_RADIUS,
            MAX_CAMERA_RADIUS,
          );
          this.dirty = true;
        }
        this.lastPinchDistance = dist;
      }
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDistance = null;
    }
  }

  private handleWheel(e: WheelEvent): void {
    this.targetRadius = clamp(
      this.targetRadius + e.deltaY * 0.004,
      MIN_CAMERA_RADIUS,
      MAX_CAMERA_RADIUS,
    );
    this.dirty = true;
  }

  focusComponent(localPoint: THREE.Vector3, compKey: ComponentKey): void {
    this.autoSpin = false;
    this.targetLookAt.copy(localPoint);
    if (compKey === 'engine' || compKey === 'electrical') {
      this.targetTheta = 0.25;
      this.targetPhi = 1.18;
      this.targetRadius = 4.6;
    } else if (compKey === 'tires' || compKey === 'brakes') {
      this.targetTheta = 1.25;
      this.targetPhi = 1.32;
      this.targetRadius = 4.4;
    } else if (compKey === 'body' || compKey === 'chassis' || compKey === 'chain') {
      this.targetTheta = -1.35;
      this.targetPhi = 1.2;
      this.targetRadius = 5.4;
    } else if (compKey === 'paint' || compKey === 'interior') {
      this.targetTheta = 0.65;
      this.targetPhi = 0.92;
      this.targetRadius = 5.6;
    } else {
      this.targetTheta = 2.45;
      this.targetPhi = 1.15;
      this.targetRadius = 5.2;
    }
    this.dirty = true;
  }

  reset(radius = 7.4, lookAtX = 0): void {
    this.targetLookAt.set(lookAtX, 0.9, 0);
    this.targetTheta = 0.72;
    this.targetPhi = 1.15;
    this.targetRadius = clamp(radius, MIN_CAMERA_RADIUS, MAX_CAMERA_RADIUS);
    this.dirty = true;
  }

  setFramingOffset(xOffset: number, yOffset = 0.9): void {
    this.targetLookAt.set(xOffset, yOffset, 0);
    this.dirty = true;
  }

  markDirty(): void {
    this.dirty = true;
  }

  /**
   * Advances camera interpolation. Returns true if the camera view changed this frame.
   */
  step(dt: number): boolean {
    if (this.autoSpin) {
      this.targetTheta += dt * 0.28;
      this.dirty = true;
    }

    const dTheta = this.targetTheta - this.theta;
    const dPhi = this.targetPhi - this.phi;
    const dRadius = this.targetRadius - this.radius;
    const dLook = this.targetLookAt.distanceToSquared(this.lookAt);

    const isMoving =
      this.dirty ||
      Math.abs(dTheta) > 0.0005 ||
      Math.abs(dPhi) > 0.0005 ||
      Math.abs(dRadius) > 0.001 ||
      dLook > 0.00001;

    if (!isMoving) return false;

    const factor = 1 - Math.exp(-dt * 8.5);
    this.theta += dTheta * factor;
    this.phi += dPhi * factor;
    this.radius += dRadius * factor;
    this.lookAt.lerp(this.targetLookAt, factor);

    this.camera.position.set(
      this.lookAt.x + this.radius * Math.sin(this.phi) * Math.sin(this.theta),
      this.lookAt.y + this.radius * Math.cos(this.phi),
      this.lookAt.z + this.radius * Math.sin(this.phi) * Math.cos(this.theta),
    );
    this.camera.lookAt(this.lookAt);
    this.dirty = false;
    return true;
  }

  dispose(): void {
    this.dom.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    this.dom.removeEventListener('wheel', this.onWheelBound);
  }
}
