import * as THREE from 'three';
import type { ComponentKey, Vehicle } from '@/core/Types';
import { CATEGORY_COMPONENTS } from '@/data/vehicles.config';
import type { VehicleHotspotMap } from './VehicleMeshFactory';

/**
 * Projects 3D component hotspots into DOM buttons using GPU-composited transforms
 * and reusable vectors to prevent per-frame GC churn and layout thrashing.
 */
export class HotspotProjector {
  private readonly layer: HTMLElement;
  private readonly scratchVec = new THREE.Vector3();
  private lastVehicleId: string | null = null;
  private lastSelectedComp: ComponentKey | null = null;
  private buttons: Partial<Record<ComponentKey, HTMLButtonElement>> = {};

  constructor(layer: HTMLElement) {
    this.layer = layer;
  }

  clear(): void {
    if (this.layer.childElementCount > 0) {
      this.layer.innerHTML = '';
    }
    this.buttons = {};
    this.lastVehicleId = null;
    this.lastSelectedComp = null;
  }

  sync(
    visible: boolean,
    vehicle: Vehicle | null,
    vehicleMesh: THREE.Object3D | null,
    camera: THREE.Camera,
    viewportWidth: number,
    viewportHeight: number,
    selectedComp: ComponentKey | null,
    onSelect: (key: ComponentKey) => void,
    forceUpdate = false,
  ): void {
    if (!visible || !vehicle || !vehicleMesh) {
      this.clear();
      return;
    }

    const hotspots = vehicleMesh.userData.hotspots as VehicleHotspotMap | undefined;
    if (!hotspots) {
      this.clear();
      return;
    }

    const defs = CATEGORY_COMPONENTS[vehicle.category].filter(
      (def) => hotspots[def.key] !== undefined,
    );

    if (this.lastVehicleId !== vehicle.id) {
      this.clear();
      this.lastVehicleId = vehicle.id;

      for (const def of defs) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hotspot-btn';
        btn.dataset.comp = def.key;

        const dot = document.createElement('span');
        dot.className = 'hotspot-dot';
        const txt = document.createElement('span');
        txt.className = 'hs-txt';

        btn.append(dot, txt);
        btn.addEventListener('click', () => onSelect(def.key));
        this.layer.appendChild(btn);
        this.buttons[def.key] = btn;
      }
      forceUpdate = true;
    }

    if (!forceUpdate && this.lastSelectedComp === selectedComp) {
      return;
    }
    this.lastSelectedComp = selectedComp;

    for (const def of defs) {
      const btn = this.buttons[def.key];
      const localPt = hotspots[def.key];
      if (!btn || !localPt) continue;

      this.scratchVec
        .copy(localPt)
        .applyMatrix4(vehicleMesh.matrixWorld)
        .project(camera);

      if (this.scratchVec.z > 1) {
        btn.style.display = 'none';
        continue;
      }

      const x = (this.scratchVec.x * 0.5 + 0.5) * viewportWidth;
      const y = (-this.scratchVec.y * 0.5 + 0.5) * viewportHeight;

      btn.style.display = 'flex';
      btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      btn.classList.toggle('active', selectedComp === def.key);

      const val = vehicle.cond[def.key] ?? 50;
      const dot = btn.firstElementChild as HTMLElement | null;
      const txt = btn.lastElementChild as HTMLElement | null;
      if (dot) {
        dot.style.background =
          val >= 75 ? '#10b981' : val >= 45 ? '#f59e0b' : '#ef4444';
      }
      if (txt) {
        txt.textContent = `${def.label} ${val}%`;
      }
    }
  }
}
