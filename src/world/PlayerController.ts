import * as THREE from 'three';
import type { PlayerProfile } from '@/core/Types';
import { clamp } from '@/utils/format';
import {
  animateCharacterWalk,
  createCharacterRig,
  type CharacterRig,
} from './CharacterMesh';
import type { AABB2D } from './WorldBuilder';

export const PLAYER_RADIUS = 0.42;
export const PLAYER_SPEED = 6.2;

export function resolveCircleCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: readonly AABB2D[],
  bounds: AABB2D,
): { x: number; z: number } {
  let nx = clamp(x, bounds.minX + radius, bounds.maxX - radius);
  let nz = clamp(z, bounds.minZ + radius, bounds.maxZ - radius);

  for (const box of colliders) {
    const closestX = clamp(nx, box.minX, box.maxX);
    const closestZ = clamp(nz, box.minZ, box.maxZ);
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      } else {
        // Inside AABB center fallback: push out along shallowest axis
        const leftPen = nx - box.minX;
        const rightPen = box.maxX - nx;
        const topPen = nz - box.minZ;
        const bottomPen = box.maxZ - nz;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) nx = box.minX - radius;
        else if (minPen === rightPen) nx = box.maxX + radius;
        else if (minPen === topPen) nz = box.minZ - radius;
        else nz = box.maxZ + radius;
      }
    }
  }

  return {
    x: clamp(nx, bounds.minX + radius, bounds.maxX - radius),
    z: clamp(nz, bounds.minZ + radius, bounds.maxZ - radius),
  };
}

/**
 * Controls player movement in the 3D hub using joystick vector + WASD keyboard fallback.
 */
export class PlayerController {
  rig: CharacterRig;
  private profileKey = '';
  readonly position = new THREE.Vector3(-8.5, 0, -0.5);
  facingYaw = Math.PI;
  private moveInputX = 0;
  private moveInputY = 0;
  private readonly keysPressed = new Set<string>();
  private elapsed = 0;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onBlurBound: () => void;
  private readonly onVisibilityBound: () => void;

  constructor() {
    this.rig = createCharacterRig({
      gender: 'male',
      ageGroup: 'young',
      shirtColor: 0xf59e0b,
      pantsColor: 0x1e293b,
      skinColor: 0xf1c27d,
      hairStyle: 'pompadour',
      clothing: 'jacket',
      glasses: true,
      accessory: 'watch',
      hatColor: null,
    });
    this.rig.root.position.copy(this.position);

    this.onKeyDownBound = (e) => {
      this.keysPressed.add(e.code);
    };
    this.onKeyUpBound = (e) => {
      this.keysPressed.delete(e.code);
    };
    this.onBlurBound = () => {
      this.keysPressed.clear();
      this.moveInputX = 0;
      this.moveInputY = 0;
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

  setProfile(profile: PlayerProfile): void {
    const key = `${profile.gender}:${profile.character}`;
    if (key === this.profileKey) return;
    this.profileKey = key;

    const appearance = {
      gender: profile.gender,
      ageGroup: 'young' as const,
      skinColor: 0xf1c27d,
      pantsColor: 0x1e293b,
      hairStyle: profile.gender === 'female' ? 'ponytail' as const : 'pompadour' as const,
      hatColor: null,
      ...(profile.character === 'mechanic'
        ? {
            shirtColor: 0x2563eb,
            clothing: 'mechanic_overall' as const,
            hairColor: 0x1f1612,
            accessory: 'wrench' as const,
          }
        : profile.character === 'executive'
          ? {
              shirtColor: 0x0f172a,
              clothing: 'suit' as const,
              tieColor: 0xf59e0b,
              accessory: 'briefcase' as const,
            }
          : {
              shirtColor: 0xf59e0b,
              clothing: 'jacket' as const,
              glasses: true,
              accessory: 'watch' as const,
            }),
    };

    const oldRig = this.rig;
    const parent = oldRig.root.parent;
    const visible = oldRig.root.visible;
    parent?.remove(oldRig.root);
    const materials = new Set<THREE.Material>();
    oldRig.root.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        const meshMaterials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        meshMaterials.forEach((material) => materials.add(material));
      }
    });
    materials.forEach((material) => material.dispose());

    this.rig = createCharacterRig(appearance);
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.facingYaw;
    this.rig.root.visible = visible;
    parent?.add(this.rig.root);
  }

  setJoystickInput(x: number, y: number): void {
    this.moveInputX = x;
    this.moveInputY = y;
  }

  setVisibleMesh(visible: boolean): void {
    this.rig.root.visible = visible;
  }

  step(
    dt: number,
    cameraYaw: number,
    colliders: readonly AABB2D[],
    bounds: AABB2D,
  ): boolean {
    this.elapsed += dt;

    let ix = this.moveInputX;
    let iy = this.moveInputY;

    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) iy -= 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) iy += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) ix -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) ix += 1;

    const mag = Math.hypot(ix, iy);
    if (mag < 0.04) {
      animateCharacterWalk(this.rig, 0, this.elapsed);
      return false;
    }

    const norm = Math.min(1, mag);
    const nx = ix / mag;
    const ny = iy / mag;

    // Camera forward vector on XZ plane from yaw (camera looks toward -sin(yaw), -cos(yaw))
    const fwdX = -Math.sin(cameraYaw);
    const fwdZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    // Joystick Y negative = up = forward
    const moveX = (rightX * nx + fwdX * -ny) * PLAYER_SPEED * norm * dt;
    const moveZ = (rightZ * nx + fwdZ * -ny) * PLAYER_SPEED * norm * dt;

    const resolved = resolveCircleCollisions(
      this.position.x + moveX,
      this.position.z + moveZ,
      PLAYER_RADIUS,
      colliders,
      bounds,
    );

    this.position.x = resolved.x;
    this.position.z = resolved.z;

    const targetYaw = Math.atan2(moveX, moveZ);
    let deltaYaw = targetYaw - this.facingYaw;
    while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
    while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
    this.facingYaw += deltaYaw * Math.min(1, dt * 12);

    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.facingYaw;
    animateCharacterWalk(this.rig, norm, this.elapsed);
    return true;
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
