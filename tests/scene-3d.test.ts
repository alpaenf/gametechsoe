import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { computePinchDistance } from '@/camera/TouchOrbitCamera';
import { VEHICLE_TEMPLATES } from '@/data/vehicles.config';
import { disposeObject3D } from '@/scenes/DisposalUtils';
import {
  buildGarageAndShowroomEnvironments,
  SHOWROOM_EXTRA_SPOTS,
} from '@/scenes/EnvironmentBuilder';
import {
  VehicleMeshFactory,
  type VehiclePartsRig,
} from '@/scenes/VehicleMeshFactory';
import { generateMarketVehicle } from '@/vehicles/VehicleFactory';

describe('3D Architecture, Disposal & Mobile Camera', () => {
  it('builds 3D meshes and hotspot maps for all 18 vehicle types', () => {
    const factory = new VehicleMeshFactory();

    for (const tpl of VEHICLE_TEMPLATES) {
      const v = generateMarketVehicle(3.0, 5, tpl.category);
      v.type = tpl.type;
      v.cond.engine = 30; // triggers engine smoke group
      v.cond.clean = 30; // triggers dirt spots

      const group = factory.create(v, false);
      expect(group.children.length).toBeGreaterThan(4);
      expect(group.userData.hotspots).toBeDefined();
      expect(group.getObjectByName('engine_smoke')).toBeDefined();
      expect(group.getObjectByName('dynamic_headlight')).toBeDefined();
      expect(group.getObjectByName('dynamic_reverse_light')).toBeDefined();
      expect((group.userData.rig as VehiclePartsRig).wheelMeshes.length).toBeGreaterThanOrEqual(2);

      const { geometriesDisposed, materialsDisposed } = disposeObject3D(
        group,
        factory.sharedRegistry,
      );
      // Shared unit geometries stay untouched while per-vehicle paint/dirt/smoke mats are disposed
      expect(geometriesDisposed).toBe(0);
      expect(materialsDisposed).toBeGreaterThanOrEqual(3);
    }

    factory.disposeShared();
  });

  it('disposes non-shared geometry and material instances cleanly', () => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    const geoSpy = vi.spyOn(mesh.geometry, 'dispose');
    const matSpy = vi.spyOn(mesh.material, 'dispose');

    const res = disposeObject3D(mesh);
    expect(res.geometriesDisposed).toBe(1);
    expect(res.materialsDisposed).toBe(1);
    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
  });

  it('provides 5 surrounding showroom spots (6 total with turntable) and accurate pinch math', () => {
    expect(SHOWROOM_EXTRA_SPOTS.length).toBe(5);
    const envs = buildGarageAndShowroomEnvironments();
    expect(envs.workshopGroup.children.length).toBeGreaterThan(0);
    expect(envs.showroomGroup.children.length).toBeGreaterThan(0);

    expect(computePinchDistance({ x: 0, y: 0 }, { x: 30, y: 40 })).toBe(50);
  });
});
