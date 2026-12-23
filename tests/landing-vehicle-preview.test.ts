import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { VehicleCategory } from '@/core/Types';
import {
  createPreviewVehicle,
  LANDING_PREVIEW_MODELS,
  PREVIEW_PAINTS,
} from '@/data/previewVehicles';
import { VEHICLE_TEMPLATES } from '@/data/vehicles.config';
import { VehicleMeshFactory } from '@/scenes/VehicleMeshFactory';

describe('Landing Page 3D Vehicle Preview', () => {
  it('references valid catalog templates across all four categories and paint swatches', () => {
    const categories: VehicleCategory[] = ['car', 'moto', 'truck', 'bus'];
    expect(PREVIEW_PAINTS.length).toBeGreaterThanOrEqual(4);
    for (const paint of PREVIEW_PAINTS) {
      expect(paint.hex).toMatch(/^#[0-9a-f]{6}$/i);
    }

    for (const cat of categories) {
      const models = LANDING_PREVIEW_MODELS[cat];
      expect(models.length).toBeGreaterThanOrEqual(4);
      for (const spec of models) {
        const tpl = VEHICLE_TEMPLATES.find(
          (t) => t.type === spec.type && t.category === cat,
        );
        expect(tpl).toBeDefined();
        expect(spec.defaultColor).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('constructs valid 3D meshes with finite bounding boxes and rigs for every preview vehicle', () => {
    const factory = new VehicleMeshFactory();
    const categories: VehicleCategory[] = ['car', 'moto', 'truck', 'bus'];

    for (const cat of categories) {
      for (const spec of LANDING_PREVIEW_MODELS[cat]) {
        const vehicle = createPreviewVehicle(spec);
        const mesh = factory.create(vehicle, false);
        const box = new THREE.Box3().setFromObject(mesh);
        const size = new THREE.Vector3();
        box.getSize(size);

        expect(Number.isFinite(size.x) && size.x > 0.5).toBe(true);
        expect(Number.isFinite(size.y) && size.y > 0.5).toBe(true);
        expect(Number.isFinite(size.z) && size.z > 1.0).toBe(true);
        expect(mesh.userData.rig).toBeDefined();
      }
    }

    factory.disposeShared();
  });
});
